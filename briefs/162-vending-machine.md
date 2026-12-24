---
id: 162
slug: vending-machine
name: Vending Machine
family: machine
origin: new
layout: objects
navigation: type
motion: physics
storytelling: items
complexity: 2
compute: medium
---

# Vending Machine

## Direction

Late at night in an empty corridor, the only light comes from a vending machine humming against the wall. Behind its glass, rows of wire spirals hold small boxes, cans and packets, each slot marked with a letter and a number. The lit header across the top, where a drinks company would put its logo, shows the person's name instead, and a sticker on the glass at eye level carries one handwritten sentence about them. Nothing here is for sale. Each item is a job, a project, a skill or a way to get in touch. Key in a code on the pad, B then 2, and the spiral turns, the item tips forward, falls past the shelves, lands in the tray with a thud, and opens into its story. The packaging is invented: plain colours and bold initials.

## Visual identity

- **Palette:** corridor dark `#101418`, machine body `#d83a34`, glass interior `#1f2a33`, tube light `#f4f7ee`, display green `#7dff9b`, packaging yellow `#ffd23f`.
- **Typefaces:** Anton for the header panel, VT323 for the keypad display and slot codes, Lexend for packaging and the opened item cards.
- **Texture and imagery:** items are flat-colour rounded shapes with a large initial and one stripe. Spirals are a repeated wire curve. The glass has a diagonal sheen.

## Layout and navigation

The machine stands centred, a field of separate items in lettered rows, with keypad and display at the right and the tray below. Typing is the way in: a letter and a digit on a physical keyboard, or the same keys tapped on the drawn pad, then Enter. The display echoes each keystroke and answers wrong codes with "TRY AGAIN" and a hint. On a 390px phone rows hold four slots in place of six, the pad moves under the glass as two rows of large keys, and an opened item covers the lower half.

## Signature interaction

The drop. Items fall as rigid bodies, so a tall box tumbles end over end, a can rolls along a shelf edge before going over, and two items vended quickly knock into each other in the tray. The visitor waits for the thud, then pushes the flap.

## Motion

Gravity, collision and friction govern every vended item; spirals turn one full revolution per code. The tube light flickers once when a code is accepted. The authored moment is the first vend of a visit, which runs slightly slower, with the item teetering on the shelf lip before it goes.

## Storytelling

Rows are resume parts and every slot holds one item.

| Resume part | Appears as |
| :--- | :--- |
| About | slot A1, a single boxed item on the top row that opens a personal note |
| Experience | row B, one can per job, its label giving employer, role and years |
| Projects | rows C and D, boxes that open into the project's story and result |
| Skills | row E, small packets, each a skill group listing its contents like ingredients |
| Education | row F, cartons marked with the course and the year it finished |
| Contact | the coin return, which pays out tokens that are the person's links |

## Any person's content

Each section gets as many rows as it needs, up to eight rows in the machine. When a section has many items and the rows run out, its last slot holds a multipack that opens as a list of the rest. One job leaves a single can in row B. A missing section has no row, and the letters close up so codes stay consecutive. No photo is printed on any pack. A long name shrinks to fit the header and then wraps to two lines, and long titles are cut on the pack but shown in full when opened. Slot codes stay as Latin letters and digits in every language, while right-to-left and non-Latin scripts set pack labels and cards in Noto Sans with the keypad moved to the left.

## Accessibility and fallback

With reduced motion nothing falls: the chosen item fades out of its slot and its card opens. Every slot is also a button reached by Tab, so the keyboard works with or without codes, and the pad keys have text labels. Screen readers hear "B2, job, hospital pharmacy, 2018 to 2021" for each slot. At 390px pad keys are 48px. If scripts fail, the contents print as a list grouped by row.

## Not this

Not Console, where typed words print text answers; here two characters release a physical object. Not Teletext, which keys three digits to change a page of block graphics, and not Trading Cards, dealt from a pack. It must never show prices or anything that looks like buying a person.
