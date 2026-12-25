# Flow Field

An almost empty dark screen with a name in the middle and a faint grain that turns out to be moving. Several thousand fine particles follow currents nobody can see. The pointer is a small warm light, and wherever it goes the dust shines, streaks and goes on glowing for a second as it is carried off, which is how a visitor finds out which way everything runs. Each section of the résumé is a current of its own shape. Full brief: [191-flow-field](../../briefs/191-flow-field.md).

## What a visitor does

- **Rests the light on a name at the edge.** After 0.6 seconds the section wakes: the whole current bends into a new pattern in a second and a half, and that section's words brighten in the calm middle. A click or a tap wakes it at once.
- **Sweeps the light over the pattern.** The stream it touches glows from end to end and prints what it stands for along its course: a job on its lane, a project in the eye of its whirlpool, a skill group along its branch. What has been printed stays, dimmer, so sweeping fills in the map.
- **Points at an entry in the text.** The light goes to that entry's stream. Pressing a stream does the reverse, and turns the text to its entry.
- **Goes back** with the small name above the text, or with Escape.
- **Holds it still** with the button in the corner. The dust is then replaced by still streamlines that the light brightens.

**By touch:** a finger on the dark is the light. A tap on a name wakes the section. Scrolling the text carries the light from stream to stream, and when nothing is touched it goes round the streams on its own.

**By keyboard:** Tab goes through the names and, after each, the links of its section, and the section wakes as it is reached. On a name, left and right go to the other names, down and up step the light through the streams.

## What the currents are derived from

| Section | Current | Made from | Left out when |
| :--- | :--- | :--- | :--- |
| Opening | A slow swirl round the name | nothing but the size of the words | never |
| About | The same swirl, round `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`) and `next` | the size of the words | all are empty |
| Experience | Parallel lanes, newest uppermost, parting round the words | one lane for each job in `work`. There are seven at most: with more jobs the oldest share the last one, marked "Earlier" | there are no jobs |
| Projects | Whirlpools | one for each of the first eight `projects`, with `extras.sideProject` last | both are empty |
| Skills | A fan from one source at the foot | one branch for each group in `skills`. There are eight at most: the last then stands for "3 more" | there are none |
| Education | One rising column, like warm air | `education`, newest highest; the first six are printed on it | it is empty |
| Contact | Everything drains to one point | `basics.email`, `url`, `profiles`, set at that point | all are empty |

A current says what kind of thing a section is and how many there are, and nothing else. **It rates nothing.** All streams of a section have the same width, the same speed and the same brightness: a longer job, a bigger project or a skill with more words gets no more water than the next. The two light colours, warm and cool, take turns so that neighbours can be told apart. The slight unevenness in every current is random, seeded with the name, so the same person always has the same water. Where the calm middle ends is measured from the text itself.

Every word printed on a stream is also in the text block, which lists all entries, including those that share a stream or have none. A project or a course with a start and no end says "from 2021", because nothing says it is still going on. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections there are, and in what order their names stand. |
| `names` | `{ "projects": "Buildings" }` | Another name for a section, up to 24 letters. |
| `particles` | a number, 500 to 9000 | How many there are on a 1280px screen. A phone gets a quarter, a very wide screen up to a quarter more. |
| `dwell` | milliseconds, 200 to 3000 | How long the light rests on a name before it wakes. |
| `colors.ground`, `text`, `edge` | hex colours of 3 or 6 digits | The dark, the words, the names at the edge. A set in which the words stand out less than 7 to 1, or the names less than 4.5 to 1, is ignored. |
| `colors.unlit`, `warm`, `cool` | hex colours of 3 or 6 digits | Particles in the dark, and the two colours of lit ones. `warm` is also the light and the focus ring. |

Fonts: Instrument Serif and Instrument Sans (SIL Open Font License), loaded at build time and served from your own site. Letters they lack use the visitor's own fonts.

## Widths

- **Desktop (from 1100px):** words in the middle, names in two columns at the edges, the current all round.
- **Tablet (820px):** the opening is centred. In a section with streams the current has the upper half to itself and the words the lower, with the names beside them in reach of the thumbs.
- **Phone (390px):** the same halves, with the names in two rows of 48px along the bottom.
- **A phone on its side** has the words on one half and the current on the other.

With a right-to-left name the names swap sides and the lanes run the other way.

## How it runs

`model.js` turns the résumé into sections and streams. `currents.js` is the geometry: it samples a field every 12px. `dust.js` moves the particles through it and draws them with WebGL 2, `still.js` draws the streamlines, `Prints.jsx` sets the words on the streams.

In headless Chrome on a laptop it kept to 60 frames a second with 6,000 particles at 1280px, and at phone size with the processor slowed four times. The drawing stops when the page is hidden or out of view, and a computer that cannot keep up gets fewer particles.

## When something is missing

- **Reduced motion:** all sections stand one under another, each over a still drawing of its current with every stream already printed. Nothing moves by itself.
- **No WebGL:** the same still drawings, on the one screen.
- **No scripts, or none that arrive:** quiet type on the dark, all sections in order, with the names as links.

## Not done yet

Nothing in the brief is missing, but three things are done differently:

- The brief puts still streamlines on the one screen for reduced motion. Here those visitors get the sections stacked, so that no text has to be woken.
- On a tablet and a phone the patterns made of streams lie above the words, because there is no room beside them.
- When nobody holds the light it moves along the current by itself, so that touch visitors see what it does.
