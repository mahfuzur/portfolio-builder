---
id: 064
slug: dense-spec-sheet
name: Dense Spec Sheet
family: movement
origin: draft
layout: sidebar
navigation: filter
motion: still
storytelling: specs
complexity: 1
compute: light
---

# Dense Spec Sheet

## Direction

A component data sheet in which the component is a person. White paper, black type set small and tight, numbered headings, ruled tables, footnote marks and a revision line in the page header. No illustration and no ornament: every mark on the page is information, and the only colours are a blue for links and a yellow for filter matches. The header block gives the person's name where a part name would go, and directly under it one sentence in ordinary prose says who they are, before any table begins. A fixed sidebar on the left holds the filters: tick boxes for the kind of entry, a range of years, a list of tags. Tick one and the sheet reduces itself to the rows that match. It is written for a reader who wants facts quickly and distrusts adjectives.

## Visual identity

- **Palette:** paper `#ffffff`, ink `#111111`, rule grey `#c8c8c8`, header shade `#f2f2f2` for table heads, link blue `#0b4fb3`, match yellow `#ffe566` behind filtered terms.
- **Typefaces:** Barlow Semi Condensed for all text and tables at 14px. DM Mono for dates, section numbers and reference marks.
- **Texture and imagery:** none. Half-point rules and shaded table heads. The single figure is a bar chart of employment periods by year, drawn with plain boxes and captioned "Figure 1".

## Layout and navigation

A 240px sidebar is fixed on the left with the filters above a numbered contents list. The main sheet runs in numbered sections, each a table with a caption. Filtering is the navigation: three groups of controls (kind, years from and to, tags taken from the person's skills), each option showing how many rows it would leave. A sentence above the sheet states the result, for example "Showing 7 of 31 rows: budgeting, 2018 to 2024". On a 390px phone the sidebar becomes a "Filters" button opening a full-screen form, and each table row becomes a stacked block of label and value.

## Signature interaction

One tick filters every table at once. Choosing a tag cuts Experience, Projects and Capabilities to the rows that cite it and marks the term in yellow, while section numbers stay put. The filter state lives in the address, so a reader can send someone the exact question they asked: what has this person done with this skill since that year.

## Motion

There is none, by design. Rows appear and vanish in a single frame, nothing fades, slides or counts, and scrolling is not smoothed. The authored moment is therefore a change of state: the first tick, when thirty-one rows become seven at once and the sentence above the sheet rewrites itself.

## Storytelling

Parts are numbered sections of specifications.

| Resume part | Appears as |
| :--- | :--- |
| About | 1. Summary: name block, the sentence, then a two-column table of plain facts |
| Experience | 2. Experience: a table of period, role, organisation, place and key result |
| Projects | 3. Projects: a table of name, role, year and outcome, with measured results if given |
| Skills | 4. Capabilities: each with years used, last used and references to rows above |
| Education | 5. Education: a table of qualification, institution and year |
| Contact | 6. Contact: a two-column table of channel and address, each a link |

## Any person's content

Tables only get longer: fifteen jobs are fifteen rows, and even with many more nothing is folded away, because density is the point; the table head sticks instead. A cell with no value shows a short dash. An empty section is removed, later sections renumber, and filter options that would leave nothing are hidden. No photo appears. A long name wraps in the header block, and long text wraps inside its cell or moves to a numbered note at the foot. Right-to-left scripts put the sidebar on the right and reverse column order; non-Latin text stays condensed where a condensed face exists. No ratings are ever invented for skills.

## Accessibility and fallback

These are real tables with captions and header cells, and the filters are a form of grouped fields. The result sentence is a polite live region for screen readers. Every control works from the keyboard. Reduced motion needs no special case because nothing moves. At 390px the stacked rows avoid sideways scrolling. A print style gives a clean two-page sheet. With scripting off, the full unfiltered sheet shows and the filters are hidden.

## Not this

Academic Paper argues in prose, with an abstract and footnotes that open on hover; this sheet only states. Spreadsheet is a workbook with cells, tabs and a contents bar. Raw Brutalist is deliberately unstyled, and Control Panel has widgets and counters, which this lacks. Skill bars, percentages and star ratings are forbidden.
