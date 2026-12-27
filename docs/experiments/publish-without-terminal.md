<!-- EXPERIMENT (needs the owner): not part of the product yet -->
# Publishing without a terminal: does packing in the browser work?

The idea on trial: a visitor to the gallery picks a design, the gallery draws it with their résumé **inside their own browser**, and hands them a zip to drop on a host's upload page. No build, no account with us, and the résumé stays in the browser.

**Answer: yes, it works, with one real exception.** For 194 of 200 designs the packer reproduced the HTML of a real Next build to the letter. Five more differ only in the fine detail of drawn lines. One, `contour-map`, loses its map for visitors without JavaScript.

**One thing is missing in the gallery today:** the part of React that draws HTML (`react-dom/server`, about 52 KB gzipped before minifying). The gallery would have to serve it, loaded only when someone asks for a zip.

## Try it

```bash
ONLY=voxel-world npm run build
node scripts/experiments/pack-site.mjs --design voxel-world --resume tests/fixtures/many.json --out my-site.zip
```

The script opens the demo page in Chrome and runs `pack-in-browser.mjs` there, the way the gallery would for a visitor. Give `--out` a new folder instead of a `.zip` to look at the files.

## 1. Can a complete site be made from files the gallery already serves?

Yes, apart from the one file above. All 200 designs were packed from an existing full gallery build with `tests/fixtures/many.json`, served at `/` and opened in Chrome. All 200 opened with no error and no missing file, and React kept the HTML as it was.

- **Code that loads late** (`voxel-world`, `island-realm`, `turning-object`, `synthwave-horizon`): found and packed.
- **Designs that use the router** (`lab-notebook`, `plain-text`, `search-results`, `raw-brutalist`, `nineties-homepage`) and all 28 that use `useId`: work.
- **A résumé with mistakes** is refused with the checker's own messages.

## 2. Is it the same as `npm run build:site`?

23 designs were compared with a real `build:site` of the same résumé: the HTML, the page with scripts off, pictures at 1280 by 960 with and without motion, odd addresses (`/?from=test`, `/#nothing-here`), scrolling to the end, a link within the page and Back. "Same" for a picture means no more change than between two pictures of the real build.

| Design | Result | Files | Zip | Note |
| :--- | :--- | ---: | ---: | :--- |
| `lab-notebook` | works, same HTML | 53 | 1.41 MB | router |
| `plain-text` | works, same HTML | 48 | 1.60 MB | router |
| `search-results` | works, same HTML | 36 | 0.54 MB | router |
| `raw-brutalist` | works, same HTML | 20 | 0.23 MB | router; it prints its own download size, so that number differs |
| `nineties-homepage` | works, same HTML | 58 | 0.80 MB | router |
| `slide-deck` | works, same HTML | 48 | 1.38 MB | `useId` |
| `data-viz` | works, same HTML | 51 | 1.65 MB | `useId` |
| `voxel-world` | works, same HTML | 30 | 0.50 MB | 3D, loads late |
| `synthwave-horizon` | works, same HTML | 55 | 1.63 MB | 3D, loads late |
| `island-realm` | works, same HTML | 92 | 3.47 MB | 3D, loads late |
| `turning-object` | works, same HTML | 26 | 0.48 MB | 3D, loads late |
| `lantern-house` | works, same HTML | 60 | 0.95 MB | WebGL |
| `kintsugi` | works, same HTML | 642 | 14.48 MB | most files |
| `origami` | works, same HTML | 536 | 15.76 MB | largest |
| `spreadsheet` | works, same HTML | 38 | 0.53 MB | writes its date into the page |
| `garden-beds` | works, same HTML | 32 | 0.50 MB | writes its date into the page |
| `dense-spec-sheet` | works, same HTML | 49 | 1.03 MB | reads the address |
| `assembly-manual` | differs, not visibly | 55 | 1.40 MB | last digits of drawn lines |
| `film-noir` | differs, not visibly | 38 | 0.77 MB | last digits of drawn lines |
| `music-box` | differs, not visibly | 34 | 0.54 MB | last digits of drawn lines |
| `woodblock-views` | differs, not visibly | 172 | 4.08 MB | last digits of drawn lines |
| `weather-map` | differs slightly | 27 | 0.39 MB | asks "am I in a browser?" and draws finer lines there: 0.2% of the picture with scripts off, nothing with them on |
| `contour-map` | **broken without JavaScript** | 46 | 0.94 MB | see below |

- **`contour-map`** draws its still map only when it is not in a browser (`designs/contour-map/index.jsx`, line 49). The packed page has all its text, but with scripts off the map is blank. With scripts on it draws the live map as usual. The fix is in the design, not in the packer.
- **Last digits:** Node and the browser round some sines and powers differently, by far less than a pixel.

The same 23 designs were also packed for three more people (right-to-left, almost empty, very long) and compared with a build's HTML. The same six differed, and no others (`assembly-manual` matched for the almost empty one).

## 3. Finished HTML, or drawn when the page loads?

Both work. **(a) is better and costs the person nothing extra.**

| | (a) Finished HTML | (b) Drawn from `resume.json` |
| :--- | :--- | :--- |
| Command | the default | `--form json` |
| Tried on | all 200 | 12 designs, no errors, same text once loaded |
| Without JavaScript | everything (except the `contour-map` map) | **an empty page**: breaks rule 8 in `CONTRIBUTING.md` |
| Search engines and link previews | the full text | only the title and description, unless they run scripts |
| To update | make a new zip | edit `resume.json`, upload again |
| Extra for the gallery | `react-dom/server` | none |

A third way, letting the browser draw the page and reading it back, needs no extra file but failed: it gave the build's HTML for 0 of 12 designs, because designs change the page once they start.

## 4. How big is the zip, and what is in it?

Over all 200 designs: **median 1.02 MB and 46 files**. Only five are over 5 MB: `stained-glass`, `handscroll`, `bonsai-growth`, `kintsugi` and `origami` (15.76 MB, the largest). `kintsugi` has the most files, 642. Packing took about 0.1 seconds, 1.3 at most, on this computer with the files served locally.

- `index.html`, `404.html`, `favicon.svg`
- `_next/static/chunks/`: the scripts and styles of the page and of this design, with the late ones
- `_next/static/media/`: this design's fonts and pictures. Fonts are over half of all the bytes
- `_next/static/<build id>/`: three small lists that Next reads

The scripts also carry a list of all 200 designs' names and settings (121 KB, 35 KB gzipped), which a real `build:site` does not have.

## Does the résumé stay in the browser?

In this trial, yes. The script records every request the page makes while packing, and stops if one is not a plain GET to the local server or carries the person's name or email. None did.

The published page holds every field the checker keeps, also those a design does not show, as with `build:site`. Fields it does not know, such as a phone number, are dropped, so the zip must be made from the checked résumé and never from the raw file.

## What is left to make it real

1. **Replace the way the packer finds React** (`STUB` in `pack-in-browser.mjs`). It reaches into Turbopack's chunk format, which any Next release may change. In a gallery file these are ordinary imports.
2. **Serve `react-dom/server`** (`STUB` in `pack-site.mjs`), loaded on request.
3. **The button and its instructions**, on the try-on, with the host's drop page: open it, drop the zip, sign up to keep the site.
4. **Share the title and description rule** with `src/DesignPage.jsx`; it is copied here.
5. **Fix `contour-map`**, or leave the button off that design.
6. **Leave the page's name alone, probably.** The packer renames `/demo/[slug]` to `/` inside one script. Packs without the renaming (`--keep-address`) passed the same checks on the eight designs tried, and are simpler.
7. **Add `_headers`** (long caching), which hosts do not let a page fetch; the packer must write it.
8. **A test in the usual run**, so that a Next upgrade cannot break it unseen: `sweep.mjs` on a few designs.

## Not checked

- **All 200 again on the last version.** The full run was made before one small change to the packer (the sample person's page is now taken out while the new one is drawn). The repeat was stopped part-way, with the same results so far. The comparisons of the 23 designs with the other three people's résumés used the last version.
- **No real host.** Nothing was uploaded. The zip was opened with `unzip` and served from this computer at `/`.
- **Firefox:** it did not start on this computer. Safari's engine was tried on 12 designs: all 12 packed to the same HTML and opened cleanly.
- **Phone and tablet widths**, and packing on a phone.
- **A site in a sub-folder**, such as a GitHub project page: the addresses start at `/`, as in `build:site`.
- **The try-on.** The packer takes the résumé from the script here, not from the try-on's storage.

## For the owner to decide

1. Build this for the gallery, in form (a)?
2. May the gallery serve `react-dom/server` to people who ask for a zip?
3. Which host does the button name first?
4. Should the zip hold the person's `resume.json`, so that they can make a new one later? It would be public on their site.
