# Library Stacks

One shelf of cloth-bound books across a dark screen. A cover on a stand carries the person's name; the spines beside it are their jobs, projects, skills and studies. Choose a spine and the book tips forward, comes out and opens at its title page, there on the shelf. Full brief: [145-library-stacks](../../briefs/145-library-stacks.md).

Every book is drawn in code. No publisher, imprint, series or real title is copied, and the shelf marks are a scheme of this shelf's own.

## What a visitor does

- **Moves along the shelf** by wheel, drag, swipe or arrow keys. It comes to rest with the edge of a book at the edge of the screen. The brass labels jump to a section and stay in sight, stacked at either side.
- **Opens a book.** Its neighbours jump aside. The title page comes first, then the text, a page at a time.
- **Compares.** Books stay open until they are put back, so two jobs can be read side by side on a desktop.
- **Follows a shelf mark.** "Shelved with" on the last page pulls out the project of a job, or the job of a project.
- **Takes the request slip** from the pocket on the shelf end for the contact links.

| Keyboard | |
| :--- | :--- |
| Left, Right, Home, End | along the books |
| Enter or Space | open a book, or put it back |
| Tab | from an open spine into its pages |
| Page Down, Page Up | turn the page |
| Escape | put the book back |

## What it shows

| Volume | Comes from | Left out when |
| :--- | :--- | :--- |
| The cover on the stand | `basics.name`, the first sentence of `basics.summary` (or of `extras.why`, `how` or `next`), `label`, `location` | never; the lines under the name go when empty |
| Inside it | `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty; the cover then does not open |
| Oxblood | `work`, a volume each, numbered from the first job | there are no jobs |
| Bottle green | `projects`, a volume each, then `extras.sideProject` | there are none |
| Black, a matching set | `skills`, a volume for each group; its keywords are on the title page | there are none |
| Worn tan | `education`, a volume each | there is none |
| The request slip | `basics.email`, `url` and `profiles` | there are no addresses |

- **Thickness** is how much there is to read, from 44 to 96 pixels. A single job is a stout volume whatever it says. **Height** and the gilt bands come from the title, so they stay the same from visit to visit. The ornament has as many petals as the letters of the name decide.
- **Title page:** the employer or project is the title, the role stands where an author would, the years are the date of the edition.
- **Shelf marks:** a letter for the section (`A` about, `W` work, `P` projects, `S` skills, `E` education) and a number. A project carries the mark of its job and a letter: `W3 a`.
- **Which job a project belongs to.** One whose text names the project, or that the project names; its role and name are then printed on the project's title page. Failing that, the job that shares the most months: the project stands with it, and the page says only "Shelved with". Set `belongs` to decide it yourself.
- **More than twenty projects:** the later ones share a slipcase, "Collected works", which opens on a list.
- A spine title is cut at forty characters. The full title is inside. `basics.image` is not used.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections there are, and the order of the four in the middle. The cover always stands at the near end and the pocket at the far end. Without `about` the cover does not open. |
| `labels.<section>` | a short text | What is engraved on that section's brass label. |
| `belongs` | `{ "Project name": "Employer" }` | Which job a project is shelved with. |
| `colors.wall`, `wood`, `oxblood`, `green`, `gilt`, `page` | a hex colour, `#rgb` or `#rrggbb` | The wall, the shelf, the two cloths, the gilt and brass, the paper. |

## Fonts

Playfair Display SC for spines, labels and titles, Cardo for the pages. Noto Serif (Latin, Greek, Cyrillic), Noto Naskh Arabic and the Noto Serif for Hebrew, Devanagari, Bengali, Tamil and Thai take over for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the shelf across the middle, brass labels on its edge. An opened page is 520px wide; two fit.
- **Tablet (820px):** taller books, a larger cover and larger type. One open book with its neighbours beside it.
- **Phone (390px):** the cover and the first spine, labels as a block of plates at the foot. An opened book fills the screen under a 96px strip of the shelf, which still swipes; tap another spine to change books. Swipe the page to turn it.
- A phone on its side shows the shelf alone, without dates on the spines.

For a name in a right-to-left script the shelf starts at the right. Chinese, Japanese and Korean titles stand upright on the spine. With reduced motion a book is open or shut, with nothing in between. Without scripts every volume lies open in one column of headed sections; if scripts are on but do not arrive, that column appears after six seconds.

## Choices worth knowing

- The brief puts the employer where a publisher would be. On a job's title page the employer is already the title, so that place holds the employer's web address when there is one. On a project's title page it is the employer.
- Education is on tan cloth, where gilt cannot be read, so its lettering is dark brown.
- Gilt lettering is a lighter tint of the gilt colour, for contrast on the cloth.

## Not done yet

- On a phone one book is open at a time. Two cannot be compared there.
- Chinese, Japanese and Korean use the serif on the visitor's own device. Their web fonts would add hundreds of files to every build.
- The words the shelf adds itself, such as "Put back" and "How I work", are in English. Only the brass labels can be changed in settings.
- Looked at only in Chrome.
