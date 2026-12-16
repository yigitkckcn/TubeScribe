import json

import pytest

from summarize import build_summary, split_chunks


def reply(overview, chapters):
    return json.dumps({"overview": overview, "chapters": chapters}, ensure_ascii=False)


def test_split_chunks_keeps_every_line_and_respects_limit():
    lines = [(i * 10.0, "kelime " * 5) for i in range(20)]
    chunks = split_chunks(lines, max_chars=120)
    assert len(chunks) > 1
    assert [line for chunk in chunks for line in chunk] == lines
    assert all(sum(len(text) for _, text in chunk) <= 120 for chunk in chunks)


def test_long_transcript_is_summarized_to_the_end():
    lines = [(0.0, "a" * 80), (600.0, "b" * 80)]
    prompts = []

    def generate(prompt):
        prompts.append(prompt)
        if "[0] " in prompt:
            return reply("ilk", [{"start": 0, "title": "Giriş", "points": ["x"]}])
        if "[600] " in prompt:
            return reply("son", [{"start": 600, "title": "Kapanış", "points": ["y"]}])
        return "Genel özet"

    result = build_summary(lines, generate, max_chars=100)

    assert [c["title"] for c in result["chapters"]] == ["Giriş", "Kapanış"]
    assert result["overview"] == "Genel özet"
    assert len(prompts) == 3


def test_accepts_fenced_json_and_fixes_bad_start_times():
    lines = [(30.0, "merhaba"), (90.0, "dünya")]

    def generate(prompt):
        chapters = [
            {"start": 9999, "title": "Geç", "points": []},
            {"start": "-5", "title": "Erken", "points": ["p"]},
        ]
        return "```json\n" + reply("özet", chapters) + "\n```"

    result = build_summary(lines, generate)

    assert [(c["start"], c["title"]) for c in result["chapters"]] == [(30.0, "Erken"), (90.0, "Geç")]


def test_retries_once_then_fails_on_unreadable_reply():
    calls = []

    def generate(prompt):
        calls.append(prompt)
        return "JSON değil"

    with pytest.raises(ValueError):
        build_summary([(0.0, "metin")], generate)
    assert len(calls) == 2
