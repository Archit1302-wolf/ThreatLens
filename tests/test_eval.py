"""Regression guard: if a rule change makes the numbers worse, this fails."""
from eval.run_eval import keyword_flag, load, measure, rules_flag


def test_eval_set_is_balanced():
    labels = [m["label"] for m in load()]
    assert labels.count("phishing") == labels.count("legit") == 20


def test_rules_catch_most_phishing():
    assert measure(rules_flag, load())["detection"] >= 0.80


def test_rules_rarely_cry_wolf():
    assert measure(rules_flag, load())["false_positive"] <= 0.10


def test_rules_beat_keywords():
    messages = load()
    rules, keywords = measure(rules_flag, messages), measure(keyword_flag, messages)
    assert rules["false_positive"] < keywords["false_positive"]
    assert rules["detection"] >= keywords["detection"] - 0.10
