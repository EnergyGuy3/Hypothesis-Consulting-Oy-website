"""Tests for tools/build_blog.py."""

from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import build_blog as bb  # noqa: E402

GOOD = "---\ntitle: T & co\ndate: 2026-12-16\nsummary: S\nlinkedin:\n---\n\nHello **world**.\n"


def test_parse_post_reads_front_matter() -> None:
    post = bb.parse_post(GOOD, "t")
    assert post.title == "T & co"
    assert post.date == dt.date(2026, 12, 16)
    assert post.linkedin == ""
    assert post.body_md == "Hello **world**."


@pytest.mark.parametrize(
    "text",
    [
        "no front matter",
        "---\ntitle: T\ndate: 2026-12-16\n---\nbody",  # no summary
        "---\ntitle: T\ndate: 16.12.2026\nsummary: S\n---\nbody",  # not ISO
    ],
)
def test_parse_post_rejects_bad_input(text: str) -> None:
    with pytest.raises(ValueError):
        bb.parse_post(text, "bad")


def test_render_post_escapes_and_converts() -> None:
    page = bb.render_post(bb.parse_post(GOOD, "t"), "<h1>{{title}}</h1>{{body}}{{linkedin}}")
    assert "<h1>T &amp; co</h1>" in page
    assert "<strong>world</strong>" in page


def test_cards_are_newest_first() -> None:
    old = bb.parse_post(GOOD.replace("2026-12-16", "2025-01-01"), "old")
    new = bb.parse_post(GOOD, "new")
    cards = bb.render_cards([old, new])
    assert cards.index("blog/new.html") < cards.index("blog/old.html")


def test_replace_between_keeps_surroundings() -> None:
    text = f"a{bb.START}x{bb.END}b"
    assert bb.replace_between(text, "y") == f"a{bb.START}\ny\n{bb.END}b"


def test_share_link_and_sitemap_use_site_address() -> None:
    post = bb.parse_post(GOOD, "t")
    page = bb.render_post(post, "{{url}} {{share}}")
    assert "https://hypothesisconsulting.fi/blog/t.html" in page
    assert "share-offsite/?url=https%3A%2F%2Fhypothesisconsulting.fi%2Fblog%2Ft.html" in page
    sitemap = bb.render_sitemap([post], dt.date(2026, 12, 16))
    assert "<loc>https://hypothesisconsulting.fi/</loc>" in sitemap
    assert "<loc>https://hypothesisconsulting.fi/blog/t.html</loc>" in sitemap
