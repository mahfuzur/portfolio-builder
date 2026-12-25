# Visual Novel

A short conversation in painted places. It opens on a doorway at dusk with one lit window. The person speaks from a text box, one sentence at a time, and the visitor picks what to ask next. Each question is answered somewhere else: a street, a workroom, a study, a table under a lamp, a window at night. Nobody is drawn. Full brief: [104-visual-novel](../../briefs/104-visual-novel.md).

## What a visitor does

| | |
| :--- | :--- |
| Listen | Click anywhere, or press Space or Enter, for the next line. "Skip" goes straight to the questions |
| Ask | Press a question or its number. It turns coral, the place dissolves through dusk, and the answer comes in another place. A question already asked keeps a tick and can be asked again |
| Pick things up | On the work table every project is an object with a number. Press the object or its question; the one asked about keeps the light |
| Finish | When every question in the main list has been put, one more appears: "That's all I wanted to know." It leads to the doorway at night, with the door open and the links beside it |
| Look back, or ahead | `L` opens the log of what has been said. `C` opens the contents: every place, job and project, with ticks |
| Read it as a page | The contents offer the whole conversation as plain text, which can be printed |

"How do I reach you?" is offered from the first set of questions on, so nobody has to ask everything to find an address.

## What it shows

| Question | Comes from | Place | Not offered when |
| :--- | :--- | :--- | :--- |
| (the opening) | `basics.name`; the first sentences of `basics.summary`; `label` and `location` | the doorway, dusk | never |
| Can you tell me more about yourself? | the rest of `summary` | the doorway | nothing is left over |
| What do you do all day? | the newest job, when it has no `endDate` | a workplace | the newest job has ended |
| Where have you worked? | the other jobs, four at a time, then "Earlier than that" | the street, then a workplace for each job | there are none |
| How did you get here? | `education`, a line each, and the year of the oldest job | the study room | there is no education |
| What have you made? | `projects`, four things on the table at a time | the work table | there are no projects |
| Why this work? How do you work? What comes next? | `extras.why`, `extras.how`, `extras.next` | street, study room, street | empty |
| What are you good at? | `skills`, up to three groups to a line | a workplace | there are no skills |
| Do you make anything for yourself? | `extras.sideProject` | the window, night | it has no name |
| And when you're not working? | `extras.outside`, or `interests` | the window, dusk | both are empty |
| How do I reach you? | `basics.email`, `url`, `profiles` | the doorway, night | there is no address of any kind |

- A line holds 140 characters and a scene eight lines. Long texts are split at sentence ends, then at commas. Many short sentences share lines. Past eight lines the visitor is offered "Go on, I am listening."
- The first line of a job, a school or a project is a sentence made from the résumé's fields. Everything after it is the person's own text; a note without a full stop is given one.
- Jobs go round four workrooms and six hours of the day, so one does not look like the next.
- `basics.image` is not used: no portrait is wanted here.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opening` | `true` or `false` | Black, then the window lights, then the name, then the first line. `false` starts with the scene in place. |
| `sections` | any of `work`, `study`, `made`, `why`, `skills`, `how`, `side`, `outside`, `next` | Which questions can be asked. Their order does not follow this list. |
| `places` | a map from one of those names (or `about`) to a place, a time, or both, such as `{ "why": "street gold" }` | Where a question is answered. Places: `doorway`, `workplace`, `study`, `table`, `street`, `window`. Times: `dawn`, `day`, `gold`, `dusk`, `night`. For `work` it sets the scene where the jobs are offered; each job keeps its own workplace. |
| `colors.dusk`, `light`, `box`, `text`, `coral`, `sage` | hex colours | The six paints. Every other colour in the pictures is mixed from them. |

Fonts: Alegreya, Alegreya Sans SC and Sometype Mono, with Noto Naskh Arabic and Noto Serif Hebrew (all SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the subject of each picture stands right of the middle, and the questions form a column on the left.
- **Tablet (820px, upright):** the picture is composed upright, larger and centred, with bigger type and 54px questions.
- **Phone (390px):** the box is the foot of the screen (42 percent). Questions are as wide as the screen and at least 48px high, so the window, the lamp and the things on the table stand higher in the picture, above them.

On a phone held on its side the questions stand two by two. For a résumé in a right-to-left script the page and the pictures mirror.

## How it is drawn

No picture files. `gouache.js` is a small painting kit for a canvas: flat shapes with rough edges, worked over with a dry brush. `places.js` holds the six places, each composed for three shapes of window, and the ten things for the table. A picture is painted once for each scene and then left alone. `story.js` turns the résumé into scenes and questions, and `Transcript.jsx` writes them out.

## Without motion, or without scripts

With reduced motion scenes and lines change by a plain cut, and the opening is skipped. Without scripts the page is the transcript: each question a heading, each answer paragraphs. If the scripts never arrive, that shows after five seconds. If a picture cannot be painted, the words are still there on the colour of dusk.

Inside a frame the page does not take the keyboard until the visitor has done something in it.

## Different from the brief

- A job that is still going has a question of its own, "What do you do all day?".
- "Something else", "Earlier than that" and "How do I reach you?" are dark buttons under the questions. They stand side by side on a phone, so that four questions still leave the picture in view.
- With only one thing left to ask, one question is offered, not two.
- "Every question" for the last one means the main list. Single jobs and projects need not all be opened.

## Not done yet

- The questions, the names of the places and the made sentences are in English, whatever language the résumé is in.
- A very long name (more than about 50 letters) takes three lines on a phone, not two.
- More than about six links scroll within their column on a phone.
- Looked at only in Chrome.
