---
id: 165
slug: switchboard
name: Switchboard
family: machine
origin: new
layout: split
navigation: dragobj
motion: physics
storytelling: connections
complexity: 3
compute: medium
---

# Switchboard

## Direction

Before exchanges were automatic, an operator sat at an upright board of brass sockets and joined callers by hand with a cord. The site is that board, black and glossy, divided down the middle. Sockets on the left are the person's skills, each under a typed paper label; sockets on the right are the jobs and projects. A brass plate above the divide reads the person's name, and the operator's card clipped below it holds a sentence about who they are. Pairs of cloth-covered cords wait on the shelf at the bottom. Pick up a plug, push it into a skill, stretch its partner across to a piece of work, and if the two belong together a lamp lights and the story of that connection is told.

## Visual identity

- **Palette:** board black `#16140f`, brass `#b8923a`, lamp amber `#ffb347`, red cord `#9c2b2b`, green cord `#2f5d4a`, label ivory `#efe6cf`.
- **Typefaces:** Special Elite for the typed socket labels, Josefin Sans for the name plate and bank headings, Lora for the connection stories.
- **Texture and imagery:** sockets are brass rings with a dark centre, lamps small domes above them. Cords are drawn as thick woven strokes with a highlight, ending in a plug with a black sleeve.

## Layout and navigation

Two halves, always side by side on a wide screen: skills left, work right, the cord shelf spanning the bottom and a story card opening over the lower centre. Dragging is the action. A plug is carried to a socket and seats itself when close; pulling it out ends the call. Seating only one plug makes the lamps of every valid partner blink. On a 390px phone the halves become top and bottom, and tapping a socket then a second one runs a cord between them without dragging.

## Signature interaction

Making a connection. The cord sags and swings as it is carried, and when both ends are home it hangs in a curve between the halves. A good pairing lights both lamps and opens the card. A pairing with no link lights nothing, and the partners blink to show where to try next.

## Motion

Cords are simulated rope: they have weight, drape over one another, sway after a plug seats and slither back to the shelf when released. Plugs seat with a short push and rebound. The authored moment is the first completed call, when the two lamps come up together and the hanging cord settles through three slow swings.

## Storytelling

The resume is told through links between what the person knows and where it was used.

| Resume part | Appears as |
| :--- | :--- |
| About | the operator's card under the name plate, readable without any cord |
| Experience | the upper bank on the right, one socket per job with employer and years |
| Projects | the lower bank on the right, one socket for each named project |
| Skills | every socket on the left, set in rows under group headings |
| Education | a short row of trunk sockets at the foot of the left half, one per course |
| Contact | the outside-line sockets by the shelf, which open the person's links when plugged |

## Any person's content

Links come from the skills the person tagged on each job and project; if nothing is tagged, any single plug opens that item's own story and no pairing is required. Each half shows thirty sockets, six across; with many more the bank scrolls inside its half under fixed group headings. One job leaves a single centred socket. A missing section removes its bank and the others spread to fill the half. No photo is needed. A long name sets smaller on the plate and wraps once, and a long label is cut to two lines on the strip and shown in full on the card. For right-to-left scripts the halves swap sides, and non-Latin labels use Noto Sans in place of the typewriter face.

## Accessibility and fallback

With reduced motion cords are drawn as fixed curves and appear already seated. Sockets are buttons in two lists: with the keyboard, Enter on a skill then Enter on a piece of work makes the call, and Escape clears it. Screen readers hear "connected: scheduling to ward rota project" followed by the story. At 390px sockets are 44px and no drag is needed. Without scripts each job prints with its skills.

## Not this

Not Node Graph, a floating web that rearranges itself on springs; here the board is fixed and the visitor makes each link by hand. Not Circuit Board, where current follows printed traces, and not Double Helix, whose pairs are already joined. It must never feel like a quiz.
