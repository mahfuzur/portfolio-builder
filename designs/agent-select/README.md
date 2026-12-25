# Agent Select

Choose your operative, except there is only one, seen in every role they have held. A hard diagonal edge splits the screen: a roster of angular tiles on one side, the full profile of the chosen role on the other, and a button that confirms the choice. Full brief: [092-agent-select](../../briefs/092-agent-select.md).

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Banner | `basics.name`, and the first sentence of `basics.summary` (or of `extras.why`, or `basics.label`) | never; the sentence goes when all are empty |
| "Profile", the first tile | `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`), `next`; `skills` as its loadout | never |
| One tile per job | `work` | there are no jobs |
| "Side operations" | `projects`, then `extras.sideProject` marked "On the side" | both are empty |
| "Training" | `education`, one slot per course | there is none |
| Confirm button and its panel | `basics.email`, `url`, `profiles` | all are empty: with nobody to write to there is nothing to confirm |

There is no portrait and `basics.image` is not used. Each role has a crest instead: two letters cut from one of eight plates. The letters come from the first two words of the title, or from a one-word title and the employer.

### Loadouts

Each role has up to four slots; the rest is listed as text beneath. `model.js` fills them from the résumé alone:

1. Every highlight is a slot. It is titled by the project it names, or else by the skill it names. A highlight that names neither keeps its sentence, with no title and a plain slash for a mark.
2. Skills named in the job's own summary fill what is left, then a project's keywords.
3. "Names" means that all the telling words of the skill are there, ignoring endings ("Waterfronts" finds "waterfront") and words that suit any trade, such as "design".

So a skill is never claimed for a job that does not mention it. To get fuller slots, mention your skills in your highlights. The same skill wears the same mark in every role.

## What a visitor does

| | Keyboard | Mouse or touch |
| :--- | :--- | :--- |
| Change role | Up, down, Home, End | Click a tile; on touch screens swipe the profile, on a phone also the chevrons |
| Choose a slot | Left, right | Click it |
| Confirm the role | Enter | Confirm |
| Go back | Escape | Release, or another tile |

- **Changing role** shuts seven blades over the profile and opens them on the new one, in 220 milliseconds.
- **Choosing a slot** underlines the words that earned it. If the skill or project turns up in another role, that tile is outlined and the profile offers a way there.
- **Confirming** dims the roster and stamps the crest over the contact links. The email link carries the role as its subject line.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `training`, `skills`, `contact` | What is shown. The order is fixed. Without `skills`, slots are titled by projects and keywords only. |
| `opening` | `true` or `false` | The opening, in which the blades part on the name and then on the screen. The first key, click or touch skips it. |
| `colors.ground`, `panel`, `text`, `red`, `slate`, `teal` | a six-digit hex colour | The palette. Text on red is always near-black, so keep `red` bright. |

Values that are not valid are ignored.

Fonts: Rajdhani and Titillium Web (SIL Open Font License), loaded at build time and served from your own site. Other scripts use a face from the visitor's own device, without the capitals.

## Widths

- **Desktop (1280px):** roster 36 percent, profile the rest, slots two by two, the keys named at the foot. From 1600px everything is a quarter larger.
- **Tablet (820px):** the name runs across the top and the split starts beneath it. Crest above title, slots in one column.
- **Phone (390px):** the diagonal lies down across the top of the profile, and the roster is a strip of tiles along the bottom under the chevrons and the button.

The screen itself does not scroll; the roster and the profile scroll inside it. A window too low for that scrolls as a page. Right-to-left résumés mirror the whole screen, the diagonal and the left and right keys.

With reduced motion there are no blades and no opening. Without scripts, and on paper, every role is printed in full, in order, with the contact links at the end.

## Not done yet

- The interface's own words ("Loadout", "Confirm", "Side operations") are English in every script.
