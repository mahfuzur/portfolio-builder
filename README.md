# Portfolio Builder

An open-source catalogue of portfolio website designs. Pick one, fill it with your résumé, and host it yourself for free.

- **One résumé file.** Every design reads the same `content/resume.json`, so you type your details once and can switch designs without retyping.
- **Your own site.** The build is plain static files. Put them on any free host. Nothing is stored for you and there are no accounts.
- **200 designs.** Each brief in [`briefs/`](briefs/README.md) describes one distinct site. They are being built one at a time; the gallery shows every brief, and a live demo for each one that is built.

Status: early. One design is built so far, [Console](designs/console/README.md).

![The gallery: 200 designs with search and filters](docs/screenshots/gallery-light.webp)

## Try it on your computer

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. That is the gallery: all 200 designs, with search and filters. Each design has its own page with its brief, and a live demo if it is built. The sample person in the demos, Linnea Okafor, is invented, and so is everything about her.

## Use your own details

1. Edit `content/resume.json`. Only `basics.name` is required; leave out anything you do not have.
2. Run `npm run check:resume`. It tells you in plain words what to fix.
3. Run `DESIGN=console npm run build:site`, with the name of the design you chose. Your site is in the `out/` folder: one design at `/`, nothing else. `npm run dev:site` shows it while you edit.

The file follows [JSON Resume](https://jsonresume.org/schema), so a résumé exported in that format needs few or no changes. `npm run check:resume` lists anything it does not accept. These are the parts the designs read:

| Part | Fields |
| :--- | :--- |
| `basics` | `name`, `label`, `summary`, `email`, `url`, `location.city`, `location.region`, `profiles[]` (`network`, `url`) |
| `work[]` | `name`, `position`, `startDate`, `endDate`, `summary`, `highlights[]` |
| `projects[]` | `name`, `description`, `highlights[]`, `keywords[]`, `url`, `startDate`, `endDate` |
| `skills[]` | `name`, `keywords[]` |
| `education[]` | `institution`, `studyType`, `area`, `startDate`, `endDate` |
| `interests[]` | `name` |

Dates are written `2024`, `2024-06` or `2024-06-30`. Leave out `endDate` for a job you still have. Links must start with `http://` or `https://`.

To build from another file without touching the sample: `RESUME=path/to/file.json DESIGN=console npm run build:site`.

## Change how a design looks

Each design has a `design.json` in its folder with the settings it supports, and a README that explains them. For Console that is the opening theme, which commands exist and in what order, and two colours per theme. Past those settings the code is yours to change.

## How the repo is laid out

```
briefs/                the 200 design briefs, their registry and a checker
content/resume.json    the one file you edit (ships with an invented person)
designs/<slug>/        one folder per built design: index.jsx, styles, design.json, preview, README
designs/index.js       the list of built designs
lib/                   reading and checking the résumé and the briefs, small text helpers
src/gallery/           the gallery's own components and styles
src/pages/             page files; each ends in .gallery.js, .site.js or .page.js (see below)
tests/fixtures/        résumés used to test designs: almost empty, very full, and broken
```

One source tree makes two different sites:

| Command | What it builds | Page files it uses |
| :--- | :--- | :--- |
| `npm run build` | The gallery: `/`, `/designs/<slug>` for all 200, `/demo/<slug>` for built designs | `*.gallery.js` and `*.page.js` |
| `npm run build:site` | One person's site: the chosen design at `/` | `*.site.js` and `*.page.js` |

## Build a design

1. Pick a brief in `briefs/` that has no folder in `designs/` yet.
2. Create `designs/<slug>/` with:
   - `index.jsx`, which exports one React component taking `resume` and `settings`;
   - `design.json`, holding the design's name, its brief and its default `settings`;
   - its own styles as a CSS module, and a short README.
3. Add one line to `designs/index.js`.

Rules every design follows:

- **It works for anyone.** Build it with `RESUME=tests/fixtures/minimal.json` as well. A part of the résumé that is empty must disappear cleanly, never show a blank heading.
- **It keeps to its folder.** No rules for `html` or `body`, and nothing added to `src/styles/globals.css`, which is only a reset.
- **It invents nothing about the person.** Every name, date and link on the page comes from the résumé.
- **Sample data is invented.** No real person's details anywhere in this repository.
- **Fonts and assets are openly licensed**, and drawn or loaded by the design itself.

## Checks

```bash
npm run check:resume    # is content/resume.json valid?
npm run check:briefs    # do all 200 briefs still follow the template?
npm run build           # does the gallery build to static files?
npm run build:site      # does a person's own site build?
```

## Licence

MIT. See [LICENSE](LICENSE).
