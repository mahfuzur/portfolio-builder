---
id: 012
slug: salmon-financial
name: Salmon Financial
family: print
origin: draft
layout: table
navigation: filter
motion: counter
storytelling: listings
complexity: 2
compute: light
---

# Salmon Financial

## Direction

The markets pages of a financial daily, in black on salmon-pink stock with a deep claret for emphasis. Under a sober serif nameplate with the person's name comes a standfirst, a single sentence saying who they are, and next to it a short analysis column written in a measured voice. Then the listings begin: a ruled table where every job is a line, with columns for role, organisation, sector, from, to and years held, set in narrow figures the way share prices are. A row of filters above narrows the table by sector, kind and period, and the small totals in its footer roll over like a mechanical counter to agree. Every number on the page is a true one, worked out from dates and counts the person actually supplied.

## Visual identity

- **Palette:** salmon stock `#f6cfb8`, ink `#221a16`, claret `#7b1f33` for emphasis and links, table tint `#eebfa3` for header bands and alternate rows, rule `#b98f79`, slate blue `#2f4a63` for range bars and chart lines.
- **Typefaces:** Source Serif 4 for the nameplate, headlines and analysis. Barlow Condensed for table text and labels. Spline Sans Mono with tabular figures for every numeral.
- **Texture and imagery:** uncoated stock with faint fibre, hairline and double rules. The only graphics are range bars: each row has a thin bar on a shared year axis, from start to end, the way a share table shows a year's high and low.

## Layout and navigation

The page is tables. On a wide screen the standfirst and a two-column analysis sit above a full-width listings table of seven columns, with smaller tables following. Filter chips above each table select section, sector tags and a period, and a find field matches text. Column headings sort. A row opens to show its full account. On a 390px phone each row becomes two lines, role and years over organisation and range bar, the remaining columns move into the opened row, and the chips wrap onto several lines.

## Signature interaction

Filtering and watching the footer count again. Rows that fail the filter grey out and close up, and the footer line, for example "4 of 11 listed, 9 years covered", rolls digit by digit to its new values. Questions like how long someone spent in one sector are answered by the table itself.

## Motion

Only numbers move. Each digit sits on its own drum and rolls vertically to the new figure in under half a second, the units settling last. Rows close without animation beyond a short collapse. The authored moment is the first sight of the main table, when its footer totals roll up once from zero to the real figures.

## Storytelling

The career is printed as listings.

| Resume part | Appears as |
| :--- | :--- |
| About | The standfirst and an analysis piece in two narrow columns |
| Experience | The main table, a line per job with a range bar from first year to last |
| Projects | A "new issues" table: project, kind, year and a one-line result |
| Skills | An "indices" table of skill families with how many jobs and projects used each |
| Education | An "appointments and qualifications" notice below the tables |
| Contact | A boxed "enquiries" line with links, under the nameplate and again at the foot |

## Any person's content

A row repeats per item with no cap, and tables with many rows, more than twenty, are broken by decade heading rows. One job gives a one-line table, and the analysis is then allowed a third column so the page is not bare. A column nobody has data for, such as sector, is dropped. An empty section loses its table and its chip. Nothing is invented: figures come only from supplied dates and counts, and a measured result goes into the remarks column as words. A long role wraps to two lines and is then cut, with the full text in the opened row. A long name drops the nameplate one size. There is no photo or portrait. In right-to-left scripts the column order mirrors while figures stay left to right; non-Latin text uses Noto Serif with a condensed Noto Sans.

## Accessibility and fallback

Tables are real tables with captions and header cells. Filter chips are buttons with a pressed state, reachable by keyboard, and the new count is announced to screen readers through a polite live region while the rolling drums are hidden from them. With reduced motion values swap at once. At 390px rows stack as described. Without scripts the full unfiltered tables show.

## Not this

Not Account Book, a cloth ledger with large rolling figures whose columns open. Not Spreadsheet, a workbook with cells and a formula bar. Not Classified Ads, which has no figures. Vanity metrics on a dashboard are exactly what it avoids.
