# Scoreboard

A steel scoreboard at the edge of a mown ground at dusk, lettered in amber dots. The name and one sentence stand across the top. Below them, one season is up at a time, and every job is a season. The tin plates along the bottom edge choose which. Full brief: [155-scoreboard](../../briefs/155-scoreboard.md).

There is no opponent and no result. No sport is named, and the drums hold only years and counts of entries.

## What a visitor does

- **Hangs a plate.** Press one and it swings on its hook. The year drums roll from the old season to the new one through every year between, units first, and a front of lit dots crosses the panels and leaves the new text behind it.
- **Goes from a season to a project.** The projects of a season are listed on the strip under it, and pressing one opens it in Cup Runs.
- **Opens the table.** With more than six seasons, an "All seasons" plate opens a plain table of them. Each row leads to its season.

By keyboard, the plates are one tab stop: arrow keys, `Home` and `End` move along them, and `Tab` goes on into the panels. On touch, the row of plates swipes sideways.

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| Name | `basics.name` | never |
| Message line | the first sentence of `basics.summary`, or else `label`, or else the newest job, or else the place | all are empty |
| Green sign on top | `basics.label`, `basics.location` | both are empty, or already on the message line |
| A season plate | each entry in `work`, oldest first: employer, position, years, and `summary` with `highlights` as the match report | there are no jobs |
| Manager's notes, with the season the board opens at | the rest of `basics.summary`, `extras.why` | both are empty |
| Squad | `skills`: a line for each group. Strip: `extras.how` as Training | there are none |
| Academy | `education`. Strip: `extras.outside` (or `interests`) as Off season | there is none |
| Cup Runs | `projects` as a fixture list, `extras.sideProject` as a friendly. Strip: `extras.next` as Next fixture | there is neither |
| Ticket Office | `basics.email`, `url`, `profiles`. Strip: the place as Home ground | there are none |

When a plate is missing, the `extras` text it would have carried joins the manager's notes. A text too long for the strip moves to the panel above it. With no jobs, the notes get a plate of their own. `basics.image` is not used.

## What each number counts

| Drum | Counts |
| :--- | :--- |
| From, To, on a season | the years in that job's `startDate` and `endDate`. A job with a start and no end reads NOW |
| From, To, on Academy and Cup Runs | the earliest and latest year among those entries |
| Appearances | the projects that belong to that season (see below) |
| Names | entries in the `keywords` of all skill groups. A group without keywords counts as one |
| Entries | places of study, when there is more than one |
| Fixtures | `projects`. The side project is not counted |
| Turnstiles | the links on that panel |

A figure with nothing to count is not shown. The year on a season plate is the year that job began.

**Which season a project belongs to.** A résumé does not say, so the board works it out. If a job's own text names the project, it is that job's. Otherwise it goes to the job its dates share the most months with, the newer one if they tie. Each project is counted once, and one without dates that no job names is counted in no season.

## The dots

The lettering is real text in the open font Doto, which draws letters from dots on a grid of ten to the em. The unlit dots are a CSS background on the same grid. Both are sized in whole pixels (half pixels on phones), so lit dots cover unlit ones exactly. Nothing is a picture: the text can be selected, searched and read aloud. The drums are hidden from screen readers, which get the years and counts as words instead.

A long name first gets smaller dots, then takes two, three or four rows. Doto has Latin letters only. Other scripts are set in Noto Sans in the same amber, without a grid behind them. A name in a right-to-left script turns the whole board round, and the plates run from the right.

The lamps, frame, rivets, hooks, plates, trees and turnstile sign are drawn in code for this design. They show no real ground, club or maker.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opensOn` | `"latest"` or `"first"` | The season that is up when the page opens. The manager's notes go with it. |
| `sections` | any of `seasons`, `squad`, `academy`, `cup-runs`, `ticket-office` | Which plates there are. Remove one to hide it. Their order is fixed. |
| `colors.dot` | a hex colour | The lit dots and the links. |
| `colors.paint` | a hex colour | The green sign, the painted plates and the turnstile signs. Chalk-white text stands on it. |

Fonts: Doto, Big Shoulders, Archivo, Noto Sans, Noto Sans Arabic and Noto Sans Hebrew (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the whole board fits the window and stands still, with the season at left and its report at right. A longer report scrolls inside its panel, and an arrow of dots shows there is more. In a window lower than 740px the page scrolls instead.
- **Tablet (820px):** the panels stack at full width with larger drums. The page scrolls and the plates stay along the bottom edge.
- **Phone (390px):** the same order in one column. Name capitals are 28px tall at most, and the plates are one swiped row at the bottom edge.

With reduced motion the digits and panels change at once and nothing swings. Without scripts every panel is printed in order, seasons first, and the plates are left out.

## Differences from the brief

- **Manager's notes** are on the season the board opens at, not on the first plate in the row, so a visitor meets them on arrival. With `opensOn` set to `"first"` the two are the same.
- **One plate for each job.** Two posts at the same employer make two seasons, because each has its own years.
- **Big Shoulders Display** is no longer a font of its own. It is the large end of the optical size axis of Big Shoulders, which is used here.

## Not done yet

- Chinese, Japanese and Korean text uses the visitor's own system font, because Noto Sans has no letters for it.
- The board's own words (Season, From, To, Squad and so on) are in English only.
