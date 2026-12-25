# Field Guide

A naturalist's pocket guide, cloth-covered and lying open. The left page is a plate: one specimen in pen and watercolour, with numbered lines pointing at its parts. The right page holds the notes. No specimen is a real species. Each is grown by the program from the words it stands for, so the same words always give the same leaf, shell, feather or seed. Full brief: [023-field-guide](../../briefs/023-field-guide.md).

## What a visitor does

- Turns to a section by its thumb tab, and steps through its plates with the numbered dots, the arrows, or the left and right arrow keys.
- Follows a numbered line. Choosing a number on the plate, or its mark in the notes, inks that part of the drawing darker and underlines the note.
- Jumps from a plate to what else was going on in the same years.
- Writes on the ruled page in Sightings and sends it by email. The words stay in that browser until then.

Every plate has its own address (`#habitats-2`), so one can be linked to.

## What it shows

| Tab | Comes from | Left out when |
| :--- | :--- | :--- |
| Introduction, frontispiece | `basics.name`, `label` (or the newest job), `location`, and the first sentence of `summary` in handwriting | never |
| Introduction, how to use this guide | a key to the symbols in use; the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`) and `next` | the key is always there |
| Habitats | `work`: a leaf or a spray for each job | there are no jobs |
| Specimens | `projects`, then `extras.sideProject`: a shell or a seed-head each | both are empty |
| Marks | `skills`: a feather for each keyword (or for the skill itself when it has none), nine to a plate at most, families kept together | there are no skills |
| Origins | `education`: a seed or a seedling each | there is none |
| Sightings | `basics.email`, `url`, `profiles`, and a ruled page for notes | all three are empty |

- **Size is time.** A longer stay grows a larger leaf, and the measured rule under a plate is true to it: it shows how much of the drawing is a month, a year or five years. Without dates there is no rule.
- **Field marks** are the first five `highlights`. The rest follow under "Also noted" on the next page. With no highlights, the lines carry the place and the dates.
- **Long notes** go on over the page. **More than six plates** and the section opens on a checklist that ticks off what has been seen. **More than twelve** and the dots become "Plate 13 of 15". Where dots would be too small to touch, the count takes over sooner: past nine pages on a tablet and five on a phone.
- `basics.image` is not used: the guide holds no photographs.

## Widths

- **Desktop** (from 1000px): the open spread, with the tabs down the fore-edge.
- **Tablet** (820px): one tall leaf, bound at the side. The plate sits above notes in two columns, and the tabs stay on the edge.
- **Phone** (390px): the leaf fills the screen, plate above notes, and the tabs become a coloured row along the bottom.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `habitats`, `specimens`, `marks`, `origins`, `sightings` | Which tabs the book has, and their order. The introduction is always first. |
| `seed` | any text | Grows another set of specimens from the same words. Change it if you do not like your leaf. |
| `colors.page`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The paper, and the pen and type. |
| `colors.moss`, `colors.rust`, `colors.sky`, `colors.ochre` | a hex colour | The four paints: every wash, the tabs, the cloth, the ribbon, the links and the ground the book lies on. |

## Fonts

Crimson Pro for notes and names, Caveat for the pencil, Cabin for tabs and numerals. Noto Serif (Latin, Cyrillic, Greek), Noto Naskh Arabic and the Noto Serif for Bengali, Devanagari, Hebrew, Tamil and Thai take over for scripts Crimson Pro lacks, slanted for names. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Accessibility

The tabs are a tab list for the keyboard. Each plate has a generated description, and field marks are an ordered list tied to the numbers on the plate. With reduced motion the plates are complete from the start. Without scripts all the spreads are stacked with finished drawings. A right-to-left name turns the book round: plate on the right, tabs on the left.

## Choices worth knowing

- A résumé's jobs have no place of their own, so "Where found" gives the employer and the years.
- Notes are divided between pages by an estimate of how long the text runs. If it is short, the page grows and the window scrolls. Nothing is cut.
- A stay that has not ended is measured to today by the visitor's browser.

## Not done yet

- Chinese, Japanese and Korean use the serif face on the visitor's own device. Their web fonts would add hundreds of files to every build.
- The words the book adds itself, such as "Where found", are in English whatever language the résumé is in.
