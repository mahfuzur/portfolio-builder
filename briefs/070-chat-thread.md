---
id: 070
slug: chat-thread
name: Chat Thread
family: screen
origin: new
layout: thread
navigation: choose
motion: typeon
storytelling: messages
complexity: 2
compute: light
---

# Chat Thread

## Direction

A phone-sized conversation in the middle of the screen, with the person at the other end. Their messages sit on one side in soft grey bubbles and the visitor's on the other in strong blue, with small time stamps between groups. As the page opens the person has just written: a greeting with their name, a second bubble with one sentence on who they are, then "Ask me anything from the list below." Under the thread, where a keyboard would be, is a tray of suggested questions. Choosing one sends it as the visitor's own bubble; three dots pulse, and the answer arrives as two or three short messages, sometimes with a small attachment such as a contact card or a document. The resume becomes a first-person conversation that the visitor steers.

## Visual identity

- **Palette:** page `#f2f3f5`, thread white `#ffffff`, their bubble `#e9e9ee`, visitor blue `#2563eb`, ink `#16181d`, muted `#7b8190` for time stamps and the header note.
- **Typefaces:** Be Vietnam Pro for everything, at 400 for messages and 600 for names and card titles.
- **Texture and imagery:** bubbles have 20px corners with a tighter corner on the speaker's side. The person is a round badge of initials, not a picture. Attachments are drawn cards: a document with a folded corner, a link preview with a coloured band, a contact card with rows.

## Layout and navigation

One thread, 420px wide at most, centred, with a header bar above and the question tray below. The header shows the badge, the name and a plain note: "My own words, written ahead of time." Choosing is the only navigation. The tray offers three to five question chips and there is no text box, because this is not a chatbot and does not pretend to be. On a 390px phone the thread fills the screen and the tray is pinned to the bottom in at most two rows of chips.

## Signature interaction

The tray follows the talk. After each answer its chips become follow-ups to that answer plus the topics not yet raised, and a question once asked disappears. When nothing is left the tray offers the contact card. The transcript above is the visitor's own path through the resume, in the order of their curiosity, and "start over" clears it.

## Motion

Typing dots show for about a second, longer for longer replies, then the bubble appears and its words type on at forty characters a second, never more than a second and a half per bubble. The thread scrolls to keep the newest message in view. The authored moment is arrival: the three opening bubbles come in one after another with dots between.

## Storytelling

What would be sections are replies to suggested questions.

| Resume part | Appears as |
| :--- | :--- |
| About | The opening bubbles, and two short first-person messages for "Who are you?" |
| Experience | "Where have you worked?": one bubble per recent job, then a chip for each job |
| Projects | "What have you made?": a message followed by link-preview cards, one per project |
| Skills | "What are you good at?": a short message, then a card listing skills by area |
| Education | "What did you study?": a single bubble naming school, subject and year |
| Contact | "How do I reach you?": a contact card with tappable rows and the resume as a document |

## Any person's content

Replies are built from the person's entries with first-person sentence patterns, or written by hand. One job is one bubble. With many jobs the three most recent arrive as bubbles and a chip offers "the full list", which sends a compact card. An empty section never has its question in the tray. A photo is never requested. A long name is cut in the header and wraps in the greeting. Long paragraphs are split at sentence ends into bubbles of 280 characters at most. In right-to-left scripts the two sides swap, and bubbles take any script the fallback fonts cover.

## Accessibility and fallback

The thread is a log region, so screen readers hear each new message once and whole; the typing is visual only. With reduced motion there are no dots and bubbles appear complete. Chips are buttons: Tab reaches the tray, arrow keys move along it and Enter sends, all from the keyboard. A "read as a page" link gives the same content as a plain document. At 390px chips are 44px tall. As plain HTML the whole exchange is shown as questions and answers.

## Not this

Console is the typed version of this idea, with commands at a prompt. Text Adventure is fiction told through rooms and exits, and Visual Novel has painted backdrops and a dialogue box. This thread never claims the person is online, never shows read receipts, and copies no real messaging app's colours or icons.
