# Building a design

Every design in this repository is one folder, `designs/<slug>/`, built from one brief, `briefs/<number>-<slug>.md`. This page is the contract a design must meet. It applies to people and to AI agents alike.

## The hard rule: invented information only

Nothing in this repository or on its website may describe a real person. Every name, employer, city, link, date and story in sample data, screenshots, comments and tests is made up. Do not copy text, names or details from any real résumé or real website. Do not name real brands, products, films, games or shows in a design, and do not imitate a specific existing website.

## What a design is

```
designs/<slug>/
├── index.jsx            default export: a React component taking { resume, settings }
├── *.module.css         all of its styles, as CSS modules
├── design.json          its name, its brief, and its default settings
├── README.md            what it shows, its settings, and anything not done yet
├── preview.webp         desktop picture, 1280x960, also the gallery card   (npm run shot <slug>)
├── tablet.webp          tablet picture, 820x1180                           (npm run shot <slug>)
├── phone.webp           phone picture, 390x844                             (npm run shot <slug>)
└── anything else it needs: components, helpers, drawings, images
```

There is nothing to register. `designs/index.js` is written from the folders by `scripts/list-designs.mjs` before every dev and build command, with three shorter lists beside it: `built.js` for the gallery's own pages, `load.js` for the zip a visitor downloads, and `site.js` for a person's own site. Import `designs/index.js` only in a page that draws any design by name: a page that imports it is built with every design's code and fonts within reach.

`design.json`:

```json
{
  "slug": "console",
  "name": "Console",
  "brief": "briefs/001-console.md",
  "summary": "A dark terminal the visitor types into.",
  "license": "MIT",
  "settings": { "theme": "dark" }
}
```

`slug` and `name` must match the brief. `summary` is the first sentence of the brief's line in `briefs/_registry.tsv`.

## The brief is the specification

Build what the brief describes: its direction, palette, typefaces, layout, navigation, signature interaction, motion and storytelling. The front matter values (`layout`, `navigation`, `motion`, `storytelling`) are binding, because no two designs in the catalogue may share them. The "Not this" section names the nearest neighbours; stay clear of them.

Where the brief cannot be met, say so under "Not done yet" in the design's README instead of quietly doing something else. A typeface that `next/font/google` does not offer is the common case: choose the closest open one and note the swap.

## The résumé a design receives

`resume` is already checked and filled in by `lib/resume.mjs`, so every list is a list and every text is a string (empty when missing). Never read `content/resume.json` yourself.

| Part | Fields |
| :--- | :--- |
| `basics` | `name`, `label`, `summary`, `email`, `url`, `image`, `location.city`, `location.region`, `location.countryCode`, `profiles[]` (`network`, `username`, `url`) |
| `work[]` | `name`, `position`, `url`, `startDate`, `endDate`, `summary`, `highlights[]` |
| `projects[]` | `name`, `description`, `highlights[]`, `keywords[]`, `url`, `startDate`, `endDate` |
| `skills[]` | `name`, `keywords[]` |
| `education[]` | `institution`, `studyType`, `area`, `url`, `startDate`, `endDate` |
| `interests[]` | `name`, `keywords[]` |
| `extras` | `why`, `how`, `outside`, `next`, `sideProject.name`, `sideProject.description`, `sideProject.url` |

Lists come newest first. Dates are `2024`, `2024-06` or `2024-06-30`; a job with no `endDate` is current. `lib/format.js` has helpers for periods, places, plain links, slugs and paragraphs.

`extras` holds what a résumé has no place for: why the person does this work, how they work, life outside work, what they want next, and one side project. All of it is optional.

## Rules every design follows

1. **It works at three widths: phone, tablet and desktop.** That is 390px, 820px (a tablet held upright) and 1280px. Each must be a considered layout, not a squeezed or stretched copy of another, and there is no sideways scrolling at 390px or 820px.
2. **It works for anyone.** Only `basics.name` is guaranteed. Every other part may be empty, and a part that is empty disappears cleanly: no blank heading, no empty box, no "undefined". One job or fifteen, no projects, no photo, a very long name, long words, non-Latin text: none of these may break the layout. Build and look at it with all three résumés, at all three widths:
   - `content/resume.json` (the sample)
   - `RESUME=tests/fixtures/minimal.json` (a name and one job)
   - `RESUME=tests/fixtures/many.json` (15 jobs, 10 projects, long and non-Latin text)
3. **It invents nothing about the person.** Every name, date, number and link on the page comes from the résumé. A drawing or scene must be generic, or generated from the résumé's own data. Do not draw something that only makes sense for one particular life.
4. **It keeps to its folder.** Change nothing outside `designs/<slug>/`. No rules for `html` or `body`, nothing added to `src/styles/globals.css` (a plain reset that every design starts from), no new files in `public/`. Import images from your own folder. To colour the page behind the design, set `document.body.style.background` in an effect and restore it on unmount, as `designs/console/index.jsx` does.
5. **It loads its own fonts** with `next/font/google` inside its folder, as a CSS variable on its root element. Open-licensed fonts only.
6. **It uses only the installed libraries:** `react`, `next`, `three`, `gsap`, `ogl`, `lenis`, `motion`. Do not add a dependency. If one is truly needed, stop and report it instead.
7. **It behaves inside a frame.** The gallery shows each design in an iframe. Do not take keyboard focus on load when framed (`window.self !== window.top`), and do not assume the window is the whole screen.
8. **It is usable by everyone.** Real text in the page, semantic headings, every action reachable by keyboard with a visible focus mark, 44px touch targets on phone and tablet. With `prefers-reduced-motion`, nothing animates on its own. The content must be readable if scripts or graphics fail.
9. **It is safe to run in the browser and during the build.** `window` and `document` only inside effects. Clean up listeners, timers, animation frames and WebGL contexts on unmount. Pause work that is off screen.
10. **Its settings are real.** Put a setting in `design.json` only if the code honours it, and document each in the README. Colours and which sections show are the usual ones. Ignore values that are not valid.
11. **Links are safe.** Use the résumé's links as given (they are already checked to be http or https) and `mailto:` for the email.

## Working on it

```bash
npm install
npm run dev                      # the gallery at localhost:3000; your design at /demo/<slug>
npm run build                    # must pass
ONLY=<slug> npm run build        # only your design: quick on a first build (see the note below before using it)
npm run shot <slug> -- --look    # pictures of the built page at all three widths into designs/<slug>/.look/ (not committed)
npm run shot <slug>              # writes preview.webp, tablet.webp and phone.webp
```

`ONLY=<slug>` drops every other design from the build, and with them their downloaded fonts from the build cache in `.next`. The next plain `npm run build` then downloads the fonts of every design again, which is slow and fails when the font service does not answer in time. Use `ONLY` when you have no warm cache yet, or when you will not run the plain build for a while. Once a plain build has passed, it stays fast (well under a minute), so keep using it.

`npm run shot` opens the built page in Chrome at desktop, tablet and phone width, and also reports page errors and sideways scrolling at each. Look at the pictures, for all three widths and all three résumés, before opening a pull request: a design is finished when it looks right, not when it builds.

## Pull requests

One design per pull request, on a branch named `design/<slug>`, touching only `designs/<slug>/`.

The description says what the design is and what a visitor does in it, shows its three pictures in the order desktop, tablet, phone, lists its settings, says which résumés and widths it was looked at with, and lists anything not done. Embed pictures with their address on the main branch, which starts working once the pull request is merged:

```
![Desktop](https://github.com/mahfuzur/portfolio-builder/blob/main/designs/<slug>/preview.webp?raw=true)
![Tablet](https://github.com/mahfuzur/portfolio-builder/blob/main/designs/<slug>/tablet.webp?raw=true)
![Phone](https://github.com/mahfuzur/portfolio-builder/blob/main/designs/<slug>/phone.webp?raw=true)
```

Commits must not carry a personal email address. Use the no-reply address of your GitHub account.
