---
id: 029
slug: card-catalogue
name: Card Catalogue
family: paper
origin: new
layout: objects
navigation: container
motion: mechanical
storytelling: cards
complexity: 2
compute: light
---

# Card Catalogue

## Direction

An oak cabinet of small drawers stands square to the viewer, four across and three down. Each drawer front has a brass pull and a brass frame holding a typed label: About, Work 2009 to 2015, Projects A to K, Skills, Study, Enquiries. On the cornice a wider brass plate is engraved with the person's name, and propped against it is a single index card typed with one human sentence. Click a drawer and it runs out toward you on wooden runners until the stop catches. You look down on the tops of the cards inside and thumb through them. Each card has a heading, a call mark made from the years, a few typed lines, and at the foot a list of other cards to see.

## Visual identity

- **Palette:** oak front `#8a5a2b`, oak in shadow `#5c3a1a`, brass `#c9a24b`, card stock `#f3ead2`, typed ink `#2b2620`, heading red `#a63a2c`.
- **Typefaces:** Cutive Mono for everything typed on cards and labels; Libre Caslon Display for the engraved plate.
- **Texture and imagery:** quarter-sawn grain made from stretched noise, a darker rail between drawers, brass as a two-stop gradient with a pinpoint highlight. Cards have a punched hole at the bottom centre and slightly uneven typed baselines.

## Layout and navigation

The cabinet is a field of separate drawers, and each drawer is a container the visitor opens. An open drawer slides forward to about 520px wide over the dimmed cabinet, its cards standing in a row. Hover or arrow keys tip one card forward to be read; a click lifts it clear. Close with the pull, Escape, or by opening another drawer. On a 390px phone the cabinet is two drawers wide and scrolls; an open drawer fills the screen, and a vertical flick moves one card at a time.

## Signature interaction

Following a tracing. At the foot of every card a line beginning "See also" names other cards: the skill a job relied on, the project a skill was used for. Click one and the present drawer shuts, another runs out, and its cards riffle forward to the right one. A visitor can walk the whole career by cross-reference without reading any list from top to bottom.

## Motion

Drawers travel at a steady rate for 350ms and stop dead against the catch with a 3px recoil. Cards tip on a hinge at their base, each by a fixed 18 degrees, and riffle at twelve a second. The authored moment is the first load: the About drawer runs out a hand's width by itself and stops, inviting a pull.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The main entry card filed under the person's name, plus two cards on how they work and life outside it |
| Experience | Drawers by span of years; each job is one card with a call mark built from its dates |
| Projects | Alphabetical subject cards, each with tracings to the skills and the employer involved |
| Skills | Guide cards with raised tabs, one per skill group, and a card behind for each skill |
| Education | The Study drawer: one card per qualification, with place and year typed like an imprint |
| Contact | The Enquiries drawer holds request slips, each slip one link |

## Any person's content

Drawers are generated from the sections supplied, so an empty section means one drawer fewer and the cabinet re-divides into nine, six or a single row of four. A person with one job gets one Work drawer holding one card; someone with twenty gets drawers split by span of years, with eight cards at most before a new drawer is labelled. A card holds 60 words, and longer text continues on a card filed directly behind. Long headings are cut short on the card top and shown in full on the face. No photo appears anywhere. Right-to-left scripts type from the right and move the call mark to the left; non-Latin scripts use a Noto monospace.

## Accessibility and fallback

Each drawer is a disclosure button named by its label, and its cards are a list. With a keyboard, Tab reaches drawers, Enter opens, arrows move between cards and Escape shuts. Screen readers hear "drawer open, 6 cards" and each card's heading before its text. Reduced motion: drawers and cards change state at once. On a 390px phone cards are set at 16px with 44px targets. Without scripts the drawers render as headed lists of cards, all open.

## Not this

Not Insect Cabinet, whose drawers are still trays of pinned specimens looked at through glass; these hold text you thumb through and cross-refer. Not Library Stacks, which shows book spines along a shelf. It must never turn into a database search box with a wooden skin.
