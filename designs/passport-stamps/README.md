# Passport Stamps

A travel document issued for one working life, open on a dark desk. Every employer has stamped it on the way in and again on the way out; larger projects are visa labels stuck across the page. Pressing a stamp has its endorsement written on the facing page, and the last page takes a stamp from the visitor. Full brief: [031-passport-stamps](../../briefs/031-passport-stamps.md).

## What it shows

| Page | Comes from | Left out when |
| :--- | :--- | :--- |
| Inside cover | the initials on an invented compass, and a list of contents | always there |
| Identity | `basics` (name, label, location), the earliest start date, the current employer, and the first sentence of `basics.summary` | always there; empty lines are dropped |
| Entries | `work`, oldest first: an entry stamp, an exit stamp, and a penned line between them carrying the job title. Three jobs to a page | there are no jobs |
| Visas, In transit | `projects`, oldest first, then `extras.sideProject`. A project with highlights, or one that ran for eighteen months or more, gets a full label; the rest get a transit stamp | there are no projects |
| Declarations | the rest of `basics.summary`, `extras.why`, `extras.how`, `extras.outside` (or `interests`), `extras.next` | all are empty |
| Endorsements | `skills`, typed and ticked, grouped by kind | there are no skills |
| Seals | `education`, pressed into the paper without ink | there is none |
| Notify | `basics.email`, `basics.url`, `basics.profiles` | there is no address or link |
| Visits | the visitor's own stamps | the section is switched off |

- **Nothing is made up.** A résumé does not say where each employer is, so the rim of a stamp carries the employer's name. A job with no `endDate` is current and has no exit stamp. A stamp without a date says ENTRY or TRANSIT across the middle instead. `basics.image` is not used: the rosette of initials is the design.
- **The endorsement** of a stamp is the job's summary and highlights, or the project's highlights, up to 70 words at a time. A longer one has a "Read on" button.
- **Length.** Pages are added in pairs, up to 24. When the jobs need more, the oldest share "Collected entries" pages of small stamps with only their years. If that is still too many, only the four newest projects keep full labels. An odd page out is faced by a clear page headed Remarks.
- **The paper** is drawn from the holder's name: two sets of sine curves and a different rosette on each page.

## Turning and pressing

Drag or click a corner, press the arrow keys or Page Up and Page Down, use Back and Turn, or pick a section from the contents or the row under the booklet. Stamps land the first time a page is opened, 180 ms apart in date order, and are dry after that. Press a stamp again, or Escape, to put its endorsement away.

On the Visits page the hand stamp follows the pointer and comes down where you click. The pad on the desk does the same from the keyboard, on the clearest part of the page. The last forty stamps are kept in the browser's local storage, under the holder's name, and never leave it. "Clear my stamps" removes them.

With reduced motion the stamps are simply there and pages change without turning. With scripts off, and in print, every page follows the last with its endorsements in plain type.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `entries`, `visas`, `declarations`, `endorsements`, `seals`, `notify`, `visits` | Which pages are bound in. The order is fixed. The inside cover and Identity are always there. |
| `colors.cover`, `colors.foil`, `colors.page` | a hex colour, `#rgb` or `#rrggbb` | The cover and the printed line work, the gilding, and the paper. |
| `colors.blue`, `colors.red`, `colors.ink` | a hex colour | The three stamp inks. `ink` is also the printed text. |
| `colors.desk` | a hex colour | The desk behind the booklet. |

## Widths

- **Desktop (1280px):** two upright pages side by side, 896px across, with the pen, ink pad and hand stamp on the desk. Endorsements are written in the clear space at the foot of the facing page.
- **Tablet (820px):** the booklet is turned a quarter, so its fold runs across the middle and leaves flip up over it. The clear space runs down the outer edge of each page.
- **Phone (390px):** one page at a time, opening on Identity. A swipe turns it. Each entry sits above its exit, and endorsements rise from the bottom as a strip while the booklet moves up to keep the pressed stamp in view.

For Arabic and Hebrew names the booklet opens from the other cover and turns the other way.

## Fonts

Fira Mono, Barlow Condensed, Spectral and Nanum Pen Script, with Noto Sans Mono, Noto Sans Arabic and Noto Sans Hebrew for the scripts those lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The brief puts non-Latin names in Noto Sans Mono. That face covers Cyrillic, Greek and similar scripts; Arabic and Hebrew use the Noto sans faces, and other scripts use the face on the visitor's own device.
- The brief puts a place round the rim of each stamp. A résumé has no place for each job, so the employer's or project's name is there instead.
- The document's own words (headings, ENTRY, EXIT, month names) are in English whatever the résumé's language.
- When the facing page is full of text, the endorsement is written at the foot of the stamp's own page instead.
- On a phone the smallest lettering on a stamp with a very long name is under 10px. The full name is in the endorsement.
