# Radio Dial

A table radio from the valve era, lit from inside. The names printed on its tuning scale are the parts of one person, and what a station has to say is read in warm light on the speaker cloth. Full brief: [119-radio-dial](../../briefs/119-radio-dial.md).

The set, its cabinet, its grain and cloth, and its maker's name are drawn and invented for this design.

## What a visitor does

Tunes. Between stations the cloth shows the nearest one with most of its letters replaced by dots, and the letters fill in as the pointer closes on it. Close to a station the pointer is pulled onto it: the lamp brightens behind the name, the shadow in the green tuning eye shuts to a bright wedge, and the words hold still.

| | How |
| :--- | :--- |
| Turn the dial | Drag the big knob round, or slide the thumbwheel on a phone. A mouse wheel over the knob or the glass works too |
| Sweep | Drag along the glass. Let go near a station and it is caught |
| Go straight to a station | Press its name on the glass, or Tab to it and press Enter |
| Keyboard | Left and Right tune finely, Page Up and Page Down go from station to station, Home and End to the ends, `B` changes band |
| Read on | The amber lamp under the text turns the page |
| Text size | The knob marked Volume, in four steps |
| Skills | The printed card propped against the set. Its station names tune the radio |
| Hiss | Off until switched on. The sound is made in the browser; nothing depends on it |

Every station has an address (`#fernbank-studio`), so it can be shared.

## What it shows

| On the set | Comes from | Left out when |
| :--- | :--- | :--- |
| Brass plate | `basics.name` | never |
| Sentence along the top of the glass | the first sentence of `basics.summary` if it is 120 characters or fewer; otherwise `label`, then the newest job, then the place | all are empty |
| About, at the low end | `basics.label`, `location`, the rest of `summary`, `extras.why`, `extras.how` | all are empty |
| "Early broadcast" | `education`, one station each | there is none |
| The middle of the band | `work`, one station each, oldest first | there are no jobs |
| Fainter names marked with a dot | `projects`, each after the job it began in (spread evenly when there are no dates), then `extras.sideProject` | there are none |
| After hours | `extras.outside`, or `interests` | both are empty |
| Up next | `extras.next` | it is empty |
| Contact, at the top, with the widest reach | `basics.email`, `url`, `profiles` | all are empty |
| Station card | `skills`, and the jobs and projects whose text or keywords mention one of them | there are no skills |

**Spacing.** Jobs that followed one another sit close together. A pause of more than nine months, or two job titles with no word in common, leaves a wider stretch of empty air. The years under the scale are the years jobs and studies began; the other divisions have no numbers.

**Bands.** The glass carries twelve names, or seven when it is narrow. With more, a switch appears and the stations are shared out in order: two bands are called Early and Recent, more are numbered, each with its years. The brief describes two bands; a long résumé on a phone needs up to five, so the switch steps through as many as it takes. Contact is on every band.

**Pages.** The cloth holds sixty words, or fewer when the window or the text size leaves less room.

`basics.image` is not used, as the brief asks.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `more`, `contact` | Which parts are on the air. `more` is "After hours" and "Up next". Their order on the band is fixed. |
| `warmup` | `true` or `false` | Whether the lamp warms up and the first station drifts into tune when the page opens |
| `hiss` | `true` or `false` | Whether the set has the hiss switch |
| `colors.cabinet`, `cloth`, `glow`, `pointer`, `eye` | a hex colour | The wood, the speaker cloth, the lit glass, the pointer and the tuning eye. Keep `glow` light: the names on it are dark brown |

Fonts: Julius Sans One, Crimson Pro and Forum (all SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's system fonts.

## Widths

- **Desktop (1280px):** a wide set, cloth on the left, glass, plate and controls on the right.
- **Tablet (820px, upright):** a tall set with round shoulders, the cloth in the arch and the scale across its middle.
- **Phone (390px):** a hand-held set, scale on top, cloth in the middle, and a 56px thumbwheel along the bottom in place of the knob.

The page is one screen. In a window too small for the controls it grows a little and scrolls.

## Other states

- **Right-to-left résumés** put the low end of the band on the right and reverse the knob.
- **Reduced motion:** no warm-up and no drift, the pointer goes straight to its place, and the static is still.
- **Scripts off:** a still set with the first station on, and every station and the skills written out beside it. The names on the glass link to them.

## Not done yet

- On a phone the cloth takes about two fifths of the screen, not the half the brief gives it: four rows of names that can be pressed need the height.
- With scripts off on a phone, the glass names only the first band's jobs, schools, About and Contact; the marks of the others are there without a name.
- On phones narrower than about 380px, two names on the glass can touch when several long ones sit close together.
