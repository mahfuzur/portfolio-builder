---
id: 155
slug: scoreboard
name: Scoreboard
family: place
origin: new
layout: panels
navigation: tabs
motion: counter
storytelling: seasons
complexity: 2
compute: light
---

# Scoreboard

## Direction

An end-of-ground scoreboard at dusk, matte black with amber dot lettering, on a steel frame against a darkening sky. Its top panel spells the person's name in dots, and the message line below it carries one sentence about them, standing still, not scrolling. Under that sit three more panels: the season on show, a short match report, and the squad list. A row of tabs along the bottom edge, like the number plates a groundskeeper hangs, picks which season is up. Each employer is a season. The only digits are honest ones the person supplied: the years a season ran and how many pieces of work it held. When a tab is chosen, those digits roll round to their new values. No sport is named and nobody wins or loses.

## Visual identity

- **Palette:** board black `#111312`, dot amber `#ffb000`, unlit dot `#2b2a25`, chalk white `#f2efe6`, pitch green `#2e6b45`, frame steel `#6f7a80`.
- **Typefaces:** Doto for the dot-matrix name and digits, Big Shoulders Display for panel titles and tab plates, Archivo for match reports.
- **Texture and imagery:** every lit character is a grid of round dots with unlit dots faintly visible behind. Panels have riveted steel edges; tab plates are painted tin with a hole at the top.

## Layout and navigation

Four fixed panels in a frame: name and message across the top, the season panel at left, the match report at right, the squad strip beneath. Tabs change what all three lower panels show. The first tabs are seasons, one per employer in date order; after them come Squad, Academy, Cup Runs and Ticket Office. On a 390px phone the panels stack in that order, and the tabs become one horizontally swiped row pinned to the bottom of the screen.

## Signature interaction

Hanging a new plate. Choosing a tab swings its tin plate onto the hook, and the season panel's year digits roll from the old season to the new, each wheel passing through every number between. Flicking from the first season to the latest, the visitor watches the years run forward.

## Motion

Rolling digits are the whole vocabulary: each numeral is a vertical drum that turns to its value, units first, with a slight settle. Text panels change by dots switching off and on in a single pass, never by sliding. The authored moment comes on load, when the board is dark, the name lights up row by row, and the year drums spin up from blank to the current season.

## Storytelling

A career is a run of seasons, each with a club and a report.

| Resume part | Appears as |
| :--- | :--- |
| About | the message line under the name, plus a "manager's notes" paragraph on the first tab |
| Experience | one season tab per employer: club name, role as position, years on the drums |
| Projects | Cup Runs, a fixture list where each project is one fixture with a three-line report |
| Skills | Squad, the skills set out as a team sheet grouped by line, with no ratings |
| Education | Academy, a short list of where the person trained and what they studied |
| Contact | Ticket Office, a panel of labelled links styled as turnstile signs |

## Any person's content

One job gives one season tab and the board looks complete. With many seasons, say fifteen, the tab row scrolls sideways and a small "all seasons" plate opens a plain table of them. "Appearances" counts the projects linked to that season and is hidden when there are none. A missing section has no tab. No photo is used. A long name drops to a smaller dot size and then wraps onto a second row, and a long role title moves from the season panel into the report. Right-to-left and non-Latin scripts cannot be drawn in the dot face, so they are set in Noto Sans in amber on the same panels, with tabs running from the right.

## Accessibility and fallback

With reduced motion digits change instantly and panels swap without the dot pass. The tabs are a real tab list: arrow keys move between them and Tab enters the panel, so the keyboard reaches everything. Screen readers are told the season's years as text, never as drums turning. At 390px the dot name is capped at 28px tall and all tabs are 44px high. Without scripts the seasons print in order.

## Not this

Not Departures Board, where split flaps list jobs in filtered rows; this board shows one season at a time behind tabs. Not Control Panel, a dashboard of charts and filters, and not Character Sheet, which gives a person attribute scores. It must never invent wins, rankings or league tables, or dress in any real team's colours.
