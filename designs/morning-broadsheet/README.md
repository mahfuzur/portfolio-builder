# Morning Broadsheet

The front page of a 1950s morning paper, filled with one person. Every headline can be pressed: the article opens where it lies, across the columns it already held, and pushes what is below it further down the page. Full brief: [010-morning-broadsheet](../../briefs/010-morning-broadsheet.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Nameplate | `basics.name` | never |
| The ears beside it, and the imprint line at the foot | `basics.email`, `basics.url`, `basics.profiles` | all are empty (an ornament stands in for a missing ear) |
| Issue line | today's date in the visitor's browser, `basics.location`, and a volume number: the years since the earliest `work` date, or the earliest project date when no job is dated. "No." is the day of the year. | a part with nothing to say is left out |
| Banner and lead story | `basics.summary`, `extras.why`, `extras.how`, `basics.label` | these are empty (the newest job then takes the lead) |
| News articles | `work`: the headline is the first of the job's highlights that is short enough, or the post itself | there are no jobs |
| Boxed features | `projects` | there are no projects |
| Inside Today | an index of every article, and `skills` | there is one article and no skills |
| After Hours, Outlook, Hours of Leisure | `extras.sideProject`, `extras.next`, `extras.outside` (or `interests`) | empty |
| Notices | `education` | there are no schools |

The engraving in the lead is drawn from the résumé: a ridge for each job, a bird for each project. Its caption says so. The faint mirrored print behind everything is the résumé's own text, as if seen through from the reverse. `basics.image` is not used: this paper prints no photographs.

Seven articles go on the front. The rest run on "Page Two" below a fold line. The page is made up by arithmetic (`makeup.js`): it tries several column plans for the width at hand and keeps the most even one. Ornament rules close the columns that still end early.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `stamp` | text, up to 28 characters | The words in the red stamp. `""` removes the stamp. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `outlook`, `leisure`, `sideProject` | Which parts are printed. Remove one to leave it out. The order of the page does not follow this list. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The sheet and the type. |
| `colors.faded` | a hex colour | Bylines, datelines and rules. |
| `colors.showThrough` | a hex colour | The print seen through from the reverse. |
| `colors.stamp` | a hex colour | The stamp, the only place it is used. |

## Fonts

UnifrakturCook, Playfair Display, Old Standard TT and Sofia Sans Extra Condensed, with Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali for the scripts those four lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- An article that is already printed whole (a project with one line and no dates or link) has a plain headline: there is nothing to open.
- A résumé has no town for a job, so a dateline names the employer and the year.
- The blackletter face has no letters beyond Western European ones. A short Latin name that needs others is set in condensed capitals.
- On a phone the banner may take four lines. At three it would be no larger than the headlines under it.
- Between 600 and 760 pixels the sheet has two columns. The brief gives four for a tablet and one for a phone.
- On a tablet held upright (760 to 959 pixels) a column is only some 175 pixels wide. Text in a single column is set ragged there, and a story two columns wide runs across both as one justified block, open or closed.
- On touch screens every link and headline is at least 44 pixels tall, and the page is made up with those heights, so the columns still come out even.
- On a four-column sheet the lead takes three columns beside the index. With nothing else to print it takes all four.

## Not done yet

- Chinese, Japanese and Korean use the serif face on the visitor's own device (Noto Serif CJK or Songti where present), because their web fonts would add hundreds of files to every build.
- Without scripts every article is printed in full, but the date, the volume number and the print on the reverse are missing.
- The paper's own words ("Continued", "Inside Today", month names) are in English only.
