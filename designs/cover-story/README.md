# Cover Story

A black-and-white independent magazine about one person. The first screen is the cover, with the name set so large it runs off the page. There is nothing to scroll: the right arrow sends a black panel across, and a full spread lies behind it. Full brief: [015-cover-story](../../briefs/015-cover-story.md).

## What a visitor does

- Turns a page with the left and right arrow keys, the arrow buttons in the bottom corners, or a swipe. Home and End go to the front and the back.
- Holds an arrow (key or button) to riffle through the issue, and lets go to stop on whatever is showing.
- Jumps to a story from the cover lines or the contents page. Each spread has its own address, such as `#index`.

For a résumé written in a right-to-left script the pages, the arrows and the swipe all run the other way.

## What it shows

| In the issue | Comes from | Left out when |
| :--- | :--- | :--- |
| Cover: name, strip along the top, up to three cover lines | `basics.name`, `basics.label`, the first sentence of `basics.summary`; the newest job, first project and side project (or the letter, a second job, the index) | a part is empty |
| Contents, with education at the foot | every story; `education` (more than three schools join the list above) | never; the foot goes when there are no schools |
| Editor's letter with a pull quote | `basics.summary`, `extras.how`, `extras.outside`. The quote is `extras.why`; a long "why" is printed in the letter and one sentence is lifted out. Place and `interests` stand in the margin | all are empty |
| A feature for each of the six newest jobs | `work` | there are no jobs |
| Previously: the older jobs as a list | the rest of `work`: name, position, years and summary. With exactly seven jobs there are seven features instead | six jobs or fewer |
| Portfolio: a picture over both pages, words in a corner | `projects`, then `extras.sideProject` | there are none |
| Index: one large list in three weights | `skills` | empty |
| Back cover: one line, the links, the colophon | `extras.next` (a long one moves to the letter), `basics.email`, `basics.url`, `basics.profiles` | the links go when there are none |

A spread holds up to 170 words. What does not fit the window runs on to a spread marked "continued", so the total in the folio depends on the size of the window.

The issue number counts the years since the first job (or the first project), starting at 1. The season is the visitor's own, turned round for countries in the south when `location.countryCode` says so.

Every picture is drawn in the browser from the words of its headline: a disc for each word, a bar for each letter, a step for each letter of the longest word, a slab for each word throwing a shadow, or the first letter, cropped. The contents page has the issue number. `basics.image` is not used: this magazine prints no photographs.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `edition` | `"paper"`, `"black"` | Black on paper, or the whole issue in reverse. |
| `cover` | `"discs"`, `"shadow"` | The picture on the cover: overlapping discs, or one hard diagonal shadow. |
| `issue` | text, up to 12 characters | Printed after "No." in place of the counted number. |
| `season` | text, up to 24 characters | Printed in place of the current season, for example `"Spring 2027"`. |
| `grain` | `true`, `false` | The film grain. |
| `sections` | any of `about`, `work`, `projects`, `sideProject`, `skills`, `education`, `contact` | Which parts are printed. The order of the issue does not follow this list. |

There are no colour settings: the design is black and white by definition.

## Fonts

DM Serif Display and Work Sans, with Noto Serif Display, Noto Naskh Arabic and Noto Serif Hebrew for the scripts the first lacks. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- On a tablet held upright and on a phone a spread is one tall page. The picture lies above the text, or below it on every third feature, and the headline crosses the fold between them.
- Behind a headline the dot screens are pushed to plain black or plain white, so that the letters stay readable.
- Small print on paper is darker than the brief's mid grey (`#8c8c8c`), which is too faint at that size. The mid grey is used on black.
- With reduced motion a turn is a plain cut. Without scripts the spreads stack into one long page.

## Not done yet

- Chinese, Japanese and Korean headlines use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The magazine's own words ("Contents", "Feature", the seasons) are in English only.
- Highlights of jobs in the "Previously" list are not printed.
- Without scripts there are no generated pictures, only a plain dot screen with a diagonal shadow, and the season is missing.
