---
id: 036
slug: letter-box
name: Letter Box
family: paper
origin: new
layout: table
navigation: container
motion: fold
storytelling: letters
complexity: 2
compute: light
---

# Letter Box

## Direction

The post has come and someone has sorted it. What the visitor sees is a table, three plain columns headed From, About and Date, and every row is the top edge of an envelope: a return address in handwriting, a few words on the front, a round postmark. The first row is already open. Its letter lies unfolded beneath it, beginning Dear reader and signed with the person's name, and its opening line is one human sentence. The other rows are sealed. Each was written by the person from somewhere they worked or studied and posted on the date they started. Click a row and a paper knife runs along the envelope's top edge, the letter slides out, and its three panels unfold down the page.

## Visual identity

- **Palette:** hall table `#efe9dc`, envelope cream `#f8f3e6`, manila envelope `#d8b57a`, ink blue-black `#1f2a44`, airmail red `#c8413b`, airmail blue `#2f5fa8`.
- **Typefaces:** EB Garamond for the letters themselves; Shadows Into Light Two for handwriting on envelopes; Fjalla One for column headings and postmark lettering.
- **Texture and imagery:** envelopes show a diagonal flap line, a patterned lining once slit, and a generated geometric stamp in the corner. Project envelopes have a red and blue chevron border.

## Layout and navigation

A single table, at most 860px wide, under a brass plate engraved with the person's name. Rows are 56px high and sorted newest first. Each row is a container: clicking it opens the envelope in place, and the row grows to hold the letter, pushing later rows down. Several can be open at once. On a 390px phone each row becomes two lines, sender and date above, subject below, and an opened letter runs the full width at 17px.

## Signature interaction

Slitting an envelope. The knife travels left to right along the top edge, the cut edge lifts, and the letter rises and unfolds. Opened envelopes keep their ragged top and lighter type, and the page remembers them, so a returning visitor sees which letters they have read. A postscript under each signature holds the single thing the person most wants remembered about that place.

## Motion

The letter is folded in three. Its top panel swings up and its bottom panel swings down from the middle one, each a 300ms rotation about its crease. The authored moment is the first row opening itself on load, slower than the rest.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The open letter in the first row, beginning Dear reader, about who they are and what they care for |
| Experience | One letter per job, sent from that workplace: the subject is the role and the date is the start |
| Projects | Airmail-bordered envelopes; each letter ends with "Enclosed:" and a list of what the project used |
| Skills | A printed circular with no envelope listing skills under plain headings |
| Education | Long window envelopes; inside, a short letter naming the course, the place and the year |
| Contact | A stamped reply envelope in the last row, addressed to the person, whose address lines are links |

## Any person's content

Every letter is in the person's own words. The template must not let anyone fake a letter from an employer, so the From column names the place written from, never an author. One job is one row, and many rows are no trouble for a table: past twelve, thin dividers group them by year, and with twenty or more the oldest sit behind a row labelled "earlier post". An empty section adds no rows. Letters run to 180 words, then continue on a second sheet. Long sender names and subjects are cut short in the row and shown whole on the opened envelope. No photo is involved. Right-to-left scripts reverse the column order and the direction of the knife; non-Latin handwriting falls back to Noto Serif italic.

## Accessibility and fallback

It is a real table with header cells, and each row has a button with an expanded state, so screen readers announce "sealed" or "opened" and then read the letter. Keyboard users move by Tab or by arrow keys within the table and open with Enter. Reduced motion: no knife and no unfolding; the letter is shown at once. On a 390px phone nothing scrolls sideways. Without scripts, all letters are printed open in date order.

## Not this

Not Letterhead Office, where office memos are dealt across a desk; here personal letters stay in a sorted table and open where they are. Not Raw Brutalist, a bare index that also opens rows in place but has no envelopes, no voice and no movement. It must never look like an email client with folders and a toolbar.
