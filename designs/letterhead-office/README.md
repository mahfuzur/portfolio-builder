# Letterhead Office

A walnut desk from about 1960, seen from straight above. A pile of memos on headed paper lies at the edge of a green blotter, and the first one, Re: Introduction, has just been dealt to the middle. The visitor deals the rest, and the desk they leave behind shows what they kept on top. Full brief: [027-letterhead-office](../../briefs/027-letterhead-office.md).

## What a visitor does

| | Mouse or finger | Keys |
| :--- | :--- | :--- |
| Deal the next memo | Click the pile, or flick a sheet off it: its speed and direction decide where it lands and how far it turns | Space |
| Read one | Click it: it comes to the top and squares up at reading size. Click the desk to put it down | Arrow keys move between dealt memos, Enter squares one up, Escape puts it down |
| Move one | Drag or flick it. Sheets it passes over are nudged a few pixels | |
| See everything | "Deal all" lays the memos out in overlapping rows | |
| Start again | "Gather" squares them up in the pile, in order | G |

On a phone a swipe up deals, and the sheet before it slides to the out-tray at the top. A swipe down, or a tap on the out-tray, takes it back.

## What it shows

| Memo | Comes from | Left out when |
| :--- | :--- | :--- |
| Re: Introduction | the first sentence of `basics.summary`, then `extras.outside` (or `interests`) | never. Without a summary it thanks the reader for stopping |
| Re: Further to the introduction | the rest of `basics.summary`, `extras.why` | both are empty |
| Re: How I work | `extras.how` | empty |
| One memo a job: To is the employer, Re the role | `work` | there are none |
| One memo a project, its first highlight on a clipped slip headed Attachment | `projects` | there are none; the slip when a project has no highlights |
| Routing slip, every skill ticked | `skills` | there are none |
| Carbon copy, in blue on thin paper | `education` | there is none |
| A memo on the side project | `extras.sideProject` | it has no name |
| Re: What comes next | `extras.next` | empty |
| Telephone message, "please call back" ticked | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

- **Stamps** come from the memo's own dates: FILED or COMPLETED with the last year, IN HAND with the first year when there is no end date, ON FILE when there are no dates. The introduction is stamped RECEIVED with the day of the visit.
- **Length.** A memo holds about 100 words. A longer one goes on over a second sheet stapled behind, with "Turn over" at its foot. A memo with next to nothing to say is on a half sheet.
- **Many jobs** make a thicker pile. When there are more than fifteen memos a paper band shows how many are left.
- **The initials** head every sheet, are pencilled beside From, and have left their mirror image on the blotter. `basics.image` is not used.
- **Right-to-left names** mirror the desk and the memos.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `story`, `contact` | Which memos are written. `story` is How I work, the side project and What comes next. The order of the pile does not follow this list. |
| `stamps` | `true` or `false` | The rubber stamps. |
| `deskTools` | `true` or `false` | The pen tray, stamp, stamp pad and paperclips. |
| `colors.desk`, `colors.blotter`, `colors.paper`, `colors.ink`, `colors.stamp`, `colors.carbon` | a hex colour, `#rgb` or `#rrggbb` | The six colours. The printed letterhead takes the blotter's colour, the telephone slip the stamp's. |

## Widths

- **Desktop (1280px):** the pile at the left, the blotter in the middle, tools down the right.
- **Tablet (820px, upright):** the blotter fills the desk above; the pile lies half off the near edge, with the pen tray and the buttons beside it.
- **Phone (390px):** out-tray above, pile below, and one sheet between them as wide as the screen, typed at 16px.

A window lower than 620px (560px on a phone) scrolls.

## Without motion, or without scripts

With reduced motion, sheets appear in place. Without scripts, and in print, the desk is a plain column of memos in reading order. If the scripts never arrive, the column shows after about a second.

## Fonts

Special Elite, Cabin and Covered By Your Grace, with Noto Sans Mono, Noto Sans Arabic and Noto Sans Hebrew for the letters those three lack. All are open-licensed, loaded at build time and served from your own site.

## Not done yet

- The brief gives non-Latin text to Noto Sans Mono, which has no Arabic or Hebrew: those use their own Noto faces. Chinese, Japanese, Korean and other scripts use the sans-serif face on the visitor's device.
- The words the memos add themselves (To, From, Date, Re, the stamps, "Further to the introduction") are in English whatever the résumé's language.
