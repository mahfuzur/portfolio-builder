# Postcard Rack

A wire rack of picture postcards outside a shop by the sea. The visitor turns the rack, takes a card, and it spins over to show a short handwritten message, an address and a dated postmark. Full brief: [033-postcard-rack](../../briefs/033-postcard-rack.md).

## What it shows

| On the rack | Comes from | Hidden when |
| :--- | :--- | :--- |
| The painted sign | `basics.name`, `basics.label`, city, and the first sentence of `basics.summary` | only the name is always there |
| The first card, from home | the rest of `basics.summary`, `extras.outside` (or `interests`) | all are empty and there is no place |
| One card per job | `work`: the employer is the name on the front, the postmark has the dates | there are no jobs |
| "How I work", "Next stop" | `extras.why`, `extras.how`, `extras.next` | they are empty |
| Large-letter cards | `projects` and `extras.sideProject`: the name is spelt in letters that hold the view | there are none |
| Sheets of stamps, twelve to a sheet | every keyword in `skills`, one colour to a group | there are no skills |
| A card from each school | `education`, postmarked with the end date | there is none |
| "Write back", in the last pocket | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Plain views with a printed caption | nothing: they fill spare pockets and cannot be opened | the pockets are full |

A message holds sixty words at most. Whole sentences are used until the card is full, first from the summary and then from the highlights, so long texts lose their end. Write your own with `messages`.

A face holds six cards, and there are three to eight faces. With more cards than that, the oldest jobs or projects share one card that lists them. On a phone a face is three cards, so there are about twice as many, and faces with nothing but plain views are left out.

## Turning and opening

- Arrows on either side, the left and right arrow keys, or dragging the rack. The slate (desktop) or the strip under the rack (tablet) goes straight to a face.
- Click a card, or press Enter on it. Click away, press Escape or "Put it back" to return it.
- If there is an email address, the reply card has lines to write on. "Post it by email" opens the visitor's own mail program with the text in it. Nothing is sent by the page.
- With reduced motion, faces change and cards show their backs without spinning. Without scripts, every message is listed under its name.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which cards are on the rack. Their order is fixed. |
| `sentence` | text | The line on the sign, instead of the first sentence of the summary. |
| `scenes` | `{ "Name on the card": "harbour" }` | The view on a card. One of `harbour`, `houses`, `hillside`, `classroom`, `workbench`, `city`, `garden`, `shopfront`, `desk`, `bridge`, `lighthouse`, `library`. Without it, words in the résumé decide, and views are kept from repeating side by side. |
| `messages` | `{ "Name on the card": "My own words." }` | Your own message on a card, still sixty words at most. |
| `colors.wall`, `.wire`, `.red`, `.sea`, `.sun` | hex colours | The shop wall, the rack, and the three paints used for the sign, lettering, stamps and buttons. The views keep their own colours. |

Fonts: Chango, Caveat, Josefin Sans, Noto Sans italic, Noto Sans Arabic and Noto Sans Hebrew (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** two cards across and three down, with the slate on the wall and the sea past the corner of the shop.
- **Tablet (820px):** larger cards, the shop front only, and the list of faces as a strip on the pavement.
- **Phone (390px):** one column of three cards, 300px wide. An opened card fills the width, with the message above the address.

## Not done yet

- The brief allows three to eight faces. That holds on tablet and desktop; on a phone, where a face is three cards, a long résumé can have up to sixteen.
- Handwriting on an opened card is 24px or larger on a phone, not the 17px in the brief, which is hard to read in Caveat.
- Chango has only Latin letters. Names in other scripts are lettered in a heavy font from the visitor's own device, and so are messages in Chinese, Japanese and Korean, whose web fonts are very large.
- The few words the rack adds itself, such as "Greetings from" and "I worked here as", are in English whatever language the résumé is in.
- Jobs and schools in the résumé format have no town, so the name on the front is the employer or the school.
