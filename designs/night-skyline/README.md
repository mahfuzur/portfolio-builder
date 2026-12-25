# Night Skyline

A town seen across a river at dusk. Its buildings are the person's jobs, projects and schools, dark until somebody passes over them. Then the windows come on floor by floor, the sky above fills with what happened there, and the light lies broken on the water. Full brief: [149-night-skyline](../../briefs/149-night-skyline.md).

The town is drawn in code and is no real place. No building copies a landmark, and the only words on the buildings come from the résumé (and "Home" and "Contact").

## What stands for what

| In the picture | Stands for |
| :--- | :--- |
| Height of a tower | how many lines the résumé has for that job: the role, the summary, then each highlight. One line is one storey. Nothing else: not rank, not importance, not years. |
| Height of a storey | how tall the tallest tower is, so that it always fits. It is the same in every tower. |
| Width | room for the sign. A longer name gets a wider building. |
| Shape of a roof | nothing. The shapes take turns, so neighbours differ. |
| Crane | a start date and no end date |
| Lit window | the pointer, the keyboard or a finger is on that building, or its colour is switched on |
| Colour of a window | a skill family, on a floor whose line names one of its skills. Two families on one floor share the windows. |
| Cream window | a line that names none of the skills. When the résumé has no skills, every window is warm. |
| Lamp in the little house | home. It is always on. |
| Trees, hills, clouds, stars | nothing |

## What it shows

| Part of the town | Comes from | Left out when |
| :--- | :--- | :--- |
| Name in the sky | `basics.name`, `label`, `location`, the first sentence of `basics.summary` | each on its own |
| The house | `basics.summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | with nothing to say it stays as a lit window that does not open |
| Towers, newest nearest the name | `work`, at most twelve floors. The top floor of a fuller one lists the rest. | there are no jobs |
| Lower buildings: a covered bridge, a clock tower, a hall, a workshop, a glasshouse, a pavilion | `projects`, at most four floors, so that they stay below the towers | there are none |
| Boathouse | `extras.sideProject` | it is empty |
| Old quarter: gables and a dome | `education` | there is none |
| Lighthouse, a window for each address | `basics.email`, `url`, `profiles` | all are empty |
| Three switches on the near bank | `skills` | there are none |

`basics.image` is not used.

**A project stands beside a tower** when the `belongs` setting says so, when the job's own text names the project, or when that job covers at least half of the project's dates. Its panel says which of these it was. A project with none of them stands in a row after the towers.

**A floor has a skill** when its line contains the skill's name ("Waterfront" and "Waterfronts" count as one, "drainage" counts as "Grading and drainage", names of three letters or fewer must match their capitals). Skills from the `used` setting, and project keywords that are skills, light the ground floor.

**Three families.** The first three skill groups take warm, cool and teal. Further groups take turns, so one colour may stand for two groups; its switch and its panel name both. The `families` setting overrides this.

## Using it

- **Pass over a building** to light it. Move up and down to pick out a floor and its line; pass over a line to pick out its floor. Click to keep it on.
- **On a touch screen**, swipe the town and tap a building. On a phone the panel docks at the top.
- **Choose a window colour** on the bank to light every window of that family across the town. The outline at the top marks where they are, and the panel has a button for each building.
- **Travel** with the wheel, by dragging, with a swipe, or by pressing the outline.
- **Keyboard:** Tab enters the town. Left and right move between buildings, up and down between floors, Home and End go to the ends. Tab goes on to the links in the panel. Escape puts the light out.
- **Contact** in the corner goes to the lighthouse. **Read as a list** has everything as plain text.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `side`, `skills`, `education`, `contact` | Which parts are in the town. Their order is fixed. |
| `opening` | `true`, `false` | Whether the newest building lights itself once at the start, to show how it is done. |
| `used` | `{ "Employer, project or school": ["Skill", ...] }` | Skills you say belong to a building. The ones here belong to the sample résumé: replace them with your own. Names that match nothing are ignored. |
| `belongs` | `{ "Project": "Employer" }` | Which tower a project stands beside. |
| `families` | `{ "Skill group": "warm" }`, or `"cool"`, `"teal"` | The window colour of a skill group. |
| `shapes` | `{ "Project": "bridge" }`, or `"clock"`, `"hall"`, `"works"`, `"glass"`, `"pavilion"` | The kind of building a project is. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | The end the town starts at. `auto` starts it at the right when the name is in a right-to-left script. |
| `colors` | `sky`, `horizon`, `building`, `warm`, `cool`, `teal` | Hex colours of 3 or 6 digits. Anything else is ignored. |

Fonts: Josefin Sans and Mulish, with Noto Sans Arabic and Hebrew for letters they lack (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the name and the panel share the sky. The panel stands over its building, or beside it when it is too long for the sky above.
- **Tablet (820px):** a taller sky, larger buildings, and the bank in two rows. The panel stands over the building.
- **Phone (390px):** the name on two lines, the town below it, and the panel docked at the top with the lit building in the middle under it.

## How it runs

Each building is one small SVG; all lighting is a change of opacity in CSS, and nothing runs while nobody touches the page. With reduced motion a building's windows switch on together and nothing fades. Without scripts the skyline stands still with every window lit, each building links to its text, and the list follows below. The list is also what is printed.

## Not done yet

- Long signs stop after two lines on the building. The panel and the list have the whole name.
- A panel that is too long for the sky above its building stands beside it, over its neighbours.
- On a phone held sideways an open panel covers part of the bank until it is closed, and neighbouring signs can touch.
- The brief has three window lights. Cream is a fourth, for lines that name no skill, so that a colour always means one.
- Chinese, Japanese, Korean and other scripts outside the fonts above use the visitor's own fonts.
- The design's own words are English.
