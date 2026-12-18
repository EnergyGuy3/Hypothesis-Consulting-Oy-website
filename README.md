# Hypothesis Consulting Oy website

Static website for Hypothesis Consulting Oy (English only). Plain HTML, CSS and JavaScript. The page itself needs no build step; only the blog has a small Python build script.

## Structure

- `index.html`: the short home page: the hero animation, then one teaser per section linking to its page
- `services.html`, `approach.html`, `research.html`, `blog.html`, `contact.html`: one page per menu item; `about.html`, `privacy.html`, `invoicing.html`: company pages
- `css/styles.css`: design tokens and layout
- `js/network.js`: the live neural network in the hero, which also translates rules of logic into plain English (canvas; pauses off screen, still frame for reduced motion)
- `js/process.js`: the project process as an animated state machine with feedback loops
- `js/services.js`: one small canvas animation per service (nine, including the mentoring exchange that flips direction and the startup team that forms and grows)
- `js/motto.js`: Kant portrait denoising from noise with a classifier read-out (illustration; portrait embedded as 96x96 greyscale)
- `js/tooling.js`: the Autonomio credit, stepping through the tools with an illustrative log line (pauses off screen, still for reduced motion)
- `js/research.js`: filters for the research and media list, and its citation bars
- `js/main.js`: header and footer behaviour
- `blog/posts/*.md`: blog posts in Markdown; `blog/*.html` are generated from them
- `tools/build_blog.py`: builds the blog; `tests/`: its unit tests
- `404.html`: the "page not found" page GitHub Pages shows for any missing address (uses full https://hypothesisconsulting.fi/ addresses so it works at any depth)
- `.github/workflows/link-check.yml` + `lychee.toml`: weekly check of every link; opens an issue when links break and closes it when they work again
- `assets/`: logo mark (transparent PNG) and icons, derived from `HC logo.pptx`

Brand colours: leaf green `#8DC73F`, circuit green `#006231`.

## Preview locally

Serve the folder with any static server and open http://localhost:8000:

```powershell
python -m http.server 8000
```

## Write a blog post

1. Copy `blog/posts/why-hypothesis.md` to `blog/posts/<short-name>.md` and edit the front matter (title, date as YYYY-MM-DD, summary) and the text.
2. Build the pages and the post lists on the home and blog pages:

```powershell
python -m pip install -r requirements.txt
python tools/build_blog.py
```

3. After posting on LinkedIn, put that post's address in the `linkedin:` field and build again; the page then links to the discussion. Every post also has a Share on LinkedIn button.

Run the tests with `python -m pytest tests`.

## Research list

The research and media list in `index.html` comes from the research portfolio of 2026-11-02. Citation counts are from OpenAlex (December 2026); update them now and then, together with the bar widths (`--cites`, citations divided by those of the most cited article).

## Placeholders to replace

Search `index.html` for `PLACEHOLDER`: bio check.
