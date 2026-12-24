---
id: 096
slug: board-game
name: Board Game
family: game
origin: new
layout: canvas
navigation: roll
motion: bounce
storytelling: squares
complexity: 2
compute: light
---

# Board Game

## Direction

Unfold the board. A printed game lies flat on the table, cream card with a crease down the middle and a fat track of coloured squares winding from START in one corner to HOME in the other. Lettered across the centre in rounded capitals is the person's name, the title of the game, and under it one sentence as the line on the box lid. A single wooden token stands on START and a die waits beside the board. Roll it and the token hops along the track. Squares with a starred border each hold a job, a project or a place of study; plain squares are paths between; a few carry a question mark and turn up a chance card with something small and human on it. The board is wider than the screen and follows the token.

## Visual identity

- **Palette:** board cream `#f4ead5`, teal `#23867a`, coral `#de6a4a`, mustard `#e6bd5a`, navy ink `#21404f`. Squares take teal, coral and mustard by kind; the token is navy.
- **Typefaces:** Fredoka for board lettering and square titles; Atkinson Hyperlegible for cards.
- **Texture and imagery:** flat spot colours with slight misregistration, a linen emboss, corner illustrations of simple objects (a kettle, a bicycle, a lamp) drawn in two colours. The die is a rounded cube with drilled pips. No play money, properties or any published board game's squares.

## Layout and navigation

The board is a pannable plane about 2400 by 1600 pixels; the view centres on the token and can be dragged or pinched out to see everything. Rolling is the main control: click the die or press Space. A starred square always stops the token, even mid-roll, and unspent steps carry over, so no job or project is ever jumped. Any square can also be clicked to read it. On a 390px phone the die is a 64px button at bottom centre and cards rise as sheets.

## Signature interaction

The must-stop rule made visible. When a roll would carry the token past a starred square, the token lands, the card flips up, and the leftover pips stay lit on the die for the next move. Chance, which usually decides who wins, here only decides the rhythm and which chance cards turn up.

## Motion

Bounce. The die drops, tumbles and bounces twice before settling on its number. The token hops square by square with a squash on landing, and cards spring up with a slight overshoot. The authored moment is the first roll, when the die falls from above the screen onto the board.

## Storytelling

Each item of the resume is a square on the track.

| Resume part | Appears as |
| :--- | :--- |
| About | The centre panel and the START square: the person's own account |
| Experience | Starred teal squares along the track, one per job, in date order |
| Projects | Starred coral squares placed after the job they belong to |
| Skills | Labelled tool tokens picked up at each job square and kept in a tray, grouped by area |
| Education | Starred mustard squares on the first stretch after START |
| Contact | The HOME square at the end of the track: its card is the links |

## Any person's content

The track is laid out from the person's items in date order, with one to three plain squares between starred ones. One job gives a short track of a dozen squares; many jobs, twenty or more, lengthen the track to at most forty starred squares, after which the oldest share a square. Chance cards come from a "life outside work" list, and the question-mark squares vanish when that list is missing. Neither board nor cards carry a photo. A name that is long curves on two lines across the centre, and long text scrolls on its card. Right-to-left scripts run the track from the right corner; non-Latin lettering uses Noto Sans in bold.

## Accessibility and fallback

With reduced motion the die shows its number at once and the token moves without hopping. Space or Enter rolls, and a "squares" list gives keyboard access to every card in order without rolling. Screen readers hear each roll and landing, for example "rolled four, stopped at Ward manager, two steps kept". At 390px the die and list buttons are 64px and 48px. Failing scripts, the squares print as an ordered list under the title.

## Not this

Dungeon Map has a marker walking corridors that are inked as it goes; this is a printed track moved along by a die. Chess Record is a board beside a score sheet with a fixed sequence of moves, and Jigsaw is assembled from pieces. Keep away from any published board game, from money and property, and from any roll that skips part of the story.
