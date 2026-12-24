---
id: 147
slug: departures-board
name: Departures Board
family: place
origin: new
layout: rows
navigation: filter
motion: mechanical
storytelling: departures
complexity: 2
compute: light
---

# Departures Board

## Direction

High on the wall of a station hall hangs a black board made of hundreds of small hinged flaps, and when it changes the whole hall hears it. That board is the page. Above it an enamel sign gives the person's name, with one sentence about them on the strip beneath, and a round clock beside the sign keeps the real time. Each row of the board is a job, set out as a departure: the year in the time column, the role as the destination, a platform number, and remarks. The newest row is picked out in yellow. Under the board is a set of selector buttons, and pressing one makes every row clatter round, flap by flap through the alphabet, until the board shows only what was asked for.

## Visual identity

- **Palette:** hall wall `#17181a`, flap black `#0c0c0d`, flap lettering `#f4f1e6`, signal yellow `#f6c744`, enamel blue `#1f4e8c`, remark red `#d8442f`.
- **Typefaces:** Oswald in capitals for the flaps and the enamel sign, each letter centred in its own cell. Inter for the calling-points panel and buttons.
- **Texture and imagery:** every cell has a hairline across its middle where the two halves of a flap meet. The clock is a plain dial. No train drawings and no railway company marks.

## Layout and navigation

The board is twelve rows of 44 cells under a fixed header: time, destination, platform, remarks. Beneath it sit the filters, which are the way round: all departures, experience, projects, skills, education, and one button for each skill. A filter redraws the board with only the matching rows. Selecting a row opens its calling points in a panel below: the things done in that job, as stops along the line. On a 390px phone each row becomes two lines of 20 cells, six rows show at once, and the filters wrap onto two lines of 44px buttons.

## Signature interaction

Filter by one skill and the board answers. Jobs and projects that never used it fall away to blank flaps, and those that did move up to close the gaps. The visitor learns how much of the board a single skill accounts for.

## Motion

Flaps cannot jump. A cell reaches its new letter by flipping through the ones between, upper half falling onto lower, 28 milliseconds a flap and at most twelve flaps, with each row starting 60 milliseconds after the one above. The authored moment is the first fill, when a blank board rattles into the whole career. Sound is off by default.

## Storytelling

Whatever the section, an item is one row with the same four columns.

| Resume part | Appears as |
| :--- | :--- |
| About | the enamel sign and announcement strip, with the person's paragraph in the panel at rest |
| Experience | departures: year started, role as destination, platform in date order, year left as remark, employer heading the calling points |
| Projects | branch-line departures that share the platform number of their parent job |
| Skills | the skill filters, and under "skills" a board of them with the year each was first used |
| Education | the earliest rows of the day, with the place of study as the destination |
| Contact | a pinned last row reading "enquiries", which opens the person's links |

## Any person's content

The board shows twelve rows, six on a phone. When there are many more, fifteen jobs say, a "next departures" button flaps to the following page. One job is one row above blank flaps, which is how a quiet board looks. Flaps hold short fields only: a long role is cut at 24 cells and given whole in the panel, with all other long text. A missing section has no filter button. The hall has no photo in it. A long name widens the sign and wraps to two lines. The flap sequence is built from the characters in the content, so non-Latin scripts work, and joined or right-to-left scripts use one wide flap for each whole word, with the columns mirrored.

## Accessibility and fallback

Behind the flaps is a real table with the same rows, which is what screen readers are given, and they are told "five departures shown" after a filter, never the letters in between. From the keyboard, Tab reaches the filters, arrows move through rows and Enter opens the calling points. With reduced motion cells change at once. At 390px nothing scrolls sideways. The full table and every panel are printed in order when scripts are off.

## Not this

Not Scoreboard, a stadium display of seasons and results in flipping digits behind tabs. Not Salmon Financial, a printed page of listings and ticking figures, and not Teletext, where pages are called up by number. It must never joke about delays or cancellations to explain a gap, and it names no real station.
