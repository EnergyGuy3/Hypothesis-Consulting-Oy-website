# Hypothesis Consulting Oy website

Static one-page website for Hypothesis Consulting Oy (English only). Plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Structure

- `index.html`: all page content (hero, services, approach, about, contact)
- `css/styles.css`: design tokens and layout
- `js/network.js`: the live neural network in the hero, which also translates rules of logic into plain English (canvas; pauses off screen, still frame for reduced motion)
- `js/process.js`: the project process as an animated state machine with feedback loops
- `js/services.js`: one small canvas animation per service
- `js/motto.js`: Kant portrait denoising from noise with a classifier read-out (illustration; portrait embedded as 96x96 greyscale)
- `js/tooling.js`: the Autonomio credit, stepping through the tools with an illustrative log line (pauses off screen, still for reduced motion)
- `js/main.js`: header and footer behaviour
- `assets/`: logo mark (transparent PNG) and icons, derived from `HC logo.pptx`

Brand colours: leaf green `#8DC73F`, circuit green `#006231`.

## Preview locally

Serve the folder with any static server and open http://localhost:8000:

```powershell
python -m http.server 8000
```

## Placeholders to replace

Search `index.html` for `PLACEHOLDER`: bio check.
