# House Menu

A menu of heavy cream card lies on a dark tablecloth, lit by one candle, and it is the whole page. The person's name stands where the name of the house would be, and the résumé is set out below it in courses. The light follows the pointer: the gold rules flash as it crosses them, the dish beneath it says more about itself, and here and there it brings up a line that was pressed into the card without ink. Full brief: [040-house-menu](../../briefs/040-house-menu.md).

## What it shows

| On the card | Comes from | Left out when |
| :--- | :--- | :--- |
| The name | `basics.name` | never |
| The sentence under it | the first sentence of `basics.summary` | the summary is empty |
| The line in small capitals | `basics.label`, `basics.location` | both are empty |
| To Begin: The House, The Reason, The Method | the rest of `basics.summary`, `extras.why`, `extras.how` | each when empty |
| Mains | `work`: the role, the employer with dots leading to the years, then the summary and highlights | there are no jobs |
| Coming into season | `extras.next` | empty |
| Today's Specials, boxed in gold | `projects`, then `extras.sideProject` under "After hours" | both are empty |
| Sides | `skills` | there are none |
| The Cellar | `education`: the year first, then the course and the place | there is none |
| To Finish | `basics.email`, `basics.url`, `basics.profiles`, each a link | all are empty |
| Off the menu, pressed without ink | `interests`, `extras.outside` | both are empty |

A panel with no courses in it is left off and the card closes up, down to a single narrow card. `basics.image` is not used, and only years ever stand where a price would. A panel with room to spare is set with more air and closes with a gold drawing of tied herbs.

After six jobs the earlier ones are gathered under "Also served" as role, employer and years. After six projects the rest are gathered the same way and keep their descriptions. After four groups of skills the rest become one paragraph.

A description holds at most 45 words: whole sentences and whole highlights, as many as fit. The rest is not shown.

## How it behaves

- **Pointer.** The light trails the pointer by 120ms. One dish is open at a time, the last one it passed. A click pins a dish open, marked with a small gold star; a second click closes it. The card keeps room for its longest description, so it does not change length as the light moves.
- **Keyboard.** Tab moves through the dishes and links. The light goes to whatever has focus and opens it, Enter pins it, and the off-menu lines are printed in pale ink.
- **Touch.** The dish near the middle of the screen is the one under the light. It opens as it is reached and then stays open, so the page never jumps under the thumb. A tap pins a dish or closes it. The off-menu lines are printed in pale ink.
- **On arrival** the candle is lit and one sweep of light runs from the head of the card to its foot.
- **Reduced motion:** no candle flicker, no sweep, no trailing, and the off-menu lines are printed. **Without scripts** every description is open.

## Widths

- **Desktop (1280px):** three panels side by side, 1080px in all.
- **Tablet (820px):** a card of two leaves, with the specials laid across the foot in two columns and The Cellar beside To Finish.
- **Phone (390px):** one tall card.

A name that is too long for one line steps down two sizes before it wraps. A right-to-left name turns the card round, and each dish follows its own script: the dots run the other way and the years sit on the left.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `begin`, `mains`, `sides`, `specials`, `cellar`, `finish`, `offmenu` | Which courses are on the card. Remove one to leave it off. The order of the card does not follow this list. |
| `colors.cloth`, `colors.card`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The tablecloth, the card and the type. |
| `colors.gold` | a hex colour | Rules, ornaments and the line under links. |
| `colors.glow` | a hex colour | The candlelight. |
| `colors.wine` | a hex colour | The names of the courses, and the focus ring. |
| `words` | `{ "mains": "Work", "mainsNote": "" }` and so on | Replaces the card's own words, for example to translate them. The keys are the ones in `WORDS` in `menu.js`. |

## Fonts

Italiana for the name, Cormorant Garamond for everything else, and Cormorant SC for the small capitals, because the Cormorant Garamond offered by Google Fonts has no real ones. A name with letters Italiana lacks is set whole in Cormorant Garamond. Noto Serif takes over for Greek, Armenian, Bengali, Devanagari, Georgian, Hebrew, Tamil and Thai, and Noto Naskh Arabic for Arabic. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The brief has every dish close again when the light leaves it. On touch screens dishes stay open once reached, for the reason given above.
- A dish name longer than two lines is cut to two at rest and shown in full when the dish is open.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- "now", in the years of a current job, is always in English.
