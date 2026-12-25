# Music Box

A walnut music box, open on a table. A brass plate in the lid carries the name; a long band of punched paper runs through the box, and beside each cluster of holes a piece of a life is printed. Nothing moves until the visitor turns the crank. Full brief: [166-music-box](../../briefs/166-music-box.md).

The box, its wood, comb, gears and paper are drawn in code. It has no maker's name and no logo.

## What a visitor does

Turns the crank. One turn brings the next note to the comb. The first quarter turn only pulls the paper tight, and then the first tooth sounds.

| | How |
| :--- | :--- |
| Turn the crank | Drag it round in a circle. A tap or a click is one turn |
| Mouse wheel | Over the crank or over the paper |
| Pull the paper | Drag or swipe it; the crank and the gears follow |
| Keyboard | Left and Right are one turn each, held down they go on turning. With the focus on the crank: Up and Down, Page Up and Page Down for sections, Home and End |
| Go to a section | The brass studs. The crank winds the band on to that place |
| Go to a note in sight | Press it |
| Sound | Off until the lever is switched. The same lever mutes it |

Every note has an address (`#fernbank-studio`), so it can be shared.

## What it shows

| On the box | Comes from | Left out when |
| :--- | :--- | :--- |
| Brass plate | `basics.name`, and the first sentence of `basics.summary` if it is 130 characters or fewer, otherwise `label` and place | the sentence, when both are empty |
| Head of the band | `basics.label` and `location`, or "A tune for" and the name | never |
| About | `basics.summary`, `extras.why`, `extras.how` | all are empty |
| Experience | `work`, newest first | there are no jobs |
| Projects | `projects`, each after the job it began in; those without a date are shared out evenly. Then `extras.sideProject` | there are none |
| Skills | `skills`: a rising flight of single holes, one keyword under each. Groups without keywords share one flight | there are none |
| Education | `education`: one pair of holes each | there is none |
| Also | `extras.outside`, `interests`, `extras.next` | all are empty |
| Label glued to the tail | `basics.email`, `url`, `profiles` | all are empty |

A part that is left out is not punched and has no stud. `basics.image` is not used.

**Length.** A bar holds 70 words at most, 56 on a phone, and fewer when the paper is not high enough for them; the note then continues in the next bar. When there are more than twenty jobs, projects or courses, the oldest are gathered into one note headed "Earlier" with a button that opens the list.

## The tune

The tune is generated and means nothing. `tune.js` makes it from the letters of the titles, with nothing random and nothing quoted:

1. The first letter of a word chooses where the word begins; each letter after it goes up or down by one to three steps. A space is a rest.
2. The letters are laid out over at most twelve columns, and long titles go round again lower down, so a long title is a run of chords and a short one a few single notes.
3. There are twenty pitches: five notes to the octave (a pentatonic scale), so any two sound well together. The length of the name sets the key. Each pitch has two of the comb's forty teeth.

The same words always punch the same holes, in any script. Any likeness to an existing melody is chance.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `also`, `contact` | Which parts are punched. Their order on the band is fixed. |
| `sound` | `true` or `false` | Whether the box has the sound lever. |
| `secondsPerTurn` | 0.5 to 6 | How long a turn takes when a key or a tap turns the crank. |
| `colors.walnut`, `brass`, `steel`, `paper`, `ink`, `felt` | a hex colour | The wood; the plate, studs, gears and rollers; the comb and the table; the band; the print; the lining and the small red accents. Keep `paper` and `brass` light and `ink` and `walnut` dark. |

Fonts: Playfair Display and Karla (both SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's system fonts.

## Widths

- **Desktop (1280px):** the paper runs across the table to both edges of the window. Holes lead, text follows, and the comb stands to the right of the text being read.
- **Tablet (820px, upright):** the box fills the width, the lid and the band are taller and the print is larger.
- **Phone (390px):** the comb comes in two halves, high notes and low notes, with the words between the two rows of holes. The crank is a 64px wheel at the lower right.

The page is one screen. The box grows in a large window, and on a short phone the lid is lower so that the paper keeps its height. In a window too low for the box the page scrolls.

## Other states

- **Right-to-left résumés** feed the band the other way, with the crank on the left.
- **Reduced motion:** teeth, gears and crank stand still and the band steps one whole note at a time.
- **Scripts off, and in print:** the lid, and under it every note with its holes, one below the other, the "Earlier" lists written out.

## Not done yet

- On a phone, skills are a list between the rows of holes instead of one under each hole: there is no room for words under a hole there.
- The head of the band has one hole on a wide screen and a few more on a phone, so the count of holes printed there can differ.
- The page's own words ("Turn the crank", "Experience") are in English only.
