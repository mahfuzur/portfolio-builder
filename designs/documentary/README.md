# Documentary

A short documentary film cut from a résumé. A 16:9 picture sits on a dark page with a transport bar under it and the transcript below. Drawn archive stills drift and dissolve, lower thirds name each period, and the person's own sentences come up as pull quotes. Stop on a quote and the whole answer it was cut from opens beside it. Full brief: [112-documentary](../../briefs/112-documentary.md).

## What a visitor does

- **Presses Play.** The screen goes black, the landscape rises out of it, and the name comes up. The film then runs by itself, about three minutes with the sample résumé. Nothing plays before that, and it is silent.
- **Pauses on a quote** (or on a project). The still stops drifting and the full answer opens beside the quote, with the part that was quoted underlined. Play, "Go on with the film" or Close puts it away.
- **Moves about.** The progress line is broken into chapters: press or drag anywhere on it. The two buttons beside Play go a chapter back or on. A press on the picture plays and pauses.
- **Presses a line of the transcript** to play the film from there. The line being shown is marked.
- **Turns on sound**, a room tone and a few slow notes made in the browser, or **Read aloud**, in which the computer's own voice reads each caption. While it does, the picture says "Read by a computer voice".

| Key | Does |
| :--- | :--- |
| Space | Play and pause |
| Left, Right | One caption back or on |
| Shift with Left, Right | One chapter back or on |
| Escape | Closes the full answer |

## What it shows

| Chapter | Comes from | Left out when |
| :--- | :--- | :--- |
| Opening | `basics.name`, `basics.location`, and the first sentence of the summary. When the summary has only one sentence, or a long first one, `basics.label` stands there instead, then the newest job | never |
| What do you do? | `basics.label` and quotes from `basics.summary` | there is no summary |
| Why this work? | `extras.why` | it is empty |
| Where did you study? | `education`, oldest first: a still of a building and a caption each | it is empty |
| The early years | jobs older than the newest eight, as a montage of three-second stills | there are eight jobs or fewer |
| One chapter for each job, oldest first | `work`: a still and a lower third, then up to three quotes from `summary` and `highlights` over a second still | there are no jobs |
| Archive inserts, inside the job chapters | `projects`: an object on a table with a caption. A project goes to the job whose years it shares most of | there are no projects |
| From the archive | projects with no dates, or with dates that match no chapter | there are none |
| How do you work? | quotes from `extras.how`, then each skill group as captions, over one slow move along a work table | both are empty |
| And outside work? | `extras.outside`, `interests` and `extras.sideProject` | all are empty |
| What comes next? | `extras.next`, over a map with a stop for each job (nine at most) and the route running on | it is empty |
| Credits | the newest six jobs and two qualifications, then the end card with the email, website and profiles | never |

The chapter questions are the design's own words. Everything in quotation marks is the résumé's, letter for letter: a paragraph is divided at sentences into quotes of at most 28 words, and a sentence too long for one quote is divided at a comma, with an ellipsis to mark the cut.

**The length** follows the word count: a caption stays for its reading time at `pace` words a minute, and scripts without spaces between words are timed by character. A film of more than six minutes loses the later quotes of each chapter, then inserts and skills. The transcript keeps every line; the ones that are not in the film have no time beside them.

**The stills** are drawn in code, from the names in the résumé, so the same résumé always gives the same pictures: a street, a room, a landscape, a building, a table and a map, each with variations. They do not claim to show the real places. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `outside`, `next`, `contact` | Which parts are in the film. The order is fixed. Without `contact` there are no links. |
| `pace` | 80 to 320 | Reading speed in words a minute. Lower makes a longer film. |
| `titles` | an object with any of `about`, `why`, `education`, `montage`, `projects`, `skills`, `outside`, `next`, `contact` | Your own chapter titles, for example in another language. |
| `pictures` | an object, such as `{ "opening": "https://example.com/coast.jpg" }` | A picture of your own in place of a drawn still, printed in the same sepia on the same paper. The key is `opening`, a chapter title, or the name of an employer, project or school. The address starts with `https://`, `http://` or `/`. |
| `colors.page` | a hex colour | The page. |
| `colors.shadow`, `colors.highlight` | hex colours | The two tones of the stills. The second is also the page's text. |
| `colors.caption`, `colors.captionText` | hex colours | Caption plates and the paper of the prints, and the words on them. |
| `colors.accent` | a hex colour | The Play button, progress, the route on the map and the underlines. |

Fonts: Lora and Barlow Condensed (both SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts, and are not slanted.

## Widths

- **Desktop (1280px):** the picture at 960px, controls with their names, the transcript with a still beside each chapter. When the visitor scrolls down while the film is on, a small picture follows in the corner.
- **Tablet (820px, upright):** the picture and its controls stay at the top and the transcript runs under them. The full answer opens beside the quote, as on desktop.
- **Phone (390px):** the picture sticks to the top at full width with 48px controls. The full answer opens under the controls, over the transcript.

With reduced motion the stills hold, the button reads "Next" and moves the film one caption at a time, and the full answer opens with its own button. Without scripts the opening still, the links and the whole transcript are there, with a still for each chapter. In right-to-left scripts the captions stand on the right, the stills are turned round and progress runs leftward. For screen readers the picture is hidden and the transcript is the document.

## Files

`film.js` cuts the résumé into chapters and captions, `stills.js` draws the pictures as lists of shapes, `print.js` prints them (halftone, grain, deckled paper) on a canvas or as plain SVG, `sound.js` makes the sound.

## Not done yet

- The brief wants a one-minute film from a single job. With nothing but a name and one job title there are few words to time, so that film runs 25 seconds.
- A résumé has no place names for jobs, so the map cannot show real moves. It has one stop for each job and invented ground.
- The words of the controls are English only. Chapter titles can be changed with `titles`.
- Browsers without canvas pixel access, or with it blocked for privacy, may show the halftone wrongly. The figures in the transcript are not affected.
