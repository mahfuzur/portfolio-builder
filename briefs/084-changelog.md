---
id: 084
slug: changelog
name: Changelog
family: screen
origin: new
layout: spine
navigation: filter
motion: fade
storytelling: releases
complexity: 1
compute: light
---

# Changelog

## Direction

Software ships with release notes, and here a life is documented the same way. A warm white page holds a single vertical line down the left, and along that line hang version tags, newest at the top. Each tag heads a release: a year, a one-line summary and a short list of entries marked Added, Changed or Fixed. Starting a new job bumps the first number, each further year there bumps the second, so the numbering itself tells how often this person has moved. Above the line the page opens with the person's name, a sentence about them and an Unreleased section saying what they are working towards. Three chips under the heading filter the whole history by kind, and the line closes up around what remains.

## Visual identity

- **Palette:** page `#fcfbf8`, ink `#1d2126`, spine and rules `#c9cdd3`, Added green `#2e8b57`, Changed blue `#2f6fd0`, Fixed amber `#c98a14`.
- **Typefaces:** Instrument Sans for prose and headings; Martian Mono for version numbers, dates and kind badges.
- **Texture and imagery:** almost none. The spine is a 2px line with a 10px ring at each release. Kind badges are outlined capsules with a letter and a word, so they never rely on colour alone. No mascots and no code blocks.

## Layout and navigation

Everything hangs from the spine. Version tags sit to its left on a wide screen, with entries in a 640px column to its right. The filter bar sticks to the top: All, Added, Changed, Fixed, and a text field that narrows by word. Clicking a version tag copies a link to that release. On a 390px phone the spine moves to 16px from the edge, tags sit above their entries, and the chips become one scrolling row.

## Signature interaction

Filtering by kind changes what sort of story it is. Fixed alone reads as a record of problems solved, Changed alone as a list of turning points, Added as everything learned and built. A line under the chips reports what is showing, for example "9 fixes across 6 releases", counted from the person's own entries.

## Motion

Only fades. When a filter is set, entries that do not match fade out over 200 milliseconds, releases left empty fade with them, and the spine shortens to fit. Releases fade in as they are scrolled to. The authored moment: on load the spine fades in from the top and each version tag appears in turn down its length.

## Storytelling

Each year is a release with dated, tagged entries.

| Resume part | Appears as |
| :--- | :--- |
| About | The page heading and the Unreleased block: what the person is working towards |
| Experience | Each job opens a major version; its years are releases with dated entries |
| Projects | Added entries inside the release of the year they were finished, linked to detail |
| Skills | Added entries tagged "skill"; a summary at the foot groups them by area |
| Education | The earliest releases, numbered 0.x, with courses as Added entries |
| Contact | "Request a feature" at the end of Unreleased: the links for getting in touch |

## Any person's content

Each entry is one sentence the person writes and tags with a kind. A year with nothing recorded is skipped, not shown empty, and a kind with no entries loses its chip. Releases show six entries and fold the rest behind "show all"; with many years, twenty or more, those older than fifteen years collapse into one tag per job. Release notes have no place for a photo. Names and entries that run long simply wrap, entries under their badge. Right-to-left scripts put the spine on the right while version numbers stay left-to-right; non-Latin text uses Noto Sans.

## Accessibility and fallback

Reduced motion makes filtering instant. Chips are toggle buttons reachable by keyboard, the text filter has a label, and the summary line is a live region so screen readers hear the result of each filter. Releases are headings and entries are list items whose kind is spoken as a word. At 390px the column is 358px wide with 44px chips. The full history is in the page before any script runs.

## Not this

The closest relative is Commit Graph, which draws branches and merge lines and opens one dot at a time; this is a single straight line of written releases that are filtered, not opened. Diff View is a before-and-after split with a dragged divider. Bonsai Growth grows along its spine and this one does not. Avoid version jargon, and never treat a person as a product with bugs.
