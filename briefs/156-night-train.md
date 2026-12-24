---
id: 156
slug: night-train
name: Night Train
family: place
origin: new
layout: scenes
navigation: scroll
motion: parallax
storytelling: stops
complexity: 2
compute: medium
---

# Night Train

## Direction

You are in a sleeper compartment after dark, looking out of a wide window with rounded corners. On the fold-down table under it are a glass of tea and a ticket made out in the person's name, with one sentence about them where the route would be printed. Outside, a black countryside slides past in layers: telegraph poles close and fast, trees behind them, a far ridge barely moving, a low moon that does not move at all. Scrolling is the journey. Every so often the train slows, lamps drift into view, and it stops at a platform whose nameboard is the title of a chapter. Everything about that part of the person is on the platform: the timetable, the trolley of cases, the kiosk. Then the whistle, and dark fields again.

## Visual identity

- **Palette:** night sky `#0f1630`, far hills `#1c2748`, platform lamp `#ffbf69`, station enamel green `#1f6f5b`, ticket cream `#f3ead7`, print ink `#20212a`.
- **Typefaces:** Oswald in capitals for nameboards and platform signs, Spectral for chapter text, Courier Prime for the ticket and timetable.
- **Texture and imagery:** five flat silhouette layers per landscape in SVG, each a shade lighter with distance. Lamps cast soft cones. The glass carries a faint reflection of the compartment's reading light.

## Layout and navigation

Full-screen scenes follow one another: a station for each resume part, separated by a short stretch of open country. Scrolling drives the train forward. The window frame and table never leave the screen. At a station the platform holds still for about one screen of scroll so its notices can be read. On a 390px phone the window turns portrait, the table shrinks to a sill with the ticket on it, and platform notices stack in one column inside the glass.

## Signature interaction

Pulling in. As a station nears, the scroll speed is geared down so the same finger movement carries the train less and less far, and the nameboard comes to rest exactly centred in the window. The visitor feels the brakes through their own hand.

## Motion

Layers move at five speeds, the nearest about eight times faster than the farthest, all tied to scroll position and never to a clock. Platform lamps pass the glass and sweep a warm bar across the table. The first arrival is the authored moment: poles slow, a signal turns from red to green, the lamp cone crosses the ticket and the nameboard stops.

## Storytelling

One stop per chapter, with the detail on the platform furniture.

| Resume part | Appears as |
| :--- | :--- |
| About | the departure station, with a waiting-room notice that holds a short personal note |
| Experience | a timetable poster, each job a service with employer, role and years |
| Projects | a porter's trolley of cases, each luggage label a project and its outcome |
| Skills | the platform kiosk, with skills as rows of labelled jars and tins in its window |
| Education | a small halt with a school bell and a board naming each course |
| Contact | the terminus, where a row of enamel signs point to the person's links |

## Any person's content

One job is a timetable with a single line. With many jobs the poster shows nine services and a second sheet is pasted beside it; past eighteen the earliest are summarised on one line reading "earlier services". The trolley carries eight cases, then a second trolley. If a section is missing the train does not call there, and the country stretch on either side joins up. No photo appears. A long name runs across two lines of the ticket, long text extends how long the platform holds, and right-to-left scripts reverse the direction of travel so scenery moves the other way, with non-Latin signs set in Noto Sans.

## Accessibility and fallback

With reduced motion the layers stay fixed and each station is a still picture with its notices, reached by ordinary scrolling. The page is a normal document underneath, so the keyboard scrolls it with the arrow and Page keys and a skip list names every stop. Screen readers read the stops as headed sections in order and ignore the scenery. At 390px text is never smaller than 16px and no notice needs sideways movement. With scripts off the stops print as a plain itinerary.

## Not this

Not Side-Scroller, where a character is steered through a platform game; here the visitor is a passenger. Not Synthwave Horizon, which drives head-on toward a glowing grid, and not Film Noir, whose light rakes across staged rooms. It must never become a railway simulator with controls.
