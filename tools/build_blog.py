"""Build the blog: Markdown posts in ``blog/posts`` become static HTML pages.

Each post is a Markdown file with a small front matter block::

    ---
    title: Post title
    date: 2026-12-16
    summary: One or two sentences shown on the card and as the lede.
    linkedin: https://www.linkedin.com/posts/...   (optional)
    ---

Running ``python tools/build_blog.py`` from the repository root writes
``blog/<slug>.html`` for every post (the slug is the file name) and rewrites
the post lists in ``index.html`` and ``blog.html`` between the ``BLOG:START`` and ``BLOG:END``
markers, newest first. It also writes ``sitemap.xml`` for the home page and
every other page and post, using the site's address in ``SITE_URL``.
"""

from __future__ import annotations

import datetime as dt
import html
import re
import urllib.parse
from dataclasses import dataclass
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "blog" / "posts"
TEMPLATE = ROOT / "blog" / "_template.html"
INDEX = ROOT / "index.html"
SITE_URL = "https://hypothesisconsulting.fi"
SITEMAP = ROOT / "sitemap.xml"
# Other top-level pages listed in the sitemap after the home page
EXTRA_PAGES = (
    "services.html", "approach.html", "research.html", "blog.html", "about.html", "contact.html",
    "privacy.html", "invoicing.html",
)
LIST_PAGES = (INDEX, ROOT / "blog.html")
START, END = "<!-- BLOG:START -->", "<!-- BLOG:END -->"
REQUIRED = ("title", "date", "summary")


@dataclass(frozen=True)
class Post:
    """One blog post, parsed from its Markdown file.

    Attributes
    ----------
    slug : str
        File name without extension; also the HTML file name.
    title, summary : str
        Plain text shown on the card and on the post page.
    date : datetime.date
        Publication date (ISO 8601 in the source file).
    linkedin : str
        URL of the matching LinkedIn post, or an empty string.
    body_md : str
        The Markdown body below the front matter.
    """

    slug: str
    title: str
    date: dt.date
    summary: str
    linkedin: str
    body_md: str


def parse_post(text: str, slug: str) -> Post:
    """Parse a post's front matter and body.

    Parameters
    ----------
    text : str
        The whole Markdown file.
    slug : str
        The post's slug, used in error messages and links.

    Returns
    -------
    Post
        The parsed post.

    Raises
    ------
    ValueError
        If the front matter is missing, a required field is empty, or the date
        is not ISO 8601 (YYYY-MM-DD).
    """
    m = re.match(r"\A---\s*\n(.*?)\n---\s*\n(.*)\Z", text, flags=re.S)
    if not m:
        raise ValueError(f"{slug}: missing front matter between '---' lines")
    meta: dict[str, str] = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            meta[key.strip().lower()] = value.strip()
    for key in REQUIRED:
        if not meta.get(key):
            raise ValueError(f"{slug}: front matter needs '{key}'")
    try:
        date = dt.date.fromisoformat(meta["date"])
    except ValueError as exc:
        raise ValueError(f"{slug}: date must be YYYY-MM-DD, got {meta['date']!r}") from exc
    return Post(
        slug=slug,
        title=meta["title"],
        date=date,
        summary=meta["summary"],
        linkedin=meta.get("linkedin", ""),
        body_md=m.group(2).strip(),
    )


def post_url(post: Post) -> str:
    """Return the public address of a post page."""
    return f"{SITE_URL}/blog/{post.slug}.html"


def render_sitemap(posts: list[Post], today: dt.date) -> str:
    """Render ``sitemap.xml`` for the home page and every post.

    Parameters
    ----------
    posts : list of Post
        All posts.
    today : datetime.date
        Last-modified date for the home page.

    Returns
    -------
    str
        The sitemap document.
    """
    pages = [(f"{SITE_URL}/{name}", today) for name in EXTRA_PAGES]
    entries = [(f"{SITE_URL}/", today)] + pages + [(post_url(p), p.date) for p in posts]
    urls = "\n".join(
        f"  <url><loc>{html.escape(loc)}</loc><lastmod>{d.isoformat()}</lastmod></url>"
        for loc, d in entries
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n</urlset>\n"
    )


def render_post(post: Post, template: str) -> str:
    """Fill the page template for one post.

    Parameters
    ----------
    post : Post
        The post to render.
    template : str
        Contents of ``blog/_template.html``.

    Returns
    -------
    str
        The complete HTML page.
    """
    body = markdown.markdown(post.body_md, extensions=["smarty"], output_format="html")
    linkedin = ""
    if post.linkedin:
        linkedin = (
            f'        <a class="btn btn-quiet" href="{html.escape(post.linkedin)}" '
            'target="_blank" rel="noopener">Join the discussion on LinkedIn</a>\n'
        )
    url = post_url(post)
    share = "https://www.linkedin.com/sharing/share-offsite/?url=" + urllib.parse.quote(url, safe="")
    values = {
        "url": url,
        "share": html.escape(share),
        "title": html.escape(post.title),
        "summary": html.escape(post.summary),
        "date": post.date.isoformat(),
        "body": body,
        "linkedin": linkedin,
    }
    return re.sub(r"\{\{(\w+)\}\}", lambda m: values[m.group(1)], template)


def render_cards(posts: list[Post]) -> str:
    """Render the post cards for the home page, newest first.

    Parameters
    ----------
    posts : list of Post
        All posts, in any order.

    Returns
    -------
    str
        One ``<li>`` per post.
    """
    cards = []
    for p in sorted(posts, key=lambda p: (p.date, p.slug), reverse=True):
        cards.append(
            f'          <li class="post-card"><a href="blog/{p.slug}.html">'
            f'<time datetime="{p.date.isoformat()}">{p.date.isoformat()}</time>'
            f"<h3>{html.escape(p.title)}</h3><p>{html.escape(p.summary)}</p></a></li>"
        )
    return "\n".join(cards)


def replace_between(text: str, block: str) -> str:
    """Replace everything between the blog markers in ``index.html``.

    Raises
    ------
    ValueError
        If either marker is missing.
    """
    if START not in text or END not in text:
        raise ValueError("index.html lacks the BLOG:START / BLOG:END markers")
    head, rest = text.split(START, 1)
    _, tail = rest.split(END, 1)
    return f"{head}{START}\n{block}\n{END}{tail}"


def main() -> None:
    """Build every post page and refresh the post lists on the home and blog pages."""
    template = TEMPLATE.read_text(encoding="utf-8")
    posts = [
        parse_post(path.read_text(encoding="utf-8"), path.stem)
        for path in sorted(POSTS_DIR.glob("*.md"))
    ]
    for post in posts:
        out = ROOT / "blog" / f"{post.slug}.html"
        out.write_text(render_post(post, template), encoding="utf-8", newline="\n")
    cards = render_cards(posts)
    for page in LIST_PAGES:
        page.write_text(replace_between(page.read_text(encoding="utf-8"), cards), encoding="utf-8", newline="\n")
    SITEMAP.write_text(render_sitemap(posts, dt.date.today()), encoding="utf-8", newline="\n")
    print(f"Built {len(posts)} post(s) and the sitemap.")


if __name__ == "__main__":
    main()
