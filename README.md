# Portfolio Builder

An open-source catalogue of portfolio website designs. Pick one, fill it with your résumé, and host it yourself for free.

- **One résumé file.** Every design reads the same `content/resume.json`, so you type your details once and can switch designs without retyping.
- **Your own site.** The build is plain static files. Put them on any free host. Nothing is stored for you and there are no accounts.
- **200 designs.** Each brief in [`briefs/`](briefs/README.md) describes one distinct site, and each is built in [`designs/`](designs/). The gallery shows every design with its brief and a live demo.

Status: all 200 designs are built. They have been checked in one browser (Chrome) at phone, tablet and desktop width, and are still being reviewed one by one.

![The gallery: 200 designs with search and filters](docs/screenshots/gallery-light.webp)

## Try it on your computer

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. That is the gallery: all 200 designs, with search and filters. Each design has its own page with its brief and a live demo. The sample person in the demos, Linnea Okafor, is invented, and so is everything about her.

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
| `extras` | `why`, `how`, `outside`, `next`, `sideProject` (`name`, `description`, `url`) |

`extras` is this project's own addition, for what a résumé has no place for: why you do this work, how you work, life outside it, what you want next, and one side project. All of it is optional, and a design shows a scene for one only when you fill it in.

Dates are written `2024`, `2024-06` or `2024-06-30`. Leave out `endDate` for a job you still have. Links must start with `http://` or `https://`.

To build from another file without touching the sample: `RESUME=path/to/file.json DESIGN=console npm run build:site`.

## Change how a design looks

Each design has a `design.json` in its folder with the settings it supports, and a README that explains them. For Console that is the opening theme, which commands exist and in what order, and two colours per theme. Past those settings the code is yours to change.

## How the repo is laid out

```
briefs/                the 200 design briefs, their registry and a checker
content/resume.json    the one file you edit (ships with an invented person)
designs/<slug>/        one folder per built design: index.jsx, styles, design.json, README, and pictures at desktop, tablet and phone width
designs/index.js       the lists of built designs, written from the folders (not in git): index.js for the demo pages,
                       built.js for the gallery's own pages, site.js for a person's own site
scripts/               the résumé check, the design list, the picture tool, the build profile, the tests with other résumés, and the two browser measurements
lib/                   reading and checking the résumé and the briefs, small text helpers, the build's page timer
src/gallery/           the gallery's own components and styles
src/pages/             page files; each ends in .gallery.js, .site.js or .page.js (see below)
tests/fixtures/        résumés used to test designs: almost empty, very full, right to left, and broken
tests/e2e/             browser tests of the built site, and the list of known failures
```

One source tree makes two different sites:

| Command | What it builds | Page files it uses |
| :--- | :--- | :--- |
| `npm run build` | The gallery: `/`, `/designs/<slug>` for all 200, `/demo/<slug>` for built designs | `*.gallery.js` and `*.page.js` |
| `npm run build:site` | One person's site: the chosen design at `/` | `*.site.js` and `*.page.js` |

## Build a design

A design is one folder, `designs/<slug>/`, built from one brief in `briefs/`. There is nothing to register: the list of designs is made from the folders.

[CONTRIBUTING.md](CONTRIBUTING.md) is the full contract: what the folder holds, what the résumé looks like, the rules every design follows, and how to take its pictures.

## Checks

```bash
npm run check:resume    # is content/resume.json valid?
npm run check:briefs    # do all 200 briefs still follow the template?
npm run build           # does the gallery build to static files?
npm run build:site      # does a person's own site build?
npm run shot <slug>     # take a built design's pictures
npm run profile         # which designs are slow to build, and with which résumé?
npm test                # browser tests of the built site, in Chromium and WebKit
npm run test:firefox    # the same tests in Firefox (reported, not yet required)
npm run test:resumes    # the demo tests again, with the site built from other résumés
npm run lighthouse      # Lighthouse scores for the gallery and every demo, as a phone loads them
npm run cost            # how hard each design works the browser, beside what its brief says
```

`npm run profile` builds the gallery once for each résumé in `tests/fixtures/`, times every page inside the build, and writes the tables to `profile/build-times.md`. It takes a few minutes. Run it alone, because other heavy work on the computer makes every number larger.

`npm test` needs `npm run build` first and the browsers that [Playwright](https://playwright.dev) downloads with `npx playwright install`. It opens every design's demo at phone, tablet and desktop width and fails if a page has a script error, a file that does not load, almost no text, or sideways scrolling on a phone or tablet. It also walks through the gallery: search, families, a design page, the theme and the card size. It takes about fifteen minutes. `ONLY=console,blackboard npm test` tests only those designs' demos.

`npm run lighthouse` and `npm run cost` also need `npm run build` first, and use the Chrome already on the computer. They measure one page at a time and write their tables to `profile/lighthouse.md` and `profile/browser-cost.md`. `npm run lighthouse` also writes `profile/lighthouse-elements.md`: for each check that fails, the elements it points at in each design, and for each page whose layout shifts, what moved. Both record a baseline: nothing passes or fails. `npm run lighthouse` takes about fifteen minutes for all 200 demos and `npm run cost` about thirty. Give either some design names to measure only those.

A failure that is known and not yet fixed is written down in `tests/e2e/known-failures.json` with what is wrong. Such a test is expected to fail, and the run complains when it starts passing, so the entry is taken out once the design is fixed.

## Licence

MIT. See [LICENSE](LICENSE).
