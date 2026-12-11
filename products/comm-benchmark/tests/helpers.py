"""Builders for small hand-made datasets (distinct from the shipped synthetic fixtures)."""
from app import service
from app.schemas import CandidateIn, ConceptIn, ReviewIn

QUIZ = [{"id": "q1", "type": "mcq", "question": "Which is right?", "options": ["no", "yes"], "answer": 1, "points": 1},
        {"id": "q2", "type": "numeric", "question": "Two plus two?", "answer": 4, "tolerance": 0, "points": 1}]


def mk_concept(db, cid, family=None, source=None, synthetic=False, quiz=None):
    return service.upsert_concept(db, ConceptIn(
        id=cid, family_id=family or f"fam-{cid}", source_id=source, domain="mathematics", audience_level="beginner",
        prompt="Explain this thing to me please.", reference_facts=["A fact."], quiz_items=quiz or QUIZ,
        source_license="CC0-1.0", is_synthetic=synthetic))


def mk_cand(db, cid, concept_id, condition="base", author="human", approved=True, rights=True,
            contributor="writer-1", text=None):
    prov = {"contributor_id": contributor, "training_allowed": rights, "commercial_use_allowed": rights}
    c = service.import_candidate(db, CandidateIn(
        id=cid, concept_id=concept_id, text=text or f"A sufficiently long explanation for {cid}.", model_id="m",
        condition=condition, author_type=author, provenance=prov))
    if approved:
        service.add_review(db, ReviewIn(candidate_id=cid, reviewer_id="rev-1", accuracy_score=95, approval_status="approved"))
    return c
