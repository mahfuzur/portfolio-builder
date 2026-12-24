# Case File

A manila folder, open on a desk, with index tabs stepped down its edge. Typed reports lie on one leaf and the evidence on the other: each project is a small object in a clear sleeve that slides out and unfolds into its full account. Full brief: [028-case-file](../../briefs/028-case-file.md).

## What it shows

| Tab | Comes from | Not cut when |
| :--- | :--- | :--- |
| Subject | `basics` (name, label, location, summary), the newest job without an end date, `extras.why`, and a margin note from `extras.outside` (or `interests`) | always there |
| History | `work`, eight entries to a sheet or fewer when they are long, and a chart of the periods drawn to scale once there are two to compare | there are no jobs |
| Exhibits | `projects`, then `extras.sideProject` as the last exhibit; four sleeves to a spread | there are no projects |
| Capabilities | `skills` as a ticked form, `extras.how` as a statement of method, and which exhibits show which keyword | there are no skills |
| Records | `education` as certificates, `interests` as a register of interests | both are empty |
| Contact | `basics.email`, `basics.url`, `basics.profiles`, and `extras.next` on an enquiry slip | there is no address or link |

- With no skills, `extras.how` moves to the Subject sheet; with no contact details, `extras.next` does too. With no projects, a side project gets its sleeve on the Subject spread, beside a list of contents.
- `basics.image` is not used: the empty frame with stamped initials is part of the design.

## What is worked out, and how

Nothing is made up about the person. Everything the file adds comes from the résumé's own words and dates.

- **Cross-references.** "See Exhibit A" stands under a job whose own text names that project. "Cf. Exhibit B" stands under the job a project's dates overlap most. A project with neither has no reference.
- **The pencilled note** in each account gives the first true reason not already used by another: a side project, named in the History report, the longest, the earliest, the most recent, bears out a listed skill, the only item under its keyword. The earliest, the longest and the most recent are only claimed when every project has dates. When none holds the note says which item of how many it is. Write your own with the `kept` setting.
- **The objects** are a folded plan, a ticket, a swatch card, a small chart and a key tag, in turn. The plan and the swatches are abstract shapes drawn from the project's name. The chart shows the real length of the dated projects, and is passed over when fewer than two have dates.

## Working the file

Click a tab, or press its number. With a tab focused, arrows move along the tabs and Enter opens one. Click a sleeve, or a name in the register, to take the exhibit out; "Put it back" or Escape returns it. References to an exhibit turn to its sleeve first and then open it. With reduced motion nothing turns or unfolds: sections and accounts simply appear. With scripts off, and in print, every report and account runs down the page under its tab name.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opening` | `true` or `false` | Whether the cover folds open when the page loads. |
| `sections` | any of `history`, `exhibits`, `capabilities`, `records`, `contact` | Which tabs are cut. Subject is always there, and the order is fixed. Leaving one out hides everything filed in it. |
| `kept` | `{ "Project name": "Why it was kept." }` | Your own pencilled note for a project, in place of the worked-out one. |
| `colors.folder`, `colors.paper`, `colors.ink`, `colors.stamp`, `colors.pencil`, `colors.desk` | a hex colour, `#rgb` or `#rrggbb` | The card, the sheets, the typing, the stamps and the open tab, the pencil, and the desk behind. |

## Widths

- **Desktop (1280px):** a two-page spread, spine upright, leaves turning sideways over it.
- **Tablet (820px):** the folder is turned a quarter. The spine runs across the middle, the report lies above it and the evidence below, and leaves flip up over it. Each sleeve has its label beside it.
- **Phone (390px):** one leaf at a time, tabs along the bottom edge. A sideways swipe, or Back and Next, goes from a report to its exhibits. An exhibit fills the screen above the tabs.

For Arabic and Hebrew the folder opens from the other side, the tabs step down the left edge and the leaves turn the other way.

## Fonts

Courier Prime, Oswald and Reenie Beanie, with Noto Sans Mono, Noto Sans Arabic, Noto Sans Hebrew, Noto Sans Devanagari and Noto Sans Bengali for the scripts those lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The brief has every History entry refer to an exhibit. Here an entry does so only where the résumé supports it, by name or by dates.
- On a phone the running text is 16px, but the capitals on tabs, field names and stamps are 13px and 14px, so that six tabs fit across the bottom edge.
- The brief asks for a Noto monospace for all non-Latin text. Noto has one for Cyrillic, Greek and similar scripts; Arabic, Hebrew, Devanagari and Bengali use its sans-serif faces. Chinese, Japanese and Korean use the face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The file's own words (tab names, headings, month names, notes) are in English whatever the résumé's language.
- A leaf grows with a very long report, and the page then scrolls. Only the unfolded exhibits scroll inside their own sheet.
