# Neon Signs

A brick wall at night, crowded with glass-tube signs. Only the name burns; every other sign is grey glass until the visitor comes near, and then it stutters, catches, and lights a painted notice beside it. Full brief: [178-neon-signs](../../briefs/178-neon-signs.md).

## What it shows

| Sign | Lights | Comes from | Hidden when |
| :--- | :--- | :--- | :--- |
| The name, in pink script | One sentence and the trade, always lit; a longer paragraph when approached | `basics`, `extras.why` (and `extras.how` when there are no skills) | never; the parts below it disappear when empty |
| Arrow, amber | A list of jobs, newest at the arrowhead | `work` | there are no jobs |
| Star, cyan | One panel per project, lit in turn | `projects` | there are no projects |
| Open hand, pink | Skills in up to three columns, and how the person works | `skills`, `extras.how` | there are no skills |
| Book, amber | Schools, courses and years | `education` | there is none |
| Moon, pink, "After hours" | Life outside work, the side project, what comes next | `extras.outside` (or `interests`), `extras.sideProject`, `extras.next` | all are empty |
| "write", cyan | Email, website and profiles | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

The arrow is as long as the list beside it. Seven jobs and six projects are painted at once; a small "Earlier" or "More" tube lights the rest. A missing part leaves no dead sign, and the others take its place on the wall.

## Using it

- **Mouse:** a sign lights when the pointer comes to it or its notice, and burns on for a second after the pointer has gone to another. Click to keep it on.
- **Keyboard:** Tab lights a sign, Enter keeps it on, Escape puts everything out.
- **Touch:** a tap lights a sign and puts out the one before. A second tap keeps it on. A tap on a dark notice only lights it, so nobody follows a link they could not read.
- **Fuse box:** "All signs" lights the whole wall. "Buzz" turns on a quiet hum; it is off until asked for.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `after`, `contact` | Which parts are on the wall. Remove one to hide it. The name always stays. |
| `lit` | a list of the same names | Signs already kept on when the page opens. |
| `flicker` | `true` or `false` | `false` makes signs come on at once, and the name never drops a letter. |
| `colors.pink`, `colors.cyan`, `colors.amber` | a six-digit hex colour | The three tube colours, with their light on the bricks. |

Fonts: Sacramento, Tilt Neon and Barlow Semi Condensed (SIL Open Font License), loaded at build time and served from your own site.

## Light and motion

- A sign makes two false starts 380ms apart and is steady after 760ms. The brief asks for about 500ms and two or three starts; this is slower so that nothing flashes more than three times in a second. Only one sign on the wall may stutter in any 1.3 seconds: the next one simply comes on.
- One letter of the name fails for an instant every seventeen to twenty-three seconds.
- With reduced motion, signs come on at once and no letter fails.
- With scripts off, every notice is lit. If the script never arrives, the wall lights itself after four seconds.

## Widths

- **Desktop (1280px):** three columns around the name, the arrow down the right side, the hand and star below.
- **Tablet (820px):** "write" and the name across the top, then book and moon beside the arrow, then the hand, then projects in two columns.
- **Phone (390px):** one tall wall with the signs hung left and right. "write" is lit from the start.

## Not done yet

- Sacramento covers western European letters. A name with any other letter is drawn whole as a glowing outline of the system face, and in joined scripts such as Arabic the outline shows small bright marks where letters meet. In that face no letter fails.
- The section words on the signs are in English.
- On a wide screen, opening "Earlier" on a very long list of jobs leaves bare brick to its left, because the projects stay below the list.
