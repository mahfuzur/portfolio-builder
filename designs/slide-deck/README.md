# Slide Deck

Someone has prepared a talk about themselves and left the slides up. One slide sits on a warm grey surround with a cobalt band down its edge. Each slide holds one idea and at most three points, and a sheet of speaker notes tucked behind it says the same thing in full. Full brief: [080-slide-deck](../../briefs/080-slide-deck.md).

## What a visitor does

| | |
| :--- | :--- |
| Right arrow, Space, Page Down, a click on the slide, "Next" | The next point snaps into its slot. After the last point, the next slide |
| Left arrow, Shift and Space, Page Up, "Back" | The other way |
| N, or the Notes tab | Pulls out the speaker notes. The sentences the slide headlines are marked in yellow, each as its point appears |
| O, or the grid button | Every slide as a thumbnail. Arrows move, Enter opens, Escape closes |
| Home, End, a line of the agenda | Jump |
| ? | Shows or hides the list of keys |
| Swipe | A whole slide at a time, with all its points |

The band is also a ruler: one notch for every slide, a longer one where a part begins, yellow for the slide being shown. Each slide has its own address, such as `#slide-5`. When the notes are open and longer than their strip, the up and down arrows scroll them.

## What it shows

| Slide | Comes from | Left out when |
| :--- | :--- | :--- |
| Title | `basics.name`, `label`, `location`, the first sentence of `summary` (or of `extras.why`; without either and without a label, the current job) | never |
| Agenda | the parts below, with a small slide drawn for each slide in them | there is only one part |
| Who I am | the rest of `summary`, `extras.why`, a one-sentence `extras.how`, `extras.outside` (or `interests`): the first three | all are empty |
| How I work | `extras.how`, one step of a stair for each sentence, up to three | it has fewer than two sentences |
| One slide per job | `work`: role, employer, dates, up to three points, and the job's place in the whole career. The first ten; older ones share "Earlier work" | there are no jobs |
| One slide per project | `projects`: up to three points, and up to three `keywords` as circles with the project where they overlap. The first ten, then "More projects", then `extras.sideProject` | there are none |
| Time spent in each area | `skills`, against the dates of `work` and `projects` | there are no skills |
| Education | `education`, oldest first, four to a slide | there is none |
| Thank you | `extras.next`, `basics.email`, `url`, `profiles`, and a "Start again" button | never; the links go when there are none |

**Points and notes.** A point is the first sentence of the text it comes from. One longer than about a hundred characters is cut at a comma or a word and ends in "…". The notes always hold the whole text, including highlights beyond the third.

**How time is counted.** An area gets a bar for the years of every job and dated project whose text mentions its name or one of its keywords ("Drawing" matches "drawings", a keyword of several words needs all of them). The notes say which jobs and projects were counted. An area nothing mentions gets no bar, only its keywords. If no area can be dated, the slide is a plain grouped list. `skillYears` sets a number by hand.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which parts have slides. The order is fixed. Without `contact` the last slide has no links. |
| `builds` | `true`, `false` | Whether points appear one press at a time, or all at once. |
| `notes` | `"closed"`, `"open"` | Whether the notes are out when the page opens. |
| `labels.<section>` | a short text | The name of that part in the agenda, the footer and on its slides. |
| `skillYears` | `{ "Skill name": 8 }` | Years to draw for an area, counted back from today, in place of the counted ones. |
| `colors.surround`, `slide`, `ink`, `band`, `marker` | a six-digit hex colour | The wall, the slide, the text, the band, the highlighter. Text on the band and the highlighter turns dark or white, whichever reads better. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Archivo in its wide widths, Source Serif 4 for the notes, and Noto Sans with its Arabic and Hebrew cuts for other scripts.

## Widths

- **Desktop (1280px):** a 16:9 slide. A job has its role on one side and its points on the other. With the notes open the slide steps back to make room.
- **Tablet (820px, upright):** a 4:3 slide with larger type and points in rows. The notes open below it without making it smaller.
- **Phone (390px):** a 4:5 card with nothing under 16px. A card with more text grows upwards, so the two large buttons stay where they are.

Type sizes follow the length of the words, and a slide that is still too full steps its type down. Right-to-left names move the band to the right edge and turn the arrow keys, the swipe and the timelines round. With reduced motion every slide is complete and nothing snaps. Without scripts, and in print, all slides and their notes stack down the page.

## Not done yet

- The brief gives no shape for tablets; 4:3 is this design's choice.
- On a phone the notes scroll with the page, so a long text can push the card off the top.
- On tablets and desktops a very full slide can go below 16px, because the slide keeps its shape.
- The deck's own words ("Agenda", "How I work", "Thank you", "Counted from") are in English. Only the names of the parts can be changed.
- Matching skills to jobs strips English endings. In other languages fewer areas may get a bar; use `skillYears`.
- Chinese, Japanese and Korean use the visitor's own font, because their web fonts would add hundreds of files to every build.
- Looked at only in Chrome.
