# Night Train

A wide window in a sleeper compartment, after dark. Scrolling is the journey: black country slides past in layers, the train brakes, and it stops at a lit platform whose nameboard is the title of a chapter. Everything about that part of the person is on the platform. Full brief: [156-night-train](../../briefs/156-night-train.md).

## What a visitor does

- **Picks up the ticket.** It is held up large at first, made out in the person's name, with one sentence about them where a route would be printed. As the page scrolls it is laid down on the table.
- **Scrolls to travel.** Poles go by close and fast, a wood behind them, a far ridge hardly at all, and the moon stays where it is. Each stretch is a different kind of country: fields, forest, a lake, high moor, a village, the edge of a town.
- **Feels the brakes.** Near a stop the same movement of the hand carries the train less and less far, until the nameboard rests in the middle of the glass. The tea in the glass leans, and the light of every platform lamp crosses the table and the ticket.
- **Reads the platform.** It holds still for about a screen of scrolling. When there is more to read than the window can show, the view goes down the notices as the page scrolls, and the train waits that much longer. The small signal by the nameboard turns green when it is about to leave.
- **Goes straight to a stop** with the line above the window. On a phone, the button there opens it as a list.

Every stop can be linked to: `#about`, `#experience`, `#projects`, `#skills`, `#education`, `#contact`. The keyboard scrolls the page as usual (arrows, Page Up, Page Down, Space, Home, End), and Tab brings the train to the platform that holds the next link.

## What it shows

| Stop | Comes from | The train does not call when |
| :--- | :--- | :--- |
| The ticket | `basics.name`, `label`, `location` and the first sentence of `summary`. Without a summary: the label, or the newest job. | always there |
| About, a notice board outside a waiting room | the rest of `summary`, `extras.why`, `extras.outside` with `interests` | all are empty |
| Experience, a timetable | `work`, newest first: years, role, employer, `summary` and `highlights`. Nine jobs to a sheet, two sheets. From the nineteenth on, one entry reads "Earlier services", with their years and employers only. | there are no jobs |
| Projects, a porter's trolley | `projects`, one case each, with years, description, highlights and keywords on the luggage label. Eight cases to a trolley. `extras.sideProject` is the last case, marked "On the side". | there are no projects |
| Skills, a kiosk | `skills`: a shelf for each group, a jar or tin for each keyword. Groups without keywords share one shelf as jars. `extras.how` is on the slip beside it. | there are no skills |
| Education, a halt with a school bell | `education` on one board | there is none |
| Contact, the terminus | `email`, `url` and `profiles` as enamel signs; `extras.next` on a notice | there is nothing to link to |

When a stop is missing, the country on either side joins up. `extras.how`, `sideProject` and `next` move to the notice board if their own stop is missing. The photo is not used.

The scenery is worked out from sums of waves and shows no real place. The platforms carry no times, platform numbers, fares or place names, and there is no railway company.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which stops there are, and their order. Contact is always the last, since it is the end of the line. |
| `colors.lamp` | a six-digit hex colour | Platform lamps and their cones, lit windows, the current stop, the lamp in the pane, the years on the school board. The light on the table keeps its own warm tone. |
| `colors.enamel` | a six-digit hex colour | Nameboards, the canopy edge, small headings. The lettering on it turns dark if it is pale. |
| `colors.ticket` | a six-digit hex colour | The ticket and all papers. Ignored if it is too dark to read ink on. |

Fonts: Oswald, Spectral, Courier Prime, and Noto Sans (with its Arabic and Hebrew cuts) for other scripts. All under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a landscape window, tea and ticket on a table below it. Notices stand side by side.
- **Tablet (820px, upright):** a tall window, cases two by two, enamel signs in one column, the whole ticket beside the tea.
- **Phone (390px):** a portrait window. The table is a sill with only the name on the ticket showing, notices are one column, and nothing is smaller than 16px.
- Very large screens get larger notices. A low window, such as a phone on its side, gets the sill.

## How it works

- `journey.js` is the arithmetic: the speed over a leg, the place of the train at each scroll position, and how long each platform holds.
- `terrain.js` works out the five silhouettes, and `Scenery.jsx` draws them and the station buildings.
- `useJourney.js` reads the scroll and places everything from that one number. No clock moves anything outside the window. Only a press on a stop's name glides there by itself, and any key, wheel or touch ends that.
- `Furniture.jsx` holds all the words, once, as ordinary headings, lists and links.

With **reduced motion** the country stands still and the platforms lie one below the other, read by plain scrolling. With **scripts off** the page is a printed itinerary: the ticket, a list of stops, and every notice. For a résumé written mainly in a right-to-left script the train runs the other way.

## Choices worth knowing

- The page opens in dark country just short of the first platform, not standing at it. The brief wants the first arrival to be the authored moment, with a signal that turns from red to green, and that needs a stretch to arrive over.
- The brief gives six colours. The wood of the compartment, the leather of the cases and the kiosk's jars use further browns, blues and reds.

## Not done yet

- The brief asks for a whistle before departure. There is no sound; the signal by the nameboard turning green says the same.
- Chinese, Japanese and Korean text is set in the visitor's own system font. Noto Sans for those scripts would add several megabytes.
- The chapter titles and small headings are in English whatever the language of the résumé.
