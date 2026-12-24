---
id: 078
slug: trophy-shelf
name: Trophy Shelf
family: screen
origin: draft
layout: sidebar
navigation: filter
motion: glow
storytelling: achievements
complexity: 2
compute: light
---

# Trophy Shelf

## Direction

Picture a collector's display room rendered as software: green baize, brass fittings, glass that catches light. Down the left runs the collection, a list of everything this person has done, one engraved plate per job, project or course. At the head of that list is a name plate with the person's name and a sentence about them. The larger pane to the right shows whichever entry is selected: a banner drawn from its title, its story, and beneath it a shelf of small medallions, one for each thing actually achieved there. Medallions sit dull until the entry has been read, then warm to brass one after another. Filter chips above the list narrow the collection by kind, by year or by skill, and the shelf answers by lighting only what matches.

## Visual identity

- **Palette:** baize `#10261f`, pane `#173329`, ivory text `#efe9d8`, brass `#c9a24b` for lit medallions and focus, dull bronze `#5d5a44` for unlit ones, signal red `#c8553d` for the active filter.
- **Typefaces:** Barlow Condensed in capitals for plates and chips; Barlow for stories.
- **Texture and imagery:** fine felt noise on the ground and thin brass rules. Medallions are SVG discs with one of twelve simple reliefs (star, key, bridge, leaf and so on) chosen by the person or by hash. Banners are engraved line patterns. No cups and no game-store interface.

## Layout and navigation

A fixed sidebar 320px wide holds the name plate, the filter chips and the collection list; the detail pane takes the rest. Filtering is the main act: chips for All, Work, Projects and Study, a year range and every skill tag, combinable, with the list shrinking as they are set and a line saying how many entries remain. Choosing an entry fills the pane. On a 390px phone the sidebar is the first screen, chips scroll sideways above the list, and choosing an entry slides the pane over it with a back control.

## Signature interaction

Setting a filter lights the room selectively. Pick a skill and the pane becomes one long shelf of every medallion earned with it, grouped by entry and glowing, while brass dots mark those entries in the list. The visitor sees at a glance where a skill produced results, not where it was merely listed.

## Motion

Glow is the only movement. A medallion warms from bronze to brass over 600 milliseconds with a halo that settles to a steady rim, and a row lights left to right 80 milliseconds apart. Opening an entry lights its shelf; a filter adds the halo to matches and dims the rest. The authored moment: on first load a glow travels down the list plate by plate and comes to rest on the name.

## Storytelling

Every entry is told through what was achieved there.

| Resume part | Appears as |
| :--- | :--- |
| About | The name plate, and a first entry called "The collector" with the person's own account |
| Experience | Entries tagged Work; each opens to its story and a shelf of achievements |
| Projects | Entries tagged Projects, with one medallion per outcome the person names |
| Skills | The skill chips in the filter bar; each lights the achievements it produced |
| Education | Entries tagged Study, whose medallions are qualifications and prizes |
| Contact | A brass bell fixed at the foot of the sidebar that opens the contact links |

## Any person's content

Achievements are the person's own sentences, never scores, and an entry with none shows its story with no shelf. Shelves hold twelve medallions; beyond that a last disc reads "and more" and opens the full list. One entry or many, the list grows and scrolls, grouped by decade past twenty. A kind with no entries loses its chip, so someone with no projects never meets an empty filter. The plate carries no photo, and a long name wraps on it; long stories scroll within the pane. Under right-to-left scripts the sidebar moves right, and non-Latin text drops the capitals styling.

## Accessibility and fallback

Under reduced motion medallions switch state without the halo. Chips are toggle buttons, the list is moved with arrow keys, and everything is reachable by keyboard in sidebar-then-pane order. Screen readers hear each medallion as a list item with its sentence, and the count of remaining entries is a live region. At 390px the layout is one column with 44px rows. If scripts fail, all entries print in full.

## Not this

Dense Spec Sheet shares the sidebar and the filter but is undecorated tables of measured facts; this is a room with objects that light. Character Sheet reports attributes and a quest log on one form, and Skill Tree unlocks along branches. Nothing here is unlocked, scored or given a percentage, and no real game store's library is copied.
