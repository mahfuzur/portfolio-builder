# Darkroom

A photographic darkroom under a red safelight. One print is already coming up in the developer: the person's name, burned out of a night sky. When it has been lifted to the line, everything else hanging there is blank paper, and the visitor brings it out sheet by sheet. Full brief: [122-darkroom](../../briefs/122-darkroom.md).

## What a visitor does

- **Presses a blank sheet.** It drifts down into the developer.
- **Holds it under.** The hand of the timer sweeps and the picture gathers on the paper: the shadows first, then the middle greys, then the light parts and the words. A full print takes two and a half seconds. A ring runs out from the finger.
- **Lets go early** and it stays pale. From one second on (the mark on the dial) its words can be read. Hold it again for the rest, or take it out as it is.
- **Watches it go** through the stop and the fix and back to its pegs.
- **Presses a finished print** to have it at reading size, and turns it over for the longer text.
- **Presses a bottle, the framed print or the folder** to read its label up close.
- **Switches on the white light** (or presses `L`), and every print is black on near-white.

Nobody has to hold anything. A click, a tap, Enter or Space on the sheet in the tray develops it at the same pace, and "Develop all" brings everything out at once. Pressing that switch again gives blank paper back. In a print, the left and right arrow keys go to the next one and Escape hangs it up.

## What it shows

| Thing | Comes from | Left out when |
| :--- | :--- | :--- |
| The name print | `basics.name`, with the first sentence of `basics.summary` in pencil (or `label`, or the place). On its back: the whole `summary`, `extras.why`, `how`, `outside` (or `interests`) and `next` | never |
| Tall sheets | `work`: the position as title, the employer and years in pencil, the start of `summary` on the face when it is 40 words or fewer. On the back: all of `summary`, `highlights`, the link | there are no jobs |
| Postcards, pegged between them | `projects`, then `extras.sideProject`, in the same way, with the keywords on the back | both are empty |
| Bottles | `skills`, one for each group. With more than six they are smaller and carry only the name until pressed | there are no skills |
| The framed print | `education`: the newest, and all of them when pressed | it is empty |
| The label on the box of paper | `basics.email`, `url`, `profiles`. With more than five, four and a button for the rest | all are empty |
| The folder | the jobs and projects that do not fit | everything fits |

A cord takes eight sheets and there are two cords. A print with nothing more to say has no back to turn to. With one job, two sheets hang on a short cord in the middle.

**The pictures** are drawings made in code from the words of each entry, with grain, and they say nothing about the person. There are ten scenes for jobs and eight for projects, and no two in a row are alike. One number in each comes from the résumé: a longer job gives more poles along the road, more lit windows, more arches in the bridge, and the night sky behind the name has a ring of star trails for every year since the first date. In the tools, leaves and hardware pictures the things were laid on the paper itself, with no camera, and left their white shadows.

`basics.image`, when there is one, becomes the picture on the name print, in greyscale. If it does not load, the night sky is used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which things are in the room. Without `about` the name print stays, with the label and place only. |
| `opening` | `true` or `false` | Whether the name print develops by itself when the page opens, or already hangs on the line. |
| `hold` | seconds, from 1 to 6 | How long a full print takes. The dial is drawn to match. |
| `light` | `"red"` or `"white"` | The light the page opens in. |
| `pictures` | the name of a job's employer or a project, and a picture: `{ "Fernbank Studio": "pier" }` | Chooses a picture. Jobs: `skyline`, `road`, `pier`, `stairs`, `ridges`, `arches`, `tree`, `bridge`, `pane`, `roofs`. Projects: `tools`, `stones`, `leaves`, `solids`, `dunes`, `hardware`, `table`, `folds`. |
| `colors.room`, `safelight`, `liquid` | a colour as `#rrggbb` | The dark, the lamp and what is in the trays. |
| `colors.paper` | a colour as `#rrggbb` | Paper in white light. The safelight tints it. One the ink does not stand 7 to 1 on under the safelight is ignored. |

Values that are not valid are ignored.

Fonts: Fjalla One (titles), Covered By Your Grace (pencil), Petrona (backs and labels), with Oswald for Cyrillic titles and Amiri and Frank Ruhl Libre for Arabic and Hebrew, which are only fetched when needed. All under the SIL Open Font License. Chinese, Japanese and Korean use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the room fits one screen. The line, then the frame, the bottles, the lamp and the switches on the wall, then the bench with the timer, three trays in a row and the box. A low window scrolls instead.
- **Tablet (820px):** the developer is a tall tray two thirds of the screen wide, the stop and the fix are stacked beside it, and the timer, note, switches and box stand in front.
- **Phone (390px):** the line is a strip of 72px sheets that slides sideways, with the name print larger and first. One tray fills the middle, so prints go straight from it to the line. Bottles, frame, box and folder are on the shelves under the bench.

For a right-to-left name the line fills from the right and the trays run from right to left.

With reduced motion every print is developed from the start, the liquid is still, and changes happen at once. Without scripts all prints hang developed in white light, and the words of each are written out below the room. Screen readers find those same texts from the start, with nothing developed.

## How it is built

`Print.jsx` is the one sheet of paper used on the line, in the trays and in between. One registered CSS number, `--dk-d`, says how far it is developed, and `darkroom.module.css` turns that into tones by bringing the brightness down from far too bright, which is the order real paper answers in. `pictures.js` draws the pictures, `model.js` turns the résumé into things in the room, and `Reading.jsx` is the close view. The room is drawn in ordinary light with one layer over it that multiplies it by red. The switch fades that layer out.

## Not done yet

- The brief has a print pass through the other trays at every width. On a phone there is one tray and it goes straight up.
- The brief hangs the name print at "the end of the line". It hangs at the starting end, so that it is read first and is on screen on a phone.
- The words on the tags and switches, and the headings on the back of the name print, are in English whatever language the résumé is in.
- `colors` change the dark, the lamp's glass and the liquid. The tint of paper, the trays and the wood under the safelight stay red, so a safelight of a very different colour looks mixed.
- Covered By Your Grace has only basic Latin letters. Others in a pencil note come from a fallback face.
