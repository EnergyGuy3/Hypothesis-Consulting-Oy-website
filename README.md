# Hypothesis Consulting Oy website

Static one-page website for Hypothesis Consulting Oy. Plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Structure

- `index.html`: all page content (hero, services, approach, about, contact)
- `css/styles.css`: design tokens and layout
- `js/main.js`: the animated circuit-leaf mark in the hero, drawn in SVG
- `assets/`: logo mark (transparent PNG) and icons, derived from `HC logo.pptx`

Brand colours: leaf green `#8DC73F`, circuit green `#006231`.

## Preview locally

Serve the folder with any static server and open http://localhost:8000:

```powershell
python -m http.server 8000
```

## Placeholders to replace

Search `index.html` for `PLACEHOLDER`: founder bio, contact email and business ID.
