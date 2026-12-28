# Computational work pages

Static case pages linked from `#computational` on the home page. No build step: the folders are served as they are by GitHub Pages.

| Path | Page |
| --- | --- |
| `work/index.html` | Work index: the three cases, teaching and tools, the façade study, links to the project galleries, "How I work with AI" |
| `work/metro-r12/` | Pause in Motion (Studio VI): canvas walkthrough, the 14-check bake gate, tests, limits, who did what |
| `work/virtual-game-development-centre/` | Studio IX design project (2017): idea, section, plans, structural concept. Sheet scale bars left out: they do not fit the model size |
| `work/daad-5-1/` | Virtual Game Development Centre (folder name kept from the scheme "DAAD 5-1"): source / rebuild / deviation viewer, fit per view, lean slider |
| `work/htp-thesis-20/` | B.Arch thesis towers: hand model vs definition, the 21 review findings |
| `work/teaching-and-tools/` | Rhino AI course, plug-in versions, MCP comparison |
| `work/west-facade-study/` | Façade study template. **All numbers are SAMPLE values** until the Ladybug study has run (`case-data.js`, `sample: false`) |

Shared files: `assets/case.css`, `assets/case.js` (façade study only), `assets/work.css`, `assets/work.js`.

## Language

English is in the markup; German is in `data-de` attributes. The pages read and write the same `lang` key in localStorage as `index.html`, so the DE/EN choice carries over. With no saved choice, English browsers get EN and everyone else DE, as on the home page.

## Still to fill (shown in orange on the pages)

- `teaching-and-tools`: where the course is published or taught.

## Files

Each case links to downloads in its own `files/` folder. Still missing: `work/htp-thesis-20/files/HTP_THESIS20_parametric.gh` (copy it from `D:\DAAD THESIS\PRESENTATION_20\`). Do not add the Rhino models: the metro model is 142 MB, over GitHub's 100 MB file limit.

## Numbers

- Bake gate values: `gateData` at the bottom of `metro-r12/index.html` (read from the live definition on 10 Dec 2026).
- Views and fit: `viewData` at the bottom of `daad-5-1/index.html`. Confirm the deviation colour key against the v4 review sheet.
- Findings: `findData` at the bottom of `htp-thesis-20/index.html`.
- Canvas walkthrough: each step's `data-y0` / `data-y1` are pixel rows of `metro-r12/img/canvas.webp` (1578 px wide).
