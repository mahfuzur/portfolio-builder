---
id: 025
slug: wire-ticker
name: Wire Ticker
family: print
origin: new
layout: feed
navigation: scroll
motion: typeon
storytelling: dispatches
complexity: 1
compute: light
---

# Wire Ticker

## Direction

A roll of teleprinter paper feeds down out of a slot at the top of a dark screen, and the news on it concerns one person. The strip is narrow, buff-coloured and continuous. Each item is a dispatch: a slug of two or three words, a dateline giving place and month, a few short sentences in capitals in a worn monospace, and an end mark. The newest dispatch is nearest the slot and is still arriving, a character at a time, with the print head's small pause at every line end. Older ones have already travelled down the roll toward a serrated tear-off edge. Above them all is a standing service message that never changes: the person's name, and one sentence in ordinary words saying who they are.

## Visual identity

- **Palette:** machine dark `#1d1f1e` as surround, paper buff `#eadfc4`, ink `#26221d`, faded ink `#7a7263` for old dispatches and time codes, bulletin red `#b3261e` for priority words, roll shadow `#cfc2a3` under the slot and along the tear edge.
- **Typefaces:** Anonymous Pro for dispatches, Overpass Mono for slugs, time codes and the slot bar's controls.
- **Texture and imagery:** paper with a slight curl shaded under the slot, ink density varied per character, faint horizontal banding, a serrated bottom edge. No pictures of any kind.

## Layout and navigation

One feed. The strip is 72 characters wide and centred, with the slot bar fixed above it holding a status lamp, a clock and a "hold" button. Dispatches run newest first, and scrolling down the roll goes back in time; years are printed in the strip's margin as they pass, and a "to head" link returns to the slot. Past the first twenty, dispatches are folded to their slug and dateline and open on request. On a 390px phone the strip is the full width at 40 characters a line and the slot bar is 44px tall.

## Signature interaction

Reading priority. As on a news wire, each dispatch is ranked: a single FLASH for the moment the person counts as their biggest, BULLETIN for each job, URGENT for projects, and plain routine copy for everything else. The ranking is theirs, so a visitor sees at once what this person thinks mattered.

## Motion

The newest dispatch types at thirty characters a second, hesitating at line ends, and the paper advances one line at a time in small steps. Older dispatches type only their slug and are otherwise already printed. The authored moment is on arrival: the service message is there, the lamp blinks twice, and after a second of idling the head starts on the latest news.

## Storytelling

A life reported as wire dispatches.

| Resume part | Appears as |
| :--- | :--- |
| About | The service message at the head of the roll and a longer "profile" dispatch beneath it |
| Experience | A BULLETIN when each job began and a routine dispatch when it ended, both datelined |
| Projects | URGENT dispatches with a short slug and the result in the final sentence |
| Skills | A "roundup" advisory listing skills in runs divided by slashes |
| Education | The oldest dispatches at the foot of the roll, in faded ink |
| Contact | An "all points" advisory with the links, at the head and again above the tear edge |

## Any person's content

A dispatch is generated for each dated item and sorted newest first; undated items are gathered into one advisory at the foot. Dispatches hold 60 words, and a long account continues as "1st add" and "2nd add", as wire copy does. The roll is as long as it needs to be for many items, and with one job it is simply short. A missing section sends no dispatches. There is one FLASH at most, and none unless the person picks it. A long name wraps at the measure. A wire carries no photo. Capitals are applied in styling, so stored text keeps its case and non-Latin scripts without capitals print as written. Right-to-left scripts start lines at the right with the head travelling leftward, in Noto Sans Mono.

## Accessibility and fallback

Text is stored in sentence case, so screen readers do not spell out capitals, and typing is a visual reveal over text already in the page. Nothing is announced automatically. The "hold" button stops the typing, and with reduced motion everything is already printed. Dispatches are articles headed by their slug, with fold buttons and links reachable by keyboard. At 390px the narrower measure applies. Without scripts the full roll shows unfolded.

## Not this

Typewriter Journal is a first-person diary on separate sheets, read oldest first. Till Receipt prints itemised lines and subtotals on thermal paper, and Changelog is versioned release notes filtered by kind. A marquee crawling sideways across the screen is a different machine altogether.
