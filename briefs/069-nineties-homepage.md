---
id: 069
slug: nineties-homepage
name: Nineties Homepage
family: screen
origin: draft
layout: table
navigation: open
motion: flicker
storytelling: pages
complexity: 1
compute: light
---

# Nineties Homepage

## Direction

Somebody's first home page, from the years when the web was new and people built their own corner of it by hand. A tiled starry background, a centred heading in bright yellow, a rainbow bar for a rule, and under it a table with grooved, visible cell edges that holds everything else. The heading says "Welcome to" and then the person's name; beneath it in plain serif is one sentence about them and a line giving the date the page was last updated. The left cell is a column of bevelled grey buttons, one per page. A sign says the site is under construction, a NEW! label blinks beside the latest addition, and at the bottom are a visit counter and a guestbook. It is sincere, not ironic: a person pleased to have a page.

## Visual identity

- **Palette:** night navy `#000033` behind the stars, heading yellow `#ffee33`, cell grey `#c0c0c0` for the table and buttons, black `#000000` for text, link blue `#0000ee`, visited purple `#551a8b`.
- **Typefaces:** Tinos for body text, the default serif of the period. Comic Neue for the welcome heading and page titles. Courier Prime for the counter and guestbook entries.
- **Texture and imagery:** a 64px star tile drawn in SVG. Bevels come from light and dark border pairs. The rainbow rule is a gradient with hard stops. The construction sign is a yellow diamond with a pixel digger in two frames. All of it is drawn in code; no downloaded animations.

## Layout and navigation

One table: a header row across the top, a 160px cell of buttons on the left, a wide content cell on the right and a footer row. Pressing a button opens that page inside the content cell, in place, and the button stays pushed in. Jobs and projects are blue underlined links that open their own small page in the same cell with a "Back" link. On a 390px phone the button cell becomes two rows of buttons above the content cell, and text always sits on grey, never on the stars.

## Signature interaction

An honest counter and guestbook. The digit strip counts this visitor's own visits, kept in their browser: "You have been here 3 times." Signing the guestbook opens a short form whose button composes an email to the person, and entries they choose to publish appear below in typewriter face. Getting in touch becomes leaving a mark.

## Motion

Things blink; nothing glides. The NEW! label switches on and off once a second, the digger alternates its two frames, and a few stars in the background change brightness at random. The authored moment is the page painting itself in bands from the top, as slow connections once did: heading, rule, table frame, then contents.

## Storytelling

The button column opens one page for each part.

| Resume part | Appears as |
| :--- | :--- |
| About | "Home": the welcome, their sentence, an "About me" paragraph, the updated line |
| Experience | "My Work": a bulleted list of jobs as links, each opening its own small page |
| Projects | "Things I Made": each project in its own bordered inner table with a title bar |
| Skills | "What I Know": a two-column list with coloured square bullets |
| Education | "School": a short list with years, and a drawn ribbon beside any distinction |
| Contact | "Mail Me": bevelled link buttons, a drawn envelope and the guestbook |

## Any person's content

Buttons exist only for pages with content. An empty section has no button, or, if the person prefers, shows the construction sign and "coming soon". With many jobs, past fifteen, the list splits into recent and older under a row of anchor links. Projects run ten to a page with a "Next page" link. No photo is expected. A long name wraps in the centred heading and steps down a size. Long text is set at 16px in a 70-character measure. Right-to-left scripts move the button cell to the right; scripts the heading face lacks use a rounded sans of their own.

## Accessibility and fallback

The table look is styled layout, so screen readers meet a navigation list and a main region, not layout cells. With reduced motion nothing blinks or twinkles and NEW! is plain bold text. Blinking is slow enough to stay clear of flash limits. Every button and link works from the keyboard with a dotted focus box. At 390px buttons are 44px tall. With scripting off, all pages sit in one long cell under anchor links.

## Not this

Not One-Bit Desktop, a black and white operating system with windows and icons. Not Raw Brutalist, which is present-day plainness without ornament or nostalgia. Not Teletext, broadcast pages keyed in by number. Never a sneering parody: no autoplay music, cursor trails or pop-ups.
