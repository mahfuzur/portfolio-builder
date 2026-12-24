---
id: 145
slug: library-stacks
name: Library Stacks
family: place
origin: draft
layout: strip
navigation: open
motion: snap
storytelling: volumes
complexity: 2
compute: light
---

# Library Stacks

## Direction

One shelf of cloth-bound books runs across the middle of a dark screen and carries on past both edges. The books stand spine outward, tall and short, thick and thin, in oxblood and bottle green, with gilt titles running up their spines and small paper shelf marks at the foot. At the near end a single volume is turned to face the room on a little stand, and its cover is stamped with the person's name and one sentence about them. The others are their working life, a volume for each job and each project, as thick as there is to say. Choose a spine and the book tips forward, comes out, and opens at its title page right there on the shelf, its neighbours shunting aside to make room. Brass labels on the shelf edge divide one section from the next.

## Visual identity

- **Palette:** wall `#1f1a17`, shelf wood `#6b4a2f`, oxblood cloth `#7a2b2b`, bottle green cloth `#2f4f3e`, gilt and brass `#c9a44c`, page `#f3ead6`.
- **Typefaces:** Playfair Display SC for spine titles and brass labels. Cardo for title pages and text.
- **Texture and imagery:** spines are flat rectangles with two gilt bands, a faint cloth weave and a darker edge where each meets the next. Worn tan spines mark the oldest volumes. No candles, skulls or mock-Latin titles.

## Layout and navigation

The shelf is a horizontal band that scrolls sideways by wheel, drag or arrow keys, and stops on the edge of a book, never halfway across one. Opening a spine is the main act: a page panel 520px wide appears in the band at that book's place, showing its title page, then its text, with a control for the next page. Brass labels fixed along the bottom jump to each section. On a 390px phone no spine is narrower than 44px, the shelf swipes sideways, and an opened book takes the full width beneath a 96px strip of shelf.

## Signature interaction

A pulled volume opens at its title page, set like a real one: title, the role where an author would be, the employer where a publisher would be, the years as the date of the edition. Several books can stand open at once, so two jobs can be compared side by side.

## Motion

Movement is quick and ends hard. A chosen book tips 12px, then slides out, in two steps of 120 milliseconds with no easing at the end; its neighbours jump aside in one step. The shelf clicks into place on book edges. That tip and pull is the authored moment. Nothing drifts or settles.

## Storytelling

Every item is a bound volume, and sections are runs of volumes between brass labels.

| Resume part | Appears as |
| :--- | :--- |
| About | the volume displayed cover outward on the stand, opening on the person's paragraph |
| Experience | oxblood volumes, one per job, thickness set by how much there is to read |
| Projects | bottle green volumes in their own run, each carrying the shelf mark of its job |
| Skills | a matching reference set in black cloth, one slim volume per skill group |
| Education | the oldest, most worn spines at the far end of the shelf |
| Contact | a card pocket fixed to the shelf end, holding a request slip with the person's links |

## Any person's content

Spines run from 44px to 96px wide by length of text. One job is a single stout volume between its labels. Fifteen jobs make a long shelf, and the brass labels do the jumping. When there are many projects, more than twenty, the later ones are bound together as a boxed "collected works" that opens on a list. A missing section has no label and no books. Covers are stamped cloth, with no photo. A long title runs up the spine in two lines and is cut at forty characters with the full title inside; a long name wraps to three lines on the cover. Right-to-left scripts start the shelf at the right, and scripts written vertically are stacked upright on the spine.

## Accessibility and fallback

Spines are buttons in a list that say whether they are open, and screen readers hear title, role and years. From the keyboard, left and right move from book to book and Enter opens one. With reduced motion a book is simply open or shut, with no tip or slide. Page text is 17px at 390px. Without scripts the volumes are a column of headed sections in shelf order.

## Not this

Not Card Catalogue, a cabinet whose drawers hold index cards. Not Pulp Paperback, which is one book read from cover to cover, and not Screening Room, with its several rows of title cards worked by arrow keys. It must never become a moody study with props, and it uses no real library's classification marks.
