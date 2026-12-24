---
id: 110
slug: editing-timeline
name: Editing Timeline
family: stage
origin: new
layout: strip
navigation: scrub
motion: shutter
storytelling: clips
complexity: 3
compute: medium
---

# Editing Timeline

## Direction

This is the working screen of a film editor, redrawn so that the film is a career. The top half is a preview monitor in a thin frame with a timecode readout that counts years and months where a real one counts minutes and seconds. As the page opens the monitor holds a title frame: the person's name, large, and one sentence under it, like the slate at the head of a reel. The lower half is the timeline, a horizontal band far wider than the screen, ruled in years, with three stacked tracks of coloured clips: jobs on the first, projects on the second, learning on the third. A red playhead crosses all three. Drag it, and the monitor cuts to whatever lies beneath, so that two things done in the same year are seen together.

## Visual identity

- **Palette:** suite `#1b1c20`, text `#e7e8eb`, job clip blue `#4c8bd4`, project clip orange `#e58f38`, learning clip green `#6dbd72`, playhead red `#f2443f`.
- **Typefaces:** Archivo in its narrow widths for clip labels and track names, Overpass Mono for timecode and the year ruler, Literata for paragraphs on the monitor.
- **Texture and imagery:** clips are rounded bars with a lighter top edge. Each carries a waveform made from the word lengths of its description. The monitor shows flat colour frames with a title and one line emblem, never thumbnails.

## Layout and navigation

Monitor above, strip below. The strip maps time to distance, about 80px a year, and is moved by dragging the playhead or the ruler. Where a job and a project overlap, the monitor shows the job full frame with the project inset in a corner. On a 390px phone the monitor takes the top 45 percent and the playhead is fixed at the centre while the strip is dragged underneath it; tracks are 44px tall.

## Signature interaction

Scrubbing across an overlap. The playhead passes over a job, a project inside it and a course taken at night, and all three appear at once. The visitor sees how the strands of a life lay against each other in time. A gap between jobs is closed up unless the person has captioned it, in which case it plays as a short black frame with their words.

## Motion

Cuts only. Whenever the playhead crosses the edge of a clip, the monitor closes for two frames of black, about 60 milliseconds, and opens on the new clip like a shutter. Nothing dissolves. The authored moment is the first second: a shutter blink opens on the title frame and the playhead rolls forward a centimetre and stops, showing that it can be dragged.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The title frame at timecode zero and an opening clip whose monitor text is the paragraph |
| Experience | Clips on the first track, as long as the job lasted, labelled with role and employer |
| Projects | Clips on the second track, lying above the jobs they ran alongside |
| Skills | Flags on the ruler where a skill was first used, and a bin panel listing them by group |
| Education | Clips on the third track, the learning track, in green |
| Contact | The end frame after the last clip, a credits card with the links |

## Any person's content

Entries without dates are given equal lengths in listed order. One job is one long clip, divided into one beat per paragraph. With many jobs, fifteen or more, no clip is drawn narrower than 96px. The second track splits into three lanes when projects overlap; beyond that a stacked clip opens a list. A track whose section is missing is removed and the others grow taller. No photo is involved. A long name scales down to fit two lines of the title frame. Clip labels truncate; the monitor shows them in full, with 90 words a beat. For right-to-left scripts time runs leftward and the playhead starts at the right.

## Accessibility and fallback

The playhead is a slider whose spoken value is a date and the clips under it. From the keyboard, Left and Right step clip to clip, Shift with an arrow nudges a month, Home and End jump to the ends. Screen readers also get each track as an ordered list. With reduced motion the blink is dropped and cuts are immediate. At 390px one finger is enough. Without scripts the three tracks print as chronological lists under the title frame.

## Not this

Not Trail Profile, where a drag follows a walking route up and down an elevation line. Not Documentary, which plays itself while the visitor watches: here nothing moves unless the visitor moves it. It must never imitate a particular editing product's interface, and never autoplay.
