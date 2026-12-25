# Four Seasons

One hill, one tree, a far line of woods and a great deal of sky. The view never moves. Scrolling turns the year in it: buds open, blossom comes, the crown fills, the leaves colour and fall, and snow settles along every bough. Full brief: [183-four-seasons](../../briefs/183-four-seasons.md).

All of it is drawn in code. There is no photograph and no picture file.

## What the seasons mean

Nothing. **The year is only a way of ordering the page.** Which season holds which part of the résumé is the same for everyone and says nothing about the person or any time in their life. Winter is where the links are, not a decline; autumn is where the projects are, not an ending.

What does carry meaning is counted, never judged:

| On the tree | Comes from |
| :--- | :--- |
| A cluster of leaves in summer | one job in `work`. Past twelve jobs, the first clusters stand for two or more each. |
| A fruit in autumn | one entry in `projects`, and `extras.sideProject` as the last. The tree holds nine; a basket at its foot stands for the rest. |
| A drift of fallen leaves | one group in `skills`, larger when it has more keywords. Past eight groups, drifts are shared. |
| Boughs in blossom | `education`: the twelve parts of the crown are divided among the places of study |

The small leaves that open along every twig in spring stay all summer and stand for nothing, so a tree with one job is still a tree in leaf.

## What a visitor does

- **Scrolls.** The first movement opens one bud alone, on the lowest bough. The others follow.
- **Reads the column beside the tree.** Words rise from behind the grass and are read against the sky. As a job comes up, its cluster grows; as a project comes up, its fruit fattens.
- **Scrolls back.** The year runs backwards. The view depends only on how far down the page is, so nothing moves while the page is still.
- **Presses a cluster or a fruit** to go back to its job or project. Resting the pointer on one shows its name.
- **Presses one of the four leaves** at the edge to go to that season.

Every season and part can be linked to: `#spring`, `#summer`, `#autumn`, `#winter`, `#about`, `#education`, `#experience`, `#projects`, `#skills`, `#how`, `#away`, `#next`, `#contact`.

## What it shows

| When | Comes from | Left out when |
| :--- | :--- | :--- |
| The first days of spring | `basics.name`, `label`, `location`, the first sentence of `summary` | only the name is always there |
| Early spring: About | the rest of `summary`, `extras.why` | both are empty |
| Late spring: Education | `education` | it is empty: early spring runs on, without blossom |
| Summer: Experience | `work` | there are no jobs: the crown fills because it is summer |
| Autumn: Projects | `projects`, `extras.sideProject` (marked "On the side") | there are none |
| Late autumn: Skills | `skills` | there are none |
| Late autumn: How I work | `extras.how` | it is empty |
| Winter: Away from work | `extras.outside`, or the names in `interests` | both are empty |
| Winter: What comes next | `extras.next` | it is empty |
| Winter: Contact | `basics.email`, `url`, `profiles` | there are none |

The year is always complete. A season with nothing to say is a short passage without words. `basics.image` is not used. The house on the far hill is part of the view and nobody's in particular; its window is lit in winter.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `contact` | Which parts are shown. Their order is fixed. `about` covers the sentence, `why`, `how`, `outside` and `next`; `projects` covers the side project. |
| `colors.sky` | a six-digit hex colour | The spring sky. The other three skies are mixed from it. |
| `colors.spring`, `summer`, `autumn` | six-digit hex colours | The leaves and grass of each season. |
| `colors.snow` | a six-digit hex colour | The snow on the ground. |
| `colors.bark` | a six-digit hex colour | The tree and all the words. |

Words are read against the sky, so a sky that is too dark is lightened and a bark that is too pale is darkened until they can be.

Fonts: Lora and Karla (SIL Open Font License), loaded at build time and served from your own site. Letters they lack use the visitor's own fonts.

## Widths

- **Desktop:** the column on the left, the tree on the right, the four leaves at the edge.
- **Tablet:** a tall sky. The name runs right across it; below, a narrower column passes the tree, which stands low on the right.
- **Phone:** the hill and tree keep the top two fifths of the screen and the words pass beneath, on a panel tinted with the season. The four leaves are in a row at the top. In a season without words that panel is empty for a short stretch.

A phone held sideways gets the column beside a small tree. For a name in a right-to-left script the whole view is mirrored.

## Access

The landscape is hidden from screen readers, and the page is ordinary headed sections in order. The clusters and fruit are real links that can be reached with Tab while their season is showing. A link reached with the keyboard is moved clear of the grass. The one ink colour, and the quieter one for dates, were checked against the sky, clouds, far hill and woods of each season and halfway between them: 4.6 to 1 or better.

With reduced motion each season is simply there, fully grown, when it is reached. Without scripts the spring view is a still picture at the head of the page with all the text under it.

## Files

`model.js` shares the résumé out over the year. `tree.js` works out the tree and everything attached to it. `land.js` traces the hill, woods, house and grass. `colour.js` mixes the seasons. `year.js` turns scrolling into a moment of the year and `paint.js` paints that moment, on one canvas behind the words and one in front. `Still.jsx` is the same view as SVG, and holds the tree itself, which is one shape all year.

## Not done yet

- Titles ("Late spring", "Education", "How I work") are in English for every résumé.
- The brief gives no place to working habits, life outside work, future plans or a side project. They are in autumn and winter as listed above.
- The brief calls the season marker four buttons. They are links, so that they also work without scripts.
