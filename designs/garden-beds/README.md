# Garden Beds

The plan of a kitchen garden, seen from straight above and drawn in coloured pencil on squared paper: a clipped hedge, timber-edged beds, gravel paths, a greenhouse and a shed. In early spring the beds are bare soil with wooden markers. Hold the watering can over one and its plants come up, and the words open beside them. Full brief: [140-garden-beds](../../briefs/140-garden-beds.md).

## What it shows

| Part of the plan | Comes from | Planted with | Left out when |
| :--- | :--- | :--- | :--- |
| The gate: a painted sign, and a pinned note | `basics.name`, `label`, `location` and the first sentence of `summary` (if it is 120 characters or fewer) on the sign; the rest of `summary`, `extras.why` and `extras.how` on the note | two pots, always in flower | the sign never; the note when it has nothing to say |
| Experience, the vegetable bed | `work`: a row for each job | one plant for each year of the job, a different vegetable in each row | there are no jobs |
| Projects, the fruit bed | `projects`: a bush for each | fruit in clusters of three, one cluster for each of its `highlights` (one when it lists none, five at most) | there are no projects |
| Skills, the herb bed | `skills`: a clump for each keyword, in groups | five herbs, one to a group | there are no skills |
| Education, the greenhouse | `education`: a seed tray for each | one seedling for each year | it is empty |
| And more, a border of marigolds | `extras.outside` (or the names in `interests`), `extras.next`, `extras.sideProject` | marigolds | all are empty |
| Contact, the shed | `basics.email`, `url`, `profiles`, chalked on its door | nothing | there are no links: the shed stands there with nothing on it, unless other beds are absent too, when it moves up beside the sign |

Years are counted from the dates. A job or a course whose dates do not say how long it lasted is sown as a loose drill of salad leaves instead of a number of plants, so nothing on the plan claims a length the résumé does not give.

A bed takes eight rows, so fifteen jobs make a north and a south bed. A herb bed takes thirty clumps. With three rows or fewer in all, the plot is a small one in the middle of the sheet. When a career has very long jobs, every row is planted closer, all by the same amount, so that rows still compare.

## What a visitor does

- **Holds the can over a bed.** The row under it comes up first, plant by plant from the marker end: seed leaves, a rosette that widens in outline and then takes its colour, flowers, green fruit, red fruit. When the last plant is ripe the row's words open, and the rows beside it follow. Letting go stops everything where it is. The word at the top of each bed says how far on it is, from early spring to harvest.
- **Clicks a marker** to bring up that row at once, **grow** to bring up a bed, or **Grow it all**. "Back to spring" clears the garden again.
- **On a touch screen,** holds a finger on a bed. Swiping still scrolls.
- **From the keyboard,** holds Space on a bed's grow button to water it, or presses Enter to grow it in one go. Reaching a link inside a row that has not opened yet opens the row.

All the words are in the page from the start, so a screen reader never waits for anything to grow. Room for them is kept in the soil, so nothing moves when they open; only on a phone, where that would make a long bare page, does a bed lengthen as its rows open.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `season` | `"spring"` or `"harvest"` | Bare beds to water, or a garden that opens fully grown with every row open. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `more`, `contact` | Which parts of the plan there are. The arrangement follows from what is there, not from the order here. |
| `colors.paper`, `soil`, `leaf`, `deep`, `tomato`, `marigold` | a hex colour | The six pencils. Every other shade is mixed from them. `deep` is also the colour of the words and `paper` of the lettering on soil. |

Values that are not valid are ignored. So is a pair of colours whose words would fall under 4.5 to 1.

Fonts, all under the SIL Open Font License and served from your own site: Gochi Hand for markers, the sign and the door, and Bitter for the words that open. Gochi Hand has only Latin letters, so Patrick Hand writes the accented letters it lacks and Neucha writes Cyrillic. Other scripts use the visitor's own fonts.

## Widths

- **Desktop (1280px and up):** the gate along the top, experience and projects under it, the border at the foot, and a right-hand column with the greenhouse in one corner and the shed in the other. Sizes follow the window, so what fits a 1440x900 window fits a larger one.
- **Tablet (820px):** the gate and the vegetable bed go right across, with larger plants. Below them fruit and marigolds stand on one side, and herbs, greenhouse and shed on the other.
- **Phone (390px):** one column of beds. In a row the marker, the plants and the words come one under another. The greenhouse and the shed stand two abreast.

For names in a right-to-left script the plot is mirrored: the gate is at the top right and rows read from the right. With reduced motion the garden is shown at harvest with every row open, and the can is put away. Without scripts it is the same, and the instructions are gone.

## How it is built

`model.js` turns the résumé into beds and rows. `plants.jsx` draws nineteen crops, each once; a plant on the page points at those drawings and carries one number, `--p`, from which the stylesheet works out every stage. `watering.js` is the can: it finds what it is over, moves that number and draws the water, and it runs only while something is growing. `pencil.js` mixes the colours and draws the timber, soil, gravel, hedge and the tooth of the paper. `things.jsx` is the can and the gate.

## Not done yet

- The sample fits a 1440x900 window, and a 1280px one that is 960px high. On a 1280x800 window it is about a hundred pixels taller than the screen, and the page scrolls: words are kept at a readable size instead of shrinking further. Résumés with a lot to say scroll at any width.
- The greenhouse starts with seedlings already showing, because plants under glass are ahead of the season. The brief has every bed start bare.
- A name too long for its marker is written out in full only when its row opens, like the rest of the row's words.
- The border of marigolds is not in the brief. It holds what the résumé has no bed for.
