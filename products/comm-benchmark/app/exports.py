"""Training-data and observation exports.

Training files contain ONLY the trainer-facing fields; provenance goes to a
parallel `*.provenance.jsonl` file (same line order, keyed by `record_id`).
Exclusion reasons are always reported so nothing disappears silently.

Formats (validate against your trainer version before use; not run against TRL here):
  SFT  -> {"messages": [{"role":"user","content":...},{"role":"assistant","content":...}]}
  DPO  -> {"prompt":[{"role":"user",...}], "chosen":[{"role":"assistant",...}], "rejected":[{"role":"assistant",...}]}
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Assignment, Candidate, Concept, Observation, Participant, PreferencePair
from .service import canonical_hash
from .splits import check_leakage, split_of, LeakageError


class ExportError(ValueError):
    pass


@dataclass
class ExportResult:
    records: list[dict] = field(default_factory=list)
    provenance: list[dict] = field(default_factory=list)
    excluded: Counter = field(default_factory=Counter)
    synthetic: bool = False

    def summary(self) -> dict:
        return {"exported": len(self.records), "excluded": dict(self.excluded), "synthetic": self.synthetic}


def build_user_prompt(concept: Concept) -> str:
    return f"Audience level: {concept.audience_level}.\n\n{concept.prompt}"


def rights_ok(cand: Candidate) -> bool:
    p = cand.provenance or {}
    return p.get("training_allowed") is True and p.get("commercial_use_allowed") is True


def _eligible_split(session: Session, concept: Concept, splits=("train",)) -> str | None:
    s = split_of(session, concept.family_id)
    if s is None:
        return "split_unassigned"
    if s not in splits:
        return "held_out_split" if s == "test" else f"split_{s}_not_exported"
    return None


def _guard(session: Session) -> None:
    problems = check_leakage(session)
    if problems:
        raise LeakageError("; ".join(problems))


def _rid(kind: str, *parts: str) -> str:
    return kind + "-" + hashlib.sha256("|".join(parts).encode()).hexdigest()[:16]


def export_sft(session: Session, include_synthetic: bool = False, splits=("train",)) -> ExportResult:
    """Approved, rights-cleared, human-written demonstrations from train-split concepts only."""
    _guard(session)
    res = ExportResult(synthetic=include_synthetic)
    allowed_authors = {"human", "synthetic-fixture"} if include_synthetic else {"human"}
    for cand in session.scalars(select(Candidate).order_by(Candidate.id)):
        concept = session.get(Concept, cand.concept_id)
        reason = None
        if concept.is_synthetic and not include_synthetic:
            reason = "synthetic_fixture"
        elif cand.author_type not in allowed_authors:
            reason = "not_human_authored"
        elif cand.review_status != "approved":
            reason = "candidate_not_approved"
        elif not rights_ok(cand):
            reason = "missing_training_or_commercial_rights"
        else:
            reason = _eligible_split(session, concept, splits)
        if reason:
            res.excluded[reason] += 1
            continue
        rec = {"messages": [{"role": "user", "content": build_user_prompt(concept)},
                            {"role": "assistant", "content": cand.text}]}
        validate_sft_record(rec)
        rid = _rid("sft", cand.id)
        res.records.append(rec)
        res.provenance.append({"record_id": rid, "candidate_id": cand.id, "concept_id": concept.id,
                               "family_id": concept.family_id, "split": split_of(session, concept.family_id),
                               "author_type": cand.author_type, "model_id": cand.model_id,
                               "rubric_version": concept.rubric_version, "source_license": concept.source_license,
                               "candidate_provenance": cand.provenance,
                               "synthetic": bool(concept.is_synthetic)})
    return res


def export_dpo(session: Session, include_synthetic: bool = False, splits=("train",)) -> ExportResult:
    """Human-judged chosen/rejected pairs; both candidates approved; independent reviewer; train split only."""
    _guard(session)
    res = ExportResult(synthetic=include_synthetic)
    for pair in session.scalars(select(PreferencePair).order_by(PreferencePair.id)):
        concept = session.get(Concept, pair.concept_id)
        ch = session.get(Candidate, pair.chosen_candidate_id)
        rj = session.get(Candidate, pair.rejected_candidate_id)
        authors = {(c.provenance or {}).get("contributor_id") for c in (ch, rj)} - {None}
        if concept.is_synthetic and not include_synthetic:
            reason = "synthetic_fixture"
        elif pair.approval_status != "approved":
            reason = "pair_not_approved"
        elif ch.review_status != "approved" or rj.review_status != "approved":
            reason = "candidate_not_approved"
        elif pair.reviewer_id in authors:
            reason = "reviewer_not_independent"
        elif not (rights_ok(ch) and rights_ok(rj)):
            reason = "missing_training_or_commercial_rights"
        else:
            reason = _eligible_split(session, concept, splits)
        if reason:
            res.excluded[reason] += 1
            continue
        rec = {"prompt": [{"role": "user", "content": build_user_prompt(concept)}],
               "chosen": [{"role": "assistant", "content": ch.text}],
               "rejected": [{"role": "assistant", "content": rj.text}]}
        validate_dpo_record(rec)
        res.records.append(rec)
        res.provenance.append({"record_id": _rid("dpo", str(pair.id)), "pair_id": pair.id, "concept_id": concept.id,
                               "family_id": concept.family_id, "split": split_of(session, concept.family_id),
                               "chosen_candidate_id": ch.id, "rejected_candidate_id": rj.id,
                               "chosen_model_id": ch.model_id, "rejected_model_id": rj.model_id,
                               "reviewer_id": pair.reviewer_id, "basis": pair.basis, "rationale": pair.rationale,
                               "evidence_context_only": pair.evidence, "synthetic": bool(concept.is_synthetic)})
    return res


def validate_sft_record(rec: dict) -> None:
    if set(rec) != {"messages"}:
        raise ExportError(f"SFT record must contain only 'messages', got {sorted(rec)}")
    m = rec["messages"]
    if len(m) < 2 or m[0]["role"] != "user" or m[-1]["role"] != "assistant":
        raise ExportError("SFT messages must start with a user turn and end with an assistant turn")
    for i, turn in enumerate(m):
        if turn["role"] not in ("user", "assistant", "system") or not str(turn["content"]).strip():
            raise ExportError(f"bad SFT turn {i}")
    if any(m[i]["role"] == m[i + 1]["role"] for i in range(len(m) - 1)):
        raise ExportError("SFT roles must alternate")


def validate_dpo_record(rec: dict) -> None:
    if set(rec) != {"prompt", "chosen", "rejected"}:
        raise ExportError(f"DPO record must have exactly prompt/chosen/rejected, got {sorted(rec)}")
    if rec["chosen"] == rec["rejected"]:
        raise ExportError("chosen and rejected are identical")
    for k in ("prompt", "chosen", "rejected"):
        if not rec[k] or not all(t.get("content", "").strip() for t in rec[k]):
            raise ExportError(f"empty {k}")
    if rec["prompt"][-1]["role"] != "user" or rec["chosen"][0]["role"] != "assistant" or rec["rejected"][0]["role"] != "assistant":
        raise ExportError("DPO roles malformed")


def validate_jsonl_file(path: Path, kind: str) -> int:
    fn = validate_sft_record if kind == "sft" else validate_dpo_record
    n = 0
    for line in Path(path).read_text().splitlines():
        if line.strip():
            fn(json.loads(line))
            n += 1
    return n


def write_result(res: ExportResult, path: Path) -> tuple[Path, Path]:
    path = Path(path)
    if res.synthetic and ".SYNTHETIC" not in path.name:
        path = path.with_name(path.stem + ".SYNTHETIC" + path.suffix)
    path.parent.mkdir(parents=True, exist_ok=True)
    prov = path.with_name(path.stem + ".provenance.jsonl")
    path.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.records))
    prov.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.provenance))
    return path, prov


def dataset_hash(session: Session) -> str:
    """Content hash of concepts + candidates + split assignment, for reproducibility records."""
    from .models import FamilySplit
    concepts = [{c: getattr(x, c) for c in ("id", "family_id", "source_id", "locale", "domain", "audience_level",
                                              "prompt", "reference_facts", "quiz_items", "rubric_version")}
                for x in session.scalars(select(Concept).order_by(Concept.id))]
    cands = [{c: getattr(x, c) for c in ("id", "concept_id", "text", "model_id", "model_version", "condition")}
             for x in session.scalars(select(Candidate).order_by(Candidate.id))]
    splits = [(s.family_id, s.split) for s in session.scalars(select(FamilySplit).order_by(FamilySplit.family_id))]
    return canonical_hash({"concepts": concepts, "candidates": cands, "splits": splits})


def anonymize(pid: str, salt: str) -> str:
    return "anon-" + hashlib.sha256(f"{salt}|{pid}".encode()).hexdigest()[:12]


OBS_COLUMNS = ["anon_participant", "experiment_id", "concept_id", "family_id", "condition", "candidate_id",
                "randomization_version", "arrival_index", "quiz_score", "naturalness_1_5", "clarity_1_5",
                "confidence_0_100", "reading_seconds", "retention_score", "simulated", "feedback"]


def observation_rows(session: Session, experiment_id: str, salt: str, include_feedback: bool = False,
                     include_simulated: bool = False) -> list[dict]:
    q = (select(Observation, Assignment, Candidate, Participant, Concept)
         .join(Assignment, Observation.assignment_id == Assignment.id)
         .join(Candidate, Assignment.candidate_id == Candidate.id)
         .join(Participant, Assignment.participant_id == Participant.id)
         .join(Concept, Assignment.concept_id == Concept.id)
         .where(Assignment.experiment_id == experiment_id, Participant.withdrawn_at.is_(None))
         .order_by(Assignment.id))
    out = []
    for o, a, c, p, k in session.execute(q).all():
        if p.is_simulated and not include_simulated:
            continue
        out.append({"anon_participant": anonymize(p.id, salt), "experiment_id": experiment_id, "concept_id": k.id,
                    "family_id": k.family_id, "condition": c.condition, "candidate_id": c.id,
                    "randomization_version": a.randomization_version, "arrival_index": a.arrival_index,
                    "quiz_score": o.quiz_score, "naturalness_1_5": o.naturalness_1_5, "clarity_1_5": o.clarity_1_5,
                    "confidence_0_100": o.confidence_0_100, "reading_seconds": round(o.reading_seconds, 2),
                    "retention_score": o.retention_score_nullable, "simulated": p.is_simulated,
                    "feedback": o.optional_feedback if include_feedback else ""})
    return out


def observations_csv(rows: list[dict]) -> str:
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=OBS_COLUMNS)
    w.writeheader()
    w.writerows(rows)
    return buf.getvalue()
