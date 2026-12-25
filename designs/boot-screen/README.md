# Boot Screen

The setup screen a computer shows before anything else has loaded, and this one belongs to a person. A cathode-ray monitor fills the view. It switches on, runs a short self-test, and opens a setup utility of blue and grey menus worked with the arrow keys. Full brief: [082-boot-screen](../../briefs/082-boot-screen.md).

Rows on the left are terse facts. Move the bar onto one and the help box answers in the person's own words.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Self-test | `basics.name`, `label`, `location`, the first sentence of `summary` (or of `extras.why`), and a count of years, jobs, projects, skill groups and links | each line goes when there is nothing to count |
| Main | `basics.name`, the current job (or `label` when there is none), `location`, `extras.why`, `how`, `outside` or `interests`, `next`, `sideProject` | never: the name is always there |
| Career | `work`, one row per job; Enter opens its details | there are no jobs |
| Works | `projects`, marked `[Finished]` or `[In progress]` from their dates; Enter opens the details | there are no projects |
| Abilities | `skills`, grouped; Enter opens the list of a group, and the help box says where else in the résumé a skill is mentioned | there are none |
| Training | `education`, with the year | there is none |
| Exit | `basics.email`, `url`, `profiles`, an unavailable "Save changes", and a restart that repeats the self-test | never |

A row opens only when there is more behind it than the help box already says. Rows that open have an arrow in front.

## What a visitor does

| Key | What it does |
| :--- | :--- |
| Up, Down | Move the bar. It wraps round at the ends. |
| Left, Right | Change menu |
| Enter | Open the row, or follow its link |
| Escape | Back; from a menu, to Exit |
| Page Down, Page Up | Turn the page of a long help text |
| Home, End | First and last row |

A mouse works too: there is no pointer on the tube, so the bar follows the hand and a click is Enter. On a touch screen the first tap moves the bar, so the help box can answer, and a second tap opens the row; the six keys under the glass do the rest. The switch on the monitor restarts it. The address names the open screen (`#works-2`), so it can be shared, and such a link skips the self-test.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `main`, `career`, `works`, `abilities`, `training` | Which menus there are, and their order. Exit is always last. |
| `selfTest` | `true` or `false` | `false` opens straight into setup. |
| `autoStart` | seconds, 0 to 60 | How long the finished self-test waits before setup opens by itself. `0` waits for a key. |
| `colors` | hex colours for `screen`, `panel`, `text`, `highlight`, `bezel`, `dim` | The palette. Text on grey and yellow is a darker mix of `screen`. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: VT323, and Noto Sans Mono, Noto Sans Arabic and Noto Sans Hebrew for scripts VT323 does not have. Chinese, Japanese and Korean use a face from the visitor's own device. When most of a résumé is in another script the whole tube switches to the Noto face; right-to-left résumés also mirror the screen and the left and right keys.

## Widths

- **Desktop:** exactly 80 by 25 characters, sized to the window. Lists show sixteen lines; short lists are spaced out, long ones go to one line a row and scroll.
- **Tablet (820px):** the same 80 by 25 in taller cells, two to a row, with a deck of six large keys, vents and the power switch below. Held sideways, the keys stand beside the glass.
- **Phone (390px):** 40 characters across and as many lines as fit. The menus take two lines, a row puts its value under its name, the help box is below the list, and the keys are 50px high.

With reduced motion the power-on, redraw, refresh bar, blinking cursor and countdown are gone and the self-test waits for a key. Without scripts the tube prints every menu as a heading with its rows and help texts.

## How it is built

`model.js` turns the résumé into menus, rows and help texts. `index.jsx` holds the state, the keys and the list; `Post.jsx` the self-test, `Help.jsx` the help box, `Deck.jsx` the plastic and its keys, `Sheet.jsx` the version without scripts. Every size on the tube is a multiple of one cell, `--cw` by `--ch`. VT323 as served has no box-drawing characters or arrows, so `glyphs.jsx` draws them: the borders are written as `╔═╗` and turned into a picture whose edges stretch.

## Not done yet

- The glass is curved but the picture on it is flat; bending live text would need a filter too slow for phones.
- Menu names, row names and the machine's own help lines are in English, whatever language the résumé is in.
- The browser's Back button leaves the page; Escape is the way out of a sub-screen.
- On a phone held sideways the page scrolls a little, because the list keeps at least three rows.
- Looked at only in Chrome.
