# Portfolio — Daniel Hurník

Personal portfolio site. React + TypeScript + Vite, deployed to GitHub Pages at
[danielhurnik.github.io/portfolio-hurnik](https://danielhurnik.github.io/portfolio-hurnik).

Horizontal bento layout: five columns (About, Experience, Skills, Projects, Contact)
that scroll sideways, with three themes and full CZ/EN localisation.

## Development

```bash
npm install
npm run dev        # dev server
npm run build      # typecheck + production build
npm run lint       # eslint
npm run deploy     # build and publish to gh-pages
```

## Content

Almost all copy lives in `src/i18n/translations.ts` (both languages side by side).
Other content sources:

| What | Where |
|---|---|
| Bio, roles, project blurbs, UI strings | `src/i18n/translations.ts` |
| Skill groups | `src/consts/Skills.tsx` |
| Contact details, social + GitHub links | `src/consts/Profile.ts` |
| Project repos, stacks and live links | `src/components/sections/Projects.tsx` |
| Theme tokens and component styles | `src/index.css` |

## Résumé PDFs

`public/resume-en.pdf` and `public/resume-cs.pdf` are generated, not hand-edited:

```bash
npm run cv
```

Edit the content in `scripts/cv-data.mjs`, then re-run. The script renders an HTML
template through Playwright's Chromium and prints it to A4. Set `CV_DEBUG_HTML=<dir>`
to also dump the intermediate HTML for inspection.

The template deliberately uses Liberation Sans / Arial rather than a webfont: Google
serves `latin` and `latin-ext` as separate subsets, and splitting Czech words across
two font faces breaks text extraction for ATS parsers.

Keep `scripts/cv-data.mjs` in sync with `src/i18n/translations.ts` when experience changes.

## Environment

The contact form posts through EmailJS and needs a `.env`:

```
VITE_SERVICE_ID=
VITE_TEMPLATE_ID=
VITE_PUBLIC_KEY=
```
