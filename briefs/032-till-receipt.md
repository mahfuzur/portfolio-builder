---
id: 032
slug: till-receipt
name: Till Receipt
family: paper
origin: new
layout: column
navigation: scroll
motion: mechanical
storytelling: receipts
complexity: 1
compute: light
---

# Till Receipt

## Direction

Thermal paper rises out of a printer slot at the bottom of the screen, and that strip of paper is the entire site. It is 340 pixels wide on a dark counter. Printed at the top, double height, is the person's name where a shop prints its own, and beneath it one human sentence in place of the address. Each job is a line, description on the left and its length in years on the right, with indented lines under it for what was done. Sections end in a subtotal. As the visitor scrolls, the printer feeds more paper a line at a time. Near the end a pink stripe shows along the margin, because the roll is running out.

## Visual identity

- **Palette:** counter `#23262b`, paper `#f7f5ef`, thermal ink `#2b2a33`, faded ink `#77758a`, end-of-roll pink `#e8789a`, printer housing `#3a3f47`.
- **Typefaces:** Share Tech Mono for every printed line, stretched to double height for the name as these printers do; Libre Barcode 128 for the code at the foot.
- **Texture and imagery:** the paper has a cool sheen and shading at both edges to suggest curl. Ink density varies by a few percent from line to line, and one faint streak runs the whole length. Dividers are rows of equals signs and dashes. The foot ends in a serrated tear edge.

## Layout and navigation

One column, 32 characters wide, centred. The slot and its housing are fixed to the bottom edge of the viewport; paper emerges from it, and the top of the receipt scrolls away above. Scrolling is the only way to move. A key on the housing marked Reprint switches between two receipts: Itemised, with every line, and Summary, with one line per section. On a 390px phone the paper fills the width less 24px, the housing shrinks to a 40px bar, and the type stays at 15px.

## Signature interaction

Reprint. Press the key and the paper is cut at the slot, the printed length slides away off the top, and a new receipt starts feeding from the head. The Summary fits on one screen and reads like a spoken introduction; the Itemised version may run to six screens. It is the same life at two lengths, and the visitor picks the one their patience allows.

## Motion

The paper does not glide. It advances in line feeds of 22px, each a quick step and a stop, driven by scroll position, while a dark bar crosses the slot from left to right as each line prints. The authored moment is the start: the header prints by itself in six rapid feeds and the cutter ticks.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The header under the name, three centred lines, and a "message from staff" block before the first item |
| Experience | Item lines with years in the right column, indented lines for what was done, then a subtotal |
| Projects | A second department: each project an item with a result line printed beneath it in faded ink |
| Skills | The "Paid with" lines after the total, listing skills where a till lists cash, card and change |
| Education | "Brought forward" lines printed before the first item, one per qualification with its year |
| Contact | The foot: a line reading Enquiries, the links, a barcode made from the name |

## Any person's content

Description lines wrap at 32 characters with a two-space hanging indent, so long job titles and long employer names simply take two or three lines. One job prints one item; a person with many jobs, fifteen or more, just gets a longer receipt, and the Summary reprint keeps it readable. An empty section prints no heading and no subtotal. If dates are missing, the right column stays blank and subtotals are left out, never invented. There is no photo and no logo. Right-to-left scripts mirror the columns, with amounts on the left; non-Latin scripts fall back to Noto Sans Mono.

## Accessibility and fallback

The receipt is ordinary headings, lists and paragraphs styled as print, so screen readers read it as a normal document and never hear the rows of dashes. Reprint is a real toggle button, reachable by keyboard, with its state announced. Reduced motion: the paper scrolls smoothly as a static page and nothing steps. A 390px phone shows it without sideways scroll. With scripts off, the full itemised receipt is simply there.

## Not this

Not Wire Ticker, another paper feed, but one of datelined news dispatches arriving newest first; this is an itemised list with subtotals, read top to bottom. Not Account Book, whose ledger columns open and whose figures roll. It must never show money, prices or a currency sign: the right column is time.
