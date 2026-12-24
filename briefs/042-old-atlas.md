---
id: 042
slug: old-atlas
name: Old Atlas
family: paper
origin: new
layout: geomap
navigation: pan
motion: inkdraw
storytelling: voyages
complexity: 3
compute: medium
---

# Old Atlas

## Direction

A sea chart in the manner of the seventeenth century, engraved in brown ink and tinted by hand along its coasts. A compass rose throws straight rhumb lines across the water. In one corner a framed cartouche carries the person's name in engraved capitals and a dedication beneath it: one human sentence. The chart is larger than the screen, so the visitor drags it. Somewhere on it is a home port with a flag, and from that port a dotted line sets out across the sea. It is inked only as far as the visitor has travelled. Each port it reaches is a place the person worked, and beside each a small engraved note, marked with a pointing hand, tells what happened there.

## Visual identity

- **Palette:** paper `#ead9b5`, sepia ink `#4a3423`, sea wash `#a9c4bd`, land wash `#d9c48a`, route and rhumb red `#a3392b`, border green `#6f8a5b`.
- **Typefaces:** IM Fell English, roman for land names and italic for seas; IM Fell English SC for the cartouche and port names.
- **Texture and imagery:** coasts are an ink line with short hatching on the seaward side and a band of watercolour that fades inland. The sea has rows of small wave strokes; hills are little mounds in profile. One ship and one spouting whale are line drawings.

## Layout and navigation

The page is a map about four screens in area, and panning is how it is read: drag with the pointer or a finger, or use the arrow keys. A margin list titled Voyages names every port in order and sails to any of them. Notes open beside their port as it nears the centre of the view. On a 390px phone the map fills the screen, notes rise as a sheet from the bottom edge, and a "next port" button does the sailing.

## Signature interaction

Inking the route. The dotted line exists only behind the ship. Pan toward the next port and the dots are laid down one by one ahead of you, the ship turns to follow, and on arrival the port's name is lettered in. Go back and the ink remains. By the end the chart shows the whole course of the career, and the visitor has drawn it by travelling it.

## Motion

Route dots appear in sequence at the speed of the pan. A port's name is written letter by letter in about 600ms. The authored moment is the first leg: on load the ship leaves the home port and three dots are inked without help.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The cartouche, and a framed "Note to the Reader" set in open sea near the home port |
| Experience | Ports of call in date order, joined by the dotted route; each leg is labelled with its years |
| Projects | Lighthouses along the coast beside the port they belong to, each with its own small note |
| Skills | The Explanation, the chart's key: a symbol per skill group, repeated at each port where it was used |
| Education | The home port, drawn with a larger flag, where the first leg begins |
| Contact | The imprint in the bottom border beside the scale bar: "Correspondence to", then the links |

## Any person's content

Given three or more distinct places with coordinates, the chart uses a simplified real coastline from public-domain data. Given fewer, it draws an invented archipelago and makes each employer an island sized by years, so a nurse who has spent thirty years in one town still has a sea to cross. Many ports, fifteen or more, are fine: the route gets longer. A missing section leaves no symbol: no projects, no lighthouses. Notes hold 70 words. Long names curve along the coast and break after two lines. No photo is used. Right-to-left scripts move the cartouche to the top right and align notes right; non-Latin names use Noto Serif.

## Accessibility and fallback

The Voyages list is the accessible route: a real ordered list in the page, each port a button that moves the map and exposes its note, so keyboard and screen reader users follow the same course. Reduced motion: the whole route is inked from the start and the map jumps between ports. On a 390px phone notes are 16px and buttons 44px. If scripts or graphics fail, the list and its notes show as a plain itinerary.

## Not this

Not Star Chart, which is also dragged and inked but joins scattered points into figures; this follows one route in date order. Not Contour Map, a modern topographic sheet of peaks with moving lines. It must never reproduce a real historical map, and never tell its story as conquest.
