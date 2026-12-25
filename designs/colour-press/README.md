# Colour Press

A poster from a stencil duplicator, printed one ink at a time in blue, red and green on cream paper, and never quite in register. Each ink is a plate with its own share of the résumé, and three swatches in the margin lay and lift them. The picture is cut up the same way: only with all three inks down do the red screens, the green stem and the blue lines make a flower in a pot. Full brief: [164-colour-press](../../briefs/164-colour-press.md).

## What a visitor does

- **Watches it print.** The paper is blank, then green, red and blue go down in turn, each in one pass under the drum. The name lands last.
- **Presses a swatch** to lift that ink (at once) or lay it again (one pass from top to bottom). An ink never lands twice in the same place.
- **Presses a swatch twice quickly** to print it alone. The other inks go, the plate moves into true register and its words grow a size. Lifting the other two one by one ends in the same place, so nobody has to be quick.
- **Presses All** to lay every ink. With all of them down already, the sheet goes through the press again and comes out slightly different.

The swatches are ordinary toggle buttons: Tab, then Space or Enter. A link on a lifted plate can still be reached with Tab, and its ink is then laid so that it can be seen.

## What it shows

| Plate | On it | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| Blue | The name, the line above it and the opening sentence | `basics.name`, `label`, `location`, the first sentence of `summary` (without one: the label, or the newest job) | only the name is always there |
| Blue | The short paragraph | the rest of `summary`, `extras.why` | both are empty |
| Red | Experience | `work`. The first ten in full, earlier ones as single lines, which open if there is more to say | there are no jobs |
| Red | Education, closing the same column | `education` | it is empty |
| Green | Projects, numbered | `projects`, then `extras.sideProject` marked "On the side" | both are empty |
| Green | Skills, set large and tight at the foot of the column | `skills` | there are none |
| Blue | How I work, Outside work, What next | `extras.how`, `extras.outside` (or `interests`), `extras.next` | all are empty |
| Blue | Contact | `basics.email`, `url`, `profiles` | all are empty |

A plate with nothing on it is not made, and its swatch goes with it: a résumé without projects or skills is a two-colour print, and the other inks take over the plate's part of the picture. With one ink left there are no swatches. `basics.image` is not used.

The plant is the same for everybody. It is as tall as the résumé is long, and its leaves and fruit are put where the words leave most room.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts are printed. The order is fixed. Without `about` the name and opening sentence stay and the paragraph goes. |
| `opening` | `"all"`, `"blue"`, `"red"` or `"green"` | Which inks are down when the page opens. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `rtl` mirrors the sheet, columns and picture. `auto` does so when the name is in a right-to-left script. |
| `colors.paper`, `colors.bench` | a hex colour, `#rgb` or `#rrggbb` | The paper, and what it lies on (desktop only). |
| `colors.blue`, `colors.red`, `colors.green` | a hex colour | The three inks. Keep them dark: the small print is set in them. |
| `names.blue`, `names.red`, `names.green` | a word | What the swatches are called, if the inks are changed. |

Fonts: Bricolage Grotesque for the name, headings and skills, DM Mono for everything small, Noto Sans for Cyrillic, Greek, Arabic, Hebrew, Devanagari and Bengali. All are under the SIL Open Font License, loaded at build time and served from your own site. Other scripts, such as Chinese, use the visitor's own font.

## Widths

- **Desktop** (from 1000px): the untrimmed sheet on a bench, crop marks at the corners, swatches in its margin. Red column left, green right, the stem between them.
- **Tablet** (820px): the same two columns on a sheet that fills the screen, with the swatches and what they hold in a bar at the bottom.
- **Phone** (390px): one column, the stem up its edge and the leaves in the gaps between the parts. A plate printed alone closes up, so there are no blank screens to scroll past.

## Keeping it readable

Only the name is ever printed over another ink's picture, and only when it is at least 64px high. Everywhere else the plates leave clear paper where words will be, as a printer's knockout does, dot by dot. The blue ink is 8.1:1 on the paper, red and green 4.5:1.

## Fallbacks

- **Reduced motion:** no drum. Inks appear and disappear at once.
- **Scripts off:** all three inks are laid, with every word and link, but without the plant and the swatches.
- **Screen readers:** all parts are always there, in the résumé's order, whichever inks are showing.

## Files

`model.js` splits the résumé over the plates and sets the name, `picture.js` draws the plant as separations, `index.jsx` runs the press. `grain.png` is the speckle in solid ink.

## Not done yet

- The brief asks for about three screens on a phone. The sample résumé, printed in full, takes about five and a half.
- The brief's overprint colour is used for the controls. Where inks really cross they are multiplied, which comes out darker than that colour.
- The half-degree turn is kept for short sheets. On a long one it is less, because half a degree would carry the corners far more than five pixels away.
