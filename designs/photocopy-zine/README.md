# Photocopy Zine

A fanzine pasted up at a kitchen table and run through an office copier: torn strips, tape, coarse halftone pictures, one sheet of fluorescent pink, and the person's name in ransom letters. Nothing is glued down. A visitor can pick up any cut-out, see what is pasted underneath, and leave it wherever they like. Full brief: [016-photocopy-zine](../../briefs/016-photocopy-zine.md).

## What it shows

Every part of the résumé is a page of the booklet. A part with nothing in it gets no page, and the page numbers close up.

| Page | Comes from | Left out when |
| :--- | :--- | :--- |
| Cover | `basics.name`, `basics.label`, `basics.location`, the first sentence of `basics.summary` (the current job when there is no summary), and a list of the pages inside | never |
| About | `basics.summary`, `extras.why`, `extras.how` | all are empty, or the summary is only the one sentence already on the cover |
| One page per job, up to eight | `work` | there are no jobs |
| Back issues: a typed list | the ninth job and older | there are eight jobs or fewer |
| Projects, three to a page | `projects`; the marker note is the project's first three keywords | there are no projects |
| Can do: ticked lists on ruled pads | `skills` | there are no skills |
| Education: library slips with stamped dates | `education` | there are no schools |
| Loose ends | `extras.outside`, `extras.sideProject`, `extras.next`, `interests` | all are empty |
| Write back: a coupon | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

Text of more than about 520 letters carries on to a second scrap taped below, marked "(cont.)". `basics.image` is not used: this copier prints no photographs.

## Moving things

- **Mouse or pen:** press and drag. **Finger:** press for a moment first, so that scrolling still works.
- **Keyboard:** Tab to a cut-out. The arrow keys nudge it, Enter lifts it and puts it down, Escape puts it back where it was lifted from. What lies underneath is read out when it is lifted.
- "tidy up" appears once something has been moved, and puts everything back.
- Each letter of the name comes off by itself with a pointer. With the keyboard the name moves as one piece.

Everything that moves does so eight times a second.

### What is underneath

A résumé has no field for this, so the lines are made from its other parts: under the cover sentence a count of jobs, projects and schools; under a job title the job before it, crossed out; under a job's text how long it lasted; under its years the months; under a project the page of the job from the same years. Where there is nothing to say there is a photocopied ruler or the bare page number. To write your own, use the `underneath` setting.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `extras`, `contact` | Which pages are stapled in. Remove one to leave it out. The order of the pages does not follow this list. |
| `shuffle` | a number or a word | Pastes everything up again: other tilts, tears, faces and letters. |
| `underneath` | an object of names and lines | Your own line under a cut-out, for example `{ "Fernbank Studio": "ask me about the pond" }`. The name is that of a job, project, side project, skill group or school, or one of `name`, `label`, `sentence`, `about`. |
| `colors.paper`, `colors.toner`, `colors.halo`, `colors.flyer`, `colors.tape` | a hex colour, `#rgb` or `#rrggbb` | The paper, the black, the grey edges, the pink and the masking tape. The halftone pictures stay black. |

## Fonts and pictures

Special Elite and Permanent Marker (Apache License 2.0); Bungee, Abril Fatface, and Noto Sans with its Arabic, Hebrew, Devanagari and Bengali companions (SIL Open Font License). All are loaded at build time and served from your own site.

The halftone pictures in `art/` were drawn for this design by `art/draw.mjs`, which also works out the line the scissors follow round each. They are general shapes and say nothing about the person.

## Choices worth knowing

- On a tablet and a phone a name of two words or more takes two lines even when it is shorter than fourteen letters, because one line would make the letters very small. A name of more than twenty letters takes three lines on a phone, and one past twenty-eight takes up to four there and three on a tablet.
- The specks over the page come from SVG turbulence. The edge of each sheet and the halftone are small images, because a filter on every scrap would make dragging slow.
- Where a job has neither text nor highlights its page is shorter, with larger pictures.
- Pieces that were moved return to their places when the page is loaded again.

## Not done yet

- The contents list on the cover is black on the pink sheet, not on white. All other text to read is black on white.
- Chinese, Japanese and Korean use the sans-serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- A right-to-left name is laid from the right and right-to-left text reads correctly, but the pages themselves are not mirrored.
- The booklet's own words ("Inside", "turn over", "Can do", month names) are in English only.
- Single letters of the name cannot be moved one by one with the keyboard.
