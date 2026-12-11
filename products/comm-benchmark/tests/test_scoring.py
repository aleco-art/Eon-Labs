from app.scoring import normalize_text, parse_number, score_item, score_quiz

MCQ = {"id": "a", "type": "mcq", "question": "q?", "options": ["x", "y"], "answer": 1, "points": 1}
NUM = {"id": "b", "type": "numeric", "question": "q?", "answer": 5 / 6, "tolerance": 0.001, "points": 2}
TXT = {"id": "c", "type": "short_text", "question": "q?", "accepted": ["Chlorophyll"], "points": 1}
OPEN = {"id": "d", "type": "open", "question": "why?", "rubric": "r", "points": 2}


def test_mcq_correct_wrong_blank():
    assert score_item(MCQ, "1").earned == 1
    assert score_item(MCQ, 1).correct is True
    assert score_item(MCQ, "0").correct is False
    assert score_item(MCQ, "").earned == 0
    assert score_item(MCQ, None).earned == 0
    assert score_item(MCQ, "abc").correct is False


def test_numeric_formats_and_tolerance():
    assert score_item(NUM, "5/6").correct
    assert score_item(NUM, "0.8333").correct
    assert score_item(NUM, "0,8333").correct          # decimal comma
    assert not score_item(NUM, "0.84").correct
    assert not score_item(NUM, "five sixths").correct
    assert parse_number("1/0") is None
    assert parse_number(True) is None


def test_short_text_normalisation():
    assert score_item(TXT, "  chlorophyll! ").correct
    assert score_item(TXT, "The Chlorophyll").correct
    assert not score_item(TXT, "chlorophyll a and b").correct
    loose = dict(TXT, match="contains_any")
    assert score_item(loose, "it is chlorophyll a").correct
    assert normalize_text("Clorofíla") == "clorofila"


def test_open_items_are_never_auto_scored_and_are_queued():
    r = score_quiz([MCQ, OPEN], {"a": 1, "d": "because the table fills up"})
    assert r.score == 100.0                      # objective only
    assert r.pending_subjective == [{"item_id": "d", "answer_text": "because the table fills up", "points_possible": 2}]
    assert score_quiz([MCQ, OPEN], {"a": 1}).pending_subjective == []   # blank open answers are not queued


def test_weighted_score_and_missing_answers():
    r = score_quiz([MCQ, NUM, TXT], {"a": 1})    # 1 of (1+2+1) points
    assert r.score == 25.0
    assert score_quiz([OPEN], {"d": "x"}).score is None   # no objective items: no fabricated score
