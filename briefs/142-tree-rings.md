---
id: 142
slug: tree-rings
name: Tree Rings
family: science
origin: new
layout: radial
navigation: zoom
motion: grow
storytelling: rings
complexity: 3
compute: medium
---

# Tree Rings

## Direction

A tree keeps its own diary. Each year it lays down one ring, and anyone who cuts across the trunk can count back from the bark to the first season at the centre. The page shows that cut: a sawn disc of wood on a pale bench, dark heartwood in the middle and lighter sapwood toward the edge, with a pencilled line ruled from the centre out to the bark and marked every five years, the way a ring-counter dates a sample. A paper tag tied to the disc gives the person's name and one sentence about them. From a distance only the decades and the jobs can be read. Moving in closer brings up single years, then the knots where projects branched off, then a card saying what happened in the ring under the pointer.

## Visual identity

- **Palette:** bench and paper `#f3ede2`, heartwood `#9c6b43`, sapwood `#dcb98a`, ring lines `#6a4528`, bark `#3b2a20`, measuring pencil and annotations `#2f5d8a`.
- **Typefaces:** Crimson Pro for year cards and the tag. Jost for labels along the measured radius.
- **Texture and imagery:** rings are slightly irregular closed curves with a pale early band and a thin dark late line, generated in code. Oval knots, a few fine radial cracks, rough bark at the rim. No photographic wood grain.

## Layout and navigation

Everything is arranged around one centre. The disc sits in the middle of a wide screen with the tag to its left. Wheel, pinch, plus and minus keys or two buttons change the scale toward the pointer, and labels change with it in three levels: decades and job brackets, then single years and knots, then the card for one ring. Dragging moves an enlarged disc. On a 390px phone the tag sits above, the disc fills the width, and the card opens as a sheet from the bottom.

## Signature interaction

One year at a time: the ring under the pointer brightens all the way round, its year appears on the measured line, and the card lists what began, ended or was finished then. Fine rays running outward from the ring are skills: each starts in the year it was first used and continues to the bark if it is still in use.

## Motion

On load the disc grows from the centre, ring after ring, out to this year's bark in about two seconds: that is the authored moment. Afterwards growth is small and local. A year card widens out of its ring, and a knot swells slightly when its project is chosen. Nothing rotates.

## Storytelling

One ring is one year, and everything else is placed on the year it belongs to.

| Resume part | Appears as |
| :--- | :--- |
| About | the paper tag, and the bark, where this year's card holds the person's own paragraph |
| Experience | brackets along the measured radius, one per job, spanning its rings |
| Projects | knots set into the ring of the year each project was finished |
| Skills | rays from the ring of first use outward to the last year of use |
| Education | the heartwood: the innermost rings, labelled with each qualification |
| Contact | the reverse of the tag, turned over by a small control beside it |

## Any person's content

There is one ring for every year, however many jobs fall in it. Width follows how much the person recorded for that year, between 6px and 28px, and says nothing about good or bad. A two-year career is a young stem with two broad rings; forty years give fine rings. Fifteen jobs alternate their brackets on either side of the line. A ring draws three knots, and when a year has many more they are listed on its card. Quiet years are plain wood. With no skills there are no rays, and a missing education section starts the centre at the first job. Undated entries go on a second tag. The tag bears no photo, and a long name wraps on it. Right-to-left scripts put the tag on the right and rule the line leftward.

## Accessibility and fallback

Years are an ordered list for screen readers, newest first. From the keyboard, arrows step ring by ring inward or outward and Tab moves between jobs, each step bringing that ring into view. With reduced motion the disc appears whole and scale changes jump between the three levels. On a 390px phone the two scale buttons are 44px. A still drawing of the disc sits above the same list if scripts are off.

## Not this

Orbital System is also drawn round a centre, but its planets turn on orbits and each is a section, not a year. Data Viz is a radial chart that reshapes as slices are explored, and Rock Strata stacks time downward in a column. Never judge a year or dress the page as a log cabin.
