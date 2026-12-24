---
id: 037
slug: ticket-stubs
name: Ticket Stubs
family: paper
origin: new
layout: pile
navigation: swipe
motion: snap
storytelling: tickets
complexity: 2
compute: light
---

# Ticket Stubs

## Direction

Some people keep every ticket, and this is that person's pile. It sits on a dark table, edges out of line. The ticket on top is an old-fashioned Admit One on cream card: the person's name where the event would be printed, and under it one human sentence. Push it aside with a swipe and it snaps onto a second pile, face up, and the next ticket is on top. No two look alike. A job is a boarding pass, from the previous role to this one. A project is a concert ticket with the project as the headline act. All have a perforated stub, and tearing it turns the ticket over to the fuller story printed on its back.

## Visual identity

- **Palette:** table `#20262b`, ticket cream `#f5efe0`, boarding blue `#2a6fb0`, gig orange `#e8622c`, pass green `#3c8d5a`, print black `#1c1c1c`.
- **Typefaces:** Big Shoulders Display for headlines on tickets; Overpass Mono for the data fields; Libre Barcode 39 for the bars on stubs.
- **Texture and imagery:** perforations are rows of small holes cut with a radial mask. Each ticket carries one sign of use: a crease, a punched hole, a faded corner. Decorative wavy bands and an invented emblem stand where a carrier's or venue's mark would be.

## Layout and navigation

Two piles on a wide screen: unseen in the centre, seen to the left, both loose stacks about 520px wide. Swipe the top ticket left, press the right arrow, or click the pile, and it moves to the seen pile; swipe from the seen pile to bring one back. Torn stubs collect in a row along the bottom, and each one jumps to its ticket. On a 390px phone tickets turn upright with the stub at the bottom and fill the width.

## Signature interaction

Tearing the stub. Drag across the perforation, or press T, and the stub comes away along the holes and drops into the row at the bottom. The body of the ticket then turns over to show its back, where the story of that job or project is printed in small type like conditions of carriage. The row of stubs becomes a record of the visit and a way back to anything in it.

## Motion

Tickets do not drift. A swiped ticket crosses to the other pile in 160ms and stops dead at the angle chosen for it; the next one is simply there. A stub separates in three quick steps as the holes give way. The authored moment is on load: four tickets are slapped down one on another, the Admit One last.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The Admit One on top; its back carries three short paragraphs about the person |
| Experience | Boarding passes: from the previous role to this one, travel date is the start, the stub keeps the years |
| Projects | Concert tickets: project name as the headline, the setting as the venue, the year as the date |
| Skills | A strip of small roll tickets joined edge to edge, one skill each, coloured by group |
| Education | A term pass with the place of study as issuer and the course dates as its validity |
| Contact | An open return, valid any day, whose destinations are the person's links |

## Any person's content

Each job, project and qualification adds one ticket. A pile of thirty works well; with many more, the oldest jobs are bound by a drawn rubber band into one bundle ticket that lists them. Empty sections add nothing: no projects, no concert tickets. Headlines scale down to 60% for long names and titles and then wrap onto two lines; the back holds 120 words and scrolls beyond that. No photo appears on any ticket. In right-to-left scripts stubs sit on the left, text aligns right and the swipe direction reverses; non-Latin scripts use Noto Sans Condensed for headlines.

## Accessibility and fallback

In the source the pile is an ordered list of articles. Screen readers hear each ticket's type, its fields as label and value pairs, then the back text, without needing to tear anything. Keyboard: right and left arrows move through the pile, T or Enter tears and turns. Reduced motion: tickets change without crossing the table. On a 390px phone an upright ticket is 358px wide and controls are 44px. Without scripts the list shows every ticket, front and back.

## Not this

Not Passport Stamps, one bound document where marks collect on pages; these are separate keepsakes of different shapes in a loose pile. Not Trading Cards, a uniform set dealt from a pack with stat bars. It must never imitate a real airline, rail company or venue.
