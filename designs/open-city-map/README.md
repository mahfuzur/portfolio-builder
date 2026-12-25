# Open City Map

A small invented city seen from high above, drawn from the person's name: cream land, pale streets, a river with two bridges, parks and fields. Each district is a chapter, each pin a short briefing. Full brief: [090-open-city-map](../../briefs/090-open-city-map.md).

The page opens over the whole city and comes down on the first district. Choosing a pin lifts the camera until several districts are in sight, takes it across and sets it down over the pin.

## Getting around

- Choose a pin, press `N` for the next one and `P` for the one before, or open the index and pick from the numbered list.
- `Tab` goes through the pins in story order and `Enter` opens one. Reading starts at the title of the card. `Esc` closes it and goes back to the pin.
- Press or drag on the minimap to move the view. With the minimap focused, the arrow keys move and `+` and `-` change the height.
- Drag, pinch or use the wheel to look around. None of this is needed to read everything.
- A pin that has been read turns from red to ink, and so does a district on the minimap once all its pins are read.

## What it shows

| District | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Home district, by the park | one pin: `location`, `extras.outside` (or `interests`), `extras.why`, `summary`, `extras.how`, `extras.next` | all are empty |
| Old town | `education`, one pin each | there is none |
| Business quarter | `work`, one pin each, oldest first | there are no jobs |
| The yards | `projects`, one pin each, and `extras.sideProject` | both are empty |
| Market square | `skills`, one stall each | there are none |
| The station | `email`, `url`, `profiles` | all are empty |

The title plate has the name, `label` and the first sentence of `summary` (left out when it is longer than 190 characters).

**The four parts of a briefing.** A part with nothing in it is left out.

| | Place | Objective | What happened | Outcome |
| :--- | :--- | :--- | :--- | :--- |
| Home | where you live, life outside work | `why` | `summary`, `how` | `next` |
| Job | district, years, website | `position` | `summary` | `highlights` |
| Project | district, years, `keywords` | `description` | all highlights but the last | the last highlight, and the link |
| School | district, years, website | `studyType`, `area` | | |
| Skill | `keywords` | | jobs and projects that mention one of them | |
| Station | district | | | the links |

So write the highlights of a project in order, and end with how it turned out.

**Many entries.** A district holds twelve pins. When there are more, the oldest share one numbered pin (`2–5`) that opens a list. For skills it is the last ones in the résumé.

**The city.** The generator (`city.js`) makes streets, blocks, buildings, trees and fields from the name, and gives every district room for its pins. One job makes a small town. The river takes the first word of the name, and streets are named after interests, schools, employers, project keywords and skills. Distances on the scale bar are the invented city's own.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `work`, `projects`, `skills`, `contact` | Which districts exist. Remove one and the city is built without it. The order of the story does not change. |
| `districts` | a name for each of the six | What the districts are called. |
| `seed` | any text, or `""` | Another city for the same person. Empty: the city comes from the name. |
| `colors.land`, `colors.streets`, `colors.water`, `colors.park` | a hex colour | The ground. Building and field tints are mixed from these. `streets` is also the paper of the panels. |
| `colors.pin` | a hex colour | Unread pins, unread districts, marks under links. |
| `colors.ink` | a hex colour | Text, read pins, outlines and shadows. Keep it dark against `streets`. |

## Widths

- **Desktop (1280px):** plate top left, briefing on the right, minimap below it. The pin lands in the open middle.
- **Tablet (820px, upright):** the city stands on end to fill the height, and the briefing lies wide across the foot of the map.
- **Phone (390px):** full-screen map, 96px minimap, briefings on a sheet from below, the next pin by the thumb. The opening lands on the first pin and leaves the sheet closed.

A phone held sideways has its own layout, with the briefing on the right.

## Without motion, without scripts

With reduced motion the view cuts to each pin. With scripts off, or where the map cannot be drawn, the page is a drawing of the same city with every briefing below it in order.

## Fonts

Encode Sans Condensed and Encode Sans, with Noto Sans (Cyrillic, Greek, Devanagari), Noto Sans Arabic and Noto Sans Hebrew for names and texts in those scripts (all SIL Open Font License). They are loaded at build time and served from your own site.

## Not done yet

- Briefings for schools and skills have no outcome, and skills have no objective: the résumé format has no field for them.
- Chinese, Japanese and Korean text uses the visitor's own system font. A Noto face for these would add many megabytes to every build.
- The page's own words ("Next pin", "Objective") are in English only. District names can be changed in the settings.
- What has been read is forgotten when the page is closed.
