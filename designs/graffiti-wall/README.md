# Graffiti Wall

A concrete wall far longer and taller than the window, with rain stains, plank lines and a downpipe at its far corner. The person's name is the biggest piece on it, each section has a painted title of its own, and between them hang paste-ups, marker tags and stickers. The details wait behind card stencils taped to the concrete, and the visitor holds a spray can. Full brief: [180-graffiti-wall](../../briefs/180-graffiti-wall.md).

## What a visitor does

- **Sprays.** Hold and drag. Paint lands on the card in the colour of the cap and goes through the cut letters in black. A quick pass leaves the letters faint, a slow one fills them. When two thirds are covered the tape gives, the card falls, and the words are on the wall. Paint on bare wall stays there, and runs where the can lingers.
- **Or lets the can do it.** A click or tap on a stencil sprays that one. "Paint it all" does every stencil, and then becomes "Start again".
- **Walks along the wall.** Mouse wheel, trackpad, two fingers, right-button drag, or the "Move" tool. The strip on the kerb is a map of the whole wall: press it, drag along it, or press a name under it.

| Keyboard | |
| :--- | :--- |
| Tab | from stencil to stencil and link to link; the wall follows |
| Enter or Space | spray the stencil |
| Arrow keys, Page Up, Page Down, Home, End | move along the wall |

## What it shows

| Part of the résumé | On the wall | Left out when |
| :--- | :--- | :--- |
| `basics.name` | the name piece, in up to three rows (four on a phone), whichever makes the letters largest | never |
| `basics.summary` | the first sentence on a poster by the name, the rest on a second poster | empty |
| `basics.label`, `location` | the first stencil | both are empty |
| `interests` | tags by the name | there are none |
| `work` | one stencil a job, oldest first. With more than sixteen, the earliest share one wide stencil | there are none |
| `projects` | square stencils: dates, name, description, highlights, keywords, link | there are none |
| `skills` | marker tags, a colour for each group | there are none |
| `education` | stencils over a smooth plaque, low on the wall | there is none |
| `basics.email`, `url`, `profiles` | stickers, each a link, never behind a stencil | all are empty |
| `extras.why` | poster by the name | empty |
| `extras.how`, `sideProject`, `outside`, `next` | posters at the end of Experience, Projects, Skills and Contact. If that stretch was never built, the poster hangs by the name | empty |

- A section with nothing in it has no title piece and no place on the map.
- With almost nothing in the résumé, the first section hangs right under the name.
- The arrows, rings, bursts and small stickers have no words on them. Where they go, and every stain and crack, follows from the name, so a wall looks the same on every visit.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"stencils"` or `"painted"` | `"painted"` opens with every stencil already sprayed. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are on the wall. Their order is fixed. Without `about` only the name stays, and the posters from `extras` are left out. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` starts the wall at its right end when the name is in a right-to-left script. |
| `colors` | `concrete`, `damp`, `ink`, `pink`, `teal`, `yellow`: hex colours of 3 or 6 digits | Everything is painted from these. The last three are also the caps. |

Fonts: Bungee Shade for the pieces, over a fill in Bungee, its plain companion. Stardos Stencil for the stencils and posters, Permanent Marker for tags and notes. Noto Sans, Noto Sans Arabic and Noto Sans Hebrew take over for scripts those have no letters for. All are open-licensed, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the wall runs sideways. The poster hangs beside the name, the first stencil and the tags under it.
- **Tablet (820px):** sideways too, but the wall is as tall as the screen: the name across the top, stencils two and three deep below.
- **Phone (390px):** the wall is two screens wide and runs down, with the map lying on its side. The caps and the Spray and Move switch are 48px.

The page itself never scrolls.

## How it runs

`model.js` turns the résumé into things on a wall, and `layout.js` hangs them once the browser has measured them. `piece.js` paints the lettering, `concrete.js` the wall, `paper.js` the cards, posters and stickers, and `spray.js` is the can. The words are ordinary headings, paragraphs and links. While a card is up its cut letters are drawn from where the browser set those words, and when it falls the page's own text is what stays. The concrete is painted in squares as they come near the window, and nothing runs while no paint is moving.

With reduced motion the wall opens finished, with every stencil already sprayed, and nothing moves by itself. "Start again" puts the stencils up for whoever wants to spray; paint is then flat, with no droplets, drips or falling cards. Without scripts, or without canvas, the same words are posters on a grey page. That is also what is printed.

## Not done yet

- The brief gives each stretch eight stencils. Here a stretch is as long as its stencils need, with no break after eight.
- Words waiting behind a stencil can already be read as cut-outs. Spraying makes them black.
- Letters sprayed in a quick pass are faint only until the card falls. Then every word is at full strength, so that all of it can be read.
- The section titles are in English whatever the résumé's language.
- Making the window much wider or narrower hangs the wall again. Sprayed stencils stay sprayed, but loose marks on the wall are lost.
- Bungee and Stardos Stencil have no Cyrillic, Greek or other scripts, so letters in those have no stencil bridges.
