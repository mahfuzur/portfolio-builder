---
id: 107
slug: murmuration
name: Murmuration
family: nature
origin: new
layout: depth
navigation: choose
motion: particle
storytelling: formations
complexity: 3
compute: medium
---

# Murmuration

## Direction

Dusk over a reed bed, and several thousand small birds in the air at once. They fly as one loose cloud that stretches, folds and pours across a sky graded from apricot at the horizon to slate overhead. The flock hangs at three depths, so the near birds are dark flecks and the far ones a grey haze. Now and then the cloud tightens, and for a few seconds its outline is a word. The first word it makes is the person's name, held long enough to read, with one sentence set quietly along the horizon beneath. Then the flock loosens and drifts toward two landmarks, a stand of trees on one side and open water on the other, each carrying a short label. Whichever the visitor picks, the birds wheel that way and the next shape gathers there.

## Visual identity

- **Palette:** apricot `#f6b98a` for the low sky, slate blue `#3d4a63` for the high sky, bird ink `#1a1c24` for near birds and text, haze grey `#8f93a3` for far birds, reed ochre `#b98f3e` for reeds and landmark labels, water silver `#dfe6ea` for water and text panels.
- **Typefaces:** Fraunces for the words the flock forms and for headings, Figtree for reading text.
- **Texture and imagery:** a smooth two-stop sky with fine grain. Reeds and trees are flat silhouettes along the bottom fifth. Each bird is a dash two or three pixels long that tilts with its heading.

## Layout and navigation

A full-screen sky with three layers of birds over a strip of silhouettes holding the two landmarks. When a shape is held, a text panel rises from the horizon across the bottom third. A short trail of bird marks at the top left records the way taken, and each mark leads back. The visitor moves only by choosing a landmark. On a 390px phone the panel takes the lower half and the landmarks become two 44px buttons above it.

## Signature interaction

Choosing where the flock goes. The two landmarks always offer one way deeper into the same thing and one way across to something else: at a job the trees read "what I made there" and the water reads "before that". The birds turn, the landmark not taken stays lit on the horizon.

## Motion

Each bird obeys three plain rules: stay close, keep apart, face the way the neighbours face. To make a word, every bird is given a point inside the letter shapes and drawn to it for four seconds, then let go. A wide screen flies about 2,400 birds and a phone 900. The authored moment is the first gathering of the name.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | the first formation: the name, the sentence on the horizon, a paragraph in the panel |
| Experience | one formation per job, the flock spelling the role in two words at most, with details in the panel |
| Projects | reached by the trees from the job they belong to, the flock making each project's short name |
| Skills | a ring-shaped formation with the skill names set round it in type |
| Education | the last formation on the "before that" path, flown low over the reeds |
| Contact | the birds settle into the reeds and the links are listed on the water |

## Any person's content

A flock can spell only short things: twelve characters a line, two lines. A long name or title is reduced to initials or its first word in birds, and set whole in type on the horizon. With many jobs, fifteen say, the path offers them newest first, and after eight formations "before that" leads to one grouped shape called "earlier years" with a list. An empty or missing section has no landmark. No photo is needed. Letter shapes are taken from whichever font renders the text, so non-Latin scripts work; joined and right-to-left scripts fill the whole word shape, and the panel and trail mirror.

## Accessibility and fallback

Nothing is said only in birds: every formed word and its panel are real text, and the two choices are ordinary buttons that screen readers name. From the keyboard the left and right arrows choose, Backspace steps back along the trail and Tab reaches the links. With reduced motion the flock is drawn already in formation and changes without flying. At 390px nothing scrolls sideways. Without scripts the page is a plain outline of every formation.

## Not this

Flow Field also moves thousands of specks, but on one screen under a pointer that acts as a light, with no path to choose. Star Chart joins fixed points on a map the visitor drags, and Sky Hours is a single sky pulled through a day. It must never rain characters down a dark screen, never turn the choice into a coloured either-or.
