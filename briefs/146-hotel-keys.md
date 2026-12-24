---
id: 146
slug: hotel-keys
name: Hotel Keys
family: place
origin: new
layout: objects
navigation: container
motion: lightsweep
storytelling: rooms
complexity: 2
compute: light
---

# Hotel Keys

## Direction

It is late, and the lobby is lit by one desk lamp. Behind the reception counter hangs a wooden rack of pigeonholes, each with a brass number and a key on a hook, its heavy fob catching the lamplight. On the counter are a bell and the guest register, open at today's page, where the person's name is signed on the top line and one sentence about them is written under "remarks". A working life is treated here as a long stay, and each stretch of it has a room. Take a key from the rack and the view goes to that room's door along a dim corridor. The door swings inward, and warm light from inside sweeps out across the carpet to the visitor's feet. Then the room, and whatever is kept in it, can be read.

## Visual identity

- **Palette:** night wall `#161a22`, rack and counter wood `#4a3324`, brass `#c8a45a`, lamplight `#ffdf9e`, door paint `#24483f`, register paper `#efe6d0`.
- **Typefaces:** Marcellus for number plates, fobs and door signs. Sacramento for the signature in the register. Lato for everything inside a room.
- **Texture and imagery:** flat shapes with one light source. Keys are a ring, a shaft and an oval fob engraved with a number. A room is a text panel with a small drawn window and bedside lamp. No star ratings, no cobwebs.

## Layout and navigation

The lobby is a set of separate things to choose from: keys in the rack, six across on a wide screen, with the bell at the left of the counter and the register in the middle. Taking a key and opening its door is the main act; the room's panel then fills the centre of the screen with a "back to the desk" control. The bell and the register open the same way, as a slip and a page. On a 390px phone the rack is three pigeonholes across, bell and register are two wide buttons beneath, and a room takes the whole screen.

## Signature interaction

Choosing by number. First-floor rooms are jobs and second-floor rooms are projects, and a project's number repeats the last digits of the job it came from, so 204 and 204a both belong with 104. A visitor who notices can walk the building in order.

## Motion

Light does the moving. When a door opens, a wedge of lamplight widens from the hinge side and slides across the floor in 500 milliseconds: that is the authored moment. In the lobby a single glint crosses whichever fob the pointer is over. Nothing flickers.

## Storytelling

Each room is one part of the stay, entered with its own key.

| Resume part | Appears as |
| :--- | :--- |
| About | the guest register, where the signed line opens onto the person's own paragraph |
| Experience | first-floor rooms, one key per job, the current one hanging nearest the lamp |
| Projects | second-floor rooms, numbered to match the job each came from, or from 250 up if none |
| Skills | the luggage room, whose key has a paper tag: each case inside is labelled with a skill |
| Education | room 001 on the ground floor, where the stay began |
| Contact | the bell, which brings a message slip listing ways to reach the person |

## Any person's content

The rack is built to fit, in rows of six, with no empty pigeonholes. One job is a single key under the lamp. Fifteen jobs fill three rows; beyond twenty-four keys the oldest go in a drawer under the counter, so many rooms never shrink the fobs. With no skills there is no luggage room key, and a missing contact section removes the bell. No photo hangs anywhere; the signature is the only likeness. A long name runs onto the next ruled line of the register, and past 28 characters the signature face gives way to Lato. Non-Latin scripts also use a plain face, and right-to-left scripts mirror the register, number the rack from the right and hinge doors on the other side.

## Accessibility and fallback

Keys are buttons named in full, "Room 102: ward sister, city hospital". From the keyboard, arrows move across the rack, Enter opens the door and Escape returns to the desk with focus on the same key. Screen readers get each room as a headed region. With reduced motion the door is shown already open and lit. At 390px every pigeonhole is 100px wide. Without scripts the rooms are listed in order under a drawing of the rack.

## Not this

Not Lantern House, where the pointer is a lamp passed over dark rooms in a scrolled sequence: here light comes only from a door the visitor chose to open. Not Card Catalogue or Insect Cabinet, which open drawers. It must never parody a booking site with prices and reviews, and it is not haunted.
