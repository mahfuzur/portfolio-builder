# Two Sides

A page cut down the middle. Work is on dark slate, the rest of life is on warm paper, and the person's name stands across the cut, light on one ground and dark on the other. Rows run across both halves, one for each period, so a job faces what the résumé gives for the same years outside it. Full brief: [194-two-sides](../../briefs/194-two-sides.md).

## What a visitor does

- **Chooses who leads** with the switch at the top: Work leads, Even, or Life leads. The divide slides, the name changes colour letter by letter as it passes, and entries on the side that follows narrow into one-line chips while the others open out. The row being read stays where it is.
- **Points at a job, a project or a course.** A line runs across the divide to its partner and both are underlined. The label on the divide gives the years they share. When there is no partner the line is dotted and ends at the blank opposite, or in an open ring. A click, a tap or Enter keeps the line; `Escape` lets it go. The first pair is joined when the page opens, to show how the rows are read.
- **Turns layers off and on:** Jobs, Projects and Skills on one side, Learning, Interests and Places on the other. Rows close up. With a whole side off, the other has the full width, and choosing the missing side in the switch brings it back.
- **Presses a chip** to bring that side forward at that row.

The switch is a radio group and the layers are checkboxes, so both work with Tab, arrow keys and Space.

## What goes on each side

Nothing is guessed. A thing stands beside years only when the résumé dates it.

| Side | On the page | Comes from |
| :--- | :--- | :--- |
| Across both | The name; the contact band at the foot | `basics.name`; `basics.email`, `url`, `profiles` |
| Work | The line under the name | `basics.label` |
| Work, Jobs | One row for each job | `work` |
| Work, Projects | Under the job it belongs to, or in a row of its own | `projects` |
| Work, Skills | Beside a job that names them; all of them once more at the end | `skills` |
| Work | How I work | `extras.how` |
| Life | The sentence under the name | the first sentence of `basics.summary` |
| Life | About me | the rest of `basics.summary`, `extras.why` |
| Life, Learning | Courses and degrees | `education` |
| Life, Interests | Outside work, Interests, Side project | `extras.outside`, `interests`, `extras.sideProject` |
| Life, Places | Based in | `basics.location` (a résumé has no dated places) |
| Life | What I want next | `extras.next` |

How I work, About me and What I want next belong to no layer: they show whenever their side does. `basics.image` is not used.

### What faces what

- **Years.** A course faces the job it shares most time with. A course and a job that only meet in one year are still partners, and the label then gives that single year. When both dates have months and do not meet, they are not partners.
- **Right now.** About me is written in the present, so it faces the current job. That row is marked "right now" on the divide instead of with years, and the job's own years stand in its entry. Without a current job, About me has a row with no mark at all and faces How I work.
- **No dates.** Everything undated gathers in one last row marked "no dates": skills, interests, the side project, the place, plans, and any undated job, project or course. No lines are drawn there.
- **Projects.** A project goes under a job when one names the other. Failing that, it goes under the job whose dates cover most of it, and is labelled "Project in the same years", because the dates are all there is to go on.
- **Skills** stand beside a job only when its text, or a project under it, contains the skill's name (or a project is tagged with it, or with half of a double name).

### When the résumé has nothing for a side

- The row faces a **dotted blank** as tall as itself. The first one says so in a sentence, such as "Nothing outside work is given for 2016 to 2021."; later ones say "Nothing given". If something from those years stands in a neighbour's row, the blank points there. A blank never appears for a layer that is only switched off.
- With **nothing at all for the life side**, there are no blanks and no switch. The paper narrows to a margin, and the name is set across its edge. One lone sentence of summary goes in that margin. The same holds the other way round for a résumé without work.
- A résumé of one or two lines is set large and fills one screen.

Twelve rows of years are shown. Earlier ones wait behind one button.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `lead` | `"even"`, `"work"`, `"life"` | Which side leads when the page opens. A phone shows one side at a time and opens on work for `"even"`. |
| `layers` | any of `jobs`, `projects`, `skills`, `learning`, `interests`, `places` | Which layers exist. One left out is not on the page and has no toggle. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `rtl` puts work on the right. `auto` does so when the name is in a right-to-left script. |
| `colors.work`, `colors.life` | a hex colour, `#rgb` or `#rrggbb` | The two accents. They colour lines and marks only, never text. |

Fonts: Archivo for work, Fraunces for life and the name (both SIL Open Font License), with Noto Sans for scripts they lack.

## Widths

- **Desktop (1280px):** halves of 640px, or 70 to 30. Skills stand in the outer margin of the work side.
- **Tablet (820px):** the switch stands over the layers, skills move under their rows, and chips are a finger high.
- **Phone (390px):** the opening and the contact band stay split down the middle, and the two halves at the top are the switch. Below, one side has the page and the other is a 56px strip with a bar for each thing on it, or a dotted square for none. Tapping the strip swaps the sides at that row. Each entry says in words what stands across from it.

With reduced motion the divide moves in one cut and nothing else animates. Without scripts the rows stack, work first, with every text open; the dotted blanks are left out, since nothing stands beside them.

## Contrast

Text is 13.9 to 1 on slate and 13.1 to 1 on paper; quieter text is above 7 to 1 on both, grain included. The two accents are 6.7 and 3.1 to 1, which is why they never colour words.

## Not done yet

- On a wide screen the layers stand beside the switch, not under it, to keep the bar low.
- The words of the page itself ("About me", "Nothing given") are in English only.
