# Hypothesis Consulting Oy website

Static website for Hypothesis Consulting Oy (English only). Plain HTML, CSS and JavaScript. The page itself needs no build step; only the blog has a small Python build script.

## Structure

- `index.html`: all page content (hero, services and approach introductions, Autonomio, about, contact)
- `services.html`: the services, opened from the Services menu item and the button on the main page
- `approach.html`: the method and the six project steps, opened from the Approach menu item and the button on the main page
- `cases.html`: customer cases (customer, question, test, result), opened from the Customer cases menu item
- `research.html`: the company's own publications and media (an empty framework for now), and the personal publications, media, talks and podcasts of Matti and Ilkka behind one button each, opened from the Research & media menu item
- `blog.html`: the list of blog posts, opened from the Blog menu item; the list itself is written by `tools/build_blog.py`
- `css/styles.css`: design tokens and layout
- `js/network.js`: the live neural network in the hero, which also translates rules of logic into plain English (canvas; pauses off screen, still frame for reduced motion)
- `js/process.js`: the project process as an animated state machine with feedback loops; announces each step so that the Autonomio workflow below it follows
- `js/services.js`: one small canvas animation per service (including the mentoring exchange that flips direction, the startup team that forms and grows, the grant application written until it clears the funding threshold, the agents that join a development team's existing tools, and the papers screened and mapped into a review)
- `js/motto.js`: at the top of `about.html`, Nietzsche portrait denoising from noise with a classifier read-out (illustration; portrait embedded as 96x96 greyscale)
- `js/workflow.js`: the Autonomio workflow on `approach.html`, in step with the six project steps: a signal runs from the step to the tools it uses, and they feed the world model (pauses off screen, still for reduced motion). The main page has a short Autonomio text only
- `js/research.js`: filters for the three publication lists, the note while the company list is empty, and the citation bars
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
2. Build the pages and the list on the blog page (`blog.html`):

```powershell
python -m pip install -r requirements.txt
python tools/build_blog.py
```

3. After posting on LinkedIn, put that post's address in the `linkedin:` field and build again; the page then links to the discussion. Every post also has a Share on LinkedIn button.

Run the tests with `python -m pytest tests`.

## Research list

To add a company publication, follow the comment above that section in `research.html`; the note that says it is empty goes away by itself. Matti's list comes from the research portfolio of 2026-11-02; Ilkka's comes from OpenAlex profile A5050436336 plus the 2021 COVID-19 article, which OpenAlex files under a namesake. Citation counts are from OpenAlex (December 2026); update them now and then, together with the bar widths (`--cites`, citations divided by those of the most cited article in the same list).

## Placeholders to replace

Search `index.html` for `PLACEHOLDER`: bio check.
