---
id: 067
slug: control-panel
name: Control Panel
family: screen
origin: draft
layout: panels
navigation: filter
motion: counter
storytelling: widgets
complexity: 2
compute: light
---

# Control Panel

## Direction

A personal dashboard, of the sort a small team keeps on a wall screen, pointed at one working life. A grey-blue ground carries white panels with thin headers: a timeline of roles, a list of projects, a breakdown of skills, a "currently" panel. The panel at top left is not a number. It is a greeting, with the person's name, a sentence about them and a green dot saying whether they are open to work. Across the top runs a filter bar with a year range and chips for kind and skill. Change a filter and every panel recalculates together, the small figures in their headers rolling to new values like an odometer. Those figures count real entries, never invented scores, and they stay small.

## Visual identity

- **Palette:** ground `#eef1f5`, panel `#ffffff`, ink `#1c2430`, muted `#667085` for labels and axes, blue `#2f6fed` for bars and active filters, green `#12a150` for the status dot.
- **Typefaces:** Overpass for text and labels. Overpass Mono, with tabular figures, for every counter and date.
- **Texture and imagery:** hairline borders and 10px corners. Charts are plain SVG: a bar per job laid along a year axis, and a bar per skill whose length is the count of jobs and projects that cite it. No gauges, no pie charts.

## Layout and navigation

Panels sit on a twelve-column grid. First row: greeting, then a wide timeline. Second row: projects, skills, and a narrow stack of "currently" and education. Contact spans the foot. The filter bar sticks to the top with a two-handled year range, chips for jobs, projects and study, and chips for the eight most used skills. Filtering is the only navigation. On a 390px phone the bar keeps the year range and moves the chips into a "Filters" sheet, and panels stack in one column with the greeting first.

## Signature interaction

Anything can be a filter. Clicking a bar on the timeline, a skill, or a tag on a project sets the filter bar to match, and dragging across the year axis selects a period. Every other panel answers at once. The visitor can ask what this person was doing, and with which skills, in any stretch of years.

## Motion

Header figures roll digit by digit, each column sliding like a wheel, settling from right to left in 400ms; bars resize in the same beat. The authored moment is the first count: counters roll up from nought once, panel by panel, and the last thing to happen is the green dot switching on.

## Storytelling

Widgets carry the parts, and all of them answer to the filter bar.

| Resume part | Appears as |
| :--- | :--- |
| About | The greeting panel: name, sentence, status dot, place and a two-line "currently" |
| Experience | The timeline widget, one bar per job; choosing a bar shows its detail beneath |
| Projects | A list widget of title, year and tags, with a count of matches in its header |
| Skills | A bar widget, each skill sized by how many jobs and projects cite it |
| Education | A small panel of rows, qualification and year, governed by the kind filter |
| Contact | A full-width panel at the foot with links as buttons and a copy-address control |

## Any person's content

One job gives a timeline with one bar and it still reads. With many jobs the bars stack into lanes and the panel scrolls after ten. The project list shows eight rows and pages within its panel. An empty section renders no panel, its neighbours widen, and its chip is gone. If a filter matches nothing, panels say "nothing in this period" with a clear button. No photo is used, only an initials badge. A long name wraps in the greeting, and long titles are cut in rows and shown whole on opening. Right-to-left scripts mirror the grid and run time from right to left; non-Latin scripts keep tabular digits.

## Accessibility and fallback

Each chart can be viewed as a table and has a text summary. The final value of every counter is in the page at once; the rolling is visual only, so screen readers hear a number, not a blur, and a live region reports the result count. Filters work from the keyboard, including the range handles. With reduced motion figures and bars change in one step. At 390px nothing scrolls sideways. If scripts fail, the unfiltered panels show with their tables.

## Not this

Not Bento Grid, whose tiles the visitor rearranges and which holds no data. Not Dense Spec Sheet, still and tabular on white paper. Not Cockpit Gauges, round dials with needles. Not Scoreboard, where seasons show in flipping digits. Never fake performance figures, percentage skill meters or a hero made of totals.
