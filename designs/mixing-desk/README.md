# Mixing Desk

A recording console under low studio light. Each channel is a skill, each job and project is a patch, a saved setting of all the knobs, and the knobs decide how brightly each line of the track sheet is lit. Full brief: [159-mixing-desk](../../briefs/159-mixing-desk.md).

There is no sound of any kind.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Strip of tape along the lower edge | `basics.name`, `basics.label`, `basics.location`, the first sentence of `basics.summary` | never: the name is always there |
| Channels, with the group name engraved above | `skills`: a channel for each keyword, or for a group that lists none | there are no skills; the master then takes the room |
| "Intro" on the selector and the sheet | the rest of `basics.summary` | there is no summary |
| Job patches | `work` | there are no jobs |
| Project patches | `projects`, then `extras.sideProject` | there are neither |
| Notes, at the foot of the sheet | `extras.why`, `how`, `next`, `outside` (or `interests` when there is no `outside`) | all are empty |
| Education rack | `education` | there are no schools |
| Outputs | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

The switch is there only when there are both jobs and projects, and the selector only when there is more than one patch. `basics.image` is not used.

## What each control does

- **A channel's knob** lights the work. Turn it up and every job and project that used the skill brightens on the track sheet; turn it down and they dim. A line takes half its light from its highest skill and half from the average of all its skills. The knob is where the visitor, or a patch, has put it. It is not a rating, and no number is shown for it. It turns by dragging up or down, by the wheel, with the arrow keys, Page Up, Page Down, Home and End, and a press or tap (or Enter) sends it to the other end.
- **The selector** sets a patch: every knob goes up for a skill that job or project used and low for the rest. The intro raises them all. It turns by dragging round it, by pressing a number, by the wheel, with the arrow keys, or with the two round buttons.
- **The switch** changes the selector between jobs and projects, and remembers where each was left.
- **Set it back** appears in the window once a knob has been moved by hand.
- **A line on the track sheet** can be pressed too. It sets that patch and opens its story.
- **Education rack** pulls out a rack with one module for each school.

## What the lamps are counted from

- **The ring** round a knob shows where the knob is, and nothing else.
- **The meter** above it is a count. Each green lamp is one job that used the skill and each amber lamp is one project, so three lamps mean three entries in the résumé. The knob only makes them brighter or fainter. If a skill has more than twelve entries, every lamp stands for more than one and the legend says so.
- **The red lamp** is on when the patch that is set used that skill.

## Which work used which skill

A résumé does not link skills to jobs, so the design does two things:

1. It reads the texts: position, summary and highlights of a job (not the employer's name), and name, description, highlights and keywords of a project. A skill must appear whole, compared without word endings; "Grading and drainage" is named by either half. Names of three letters or fewer must match their capitals.
2. It adds what the `tags` setting says.

Text matching finds little in most résumés, so fill in `tags` yourself. If nothing is tagged at all, the rings and meters stay dark and the patches still open their stories.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `side`, `contact` | Which parts exist. The name always shows. |
| `tags` | `{ "Skill": ["Employer or project", ...] }` | Which work used a skill, by name. Names that match nothing are ignored. The ones here belong to the sample résumé: replace them with your own. |
| `sweep` | `true` or `false` | Whether the first patch set runs every knob down together and then settles them one by one. |
| `colors` | `console`, `tape`, `amber`, `green`, `red`, `legend`, each a hex colour | The metal, the tape, the ring lamps and window, the job lamps, the patch lamps, the engraving. |

Fonts: Rajdhani, Caveat and Archivo, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for letters those lack (all SIL Open Font License).

## Many skills

Channels come in banks of eight. The desktop shows two banks at a time, with buttons for the other two. The tablet shows all of them and the phone puts them in one row that swipes. Beyond thirty-two, what is left of each group shares a channel, and its skills are written out under the bank.

## Widths

- **Desktop (1280px):** channels, master and track sheet side by side, the tape below. The sheet scrolls inside its clipboard.
- **Tablet (820px):** channels across the top, the tape, then the master beside the sheet. The page scrolls and the master stays in view.
- **Phone (390px):** tape, master, four channels that swipe sideways, sheet. The window has a link down to the story it names.

With scripts off the track sheet prints in full, every bank is on show, the tape is at the top and the education rack stands open below.

## Not done yet

- The desk's own words ("Track sheet", "Outputs") are in English whatever the résumé's language.
- The brief gives each résumé one tape: name, sentence, then the skills. Here the skills have their own strips under their channels, because two rows of channels need two strips.
- The brief gives no place to how the person works, what they want next or life outside work. They are notes at the foot of the sheet.
