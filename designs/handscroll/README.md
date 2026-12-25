# Handscroll

A long band of warm paper on blue-grey silk lies on a dark table, with a roller at each end. The visitor unrolls it. Brush landscape and writing take turns, and both are laid down in ink as the paper comes into view. Full brief: [175-handscroll](../../briefs/175-handscroll.md).

The painting is worked out in code from the person's name, so the same résumé always gets the same hills and another one gets others. It copies no existing scroll, painting, seal or signature. There is no invented writing: the seals carry the person's name or initials, and the names of their links.

## What a visitor does

- **Watches the opening.** The right-hand roller travels across the table, the name is written stroke by stroke, and a seal comes down beside it.
- **Unrolls more.** One roller grows thick with what has been read and the other grows thin. A hill is first a pale wash, then a ridge, then folds and trees; a heading comes before its text. What has been painted stays painted.
- **Goes straight to a passage** with the small seals under the scroll. They turn red as the scroll reaches them.

| | |
| :--- | :--- |
| Mouse | Drag the paper; it runs on a little. The wheel moves it too, and is given back to the page at either end. |
| Finger | Draw the paper sideways. A finger moving up or down is left to the page. |
| Keyboard | Left and right arrows, Page Up, Page Down, Home, End. Tab goes through the links in the order of the scroll. |
| Address | `#about`, `#experience`, `#projects`, `#skills`, `#education`, `#contact` |

## What it shows

| On the scroll | Comes from | Left out when |
| :--- | :--- | :--- |
| Title: name, a line about the person, seal | `basics.name`, `label`, `location`, the first sentence of `summary`. Without a summary, or with a very long sentence: the label, or the newest job. | the name and seal are always there |
| A spring among rocks, and About | the rest of `summary`, `extras.why`, `how`, `outside`, `interests` | all are empty |
| A mountain road with a rest house for each job, and Experience | `work`, in the order of the résumé. The red year is the job's first year. Smoke rises from a job with a start date and no end. | there are no jobs |
| A village of workshops by a river, a paragraph beside each | `projects`, then `extras.sideProject`, marked "On the side" | there are none |
| Pine, bamboo and plum, with short columns between | `skills`. Groups without keywords share a column; past six groups, several share a tree. | there are none |
| A study hut above the mist | `education` | there is none |
| One boat on wide water, then the colophon | `extras.next`, and a seal for `email`, `url` and each of `profiles` | there are no links; `next` then moves to About |

- **Many jobs:** past six the road gains a second range of hills. Past twelve, the earliest share one entry, "Earlier", with their titles, employers and years.
- **The shapes of houses, trees and hills** take turns and say nothing about the person.
- **A long name** (more than two words, or more than 22 letters) is written in two columns, and in one on a phone, so that it can be read without unrolling.
- `basics.image` is not used.

## Scripts

- **Right-to-left** résumés unroll from the right, and the landscapes are turned round to match.
- **Chinese, Japanese and Korean** may stand upright, in columns from right to left. A button on the table changes between upright and across.
- **The name** is brushed along the lines of its own typeface, in any script. It stays real text underneath.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are on the scroll. The order is fixed. |
| `writing` | `"auto"`, `"down"`, `"across"` | How a résumé in Chinese, Japanese or Korean opens. `auto` is the same as `down`. Other scripts are always written across. |
| `opening` | `true`, `false` | Whether the scroll is unrolled when the page opens. |
| `colors` | `paper`, `ink`, `silk`, `seal`, `table` | Hex colours of six digits. A colour that would make the writing hard to read is not taken. |

Fonts, all under the SIL Open Font License and served from your own site: LXGW WenKai TC for the name, headings and seals, Cormorant Garamond for the passages, and Noto Serif faces (Noto Naskh for Arabic) for scripts these lack.

## Widths

- **Desktop (1280px):** the scroll is 60 percent of the height, with a landscape and its passage in view together.
- **Tablet (820px):** the same share of a taller window, so hills and trees stand larger, beside one column at a time.
- **Phone (390px):** 70 percent of the height and columns 300px wide. A seal brings up the writing of its passage, and only the passage in hand is named.

On a window too low for the scroll the page scrolls as usual.

## Without motion or scripts

With reduced motion everything is already painted and nothing glides. Without scripts, and in print, the passages run down one sheet of paper with a finished landscape above each.

## Not done yet

- Google offers LXGW WenKai only in its "TC" cut (and a monospaced one). A character it lacks is set in the visitor's own brush-style font.
- The brief asks for the matching Noto Serif in every script. For the text of Chinese, Japanese and Korean passages the visitor's own serif font is used, because each of those families adds more than a hundred files to a build.
- The page's own words ("About", "Drag the paper") are English in every script.
