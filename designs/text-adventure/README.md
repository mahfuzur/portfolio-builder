# Text Adventure

"You are standing in a hallway, and the house around it is the working life of …" A piece of interactive fiction in amber letters on dark brown. The story types itself out, a numbered list says what can be done next, and the transcript grows downward from there. Nothing is typed by the visitor, nothing is locked and no choice is wrong. Full brief: [095-text-adventure](../../briefs/095-text-adventure.md).

## What a visitor does

- **Chooses.** A number key takes a line at once; the arrow keys and Enter, a click or a tap do the same. The line put forward is always the next new thing, so pressing Enter again and again walks through the whole house.
- **Hurries.** Any key or tap while text is arriving shows the rest of it at once.
- **Keeps a notebook.** Each thing examined copies a line of fact into it: a role and its years, a project and its result, every address. `N` reads it, and it can then be printed. Its lines stand in the order the visitor was curious.
- **Fills in the map.** A room is drawn when it is first entered, with how many of its things have been examined. Rooms not entered yet are a question mark.
- **Looks around (`L`) or goes back (`B`)**, from anywhere.

## The house

| Room | Comes from | No door when |
| :--- | :--- | :--- |
| Title | `basics.name`, `label`, `location`, the first sentence of `summary` | always there |
| Hallway: a coat, a framed note, a postcard | the coat: `name`, `label`, `location`, `extras.outside` (or `interests`); the note: `summary`, `extras.why`; the postcard: `extras.next` | always there, with the coat; the note and the postcard only when there is something on them |
| Study: a shelf of diaries | `work` | there are no jobs |
| Workshop: labelled things on a bench | `projects`, `extras.how` (a pinned card), `extras.sideProject` (on the windowsill) | all are empty |
| Tool cupboard: labelled doors | `skills` | there are no skills |
| Attic: a trunk of certificates and school books | `education` | there is no education |
| Telephone table | `basics.email`, `url`, `profiles` | there is no address of any kind |

The hallway describes only the doors it has, and the map leaves no space for the others. A room shows at most nine numbered lines; a longer shelf ends with a line for more ("Look along the shelf for older diaries"). Long texts are cut into paragraphs, with "Continue" between pages.

The narrator describes the house. Everything about the person is their own words, in quotation marks, or a fact from the résumé.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts of the résumé are in the house. Leave one out and its room is not built. Without `about` the coat has only a name in it. |
| `speed` | a number, 0 to 400 | Letters typed in a second. `0` shows text whole. |
| `glow` | `true` or `false` | The soft light around the letters. |
| `colors.ground`, `text`, `bright`, `past`, `bar` | hex colours | Background; the story; names and the choice in focus; what was said earlier; the bar behind a choice. |

Fonts: Azeret Mono, with Noto Sans Mono for Cyrillic, Greek and Vietnamese, and Noto Sans for Arabic and Hebrew (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a transcript 72 characters wide. The map stays in view at the top right, with the last lines of the notebook under it.
- **Tablet (820px):** a column of about 43 characters, so that the map and notebook still fit beside it. Choices are bars at least 48px high.
- **Phone (390px):** 36 characters. Choices are full-width bars, and the map becomes one of them.

## How it behaves

- With reduced motion, text appears whole. Without scripts, every room is printed in house order as a short story.
- Printing gives the notebook, black on white. While the notebook is empty it gives the whole story.
- The words are in the page from the first moment and only their colour arrives letter by letter, so screen readers are given whole paragraphs. A browser without the CSS Custom Highlight API shows each passage at once.
- Inside a frame the page does not take the keyboard until the visitor has chosen something.
- When the résumé is mostly in a right-to-left script, the transcript is set to the right, the map is mirrored, and west and east change places in the story.

## Different from the brief

- "Look around", "Go back" and "Read notebook" have letters instead of numbers, so that all nine numbers are free for the room.
- A key or tap completes the whole passage, not only the paragraph being typed.
- Past text is `#b98022`, a step lighter than the brief's `#a06a12`, which falls short of the 4.5 to 1 contrast small text needs.
- Azeret Mono has no box-drawing letters. The map's are real characters whose strokes the stylesheet draws, so they join on every computer.

## Not done yet

- The narrator speaks English only, whatever language the résumé is in.
- There is no monospaced Noto face for Arabic or Hebrew at Google Fonts, so the ordinary Noto Sans is used. Chinese, Japanese and Korean use the visitor's own font.
