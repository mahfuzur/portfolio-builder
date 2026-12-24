---
id: 097
slug: trading-cards
name: Trading Cards
family: game
origin: new
layout: objects
navigation: deal
motion: spin
storytelling: cards
complexity: 2
compute: light
---

# Trading Cards

## Direction

A sealed foil pack lies on a dark table. Printed on its wrapper are the person's name, as the title of the set, and one sentence where a slogan would go. Tear it open and five cards deal out face up in a row, each spinning once through the air before it lands. There is a title card for the person, then cards for places they studied, roles they held, things they made and areas of skill, colour-coded by kind and numbered within the set. Card fronts carry a generated emblem, a title and two or three short lines of fact. Turn a card over for the full story on the back. Dealt cards collect below in a nine-pocket binder page, and another tap on the pack deals the next five.

## Visual identity

- **Palette:** table navy `#18203a`, card stock `#faf7ef`, ink `#1d1d24`, role red `#d8453e`, work blue `#2f7dd1`, skill gold `#e3a92b`. Study cards use ink on stock with a grey frame.
- **Typefaces:** Gabarito for card titles and set numbers; Bitter for card backs.
- **Texture and imagery:** cards have a coloured frame and an emblem built from the title's hash: nested polygons in the kind's colour. Up to three cards the person marks as highlights get a foil border, a conic gradient that turns with the card. No creatures, symbols or frames from any real card game.

## Layout and navigation

The table is a field of separate objects: the pack, the cards just dealt and the binder. Dealing is the main act. The pack deals in story order by default; "shuffle" mixes it and "deal all" lays out every card at once. A row of kind buttons sorts the binder. On a 390px phone cards deal one at a time at full width, a swipe brings the next, a tap flips, and the binder is three columns.

## Signature interaction

The stat lines. Each front shows facts drawn from the person's data and nothing else: a bar whose length is the months spent, set against their longest role; the year it began; the number of skills it used. Lay two role cards side by side and the bars can be compared honestly, because both are measured in time.

## Motion

Spin. A dealt card leaves the pack rotating about its vertical axis and lands face up after one turn; flipping is a half turn in 400 milliseconds with the foil sweeping across as the angle changes. The authored moment is the pack tearing along its notch and the title card spinning out first.

## Storytelling

Every item is a card: facts on the front, the story on the back.

| Resume part | Appears as |
| :--- | :--- |
| About | The title card, first out of the pack, with the person's account on its back |
| Experience | Red role cards: title, employer, a time bar, and the story on the back |
| Projects | Blue work cards: what it was on the front, what it achieved on the back |
| Skills | Gold skill cards, one per area, listing skills and the roles that used them |
| Education | Study cards with a grey frame, numbered first in the set |
| Contact | The last card in the pack, whose back is the links |

## Any person's content

The set is exactly what the person has: a missing section means no cards of that kind, and set numbers such as 07/24 count real cards. Many cards, fifty say, fill several binder pages, which turn with arrows. Fronts take a title of two lines and three fact lines; the rest goes on the back, which scrolls. Without dates the time bar is left off. No photo is printed on any card. A long name runs on two lines of the wrapper. Right-to-left scripts deal from the right and mirror card layouts, and non-Latin titles use Noto Sans in bold.

## Accessibility and fallback

Reduced motion places cards without spinning and flips them with a cross-fade. Every card is a button: Enter flips it, arrow keys move between cards and pockets, and D deals, so the keyboard covers everything. Screen readers read front then back as one item, with the time bar spoken as months. At 390px one card fills the width. Without scripts cards print as a list, fronts and backs together.

## Not this

Not Card Spread, a fan of illustrated archetypes read as roles; these are factual cards in a numbered set. Not Postcard Rack, which also flips cards but on a turning stand with pictures of places. Unlike Flip Card there are many cards, not one. It must never invent power ratings, random rarity or the look of a real collectible game.
