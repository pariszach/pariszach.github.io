# Paris Zachariadis: UX portfolio

A plain static website: HTML, CSS and a little JavaScript. There is no build step and nothing to install.

## Files

- `index.html`, `about.html`, `resume.html`: main pages
- `beam.html`, `mastersportal.html`, `doula.html`, `yield-farming.html`, `esa-rosetta.html`: case studies
- `drone-app.html`, `pixel-game.html`: other projects
- `styles.css`: the colours, fonts and custom styles (edit the palette here)
- `tailwind.css`: the generated Tailwind utility classes (do not edit by hand)
- `portfolio-game.js`, `snowboard-game.js`: the optional XP, badges and snowboard game
- `site.js`: builds the email links in the browser
- `public/`: images and the CV PDF
- `404.html`: shown for pages that do not exist

## Changing the design

If you add new Tailwind classes to a page, `tailwind.css` has to be regenerated. The settings are in `tools/` (`tailwind.config.js`, `input.css`) and need Tailwind CSS v3:

    cd tools
    npx tailwindcss@3 -c tailwind.config.js -i input.css -o ../tailwind.css --minify

## Publishing on GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root. The `.nojekyll` file tells GitHub to serve the files as they are.
