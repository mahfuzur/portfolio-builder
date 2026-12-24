# Comic Strip

The comics page of a newspaper, given over to one strip. The person's name is the title, stamped in letter by letter over a starburst, and the same small round-headed figure walks through every panel below it. Full brief: [020-comic-strip](../../briefs/020-comic-strip.md).

A visitor reads down the page. Panels pop in one after another in three hard frames: the frame, the drawing, then the words, with the balloon's tail last. The figures nearest the middle of the window take turns to move. A panel with a small cloud in its corner can be tapped, and the speech balloon becomes a thought.

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Title panel | `basics.name`, `basics.label` | never (the label's box, when there is no label) |
| Opening strip: who, where, why | `basics.summary`, `basics.location`, `extras.why` | each panel, when its part is empty |
| Work: a strip for each job | `work`, oldest first. Panel one is the front door, with the years, the employer on a hanging sign and the post in a balloon. Then `summary`, then two `highlights`. | there are no jobs |
| Projects: wide panels | `projects`: the description and up to two highlights, each said by the figure. Keywords and link are in the caption box underneath. | there are no projects |
| Side project | `extras.sideProject` | it has no name |
| Tools of the trade | `skills`: a shelf for each group, a labelled tool for each keyword | there are no skills |
| Flashback: school | `education`, with rounded corners and a yellow wash | there are no schools |
| Last panel | `basics.email`, `basics.url`, `basics.profiles` | never: without links the figure simply looks at you |

Behind the clouds:

| Panel | Thought |
| :--- | :--- |
| the first one | `extras.outside`, or the names in `interests` |
| the newest job | `extras.how` (said aloud beside the shelf when there are no jobs) |
| the last one | `extras.next` |

Any other panel can be given one with the `thoughts` setting. A panel without a thought has no cloud.

A balloon holds 90 characters. Longer text gets a second balloon, and the rest goes into a caption box under the strip. A job with only a title and dates is one panel, and so is a project without highlights; such panels share rows instead of taking the full width. With more than ten jobs, the older ones become small round pictures in one panel. The figure gains a bag, then glasses, then a woollen hat as the story goes on. `basics.image` is not used: the figure is the same for everyone, apart from its scarf.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which parts are drawn. Remove one to leave it out. The order of the page does not follow this list. The side project belongs to `projects`. |
| `order` | `"story"` or `"newest"` | Jobs from the first to the latest, or the latest first. |
| `sounds` | `true` or `false` | The lettered sounds ("Tap tap") in working panels. |
| `settings` | a map from the name of a job or project to a setting, such as `{ "Quay Street Clinic": "ward" }` | Picks the place it is drawn in. |
| `thoughts` | a map from a name to a text | What was really going on in the person's head there. The name is a job, a project or a school, or `about`, `why` or `contact` for those panels. |
| `colors.paper`, `ink`, `red`, `blue`, `yellow`, `balloon` | a hex colour | The printing inks. |
| `colors.scarf` | a hex colour | The figure's scarf, the one colour that is the person's own. |

The sixteen settings are `desk`, `workbench`, `ward`, `classroom`, `counter`, `vehicle`, `field`, `stage`, `kitchen`, `lab`, `site`, `library`, `studio`, `meeting`, `machine` and `warehouse`. Without a choice of yours, one is picked from words in the job title (for a project, its keywords, name and description), and in rotation when no word fits.

## Fonts

Bangers for lettering and sounds, Comic Neue for balloons and captions, and Noto Sans (with its Arabic, Hebrew and Bengali families) for the scripts those two lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## How it is drawn

Nothing is a picture file. `pen.js` turns plain coordinates into filled outlines that swell and thin like a brush, and prints each colour a little off its line. `figure.js` holds the eight poses, two drawings of each. `scenes.js` holds the sixteen settings and the other kinds of picture: a front door, a road, a burst, a close-up, a silhouette, a town. `script.js` turns the résumé into panels and balloons.

## Choices worth knowing

- Jobs run from the oldest to the newest, because a strip is read in the order things happened. Set `order` to `"newest"` for the usual résumé order.
- A job with only two things to say gets a third panel with no words in it, so that a strip has at least three.
- On a tablet panels stand two across, with a wide one where the number is odd. On a phone each has the full width, at four by three or taller when the words need it.
- "Hold the drawings still", at the foot of the page, stops the figures from moving. With reduced motion nothing moves and the button is not shown.
- For a name in a right-to-left script, panels, drawings and tails run from the right.

## Not done yet

- Chinese, Japanese and Korean use the sans-serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The strip's own words ("Work", "Contact", "To be continued", the sounds) are in English only.
