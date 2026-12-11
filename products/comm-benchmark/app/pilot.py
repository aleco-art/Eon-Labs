"""Pilot analysis (milestone B): is the measurement good enough to size a confirmatory study?

This is a *decision aid for the research team*, not a hypothesis test. Gate thresholds are
defaults; write the ones you use into the pilot plan BEFORE collecting data. The observed
condition effect is deliberately not used to power the confirmatory study (it is noisy and
biased upward when selected); the predeclared minimum meaningful effect is.
"""
from __future__ import annotations

from collections import defaultdict
from dataclasses import asdict, dataclass

import numpy as np
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import reliability, scoring, stats
from .models import Assignment, Candidate, Concept, Experiment, Observation, Participant, Review


@dataclass
class PilotGates:
    min_participants: int = 30
    min_respondents_per_concept: int = 20
    completion_min: float = 0.80
    alpha_min: float = 0.60          # concept quizzes are short; 0.6 is a pragmatic floor for a pilot, not a standard
    kappa_min: float = 0.60
    min_reviews_per_candidate: int = 2
    fast_reading_seconds: float = 5.0
    max_fast_reading_share: float = 0.10


def _gate(name, status, detail):
    return {"gate": name, "status": status, "detail": detail}


def collect(session: Session, exp: Experiment):
    q = (select(Observation, Assignment, Candidate, Participant)
         .join(Assignment, Observation.assignment_id == Assignment.id)
         .join(Candidate, Assignment.candidate_id == Candidate.id)
         .join(Participant, Assignment.participant_id == Participant.id)
         .where(Assignment.experiment_id == exp.id, Participant.withdrawn_at.is_(None)))
    return [r for r in session.execute(q).all() if exp.is_demo or not r[3].is_simulated]


def build_pilot(session: Session, exp: Experiment, gates: PilotGates | None = None,
                min_effect: float | None = None) -> dict:
    g = gates or PilotGates()
    rows = collect(session, exp)
    concept_ids = [ec.concept_id for ec in exp.concepts]
    concepts = {cid: session.get(Concept, cid) for cid in concept_ids}

    # ---------------------------------------------------------------- sample / feasibility
    parts = session.scalars(select(Participant).where(Participant.experiment_id == exp.id)).all()
    live = [p for p in parts if p.withdrawn_at is None and (exp.is_demo or not p.is_simulated)]
    withdrawn = sum(p.withdrawn_at is not None for p in parts)
    done_by_p = defaultdict(int)
    for o, a, c, p in rows:
        done_by_p[p.id] += 1
    n_concepts = len(concept_ids)
    completers = sum(done_by_p.get(p.id, 0) >= n_concepts for p in live)
    started_unfinished = session.scalar(
        select(func.count()).select_from(Assignment)
        .outerjoin(Observation, Observation.assignment_id == Assignment.id)
        .where(Assignment.experiment_id == exp.id, Observation.assignment_id.is_(None))) or 0
    secs = [o.reading_seconds for o, *_ in rows]
    fast = (sum(s < g.fast_reading_seconds for s in secs) / len(secs)) if secs else None
    sample = {"participants": len(live), "completed_all_concepts": completers,
              "completion_rate": (completers / len(live)) if live else None, "withdrawn": withdrawn,
              "assignments_without_submission": started_unfinished, "observations": len(rows),
              "reading_seconds_median": float(np.median(secs)) if secs else None,
              "share_reading_under_threshold": fast, "fast_reading_seconds": g.fast_reading_seconds}

    # ---------------------------------------------------------------- quiz reliability per concept
    per_concept = {}
    respondents = {}
    for cid in concept_ids:
        obj = [q for q in concepts[cid].quiz_items if q["type"] != "open"]
        item_ids = [q["id"] for q in obj]
        mat = []
        for o, a, c, p in rows:
            if a.concept_id != cid:
                continue
            res = scoring.score_quiz(concepts[cid].quiz_items, o.quiz_answers).items
            correct = {r.item_id: r.correct for r in res if not r.needs_review}
            mat.append([1.0 if correct.get(i) else 0.0 for i in item_ids])
        respondents[cid] = len(mat)
        per_concept[cid] = reliability.quiz_reliability(np.array(mat) if mat else np.zeros((0, len(item_ids))), item_ids)

    # ---------------------------------------------------------------- reviewer agreement
    cand_ids = sorted({cid for ec in exp.concepts for cid in (ec.candidate_ids or [])})
    reviews = session.scalars(select(Review).where(Review.candidate_id.in_(cand_ids or ["-"]))).all()
    agreement = reliability.reviewer_agreement([
        {"candidate_id": r.candidate_id, "reviewer_id": r.reviewer_id, "approval_status": r.approval_status,
         "accuracy_score": r.accuracy_score, "n_errors": len(r.factual_errors)} for r in reviews])
    n_rev = defaultdict(set)
    for r in reviews:
        n_rev[r.candidate_id].add(r.reviewer_id)
    coverage = (sum(len(n_rev.get(c, ())) >= g.min_reviews_per_candidate for c in cand_ids) / len(cand_ids)) if cand_ids else None

    # ---------------------------------------------------------------- variance and planning
    triples = [(p.id, a.concept_id, c.condition, o.quiz_score) for o, a, c, p in rows if o.quiz_score is not None]
    plan = reliability.planning_inputs(triples)
    mme = min_effect if min_effect is not None else exp.min_meaningful_effect
    sizing = None
    if plan["pooled_sd"] and mme:
        de = plan["design_effect_used"] or 1.0
        sizing = {"min_meaningful_effect": mme, "design_effect": de,
                  "n_per_condition": stats.estimate_sample_size(plan["pooled_sd"], mme, design_effect=de)["n_per_condition"],
                  "sensitivity": [{"effect": e, "n_per_condition": stats.estimate_sample_size(
                      plan["pooled_sd"], e, design_effect=de)["n_per_condition"]} for e in (0.5 * mme, mme, 1.5 * mme, 2 * mme)],
                  "note": "observations per condition; also needs enough distinct participants and concepts for the "
                          "cluster-robust analysis. Powered on the predeclared minimum effect, not the pilot's observed effect."}

    # ---------------------------------------------------------------- gates
    G = []
    G.append(_gate("participants", "pass" if sample["participants"] >= g.min_participants else "fail",
                   f"{sample['participants']} of {g.min_participants} target"))
    cr = sample["completion_rate"]
    G.append(_gate("completion", "insufficient" if cr is None else "pass" if cr >= g.completion_min else "fail",
                   "no participants" if cr is None else f"{cr:.0%} completed all concepts (need ≥{g.completion_min:.0%})"))
    short = [c for c, n in respondents.items() if n < g.min_respondents_per_concept]
    G.append(_gate("respondents per concept", "pass" if not short else "fail",
                   "all concepts reached %d" % g.min_respondents_per_concept if not short else
                   f"below {g.min_respondents_per_concept}: {', '.join(short)}"))
    est = {c: r for c, r in per_concept.items() if r["alpha"] is not None}
    low = [f"{c} (α={r['alpha']:.2f})" for c, r in est.items() if r["alpha"] < g.alpha_min]
    G.append(_gate("quiz reliability", "insufficient" if not est else "fail" if low else "pass",
                   "no concept has an estimable α yet" if not est else
                   (f"α < {g.alpha_min}: {', '.join(low)}" if low else f"all {len(est)} estimable concepts have α ≥ {g.alpha_min}")
                   + (f"; {len(per_concept) - len(est)} not estimable" if len(est) < len(per_concept) else "")))
    bad_items = [f"{c}/{i['item_id']}" for c, r in per_concept.items() for i in r["items"]
                 if any(f.startswith(("too easy", "too hard", "negative")) for f in i["flags"])]
    G.append(_gate("item quality", "insufficient" if not est else "fail" if bad_items else "pass",
                   "needs reliability data" if not est else (f"revise: {', '.join(bad_items)}" if bad_items else "no floor/ceiling or negative-discrimination items")))
    G.append(_gate("reviewer coverage", "insufficient" if coverage is None else "pass" if coverage >= 1.0 else "fail",
                   "no candidates" if coverage is None else f"{coverage:.0%} of candidates have ≥{g.min_reviews_per_candidate} independent reviews"))
    fk = (agreement.get("fleiss") or {}).get("kappa")
    pk = [p["kappa"] for p in agreement["pairs"] if p["kappa"] is not None]
    k_est = fk if fk is not None else (float(np.mean(pk)) if pk else None)
    G.append(_gate("reviewer agreement", "insufficient" if k_est is None else "pass" if k_est >= g.kappa_min else "fail",
                   "no estimable kappa" if k_est is None else f"κ={k_est:.2f} ({reliability.interpret_kappa(k_est)}); need ≥{g.kappa_min}"))
    G.append(_gate("reading-time sanity", "insufficient" if fast is None else "pass" if fast <= g.max_fast_reading_share else "fail",
                   "no data" if fast is None else f"{fast:.0%} of reads under {g.fast_reading_seconds:g}s (max {g.max_fast_reading_share:.0%})"))
    G.append(_gate("planning inputs", "pass" if sizing else "insufficient",
                   "pooled SD, design effect and minimum meaningful effect available" if sizing
                   else "needs ≥2 conditions with data and a predeclared minimum meaningful effect"))
    statuses = {x["status"] for x in G}
    verdict = ("ready to plan a confirmatory study" if statuses == {"pass"} else
               "not ready: fix failing gates" if "fail" in statuses else "not ready: more pilot data needed")

    actions = []
    for c, r in per_concept.items():
        if r["alpha"] is not None and r["alpha"] < g.alpha_min:
            actions.append(f"Concept {c}: low reliability; add or reword items, then publish as a NEW concept id (e.g. {c}-v2, same family).")
        for i in r["items"]:
            for f in i["flags"]:
                actions.append(f"Item {c}/{i['item_id']}: {f}.")
    for c in agreement.get("disagreements", []):
        actions.append(f"Candidate {c}: reviewers disagree on approval; adjudicate against the reference facts and record why.")
    for c in agreement.get("error_count_disagreements", []):
        if c not in agreement.get("disagreements", []):
            actions.append(f"Candidate {c}: reviewers count different numbers of factual errors; align the rubric.")

    return {"experiment_id": exp.id, "is_demo": exp.is_demo, "gates_config": asdict(g), "sample": sample,
            "reliability": per_concept, "respondents": respondents, "reviewer_agreement": agreement,
            "reviewer_coverage": coverage, "planning": plan, "sample_size": sizing, "gate_results": G,
            "verdict": verdict, "actions": actions}


def _f(x, nd=2):
    return "–" if x is None else f"{x:.{nd}f}"


def render_pilot_markdown(r: dict) -> str:
    L = [f"# Pilot report: `{r['experiment_id']}`\n"]
    if r["is_demo"]:
        L.append("> **DEMO / SIMULATED DATA.** Null-effect simulator output; these numbers only exercise the code.\n")
    L.append("Decision aid for the research team, not a hypothesis test. Thresholds are defaults and should be fixed in the pilot plan before data collection.\n")
    L.append(f"## Verdict: {r['verdict']}\n\n| gate | status | detail |\n|---|---|---|")
    for x in r["gate_results"]:
        L.append(f"| {x['gate']} | **{x['status']}** | {x['detail']} |")
    s = r["sample"]
    L.append("\n## Sample and feasibility\n")
    L.append(f"- participants {s['participants']}, completed all concepts {s['completed_all_concepts']} "
             f"({_f(s['completion_rate'], 2) if s['completion_rate'] is not None else '–'}), withdrawn {s['withdrawn']}, "
             f"assignments never submitted {s['assignments_without_submission']}")
    L.append(f"- observations {s['observations']}; median reading time {_f(s['reading_seconds_median'], 1)} s; "
             f"{_f(s['share_reading_under_threshold'], 2)} of reads under {s['fast_reading_seconds']:g} s")
    L.append("\n## Quiz reliability per concept (Cronbach α = KR-20 for 0/1 items; pooled over arms)\n")
    L.append("| concept | respondents | items | α | 95% CI | label |\n|---|---|---|---|---|---|")
    for c, x in r["reliability"].items():
        ci = "–" if not x["alpha_ci95"] else f"[{x['alpha_ci95'][0]:.2f}, {x['alpha_ci95'][1]:.2f}]"
        L.append(f"| {c} | {x['n_respondents']} | {x['n_items']} | {_f(x['alpha'])} | {ci} | {x['alpha_label']}{(' — ' + x['reason']) if x.get('reason') else ''} |")
    L.append("\n### Item analysis (difficulty p = share correct; r = corrected item-total correlation)\n")
    L.append("| concept/item | p | r | flags |\n|---|---|---|---|")
    for c, x in r["reliability"].items():
        for i in x["items"]:
            L.append(f"| {c}/{i['item_id']} | {_f(i['difficulty_p'])} | {_f(i['discrimination_r'])} | {'; '.join(i['flags']) or ''} |")
    a = r["reviewer_agreement"]
    L.append("\n## Reviewer agreement (approved vs not approved)\n")
    L.append(f"- candidates with ≥2 reviews: {a['n_with_2plus_reviews']} of {a['n_candidates']}; coverage target met for {_f(r['reviewer_coverage'], 2) if r['reviewer_coverage'] is not None else '–'} of candidates")
    if a.get("reason"):
        L.append(f"- {a['reason']}")
    if a.get("fleiss"):
        f = a["fleiss"]
        L.append(f"- Fleiss κ = {_f(f['kappa'])} ({f['label']}) over {f['n_subjects']} candidates × {f['raters_per_subject']} reviewers")
    for p in a["pairs"]:
        ci = "" if not p["ci95"] else f", 95% CI [{p['ci95'][0]:.2f}, {p['ci95'][1]:.2f}]"
        L.append(f"- {p['reviewer_a']} vs {p['reviewer_b']}: κ = {_f(p['kappa'])} ({p['label']}), agreement {_f(p['percent_agreement'])}, n = {p['n']}{ci} {p['note']}")
    if a.get("accuracy_score"):
        L.append(f"- accuracy-score spread between reviewers: mean range {_f(a['accuracy_score']['mean_range_between_reviewers'], 1)}, max {_f(a['accuracy_score']['max_range'], 0)}")
    L.append("\n## Variance and sample-size inputs\n")
    p = r["planning"]
    L.append(f"- pooled within-condition SD of quiz score: {_f(p['pooled_sd'], 1)} (n = {p['n']})")
    for k, lab in (("icc_participant", "participants"), ("icc_concept", "concepts")):
        v = p[k]
        L.append(f"- ICC by {lab}: " + (f"{v['icc']:.3f} ({v['n_clusters']} clusters, mean size {v['mean_cluster_size']:.1f}) → design effect {v['design_effect']:.2f}" if v else "not estimable"))
    sz = r["sample_size"]
    if sz:
        L.append(f"\n**Suggested n per condition: ≈{sz['n_per_condition']}** for a minimum meaningful effect of {sz['min_meaningful_effect']:g} quiz points (design effect {sz['design_effect']:.2f}).\n")
        L.append("| effect (points) | n per condition |\n|---|---|")
        for x in sz["sensitivity"]:
            L.append(f"| {x['effect']:g} | {x['n_per_condition']} |")
        L.append(f"\n{sz['note']}")
    else:
        L.append("\nNo sample-size estimate yet (needs ≥2 conditions with data and a predeclared minimum meaningful effect).")
    L.append("\n## Recommended actions\n")
    L.extend([f"- {x}" for x in r["actions"]] or ["- none triggered by the current data"])
    L.append("\n## Caveats\n- Pilot-sized coefficients carry wide intervals; report them.\n- Pilot data are for revising materials and planning; do not pool them into the confirmatory analysis if items or texts changed.\n- Reliability is pooled across arms; check it per arm if the arms differ a lot in difficulty.")
    return "\n".join(L) + "\n"
