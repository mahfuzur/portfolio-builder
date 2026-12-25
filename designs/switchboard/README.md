# Switchboard

An operator's board, black and glossy, divided down the middle. Sockets on the left are skills, sockets on the right are jobs and projects, and pairs of cloth-covered cords wait on the shelf. Join a skill to a piece of work that used it: two lamps come up and the card on the shelf shows the line of the résumé that connects them. Full brief: [165-switchboard](../../briefs/165-switchboard.md).

It is a way to read, not a test. Any single plug tells that socket's own story, and the lamps blink to show where its lines go. Two sockets with nothing between them only get "No line here" and the names of the lines they do have.

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| Brass plate | `basics.name` | never |
| Operator's card | `basics.label`, `location`, the first sentence of `summary` | all are empty |
| The rest of the card, "Read the whole card" | the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |
| Sockets on the left, under group headings | `skills` | there are none |
| Trunk sockets at the foot of the left half | `education` | there is none |
| Experience, on the right | `work`: employer and years on the strip, the rest on the story card | there are no jobs |
| Projects, on the right | `projects`, then `extras.sideProject` | there are none |
| Outside lines, by the shelf | `basics.email`, `url`, `profiles`. They are links, and open when pressed or plugged | all are empty |
| Directory | all of the above as one page of text | never |

A half with nothing on it borrows the other half's second bank, so jobs can stand on the left and projects on the right. A single bank has the whole board. `basics.image` is not used: the design has no photograph.

## How connections are made

A résumé does not say which skill was used where, so two sockets are joined only where its own words say so:

1. **You say so**, in the `links` setting. This wins over everything below.
2. **The work names the skill.** The skill's full name is written in the job's highlights, summary or position, or in the project's description, highlights or name. Capitals do not matter, except for names of three letters or fewer ("CAD", "R"). "Waterfront" and "Waterfronts" are the same.
3. **The project is tagged with it** in its `keywords`. A tag may be half of a double name: "Drainage" counts for "Grading and drainage".
4. **A job and a project** are joined when one names the other, capital for capital.

Nothing is worked out from dates or from what words mean. The card always shows the line that was found, with the words marked in it or the tag named, so a visitor can judge the connection too. A skill nobody mentions keeps its socket; its card says that no single job or project here names it.

### Correcting them

```json
"links": {
  "Planting design": { "Fernbank Studio": "planting trial yard" },
  "CAD": { "Greyfield & Moss": true },
  "Waterfronts": { "Fernbank Studio": false }
}
```

The first name is a skill (or a job), the second the job or project. The value is one of:

- **some words from that job or project.** The card shows the line they stand in, with those words marked. If they are not found, it shows the first line instead.
- **`true`:** joined, with the first line shown and nothing marked.
- **`false`:** no line here, whatever the text says.

Names that are not in the résumé are ignored. The `links` in `design.json` belong to the sample résumé; replace them with your own. They are its owner's reading of the text ("replacing lawn with meadow" as planting design, "schoolyards" as play spaces), which is why each one quotes the words it rests on. Four of the ten sample skills are named nowhere and are left without a line.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `links` | see above | Adds and removes connections. |
| `opening` | `"call"`, `"plug"`, `"none"`, or two names such as `["Waterfronts", "Saltmarsh Boardwalk"]` | What is plugged in when the page opens. `call` makes one connection by itself (on a phone, the shortest one), or seats one plug when there are no connections. |
| `sections` | any of `skills`, `work`, `projects`, `side`, `education`, `contact`, `more` | Which banks there are. `more` is why, how, away from work and next. The order is fixed. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` swaps the halves when the name and summary are mostly in a right-to-left script. |
| `colors` | `board`, `brass`, `lamp`, `cordOne`, `cordTwo`, `label` | Hex colours, `#rgb` or `#rrggbb`. Anything else is ignored. |

Fonts: Special Elite (Apache License 2.0), Josefin Sans, Lora and Noto Sans (SIL Open Font License), loaded at build time and served from your own site.

## Using it

- **Press** a socket, then another. Press a socket again to pull its plug. Four calls can hang at once; a fifth takes the oldest cord.
- **Carry** a plug from the shelf, or pull one out of a socket. It seats itself when it is close.
- **Keyboard:** every socket is a button. Tab or the arrow keys move between them, Enter plugs in, Escape clears the call.
- **The card** names the other lines as buttons, so a call can be made from there too.
- **Sound** is off until the visitor turns it on.

## Widths

- **Desktop (1280px):** one screen. Skills left, work right, the shelf along the bottom with the cords, the story card and the outside lines. A bank with more sockets than fit scrolls inside its half under its heading.
- **Tablet (820px):** one screen, four sockets across in each half, and the story card on a row of its own above the shelf.
- **Phone (390px):** the page scrolls. Skills on top, the shelf between, work below. The story is a sheet at the foot of the screen, folded to one line until the visitor presses something.

## How it works

`model.js` makes the sockets and connections, `calls.js` keeps track of who is plugged in where, and `cords.js` moves and draws the cords on one canvas over the board. A cord is a chain of 26 points with weight. When everything hangs still the drawing stops.

With reduced motion cords are fixed curves that are already seated, and lamps glow instead of blinking. Without scripts, and on paper, the page is the name, the card and the directory, each job with its skills.

## Not done yet

- The brief shows thirty sockets in each half at once. On an 800px-high screen about eighteen fit, and the rest are reached by scrolling the half.
- Cords hang in front of one another but do not push each other aside.
- Cords pass behind the paper labels, so that no label is ever hidden by one. A bank's heading can still be crossed by a cord.
- The design's own words are English in every language.
- Chinese, Japanese, Korean and Thai use the visitor's own fonts.
