---
id: 154
slug: curiosity-cabinet
name: Curiosity Cabinet
family: place
origin: new
layout: objects
navigation: zoom
motion: lightsweep
storytelling: curios
complexity: 2
compute: medium
---

# Curiosity Cabinet

## Direction

Behind old rippled glass stand five shelves of small odd things: a shell, a brass key, a geode cut in half, a feather, a ship in a bottle, an hourglass. The cabinet is dark stained oak in a dim room, and a narrow beam of light drifts slowly across the glass so that only a few objects are bright at any moment. Each curio is one memory, job or project that the owner thought worth keeping. A calling card propped on the top shelf gives the person's name and one line about who they are. Too small to read from where the visitor stands, every object has a handwritten label, so they lean in with a brass magnifier until the object fills the lens and the label is legible. It is a private collection, slightly dusty.

## Visual identity

- **Palette:** room dark `#15110e`, oak `#4a3320`, beam light `#f6e3b4`, label paper `#efe4c8`, brass `#b68a3c`, ink `#2a2118`.
- **Typefaces:** IM Fell English for labels and the calling card, Libre Caslon Text for the longer notes shown at full zoom.
- **Texture and imagery:** thirty line-and-wash curio drawings in SVG, assigned to items by a hash of their titles so the same person always gets the same collection. Glass is a faint ripple with two long reflections.

## Layout and navigation

The cabinet is a field of separate objects, six to a shelf on a wide screen, with a small engraved plate under each shelf naming its section. The only way in is to zoom: the wheel, a pinch, or a click on an object moves the view toward it in three steps, from whole cabinet to one shelf to one object with its label and note. Clicking the glass edge or pinching out steps back. On a 390px phone the cabinet is two objects wide and taller, the first tap zooms to a shelf and the second to an object.

## Signature interaction

The magnifier. On a wide screen a brass-rimmed lens follows the pointer and enlarges whatever is beneath it by half, so labels can be skimmed before committing to a full zoom. Objects under the lens turn a few degrees and show a side the shelf view hides.

## Motion

A beam about a fifth of the cabinet wide crosses from left to right every twelve seconds, brightening objects and sliding the reflections on the glass. When the visitor zooms in, the beam swings over and holds on the chosen object. That swing, on the first zoom of a visit, is the authored moment: the room dims and one curio is left lit like a stage.

## Storytelling

Every item on the resume is one kept object with a label written by its owner.

| Resume part | Appears as |
| :--- | :--- |
| About | the calling card on the top shelf, leaning against a pressed fern |
| Experience | the second shelf, one curio per job with employer, role and years on its label |
| Projects | the third and fourth shelves, each object labelled with what was made and why |
| Skills | a tray of small labelled vials on the bottom shelf, grouped by kind |
| Education | a rolled and ribboned certificate, one roll per course |
| Contact | a bundle of luggage tags hanging from the cabinet key, one tag per link |

## Any person's content

Shelves hold six objects on a wide screen and two on a phone; a section with many items gets a second shelf, and past eighteen the remainder wait in a drawer under the cabinet that zooms open as a list. One job is a single curio centred on its shelf. A shelf whose section is empty or missing is left out and the cabinet gets shorter. No photo or portrait is needed, and the drawings never depict the work literally. A long name wraps across the calling card in smaller type, long notes scroll beside the enlarged object, and right-to-left or non-Latin scripts set labels in the matching Noto Serif with objects ordered from the right.

## Accessibility and fallback

With reduced motion the beam is replaced by even lighting and zoom steps cut instead of travelling. All objects are buttons in shelf order: the keyboard uses Tab to move, Enter to zoom in and Escape to step out. Screen readers hear each label and note as a list item under its section heading, with the drawings hidden. At 390px every object has a 44px target and the lens is dropped. Without scripts the labels print as a catalogue list.

## Not this

Not Insect Cabinet, whose shallow drawers pull out to show pinned rows in stillness; here nothing opens and light does the revealing. Not Microscope, which looks down one eyepiece at a single sample, and not Micro Poster, where the magnifier reads tiny type. It must never become a spooky museum of bones.
