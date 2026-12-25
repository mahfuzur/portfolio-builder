# Art Deco

Gold line on black, everything mirrored about a centre line. A career told as a stage programme: each scene stands in its own stepped frame, and a fan of thirty gold blades wipes one away and brings in the next. Full brief: [045-art-deco](../../briefs/045-art-deco.md).

## What a visitor does

- **Scrolls.** The fan rises from the bottom centre, spreads until it covers the screen and folds away again, and the needle on the indicator above sweeps to the next mark. Both follow the scroll position and nothing else: scroll slowly and the fan is held open like a hand of cards, scroll back and it closes the way it came. It is fully open exactly when the needle is halfway between two marks, and that is when the scenes change places.
- **Reads.** Between two fans a scene stands still. If its text is taller than its frame, scrolling raises the text inside the frame first; a small chevron at the foot says there is more.
- **Goes straight to a scene** by its mark on the indicator. The needle sweeps there under one opening of the fan, however far it is.
- **Uses the keyboard:** Page Down, Space and the arrow keys move on, through the rest of a tall scene first and then to the next; Page Up, Shift+Space and the up and left arrows go back; Home and End go to the first and last. Focus goes to the heading of the scene. Tabbing to a link brings its scene on.

An address ending in `#act-2`, `#interlude`, `#company` or `#finale` opens on that scene.

## What it shows

| Scene | Comes from | Cut when |
| :--- | :--- | :--- |
| Prologue | `basics.name`, `label`, `location`, the first sentence of `basics.summary`; then the rest of it, `extras.why`, and a Training panel from `education` | always there; an empty part is left out |
| Acts One to Five | `work`: role, employer, years, summary and highlights | there are no jobs |
| Interlude | the first three `projects` as medallions, the others as a list, `extras.sideProject`, `extras.outside` | there are no projects and no side project |
| The Company | `skills` as a cast list, `extras.how` | there are no skills |
| Finale | `extras.next`, `basics.email`, `url`, `profiles` | all are empty |

- With five jobs or fewer each has its own act. With more, they are grouped three to an act by period; beyond fifteen, the oldest are listed once as "Earlier engagements".
- `extras.how` and `extras.outside` move to the Prologue when the scene they belong to is cut.
- A paragraph over 90 words is cut at the end of a sentence, or with an ellipsis.
- A long name first tightens its spacing, then breaks into centred lines, at spaces and after hyphens.
- The five acts have five frames: chevrons, shells, towers, fountains and lozenges. A medallion's pattern is worked out from the project's name. None of the drawings says anything about the person.

## Three widths

| | Desktop | Tablet, held upright | Phone |
| :--- | :--- | :--- | :--- |
| Indicator | an arc with a needle | a larger arc, 44px marks | a row of marks with the needle running under it |
| Frame | ornament on both sides | slimmer ornament on both sides, larger type | stepped bands above and below the text |
| Medallions | three across | a pyramid, one over two | one under another |

A window under 600px high also gets the row of marks, so that the text has room. With nine scenes the phone's row is a little wider than the screen, to keep each mark 44px, and slides as the needle moves.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `order` | `"story"` or `"newest"` | Whether Act One is the first job or the latest. |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `contact` | What is shown. The order of the programme does not change. The name is always shown. |
| `colors.background` | a hex colour, `#rgb` or `#rrggbb` | The black. |
| `colors.line` | the same | The gold line, small capitals and the fan. |
| `colors.pale` | the same | Titles, years and the needle. |
| `colors.panel` | the same | The panels behind text and the band across the fan. |
| `colors.text` | the same | Paragraphs and lists. |
| `colors.shadow` | the same | Fine lines and the shaded side of the blades. |

Fonts: Poiret One for the name and titles, Raleway for reading, Noto Kufi Arabic and Noto Sans Hebrew where those scripts appear (all SIL Open Font License), loaded at build time and served from your own site. Titles in scripts without capitals are set in weight and spacing instead.

## When something is missing

The page is sent as a plain stack of framed scenes and stays that way without scripts, and on paper. With reduced motion scenes cut directly, the needle steps from mark to mark, and there is no fan and no drawing of rays.

## Not done yet

- The scene names (Prologue, Act One, Interlude and so on) are in English whatever language the résumé is in.
- The brief asks for numerals on the indicator. Acts have numerals; the other scenes have small drawn marks, and the plate under the needle spells out where you are.
- A project shows its name, years and one line, as the brief asks. Its highlights and keywords are not shown.
