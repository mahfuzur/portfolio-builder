---
id: 092
slug: agent-select
name: Agent Select
family: game
origin: draft
layout: split
navigation: arrows
motion: shutter
storytelling: loadouts
complexity: 2
compute: light
---

# Agent Select

## Direction

Choose your operative, except there is only one, seen in every role they have held. The screen is split by a hard diagonal edge. On the left a roster of angular tiles lists those roles, the present one at the top; on the right stands the full profile of whichever tile is selected. A profile has no portrait. In its place is a crest cut from the role's initials, then the title, the years, a short account, and a loadout of four slots naming what the person brought to that job. Type is condensed, upper-case and precise, in pale lilac on indigo black with a single red. Above the roster, the person's name and one sentence act as the team banner. Arrow keys run the roster, and a CONFIRM button waits at the foot.

## Visual identity

- **Palette:** indigo black `#12142a`, panel `#1d2140`, lilac text `#e4e6f2`, red `#e23d2e` for selection and the confirm button, slate `#7f86a8`, pale teal `#9fd8cf` for loadout slots.
- **Typefaces:** Rajdhani at 600 and 700 for titles, tiles and labels; Titillium Web for accounts and slot descriptions.
- **Texture and imagery:** corners clipped at 45 degrees on every tile and panel, thin diagonal hatching in empty areas, crests built in SVG from two letters and one of eight angular frames. No character art, weapons, rank icons or any shooter's interface.

## Layout and navigation

A two-part split: the roster takes 36 percent, the profile the rest. Up and down move through the roster, left and right move through the four loadout slots, Enter confirms and Escape releases. Clicking works on everything. On a 390px phone the profile sits on top and the roster becomes a strip of tiles along the bottom edge; swiping the profile sideways steps to the next role, and chevron buttons stand in for arrow keys.

## Signature interaction

Confirming a role. Press the button and the profile seals: the roster dims, the crest stamps to the centre and the panel beneath it changes to the contact links, with the role just viewed named as the subject line of the email. The visitor has in effect said "this is the version of you I want to talk to".

## Motion

A shutter. Each change of role closes the profile behind seven horizontal blades that slam shut and open again on the new content in 220 milliseconds, staggered from the top. Tiles do not slide; selection jumps. The authored moment is the opening: blades across the whole screen part from the middle to show the banner, then roster and profile.

## Storytelling

Every role is a profile with its own loadout.

| Resume part | Appears as |
| :--- | :--- |
| About | The first roster tile, "Profile": the person now, with their own account |
| Experience | One roster tile per job; its profile shows role, years, story and loadout |
| Projects | Tiles under a "Side operations" divider, each with its own crest and loadout |
| Skills | The loadout slots: four per role, each a skill with one line on how it was used |
| Education | A "Training" tile at the foot of the roster with courses as its slots |
| Contact | The confirm panel: links, with the selected role carried into the message |

## Any person's content

The roster lists what exists. A missing section has no divider or tile, and with one job the roster is two tiles, which grow to fill the frame. Many roles, fifteen or more, scroll within the roster while the banner and button stay fixed. Loadouts are capped at four slots, the rest listed as plain text beneath. There are no stat bars or ratings. The crest replaces any photo. A long name steps down two sizes in the banner and a long role title wraps under its crest. Right-to-left scripts put the roster on the right and flip the diagonal; non-Latin text drops the upper-case rule.

## Accessibility and fallback

Reduced motion replaces the shutter with a plain swap. The arrow-key scheme is shown on screen, Tab order follows roster then profile then button, and focus has a 3px red outline plus a corner notch. The roster is a listbox and the profile a live region, so screen readers hear each role as it is chosen. At 390px keyboard arrows give way to swipes and 48px chevrons. If scripts never load, every role prints in full, in order.

## Not this

Not Character Sheet, a single form of attributes, inventory and quest log; this is a roster of roles with one profile on show. Not Trading Cards, where stat-barred cards are dealt and flipped. Unlike Fantasy Codex there are no painted scenes or tabs. It must never copy a real team shooter's screen, show weapons, or rate a person with numbers.
