# Ma Minimal

A paper-white page that carries very little: a few short lines set off-centre, a thin vertical label, one stroke of dry ink in the opposite half, then a long stretch of nothing. Everything in the résumé is cut to verses of three lines. The empty stretches are not quite empty: stand still in one for a second and a year or a place comes up in the middle of the paper; hurry past and it stays blank. Full brief: [056-ma-minimal](../../briefs/056-ma-minimal.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The name, 28 to 38 pixels, on one line or two | `basics.name` | never |
| The verse under it, and the vertical label beside it | `basics.summary` and `basics.label`; without a summary, the label or the newest job becomes the verse | all are empty |
| Why, How | `extras.why`, `extras.how` | empty |
| Experience: a verse a job, employer and years set vertically at its side | `work` | there are no jobs |
| Projects: the name as first line, years at the side | `projects`, then `extras.sideProject` | there are none |
| Skills: a verse an area, set with wide spaces and no commas | `skills` | there are none |
| Education: two lines, school and years at the side | `education` | there is none |
| Outside work, Next | `extras.outside` with `interests` behind its dot, or `interests` alone; `extras.next` | empty |
| Contact: an invitation, the links, the place at the side, and the seal | `basics.email`, `basics.url`, `basics.profiles`, `basics.location` | there are no links; the seal still closes the page |
| The lines in the intervals | years and places: location, start of a job or course, end of a project, and later on projects, employers and schools with a year | the résumé has no more of them; the interval is then only empty |

`basics.image` is not used: photographs have no place on this page.

**Three lines, then a dot.** `verse.js` breaks each text during the build, where a reader would breathe: after a comma, before a word that turns the thought. What does not fit three lines waits behind a small dot and opens in the sans face, continuing where the verse stopped. No wording is ever changed.

**Many jobs.** With more than six verses in one part its intervals halve. Beyond ten, the oldest share one verse of single lines ("Earlier", or "More" for projects), and what else they had to say is behind its dot.

## The strokes

There are no pictures in this folder besides the three screenshots. Each stroke is drawn in `Stroke.jsx` as a few dozen hairs of one brush that run dry at different moments, then roughened by one shared displacement filter. A circle opens and closes the page, a dash goes with prose, an upright with a job, a diagonal sweep with a project, a dot with a skill area, a hook with a school. An upright is as long as its job lasted beside the others, and a dot grows with the number of skills in its area. The shape comes from the text beside it, so it is the same on every visit.

The first circle does not close. The last one does not either, until the vermilion seal with the person's initials is set in its gap: the only red on the page.

## Layout

| | Desktop, from 1100px | Tablet, from 768px | Phone |
| :--- | :--- | :--- | :--- |
| A verse stands in | columns 2 to 5 or 8 to 11 of twelve | columns 2 to 6 or 7 to 11 | 273px, flush left, then flush right |
| Its stroke | centred in the other half | in the other half, smaller | above it at the other edge, partly off the page |
| Section label, item label | the outermost column | the same, closer together | two narrow strips at the outer edge |
| Text | 20 to 26px | 17 to 19px | 17px |
| Interval | 70% of a screen | 50% | 40% |
| The dots | stacked at the lower corner | the same, 44px targets | in a row at the lower edge, 44px targets |

A verse is 16em wide at every size, so its line breaks are the same everywhere.

## Movement

Everything fades and nothing slides or scales.

- **Opening:** the arc is pale wash, deepens to black in about two seconds, and then the name appears. It is CSS only, so it plays without scripts.
- **A verse** comes up over 900ms once all of it is on the screen; its stroke takes 1.5 seconds.
- **An interval line** fades in after the pause, and must be waited for again once it has left the screen.
- **A corner dot** lets the page fade out and the chosen part come up, instead of rushing past what lies between.
- With reduced motion everything is visible at once, interval lines included. Without scripts nothing is hidden, folded text included.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `why`, `how`, `work`, `projects`, `skills`, `education`, `outside`, `next`, `contact` | Which parts follow the opening, and in what order. The sides go on alternating. |
| `interval` | 30 to 100 | Height of an interval on a desktop, in percent of the screen. Tablet and phone keep their proportion to it. |
| `pause` | 0 to 10 | Seconds a visitor has to stand still before an interval line appears. |
| `direction` | `auto`, `ltr`, `rtl` | `auto` follows the script of the name. Right-to-left mirrors the alternation, the labels and the dots. |
| `words` | an object | The page's own words, for another language: `about`, `why`, `how`, `work`, `projects`, `skills`, `education`, `outside`, `next`, `contact`, `sideProject`, `earlier`, `more`, `rest`, `email`, `website`, and two lists of lines, `write` (the invitation when there is an email) and `visit` (when there is not). |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page; text and strokes. |
| `colors.wash`, `colors.hollow` | a hex colour | Thin ink; the pale side of a stroke. |
| `colors.seal` | a hex colour | The seal, and nothing else. |

## Fonts

Shippori Mincho for the name and the verses, Murecho Light for labels, dates and long text, both under the SIL Open Font License, loaded at build time and served from your own site. Both cover Japanese, so each comes as about 120 small files in the build; a browser loads only the few it needs.

## Choices worth knowing

- Departure from the brief: the wash grey `#a7a39a` is too pale on this paper for small letters, so labels and interval lines use it mixed with ink until they pass 4.5 to 1. The grey itself is used for thin ink and underlines.
- Departure from the brief: where the years belonging to a verse run out, an interval line pairs a year with the name of a project, an employer or a school, so that it still says something true.
- Why, How, Outside work and Next are verses the brief does not list. They stand in the page but have no dot of their own, which keeps the dots to six.
- A job with nothing but a title shows its employer as the second line instead of at the side.
- The invitation at the end is the design's own wording, not the person's. Change it with `words`.
- Departure from the brief: a long area of study can take the education verse past two lines, and a very long project name past three: names are never folded.

## Not done yet

- The breaking of lines knows English turns of phrase. In other languages it goes by punctuation and even lengths, and Chinese and Japanese may break inside a word.
- Scripts the two faces lack, such as Arabic, Hebrew and simplified Chinese, use the visitor's own fonts, and their lines are measured by estimate.
- On a phone the stroke stands above its verse at the opposite edge, so the two are apart but not strictly in opposite halves: a verse there is wider than half the screen.
