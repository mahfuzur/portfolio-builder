---
id: 027
slug: letterhead-office
name: Letterhead Office
family: paper
origin: draft
layout: pile
navigation: deal
motion: physics
storytelling: memos
complexity: 2
compute: medium
---

# Letterhead Office

## Direction

Look straight down on a walnut desk from about 1960. A green blotter fills the middle, and at its left edge sits a squared-up pile of memos on headed paper. One sheet has already been dealt to the centre: the letterhead carries the person's name in spaced capitals, the subject line reads Introduction, and the typed body is a single human sentence addressed to whoever is reading. The visitor deals the rest. Each click or flick sends the next sheet sliding off the pile, slowing on the blotter and overlapping whatever is there. Every sheet is a memo with To, From, Date and Re lines, a typed paragraph and a rubber stamp. The desk ends up as untidy as a real working day, which is the point.

## Visual identity

- **Palette:** walnut desk `#5a3a22`, blotter green `#2f4a3c`, memo paper `#f4ecd8`, typewriter ink `#2a2622`, stamp red `#b3372e`, carbon-copy blue `#3d4f8a`.
- **Typefaces:** Special Elite for all typed text; Cabin in tracked capitals for the printed letterhead; Covered By Your Grace for initials and pencilled notes.
- **Texture and imagery:** wood grain from layered gradients, paper with a faint laid pattern and a hard-edged shadow. Stamps are SVG with a turbulence filter so the ink breaks up. Paperclips, a stamp pad and a pen tray are line drawings.

## Layout and navigation

The pile sits at left centre and the desk around it is free. Click the pile, press Space, or drag a sheet off and let go: one memo is dealt. Dealt sheets stay where they stop, and clicking one brings it to the top and squares it up at reading size. "Deal all" lays every memo out in overlapping rows; "Gather" returns them to the pile in order. On a 390px phone the pile is at the bottom, a swipe up deals a sheet into a reading position that fills the width, and the previous sheet slides to an out-tray strip at the top.

## Signature interaction

The flick. Drag a sheet off the pile and release: its speed and direction decide where it lands and how far it turns. As each memo comes to rest, a stamp marks it with the year it belongs to. The desk the visitor leaves behind shows what they chose to keep on top.

## Motion

Sheets behave as flat bodies with friction: they slow over about 600ms, rotate up to 12 degrees, and nudge sheets they touch by a few pixels. The authored moment is the first deal on load, when the introduction memo slides from the pile to the centre and rocks to a stop.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The first memo, Re: Introduction, addressed to the reader, with a second paragraph on life away from the desk |
| Experience | One memo per job: Re carries the role, Date the years, and a FILED stamp shows the final year |
| Projects | Memos with a paperclipped slip headed Attachment that states the result in one line |
| Skills | A routing slip with a typed circulation list: skills under three or four headings, each ticked |
| Education | A carbon copy in blue on thin paper, confirming each qualification and its year |
| Contact | A telephone message slip with "please call back" ticked and the person's links written in |

## Any person's content

The letterhead takes any name: tracking tightens, then a long name breaks into two centred lines. No photo or logo is used; a monogram of the initials in a ring heads each sheet. One memo is written per job and holds about 110 words before continuing on a second sheet stapled behind. With many jobs the pile simply gets thicker, and past fifteen sheets its edge shows a count band. A missing section produces no memo. Right-to-left scripts flip each memo and move the pile to the right edge; non-Latin text uses Noto Sans Mono.

## Accessibility and fallback

Every memo is an article in reading order in the page source, so with scripts off the desk becomes a plain stack of memos down a column. Reduced motion: sheets appear in place without sliding. Keyboard: Space deals, arrow keys move between dealt sheets, Enter squares one up, G gathers. Screen readers hear each memo as it is dealt, with To, From, Date and Re read as a list. On a 390px phone typed text is 16px and targets are 44px.

## Not this

Not Case File, whose papers are bound in order between tabs: here nothing is bound and the visitor sets the order. Not Recipe Cards, where a card lifts out of a tin and goes back; these sheets travel and stay put. It must never become a cluttered fake desktop, and never a spy dossier.
