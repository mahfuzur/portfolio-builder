---
id: 073
slug: commit-graph
name: Commit Graph
family: screen
origin: new
layout: spine
navigation: open
motion: inkdraw
storytelling: commits
complexity: 2
compute: light
---

# Commit Graph

## Direction

A version history drawn as a graph, where the thing under version control is a career. One strong line runs down the page: the main line of work. Round dots sit on it, each a change worth recording, with a one-line message beside it in the present tense: "Start as trainee nurse", "Move to the night ward", "Lead the vaccination team". Coloured lines leave the main one for side projects, study or time away, run alongside for a while and curve back in at a merge. Above the newest dot, set like the title and description of a repository, are the person's name and one sentence about them. The lines ink themselves in as the visitor scrolls back through time, newest first.

## Visual identity

- **Palette:** ground `#fbfaf7`, ink `#1e1e1c`, main line indigo `#2c3e8f`, branch coral `#d9534f`, branch teal `#1f8a70`, muted `#8b8b85` for dates and collapsed lanes.
- **Typefaces:** Commit Mono for messages, dates and branch labels. Sora for the name and for text inside an opened entry.
- **Texture and imagery:** lines are 3px SVG strokes with round ends. Dots are white with a coloured ring; a merge has a double ring; an unfinished branch ends in an open ring. Entries are identified by year and month, never by a string of random characters.

## Layout and navigation

The graph occupies a 120px gutter on the left with room for three lanes, and messages sit to its right. Time runs downward from now to the beginning. Opening is how the visitor reads: clicking a dot or its message unfolds the entry in place, with two short parts, "what changed" and "why". Several can be open together. On a 390px phone the gutter narrows to 56px and two lanes, and further branches collapse to a dashed stub with a count.

## Signature interaction

Following a branch. Selecting a branch label dims everything else and lights that line from the dot where it left to the dot where it rejoined, so the visitor can step through only its entries. They see that the evening course or the side business ran beside a particular job, and what came back into the main line when it ended.

## Motion

Each line is drawn as a pen stroke while it scrolls into view, a dot blots in when the stroke reaches it, and a branch curves outward from its fork. The authored moment is the first stroke: from under the name the main line runs down to the newest dot, and that dot's message writes itself beside it.

## Storytelling

On the graph, parts are kinds of commit or whole branches.

| Resume part | Appears as |
| :--- | :--- |
| About | The title and description at the top, and the very first dot, which holds the origin story |
| Experience | Dots on the main line: a large one tagged with the employer for each new job |
| Projects | Branches that fork at the start of a project and merge when it ships or ends |
| Skills | Small "adds" labels on the entry where each skill first appears, with a legend above |
| Education | A teal branch running beside the main line for the years of study |
| Contact | A dashed empty dot above the newest entry, labelled as the next step, holding the links |

## Any person's content

One job gives a short line of two or three dots, which is still a graph. With many jobs the line only gets longer, and spacing tightens for entries over ten years old. Beyond three concurrent branches, extra ones share a single muted lane with a count. Someone with no projects has no branches and a clean straight history; an empty skills list means no labels. No portrait or photo appears. A long message is cut at 60 characters and shown whole when opened. In right-to-left scripts the gutter sits on the right and branches fork leftward; non-Latin messages drop to a proportional face if no monospace covers them.

## Accessibility and fallback

The drawing is decorative; underneath is an ordered list of entries, each a button that reports open or closed and names its branch in words. Screen readers get dates and messages newest first. With reduced motion all lines are present from the start. Arrow keys step through entries from the keyboard and Enter opens. At 390px messages wrap to two lines at 16px. The script-free page has a static graph and every entry open.

## Not this

Not Changelog, which is text release notes per year sorted by kind, with no graph. Not Transit Map, a two-dimensional diagram of lines and stations explored by panning. Not Trail Profile, an elevation line that is scrubbed. No command names, no cryptic codes and no grid of activity squares: messages are plain sentences anyone can read.
