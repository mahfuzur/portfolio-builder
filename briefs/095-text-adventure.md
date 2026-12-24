---
id: 095
slug: text-adventure
name: Text Adventure
family: game
origin: new
layout: terminal
navigation: choose
motion: typeon
storytelling: rooms
complexity: 1
compute: light
---

# Text Adventure

## Direction

You are standing in a hallway. That line, in amber letters on dark brown, opens a piece of interactive fiction whose house is one person's working life. A title precedes it: the person's name and a sentence about them, as on the first page of a story. Each room is described in a short paragraph of second-person prose that types itself out, and under it comes a numbered list of things to do: examine the diary on the shelf, open the trunk, go north to the workshop. The visitor picks one, by number key or by tapping, and the story continues beneath, keeping everything said so far. There is no parser to guess at and no wrong answer. A study, a workshop, a tool cupboard, an attic and a telephone table hold the rest.

## Visual identity

- **Palette:** ground `#1a1208`, amber text `#ffb000`, bright amber `#ffd98a` for names and the choice in focus, dim amber `#a06a12` for past text, choice bar `#3a2a10`.
- **Typefaces:** Azeret Mono for everything, at 400 and 600, 17px on a 26px line.
- **Texture and imagery:** none beyond a soft glow on the text and a small map made of box-drawing characters that adds a room each time one is entered. No pictures and no fake system messages.

## Layout and navigation

A single transcript column, 72 characters wide, grows downward like a terminal session, with the current choices always last. Choosing is the only control: press a number, move with up and down and press Enter, or click a line. "Look around" and "Go back" are always offered. The map sits top right on a wide screen. On a 390px phone the column is 36 characters, choices become full-width 48px buttons, and the map is itself a choice.

## Signature interaction

The notebook. Whenever the visitor examines something, one line of fact is copied into a notebook they carry: a role and its years, a project and its result. "Read notebook" is always among the choices, and by the end it is a tidy summary of the person, assembled in the order the visitor was curious. It can be printed.

## Motion

Text types on at about forty characters a second, with a short pause at full stops; any key or tap completes the paragraph at once. Choices then appear one line at a time, and old text dims a step. The authored moment is the opening sentence, which pauses for a beat before the person's name.

## Storytelling

The house has a room for each part of the resume.

| Resume part | Appears as |
| :--- | :--- |
| About | The hallway: a coat, a framed note, and the person's own account when examined |
| Experience | The study: a shelf of diaries, one per job, each opened by examining it |
| Projects | The workshop: objects on a bench, one per project, each with its story |
| Skills | The tool cupboard: shelves by skill area, listed when a door is opened |
| Education | The attic: a trunk of certificates and school books |
| Contact | The telephone table by the front door: lifting the receiver lists the links |

## Any person's content

Rooms are built from the sections present; a missing section means no door, and the hallway description changes to match. A room lists up to nine things to examine so number keys suffice; with many items, fifteen diaries say, the shelf offers "older diaries" as a further choice. One job is a single diary on a short shelf. Nothing is locked and no room needs a key. No photo is described or shown. A long name is simply typed, and long stories are broken into paragraphs with "continue". Right-to-left scripts align the transcript right and reverse the map; non-Latin text uses a monospaced Noto face.

## Accessibility and fallback

Under reduced motion text appears whole. Choices are a real list of buttons, so keyboard and switch users need nothing special, and focus moves to the newest choices. New text is added to a log region, which screen readers announce paragraph by paragraph. Amber on brown gives 9 to 1 contrast. At 390px lines wrap at 36 characters with no sideways scroll. Without scripts every room prints in house order as a short story.

## Not this

Console answers typed commands directly, with no fiction. Chat Thread is a conversation in bubbles with suggested questions; here the visitor moves through a place. Visual Novel adds illustrated backdrops, and this has only words. Guessed verbs, locked doors, puzzles and death are all ruled out.
