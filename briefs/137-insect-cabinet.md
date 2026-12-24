---
id: 137
slug: insect-cabinet
name: Insect Cabinet
family: science
origin: new
layout: objects
navigation: container
motion: still
storytelling: specimens
complexity: 2
compute: light
---

# Insect Cabinet

## Direction

Collectors keep their finds in a low mahogany cabinet of shallow drawers, each with a brass holder on the front and a typed card slipped into it. The front of that cabinet is the first screen. A brass plate on top is engraved with the person's name, and a card propped against it gives one sentence about them. Pull a drawer and the view changes to the tray seen from above through glass: a cream lining ruled into compartments, and in each compartment a specimen on a pin with three tiny labels stacked beneath it. The specimens are drawn, not photographed, as flat symmetrical beetles and moths whose wing patterns are generated from the title of the job or project they stand for. Order is the whole point: related things are pinned side by side in series.

## Visual identity

- **Palette:** mahogany `#5a2f1c`, shadow wood `#2e1a12`, tray lining `#efe8d6`, brass `#b9975b`, label ink `#231f1c`, wing-case green `#2f7d6b`.
- **Typefaces:** Libre Baskerville for the brass plate and drawer cards. Inconsolata at small sizes for pin labels.
- **Texture and imagery:** specimens are mirror-symmetric vector shapes in the palette's own tints, closer to an engraved plate than to nature: wing cases, banded wings, no detailed legs. Pins are a dot and a short shadow.

## Layout and navigation

The cabinet front is a set of separate drawers, one per part of the resume, stacked in a single column and each labelled by its card. Opening a drawer is the main act: its tray takes the screen, six compartments wide, with the specimens in rows. Choosing a specimen lays its three labels out at reading size beside the tray, and a brass knob shuts the drawer. On a 390px phone the drawers are 64px bars filling the screen, a tray is three compartments wide, and the labels open as a sheet.

## Signature interaction

Reading the pin labels. In real collections the top label says what the thing is, the middle one where and when it was taken, the bottom one who identified it. Here they hold the title, the employer and dates, and the result. Because specimens from one employer share a wing pattern, a glance across a tray shows which work belongs together.

## Motion

Nothing moves, and that is deliberate. A drawer does not slide: the cabinet front is replaced by the tray in a single cut, like changing a slide. Hover and focus change an outline's colour instantly. The authored moment is therefore a still one, the first tray appearing whole, every specimen already in its place, with no reveal to wait for.

## Storytelling

Each drawer is one part of the career, and each pinned specimen is one item with its three labels.

| Resume part | Appears as |
| :--- | :--- |
| About | the brass plate and the propped card, with the person's paragraph on the card's reverse |
| Experience | a drawer of beetles, one per job, grouped by employer and ordered by date |
| Projects | a drawer of moths with spread wings, one per project, patterned by parent job |
| Skills | a drawer of very small specimens pinned in long series, one row per skill group |
| Education | a drawer of dragonflies, one per qualification, with place and years on the pin |
| Contact | the loan slip in the lowest drawer, listing where enquiries should be sent |

## Any person's content

A tray holds twenty-four specimens. When a section has many more, it becomes two drawers marked I and II. One job is one beetle alone in its compartment, which looks intended. An empty section has no drawer and the cabinet stands shorter, down to a minimum of two. No photo is used and no portrait is drawn: the brass plate is the person. A long name is engraved on two lines, and label text beyond forty characters appears only on the enlarged labels. Right-to-left scripts fill trays from the right and move the card holders to the right of each drawer; non-Latin labels use the script's own face at the same size.

## Accessibility and fallback

Drawers are buttons that announce open or shut, trays are lists, and screen readers hear each specimen's labels in order: what, where and when, result. From the keyboard, arrows move through the compartments, Enter enlarges the labels and Escape shuts the drawer. A reduced motion setting changes nothing, since there is no movement to remove. At 390px each bar and compartment is at least 44px. Without scripts every drawer is a section that is already open.

## Not this

Not Card Catalogue, whose drawers slide out on runners and hold typed cards with no pictures. Not Herbarium, where one plant fills a sheet and opens under the pointer, and not Curiosity Cabinet, with its odd objects under a moving beam. It must never be creepy: no photographs and no crawling.
