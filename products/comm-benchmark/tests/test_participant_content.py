"""The participant-facing pages must explain the study clearly, in plain English, without leaking conditions."""
import re

import pytest

from app import seed, splits
from tests.readability import flesch, visible_text

CONCEPTS = ["math-add-fractions", "cs-big-o"]


@pytest.fixture
def study(web):
    client, factory = web
    with factory() as s:
        seed.load_fixtures(s)
        seed.auto_review_synthetic(s)
        splits.make_split(s)
        s.commit()
    client.post("/experiments", data={
        "id": "plain", "name": "Which explanations help?", "seed": "3", "concept_ids": CONCEPTS,
        "reference_condition": "fixture-baseline", "min_meaningful_effect": "10", "retention_delay_hours": "0",
        "analysis_plan": "p", "organisation": "Example University", "contact": "study@example.org", "minutes": "15",
        "compensation": "You will receive a 10 euro voucher whether or not you finish.",
        "debrief_extra": "Two writing styles were compared."})
    client.post("/experiments/plain/activate")
    return client, factory


def test_join_page_answers_the_questions_a_newcomer_has(study):
    client, _ = study
    page = client.get("/join/plain")
    assert page.status_code == 200
    text = visible_text(page.text)
    must = [
        "What is this study about?", "We are testing the explanations, not you", "Why does it matter?",
        "What will I do?", "Read.", "Answer questions.", "Tell us what you thought.", "Optional follow-up later",
        "How to take part", "Don't look anything up", "Don't take notes while you read", "give your best guess",
        "You can't go back", "What does a question look like?", "What do the ratings mean?", "different",
        "Who wrote the explanations?", "will not tell you which", "What happens to my information?",
        "withdraw at any time", "Common questions", "Is this a test of how smart I am?",
        "Example University", "study@example.org", "15 minutes", "10 euro voucher",
    ]
    for phrase in must:
        assert phrase in text, phrase
    assert 'type="checkbox" name="consent"' in page.text and "required" in page.text
    for leak in ("fixture-baseline", "fixture-scaffolded", "synthetic-fixture"):
        assert leak not in page.text


def test_about_page_is_available_and_matches(study):
    client, _ = study
    about = visible_text(client.get("/about").text)
    assert "What is this study about?" in about and "Common questions" in about


def test_text_is_plain_english(study):
    client, _ = study
    ease = flesch(visible_text(client.get("/about").text))
    assert ease["reading_ease"] >= 65, ease            # "plain English" band on the Flesch scale
    assert ease["words_per_sentence"] <= 18, ease
    jargon = ["randomi", "cohort", "hypothes", "dependent variable", "psychometric", "stimuli", "paradigm", "Likert"]
    text = visible_text(client.get("/about").text).lower()
    assert not [j for j in jargon if j.lower() in text]


def test_reading_and_question_pages_repeat_the_instructions(study):
    client, _ = study
    pid = client.post("/join/plain", data={"consent": "1"}).headers["location"]
    base = client.post(pid + "/next").headers["location"].removesuffix("/read")
    read = visible_text(client.get(base + "/read").text)
    assert "Idea 1 of 2" in read and "Step 1 of 2" in read
    assert "No notes and no looking things up" in read and "the text disappears" in read
    client.post(base + "/read")
    quiz = visible_text(client.get(base + "/quiz").text)
    assert "Step 2 of 2" in quiz and "Answer from what you remember" in quiz
    assert "A wrong answer and a blank answer count the same" in quiz
    for phrase in ("natural", "clear", "confident", "0 (I was just guessing)", "not about you"):
        assert phrase in quiz, phrase
    assert "A fraction like 3/4 or a decimal like 0.75 are both fine" in quiz or "Type a number" in quiz


def test_debrief_appears_only_when_finished_and_carries_study_contact(study):
    client, _ = study
    pid = client.post("/join/plain", data={"consent": "1"}).headers["location"]
    home = visible_text(client.get(pid).text)
    assert "What was this study about?" not in home and "Begin" in home       # no debrief before taking part
    for i in range(len(CONCEPTS)):
        base = client.post(pid + "/next").headers["location"].removesuffix("/read")
        client.get(base + "/read")
        client.post(base + "/read")
        client.post(base + "/quiz", data={"q_q1": "1", "naturalness": "4", "clarity": "4", "confidence": "50"})
        if i == 0:
            assert "1 of 2" in visible_text(client.get(pid).text)
    done = visible_text(client.get(pid).text)
    for phrase in ("All done. Thank you!", "What was this study about?", "By chance, different people were shown different versions",
                   "Two writing styles were compared.", "study@example.org", "10 euro voucher", "Withdraw and delete my data"):
        assert phrase in done, phrase


def test_message_and_error_pages_are_human(study):
    client, _ = study
    r = client.post("/join/plain", data={})                                      # forgot the consent box
    assert r.status_code == 400 and "consent is required" in r.text
