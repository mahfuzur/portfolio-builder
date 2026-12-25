# TV Channels

A television in a wooden case on tapered legs, in a teal room, with a printed page of listings beside it. The knob has one click stop for each channel, and each channel is a programme about one part of the person. The set comes on at a test card made for this design. Full brief: [120-tv-channels](../../briefs/120-tv-channels.md).

## What a visitor does

| | Mouse or finger | Keyboard |
| :--- | :--- | :--- |
| Change channel | Drag the knob round, press a number beside it, press the knob for the next stop, or roll the wheel over it. Or press a line in the listings | `Up` and `Down`, or a number. With ten channels or more, `1` waits a moment in case `10`, `11` or `12` is meant |
| Next card | Press the glass, or Next on the set | `Space` or `Right` |
| Card before | Back on the set | `Left` |
| Sound, off at first | Sound on the set: a clunk and a breath of static, made in the browser | the same button |

After the last card of a programme, Next goes on to the next channel, so the whole site can be read with the space bar. The knob is a slider for assistive technology, so when it has the focus `Left` and `Right` turn it as well. Each channel has an address (`#channel-3`).

## What it shows

| Programme | Comes from | No channel when |
| :--- | :--- | :--- |
| Test Card (About) | the name, the first sentence of `basics.summary` (or the `label`, the current job or the place), then the rest of the summary on station cards with `label` and `location` | always there |
| The Work Report (Experience) | `work`: for each job a headline card with the years, then its summary and highlights | there are no jobs |
| On the Stand (Projects) | `projects`, then `extras.sideProject`: each a maker's model on a stand with captions | there are none |
| Lesson Hour (Skills) | `skills`: each group a diagram, its keywords as the labels, six to a card | there are none |
| The Long Reel (Education) | `education`: a certificate card each | there is none |
| A Chair Each (In conversation) | `extras.why`, `how`, `outside` (or the names in `interests`), `next`, as four questions and answers | all are empty |
| Closedown (Contact) | `basics.email`, `url`, `profiles`, with the name and place, on an envelope, four links to a card | there are no links |

The brief's table has no place for `extras`. The side project joined the makers' programme, and the rest became the conversation.

**How it fills up.** A caption holds 24 words, or 170 letters, and long text runs over more cards. A programme holds eight cards with its title card, then goes on as part two on the next stop. The knob takes twelve stops. Beyond that the longest programmes lose their last parts, and what they held is printed on the back of the listings ("Over the page").

**The drawings** say nothing about the person. The models are abstract, the diagrams are a plant, a teapot, gears, layers and an umbrella, and the building in the bulletin is one of six, picked by the employer's name, so an employer always has the same one. `basics.image` is not used: the test card holds initials or a drawn object.

The set, its maker, the programmes and the test card are invented.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `talk`, `contact` | Which channels there are. Without `about` the test card stays, with no text from the summary. |
| `emblem` | `initials`, `cup`, `bird`, `leaf`, `key`, `kite`, `house` | What stands in the ring of the test card. |
| `maker` | a text, 18 letters at most | The maker's name on the set. An empty text leaves it off. |
| `programmes` | for example `{ "work": "The Long Shift" }` | Your own programme titles, by section name. |
| `colors.case`, `dark`, `white`, `yellow`, `teal`, `red`, `wall`, `floor` | a hex colour, `#rgb` or `#rrggbb` | The wood, the screen and ink, the paper and light, the three test-card colours, and the room. |

## Widths

- **Desktop (1280px):** the set on its legs with the listings leaning on the wall beside it. The scene scales with the window.
- **Tablet (820px):** the set above, and the listings open in two columns on the carpet in front of it.
- **Phone (390px):** the screen across the full width, a 120px knob under it with a key on either side, and the listings as a sheet that slides up. Held sideways, the screen takes the height and the knob stands beside it.

## Motion and fallbacks

Snow lasts a quarter of a second and never comes twice within 0.7 seconds: turned faster than that, the set cuts from picture to picture. With reduced motion there is no switching on, snow or roll, and nothing moves. With scripts off, the listings page carries every caption beside a still test card. If scripts are on but do not arrive, the captions appear by themselves after six seconds.

## Fonts

Righteous (titles), Outfit (captions and listings) and Silkscreen (the number in the corner of the screen), with Noto Sans, Noto Sans Arabic, Hebrew, Devanagari and Bengali for those scripts. All under the SIL Open Font License, loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Not done yet

- The page's own words (programme titles, the four questions, "Next") are in English only. The titles can be changed in the settings.
- The barrel curve is drawn into the pictures; the words on them stay straight, so that they are sharp and can be selected and read aloud.
- The brief draws only the screen and knob on a phone. This one also has the Back, Next and Sound keys, so that no card needs a press on the glass.
