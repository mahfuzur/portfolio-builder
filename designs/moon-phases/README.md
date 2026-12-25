# Moon Phases

Eight moons in a level row across a night sky, from new to full and back. A gold ring rests on one of them. Sliding it along the row moves the edge of the light across the moon inside it, and the text below changes with the phase. Full brief: [188-moon-phases](../../briefs/188-moon-phases.md).

**The phases are only a way of ordering the page.** Which part of the résumé hangs under which moon says nothing about the person: a waning moon is not a decline, a dark moon is not an absence, and no phase rates the years listed under it. The page makes no use of astrology, and shows no dates, ages or times of real moons.

## What a visitor does

| | How |
| :--- | :--- |
| Slide the ring | Drag it along the row. Let go and it settles on the nearest phase that has something in it |
| On a phone | The ring stays in the middle and the moons are pulled under it. A quick flick carries one further |
| Go straight to a phase | Press its moon, or Tab to it and press Enter |
| Keyboard | With the ring focused: arrow keys one phase, Home and End to the first and last |
| Trackpad | Swipe sideways over the row |
| Read straight on | The line at the end of each chapter leads to the next phase, and from the last one round to the first |

Every phase has an address (`#projects`), so it can be shared. Tabbing on through a chapter's links goes into the next chapter, and the ring follows.

## What it shows

| Phase | Chapter | Comes from | Empty when |
| :--- | :--- | :--- | :--- |
| New moon | About | `basics.label`, `location`, what is left of `summary` after its first sentence, `extras.why` | all are empty |
| Waxing crescent | Education | `education` | there is none |
| First quarter | Earlier work | the older half of `work` | there are no jobs |
| Waxing gibbous | Recent work | the newer half of `work` | there are fewer than two jobs |
| Full moon | Projects | `projects` | there are none |
| Waning gibbous | Skills | `skills` | there are none |
| Last quarter | More | `extras.how`, `extras.outside` (or `interests`), `extras.sideProject` | all are empty |
| Waning crescent | Contact | `extras.next`, `basics.email`, `url`, `profiles` | all are empty |

- The line under the name is the first sentence of `basics.summary` when it has 170 characters or fewer, otherwise `label`.
- A phase with nothing in it is still drawn, because a cycle cannot skip, but it is dimmed, has no name and no heading, and the ring glides past it. The page opens on the first phase that has something. With a name and nothing else there is a sky, a row of moons and no text below.
- With an odd number of jobs the extra one goes to the earlier half. A single job stands under the first quarter, and its chapter is called Work. Each half lists its newest job first.
- A chapter lists five entries; the rest open under "Show all".
- A long name is set smaller so that it takes two lines.

`basics.image` is not used: the only portrait is the moon's.

## How the moon is drawn

`moon.js` makes up a height map from a fixed seed: some 430 craters, a few dark plains and two young craters with pale streaks. It is not a copy of the real surface and no photograph is involved. Once, after the page has opened, it works out for every point which way the ground faces and how high the land stands towards the sun on either side. Lighting the disc from any angle is then quick enough for every frame, and the shadows are real ones: long near the edge of the light, gone at full moon. Rims glint a little more while the ring is moving.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `more`, `contact` | Which chapters exist. A chapter left out leaves its moon dimmed. The order is fixed by the phases. |
| `opening` | `true` or `false` | Whether the edge of the new moon catches the light once as the page opens |
| `colors.sky`, `lit`, `shadow`, `text`, `accent`, `quiet` | a six-digit hex colour | The sky, the lit and unlit moon, the text, the ring and links, and the quiet labels. Keep `sky` dark: the moonlight on it is a pale wash |

Fonts: Italiana and Manrope (both SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's system fonts.

## Widths

- **Desktop (1280px):** the whole row, with the waiting moons fixed in their places and the text hung under its own moon as far as the page is wide enough.
- **Tablet (820px, upright):** the whole row, with smaller moons that part around a ring of about 190px.
- **Phone (390px):** three moons at a time, pulled under a ring that stays in the middle. Used up to 719px.

## Other states

- **Reduced motion:** the ring goes straight to its place and the moon in it shows whole phases only, one fading into the next. No sweep, no opening, no glint.
- **Right-to-left names** turn the row round and light the moon from the other side.
- **No canvas:** eight flat drawn moons in the right phases.
- **Scripts off, or failing to load:** the flat moons, with every chapter open below. The moons are links to them.
- The moonlight on the sky changes with the phase; the colour of the text never does, and its contrast was measured against the brightest sky.

## Not done yet

- The brief suggests awards, writing or volunteering for the last quarter. The résumé format has no such lists, so it holds how the person works, life outside work and the side project.
- Chapter names, phase names and buttons are in English whatever the language of the résumé.
- On a tablet the waiting moons shift sideways as the ring passes, where the brief has them hold still. Their light does hold still.
