# Daniel Hurník's portfolio

Personal portfolio site. React + TypeScript + Vite, published through GitHub Pages at
[danielhurnik.github.io](https://danielhurnik.github.io).

A 3D model of an Ostrava ironworks (Three.js) that you explore instead of scrolling.
The blast furnace holds work experience, the train carries projects, the hot-blast
stoves hold skills and the mine headframe has the contact details. Click a landmark, drag
to look around, or use the scroll wheel, arrow keys or bottom links to take the tour.
Day and night themes, full CZ/EN localisation.

**Explore on foot** turns it into a small first-person game: walk the works, ask Daniel
about each job, ride the lift or the ore trolley to the top of the furnace, pet the cat
and find the hidden extras. The score counts all 15 stops and 5 easter eggs.

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | WASD, Shift to run | on-screen stick |
| Look around | move the mouse, or arrow keys | drag |
| Jump | Space | Jump button |
| Use what is in front of you | E or click, 0–4 in the lift | tap the prompt |
| Leave | Escape | Overview button |

Signposts around the works show the way to each section.

Without WebGL the same content works as plain panels, and the scene keeps still when reduced motion is requested.

## Development

```bash
npm install
npm run dev        # dev server
npm run build      # typecheck + production build
npm run lint       # eslint
npm run deploy     # build and publish to the danielhurnik.github.io repository
```

## Content

Almost all copy lives in `src/i18n/translations.ts` (both languages side by side).
Other content sources:

| What | Where |
|---|---|
| Bio, roles, project blurbs, UI strings | `src/i18n/translations.ts` |
| Skill groups | `src/consts/Skills.tsx` |
| Contact details, social + GitHub links | `src/consts/Profile.ts` |
| Project repos, stacks, live links and demos | `src/consts/Projects.ts` |
| Demo window | `src/components/Demo.tsx` |
| 3D models (furnace, stoves, headframe, train) | `src/scene/models.ts` |
| Camera stops, lighting, effects | `src/scene/world.ts` |
| Walking, lift, trolley, prompts | `src/scene/player.ts` |
| The visitor's own hand: pressing, waving, the phone, the CV | `src/scene/hands.ts` |
| Signposts and where they point | `src/scene/signposts.ts` |
| Workers, cat, easter eggs | `src/scene/life.ts` |
| Game controls on screen | `src/components/Play.tsx` |
| Painted backdrop, trees and ground | `scripts/paint-scenery.py` writes `src/scene/scenery/` |
| Tour order and URLs | `src/tour.ts` |
| Theme tokens and component styles | `src/index.css` |

## Project demos

Projects with a demo can be tried inside the site, at `#projects/<number>/demo`. The finished pages are static files in
`public/demos/<name>/` and load only when someone opens them. Each one runs the project's own code and screens, with
made-up data and an in-browser stand-in for its server. Sources and rebuild steps are in `demos/<name>/`.
Blast Radius is shown from its own GitHub page.

## Résumé

`public/resume-en.pdf` and `public/resume-cs.pdf` are generated, not hand-edited. So are the `.html` versions next to
them, which open inside the site at `#cv`:

```bash
npm run cv
```

Edit the content in `scripts/cv-data.mjs`, then re-run. The script renders an HTML
template through Playwright's Chromium and prints it to A4.

The template deliberately uses Liberation Sans / Arial rather than a webfont: Google
serves `latin` and `latin-ext` as separate subsets, and splitting Czech words across
two font faces breaks text extraction for ATS parsers.

Keep `scripts/cv-data.mjs` in sync with `src/i18n/translations.ts` when experience changes.
