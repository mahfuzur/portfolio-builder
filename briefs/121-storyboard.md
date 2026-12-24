---
id: 121
slug: storyboard
name: Storyboard
family: stage
origin: new
layout: grid
navigation: scrub
motion: stepped
storytelling: frames
complexity: 3
compute: medium
---

# Storyboard

## Direction

A cork wall with white storyboard sheets pinned to it in a grid, three across, each sheet printed with rows of empty frames and ruled lines beneath them for notes. The drawings are soft pencil: loose blue construction lines, a darker final line over the top, arrows for camera moves, a shot number in the corner. The first sheet is the title sheet. Its frames are blank apart from the middle one, which holds the person's name lettered in pencil capitals, and the lines under that frame carry one sentence about them. Every later sheet tells a job or a project shot by shot: the situation, what was tried, the turn, the result. A thin scrub bar runs under each sheet. Drag along it and the frames play in place as a rough animatic, one drawing after another.

## Visual identity

- **Palette:** cork `#b98a5e`, sheet white `#fbfaf5`, pencil `#3c3c3e`, construction blue `#8fb4d9`, marker red `#d43d2f`, pin brass `#c9a23f`.
- **Typefaces:** Cabin Sketch for the lettered name, Schoolbell for action notes, Libre Franklin for the printed sheet headings and any long text.
- **Texture and imagery:** pencil strokes are roughened paths of uneven weight over blue underdrawing. Frames are 16:9 keylines. Drawings come from a library of staged vignettes: a door, a table, a road, a crowd of peg figures without faces.

## Layout and navigation

Sheets hang in a grid three wide and the wall extends downward. A sheet has two, four or six frames with a note under each. Dragging a sheet's scrub bar steps through its frames; a master bar pinned to the foot of the wall plays every sheet in order. On a 390px phone the grid is one sheet wide, frames stay two abreast, and only the current frame's note is shown.

## Signature interaction

Scrubbing turns a sheet into a small film. While the bar is held, the sheet's frames are replaced by one large frame showing the current shot, with its note as a subtitle. Let go and the board comes back with that shot circled in red. The visitor reads each piece of work as cause and effect in a few beats.

## Motion

Nothing is tweened. Drawings replace each other at eight to twelve a second, and while a sheet plays its lines "boil" between two slightly different tracings, the way hand-drawn tests do. The authored moment is on load: the title frame's lettering arrives in three hard steps, blue construction, rough pencil, final line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The title sheet: the name frame, its note lines, and three shots for who, where and why |
| Experience | A sheet for each job, headed with role and dates, one frame for each point the person makes |
| Projects | Sheets tagged "insert" in red and pinned overlapping the corner of their job's sheet |
| Skills | A typed breakdown list with no frames, pinned at the side and grouped like departments |
| Education | A sheet headed "flashback" with two or three frames |
| Contact | The last sheet, one frame reading "end", with the links written on its note lines |

## Any person's content

A point becomes a frame, and sheets are cut to length, so two points give a two-frame sheet with no blank boxes. More than six points continue on a second sheet pinned below. With many, after nine sheets the earlier jobs overlap in a stack showing only their headers, and a click brings one forward. A missing section has no sheet. No photo is needed: drawings are picked by keyword. A long name is lettered across three frames instead of one. Note lines hold twenty words. Handwriting faces are Latin only and other scripts use the system face in pencil grey; right-to-left scripts order frames and scrub bars from the right.

## Accessibility and fallback

Each sheet is an article with a heading for screen readers, its frames an ordered list of notes with a short description of each drawing. The scrub bar is a slider that says "shot 3 of 6". With the keyboard, Tab reaches a sheet, Left and Right step frames, Enter enlarges and Escape returns. With reduced motion there is no boil and no playing, only single steps. At 390px the scrub bar is 44px tall. Without scripts the board is still and every note is visible.

## Not this

Not Comic Strip, finished inked panels with speech balloons read by scrolling. Not Contact Sheet, which is photographic and inspected with a loupe. It must never be polished illustration, and never redraw a known film's boards.
