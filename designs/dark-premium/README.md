# Dark Premium

A studio at night with one lamp moving through it. Every scene is a large panel holding a line drawing made from the work itself, and every panel opens in place into a case study. A soft band of warm light crosses the room, catches the one-pixel borders and leaves them dark again. Open a case and the lamp comes back to its upper corner and stays there until it is closed: whatever is open is what is lit. Full brief: [058-dark-premium](../../briefs/058-dark-premium.md).

## What it shows

| Scene | Comes from | Left out when |
| :--- | :--- | :--- |
| Opening | `basics.name`, `basics.label`, `basics.location`, the first sentence of `basics.summary`, and the newest project (or job) on a plinth | never; each empty part is dropped |
| Profile, opened from the first scene | `basics.summary`, `extras.why`, `extras.how`, `extras.outside` (or `interests`), `extras.sideProject` | all are empty |
| Experience, one scene a job | `work`: duties (`summary`), outcomes (`highlights`), projects dated in the same years, the link | there are no jobs |
| Project, one scene each | `projects`: the task (`description`), the approach and the result (`highlights`), years, fields and link | there are no projects |
| Index | every job and project past the first six, as rows that open the same way | there are six or fewer |
| Skills | `skills`, as a bordered matrix. A skill opens to the cases whose own text mentions it, with the line that does | there are no skills |
| Education | `education`; a row opens to subject, degree and link | there is none |
| Contact, where the lamp rests | `basics.email`, `basics.url`, `basics.profiles`, `extras.next` | there is no address or link |

A résumé with a single job or project shows it on the plinth only, not twice. A case with nothing more to say than its title does not open.

### The drawings

Each preview is drawn from what its case holds, never from invented figures.

| Drawing | Drawn from |
| :--- | :--- |
| An arch over a line of years, with its neighbours beside it | a dated job. With exact months there is one upright line for each month (each quarter past six years, each year past sixteen) |
| A curve that falls or rises, to scale | a sentence such as "cut watering by a third" or "by 40%" |
| Rings on a grid | a number of things in the text, such as "nine schoolyards" |
| Overlapping circles, hatched where all of them meet | two to four `keywords` |
| A line that is still at every stage and moves between them | `highlights`, between the start and end year |
| The title's first letter in outline | nothing else to go on |

Two projects in a row use different drawings when their data allows it. Reading a change or a count out of a sentence works for English text; in other languages the other drawings are used.

## Using it

- Click or tap a panel, a row or a skill to open it. **Close**, or Escape, returns it to where it came from.
- Arrow keys move between scenes, Enter opens the one in view.
- An opened case can lead to another: the projects of a job's years, or the cases behind a skill.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which scenes follow the opening, and their order. Remove one to hide it. |
| `featured` | a list of project titles and employers, written as in the résumé | These get a full scene before any other. Empty: the newest projects and jobs, in turn. |
| `scenes` | a whole number from 0 to 20 | How many cases get a full scene. The rest go to the index. |
| `colors` | `ground`, `panel`, `border`, `text`, `muted`, `lamp`, each a hex colour | The palette. `lamp` is the light and the one accent. |

Fonts: Manrope and Instrument Serif Italic (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** panels at 64 percent of the width, on alternate sides, with the title under each. A case fills the window: heading under the key light, drawing beside it, blocks side by side.
- **Tablet (820px):** panels at full width in tall scenes. A case has its drawing under the heading and its blocks as rows, label on the left and text on the right.
- **Phone (390px):** full-width panels and a full-screen sheet with the close button at bottom centre.

The panel on the plinth takes up to 60 percent, to leave the opening sentence its room. On a short window a panel is narrower than 64 percent, so that its title stays on the same screen.

Right-to-left résumés mirror the layout, the drawings and the direction of the light. With reduced motion the light does not travel: the panel in view keeps a still highlight on its top border. Without scripts every case is shown open.

## Not done yet

- The brief names the three project blocks problem, approach and result. A résumé does not say what the problem was, so the first block is "The task". A highlight counts as a result when it says so in English (won, cut, raised, a percentage); with none, the third block is "On record": years, fields and link.
- The brief asks for education notes. A résumé has none, so a row opens to subject, degree and link.
- The brief opens every skill. A skill that no job or project mentions has no cases to list, so it stays a plain cell.
- The interface words (Open, Close, Contact and so on) are in English whatever the résumé's language.
