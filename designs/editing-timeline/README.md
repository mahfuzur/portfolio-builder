# Editing Timeline

The working screen of a film editor, where the film is a career. A monitor above, and below it a strip ruled in years with three tracks of clips: jobs, projects and learning. A red playhead crosses all of them, and the monitor shows whatever lies under it. Full brief: [110-editing-timeline](../../briefs/110-editing-timeline.md).

## What a visitor does

- **Drags the red playhead** along the strip. The monitor cuts to the clip under it. Where a job and a project overlap, the job fills the frame and the project sits in a corner, so what ran side by side is seen together.
- **Drags the ruler or the strip** and it slides under the playhead. The wheel does the same while the pointer is over the strip. On a phone the playhead stands still in the middle and the strip is dragged beneath it.
- **Presses a clip**, or an inset in the monitor, to bring that one up full frame, with its link.
- **Steps from clip to clip** with Previous and Next or the arrow keys. Shift with an arrow moves one month, Home and End go to the ends.
- **Presses a skill** in the bin to go to where it was first used. Skills light up while a job or project that mentions them is under the playhead.
- **Presses Contact**, always in reach, for the last frame.

Nothing plays by itself. After the opening, nothing moves until the visitor moves it.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| The title frame | `basics.name`; the first sentence of `basics.summary` (or `basics.label`); `basics.label` and `basics.location` | never; each piece when it is empty |
| About, Why, How I work | `basics.summary`, `extras.why`, `extras.how` | each when it is empty; About also when the summary is one sentence, which the title frame already holds |
| Jobs, the first track, at the foot | `work` | there are none |
| Projects, the second track, above the jobs | `projects`, then `extras.sideProject` | there are none |
| Learning, the third track, on top | `education` | there is none |
| Outside work, Next | `extras.outside` (or `interests`), `extras.next` | each when it is empty |
| Contact, the last frame | `basics.email`, `basics.url`, `basics.profiles` | there are no links |
| Skills: the bin, and flags on the ruler | `skills`. A skill is matched to the first dated job, project or degree whose text names it. One that is named nowhere is listed without a year. | there are none |

- **Time.** A year is 80 pixels. A clip narrower than 96 pixels is widened, and its neighbours in the same months with it. Stretches in which nothing happened are closed up.
- **No dates.** Entries without dates never pretend to overlap anything: they follow the dated ones, all the same length, in the order the résumé lists them, under "No date" on the ruler. When nothing has a date the timecode counts clips instead of years.
- **A year alone as an end date** means some time in that year. If the next entry begins that year, the clip ends there.
- **Long texts** are cut into parts of at most 90 words (about 50 on a phone), and the clip into as many beats. The monitor moves on as the playhead does.
- **Overlaps.** Clips of one track split into at most three lanes. Any more share the lowest lane as one stacked clip, which opens as a list in the monitor.
- **Drawings.** Everything drawn comes from the words. A clip's waveform is its text, one burst a word. The emblem in the monitor is one unbroken line with a tooth for each word: square for jobs, pointed for projects, petals for learning. The line across the title frame is the opening sentence.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are shown. The order is fixed by time. The title frame is always there. |
| `pixelsPerYear` | a number from 40 to 240 | How long a year is on the strip. |
| `gaps` | a list such as `[{ "date": "2018-04", "caption": "A year at home with the children." }]` | Words for a gap between two jobs. `date` is any month (or the year) inside the gap. It then plays as a short black frame with the caption. A gap without a caption is closed up. |
| `colors.suite`, `colors.text` | a six-digit hex colour | The room and the type, and the pale frames. |
| `colors.job`, `colors.project`, `colors.learning` | a six-digit hex colour | The three kinds of clip. Words on them take whichever of the two greys reads better. |
| `colors.playhead` | a six-digit hex colour | The playhead. |

Fonts: Archivo in its narrow widths, Overpass Mono and Literata (all SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the monitor and the bin side by side, the strip across the full width below.
- **Tablet (820px, upright):** a taller monitor and taller tracks, with the bin along the foot in columns.
- **Phone (390px):** the monitor takes 45 percent of the height, insets lie along its foot, and the playhead is fixed in the middle. Every lane is at least 44px high. The bin follows below. Without skills the monitor takes that room too.

With reduced motion there is no shutter and no opening roll. In right-to-left scripts the screen mirrors and time runs leftward. Without scripts the page is the title frame, the skills and the tracks as lists, oldest first. Screen readers get the same lists.

## Files

`model.js` turns the résumé into clips and maps time to distance, `shapes.js` draws the waveforms and emblems and fits the titles, `Monitor.jsx`, `Strip.jsx`, `Bin.jsx` and `Lists.jsx` are the parts of the screen, and `index.jsx` moves the playhead.

## Departures from the brief

- Stepping onto a project, or pressing it, brings the project up full frame with the job as the inset. Dragging keeps to the brief: the job is full frame. Without this a project's full text could never be read.
- The shutter closes at most once every 0.4 seconds. In a fast drag the other cuts are plain, because a large frame flashing many times a second is unsafe for some people.
- Short highlights share a part with the text before them, up to about fifty words, instead of each getting its own.

## Not done yet

- The words of the design itself ("Jobs", "Why", "Drag") and the month names are English only.
- Flags can be pressed but not reached with the Tab key. The same skills in the bin can.
