# Aquarium

The browser window is the front glass of one large tank in a wooden surround. On the wood hangs the sort of placard a public aquarium fixes beside an exhibit: the person's name, a sentence about them, and a key of silhouettes. Each kind of creature stands for one part of a résumé, and each animal is one item. Full brief: [157-aquarium](../../briefs/157-aquarium.md).

## What a visitor does

- **Holds a finger to the glass.** A ring spreads under it, and after 300 milliseconds the nearest swimmer leaves its path, curves over and stops nose-first at the ring, fins still working. Its label opens beside it. While the finger moves, the fish follows.
- **Lets go too early** and the fish loses interest and turns away.
- **Or simply taps.** A press shorter than the 300 milliseconds is a click, and the fish comes all the way by itself. Nobody ever has to hold.
- **Uses the key.** A click, a tap, Enter or a held press on a silhouette calls the next one of that kind. The arrows in a label go to the one before and after.
- **Presses a plant, the starfish or the crab.** They cannot swim over, so their label opens where they are. Pointing at a frond's name in a plant's label lights up that frond.
- **Reads "More about me"** (or holds the name) for the longer note.
- **Reads as a list**, or **holds the tank still**, with the two buttons on the wood.

A label stays open until the visitor calls another creature, closes it or presses Escape. With a mouse, the name of the creature under the pointer is shown.

## What it shows

| Creature | Comes from | Left out when |
| :--- | :--- | :--- |
| The placard | `basics.name`, `label`, `location` and the first sentence of `summary` | never; empty lines go |
| The longer note | the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`) and `next` | all are empty, and its button goes too |
| Rays | `work`, one for each job: employer, role, years, summary, highlights, link | there are no jobs |
| The shoal | `projects`, one fish each, then `extras.sideProject` | both are empty |
| Sea plants | `skills`, one plant for each group and one frond for each keyword (nine fronds at most; the label names them all) | there are no skills |
| Starfish on the rocks | `education` | it is empty |
| The hermit crab | `basics.email`, `url` and `profiles`, as links | there are no addresses |

A creature with nothing to stand for is in neither the tank nor the key, and no other animals are added to fill the water. `basics.image` is not used.

**What the looks mean: nothing.** No size, speed or colour says that one entry is better, longer or more important than another. A number is made from the words of the entry (its kind, title, role and place in the list), and that number picks one of twelve fish or three rays, a pair of colours, a marking and a slightly different pace. It steps past a shape or a colour that is already taken so that neighbours can be told apart. All fish are drawn to one scale and so are all rays. The body shapes differ in length because they are different shapes. How large an animal looks at a given moment depends on how near the glass it is swimming. With one or two swimmers in the tank all are drawn a little larger, with ten or more a little smaller. The only counts drawn from the résumé are the number of animals and the number of fronds. The creatures are invented and have no species names.

**How many swim.** Fourteen on a wide screen, eleven on a tablet, eight on a phone. When there are both jobs and projects, at most five, four or two of them are rays. The rest wait behind the largest rock. When a creature is let go, it goes to the back of that line and the next one comes out. The key calls anyone, waiting or not. The same goes for starfish: seven places on a wide screen, four on a phone.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which parts are in the tank. Without `about` the placard keeps the name, label and place only. The order is fixed. |
| `labels` | a word for any of `work`, `projects`, `skills`, `education`, `contact`, such as `{ "work": "Jobs" }` | What the key and the labels call a part. |
| `swimmers.wide`, `swimmers.phone` | a whole number, 1 to 30 | How many swim at once. A tablet gets the number halfway between. |
| `hold` | milliseconds, 150 to 2000 | How long a press has to last to count as holding. |
| `opening` | `true` or `false` | Whether the tank starts empty and the shoal swims in, or everyone is already there. |
| `colors.deep`, `surface` | a colour as `#rrggbb` | The water at the bottom and at the top. Rocks take their tone from both. |
| `colors.sand`, `coral`, `wood` | a colour as `#rrggbb` | The floor, the accent (ring, crab, underlines) and the surround. Wood that the cream lettering cannot be read on is ignored. |
| `colors.placard`, `ink` | a colour as `#rrggbb` | Placards and their text. A pair under 7 to 1 is ignored. |

Values that are not valid are ignored.

Fonts: Fraunces and Mulish, with Noto Sans (and its Arabic and Hebrew) for other scripts, fetched only when needed. All under the SIL Open Font License. Chinese, Japanese and Korean use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the placard hangs lower left, over the wood and in front of the water, and grows upward. The shoal of the opening passes behind it.
- **Tablet (820px):** a tall tank with nothing in front of it. The placard lies under the glass in two halves, words and key. The buttons are on the wood above.
- **Phone (390px):** the same tall tank with fewer, smaller fish. The key is a row along the bottom edge. A creature called from the key comes to the top so that its label fits underneath.
- A low window, such as a phone held sideways, gets a small placard without the sentence.

For a name in a right-to-left script the tank is mirrored: the placard is at the lower right, the shoal enters from the right, and labels open towards the left.

## Without motion, canvas or scripts

With reduced motion, or after "Hold it still", nothing swims, sways or rises: the fish keep their places and a called creature is ringed where it is. Drawing also stops while the page is hidden or scrolled out of sight. Screen readers get the key as buttons and everything in the tank as headings and text. If the canvas cannot draw, or scripts are off, the page is the placard and that list.

## How it is built

`model.js` turns the résumé into kinds and items. `shapes.js` holds every outline as numbers, `paint.js` draws one animal from them, and `Mark.jsx` makes the silhouettes of the key from the same outlines. `scene.js` places and paints the water, sand and rocks once per window size. `tank.js` moves everything and decides who comes. The label finds the spot that covers least in `Label.jsx`.

## Not done yet

- The brief lets a held fish lose interest and also asks that holding is never required. A press longer than `hold` that ends before the fish arrives is "too early"; a shorter one is a tap. A very slow click can therefore count as letting go early, and the hint then says that a short tap works.
- The words of the design itself ("Read as a list", "Why I do this") are in English whatever language the résumé is in.
- Only the first nine keywords of a skill group have a frond of their own.
- The label closes when the window changes size.
