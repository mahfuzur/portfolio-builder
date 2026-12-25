# Chat Thread

A messaging conversation with the person. Three messages arrive when the page opens: a greeting with their name, one sentence on who they are, and "Ask me anything from the list below." Under the thread, where a keyboard would be, is a tray of questions. There is no text box, because nobody is typing at the other end: the header says "My own words, written ahead of time." Full brief: [070-chat-thread](../../briefs/070-chat-thread.md).

## What a visitor does

| | |
| :--- | :--- |
| Ask | Pick a question. It slides up out of the tray and becomes the visitor's own bubble; three dots pulse; the answer arrives in short messages, some with a card attached |
| Follow up | After each answer the tray changes: first what that answer leads to, then the subjects not yet raised. A question once asked is gone |
| Skip | "Skip the typing" delivers the rest of an answer at once |
| Finish | When nothing is left, the tray offers the contact card once more |
| Start over | Clears the thread and the greeting comes again |
| Read as a page | The same questions and answers as a plain document, with a button to print it. The browser's Back button returns to the conversation as it was left. The résumé card in the contact answer opens the same page |

From the keyboard, Tab reaches the thread (which then scrolls with the arrow keys) and the tray; arrow keys, Home and End move along the questions and Enter sends one. After an answer the first new question has the focus.

## What it shows

| Question | Comes from | Not offered when |
| :--- | :--- | :--- |
| The opening | `basics.name`, and the first sentence of `basics.summary` (or a sentence made from `label` and `location`, the first job, or the first school) | never |
| Who are you? | `label`, `location` and the rest of `summary` | nothing is left to add to the opening |
| Where have you worked? | the three newest in `work`, a bubble each | there are no jobs |
| And *employer*? | that job's `summary` and `highlights` | it has neither |
| Can I see the full list? | all of `work` on one card | there are three jobs or fewer |
| What have you made? | `projects`, a link-preview card each | there are none |
| What else have you made? | the projects after the first four | there are five or fewer |
| *Project*? | that project's `highlights` | it has none |
| What are you good at? | `skills` on a card | there are none |
| What did you study? | `education` in one message | there is none |
| Why this work? How do you work? What comes next? | `extras.why`, `extras.how`, `extras.next` | empty |
| Any side projects? | `extras.sideProject` | it has no name |
| And outside work? | `extras.outside`, or `interests` | both are empty |
| How do I reach you? | `basics.email`, `url` and `profiles` on a card, and the résumé as a document. With none of them it becomes "Can I have your résumé?" | never |

Sentences are made from the résumé's own fields. A job title is put in lower case inside a sentence only when it starts with an ordinary word ("a junior designer"); anything else stays as it was written. Long texts are split at sentence ends into bubbles of 280 characters at most. The picture on a link preview is drawn from the project's own words, so every project keeps its own. Time stamps are the visitor's own clock. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `who`, `work`, `made`, `skills`, `study`, `why`, `how`, `side`, `outside`, `next`, `reach` | Which subjects can be asked about, and the order they are offered in. Contact always comes last in the tray. |
| `answers` | for any of those names, a text or a list of texts, such as `{ "how": ["Slowly.", "And outdoors."] }` | An answer written by hand. It replaces the messages made from the résumé; the cards stay. It has no effect on a subject the résumé has nothing for. |
| `colors.visitor` | a hex colour, `#rgb` or `#rrggbb` | The visitor's bubbles, the questions, links and the bands on link previews. Words on it turn dark when it is too light for white. |
| `colors.person` | a hex colour | The person's bubbles. |

Values that are not valid are ignored.

Font: Be Vietnam Pro (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own system fonts.

## Widths

- **Desktop (1280px):** the thread is 420px wide in the middle, and behind it stand its two sides drawn large. The person's bubble holds their initials, and three big dots while they type. The visitor's holds a question mark, then whatever they asked last.
- **Tablet (820px, upright):** a taller thread, with a narrower bubble on each side holding the initials and the question mark.
- **Phone (390px):** the thread is the whole screen. The two large bubbles open the thread and scroll away with it. The tray has two rows of questions, 44px high.

Right-to-left résumés swap the two sides. The tray keeps one height: it measures its questions and shows as many as fit, always with room for the contact question.

## Without motion, or without scripts

With reduced motion there are no dots and no typing; messages appear complete. Screen readers hear each message once and whole, whatever the typing shows. Without scripts every question and answer is written out in the thread. If the scripts never arrive, that happens after five seconds.

## Not done yet

- Questions and sentence patterns are in English, whatever language the résumé is in. `answers` replaces the answers, not the questions.
- The large bubbles behind the thread are not in the brief. They fill the space around a 420px column at desktop and tablet width.
- The brief's muted grey reaches 3.9 to 1 on white. Small print uses a darker mix of it with the ink.
- The résumé card opens a page to read or print, not a file to download: there is no file in the résumé data.
- Very narrow phones (320px) show three questions at a time.
- Looked at only in Chrome.
