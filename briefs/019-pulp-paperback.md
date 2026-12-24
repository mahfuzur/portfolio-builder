---
id: 019
slug: pulp-paperback
name: Pulp Paperback
family: print
origin: new
layout: spread
navigation: pageturn
motion: pageflip
storytelling: chapters
complexity: 2
compute: light
---

# Pulp Paperback

## Direction

Thirty years of being read on trains have left their mark on this mass-market paperback. It appears closed. The cover is a lurid painting in red, yellow and teal, a silhouette under a street lamp or a lit window at night, with the title in fat slanted capitals, the person's name along the top where an author's goes, and a strapline that is one sentence about them. A white crease runs beside the spine and the corners have gone soft. Inside, the paper has yellowed and the type is small and close. Running heads give the book's title on left-hand pages and the chapter on the right, with a number at each foot. A contents page comes first, then short chapters that each begin a third of the way down under a numeral and a title.

## Visual identity

- **Palette:** yellowed page `#efe2b8`, ink `#2b2118`, cover red `#c4291c`, cover yellow `#f2b61b`, cover teal `#1f6f78`, crease white `#f7f1df`.
- **Typefaces:** Bowlby One, skewed, for the cover title. Libre Baskerville for the text and italic running heads. Oswald for the author line, strapline and back-cover blurb.
- **Texture and imagery:** the cover is flat gouache shapes with a rough brushed edge, scuffed and creased. It is generated from one of four compositions (lamp-lit street, lit window, road toward a low moon, door ajar) picked by a hash of the name. Pages darken toward their edges. Inside there is only a small chapter ornament.

## Layout and navigation

The closed cover sits alone in the middle of the screen. Opened, the book shows two facing pages of about 1,100 characters each. Pages turn by clicking a page edge, by arrow keys or by dragging a corner, and contents entries turn straight to their chapter. On a 390px phone one page of about 600 characters shows at a time; a tap on the right half goes forward and on the left half back.

## Signature interaction

Dog-earing. Clicking a page's top corner folds it down, and each folded page shows as a notch on the book's fore-edge that can be clicked to flip back there. The folds are remembered in the browser, so a visitor who returns finds the book as they left it.

## Motion

A leaf lifts, turns about the spine in three dimensions with a soft shadow moving under it, shows its reverse on the way over, and lands in half a second. Jumping from the contents riffles six leaves in quick succession however far the chapter is. The authored moment is opening the cover, heavier and slower than a page, with the spine crease catching white.

## Storytelling

The life is told in short chapters.

| Resume part | Appears as |
| :--- | :--- |
| About | The cover, with name as author and the strapline, then a first-person opening chapter |
| Experience | One chapter per job, titled with a short phrase, years set small under the title |
| Projects | One-page interludes between chapters, set in italics under a line ornament |
| Skills | The "also by this author" page before chapter one, listing skills by family as titles |
| Education | The "about the author" paragraph on the final page |
| Contact | The back cover: blurb, a round sticker saying "write to", and the links |

## Any person's content

Text is paginated automatically, so a chapter can be one page or twelve, and the fore-edge is drawn as thick as the page count. One job makes a short story that still has a contents page. With many chapters, the contents list holds fourteen lines and then continues overleaf. An empty section removes its pages: no projects means no interludes, no skills means no "also by" page. The book's title is the person's own headline or field, never invented, and a long one is set on three lines at most before the size drops. A long name is condensed on the author line. No photo is used, on the cover or beside the author note. Right-to-left books open from the other side and turn the other way; non-Latin text uses Noto Serif, with Noto Sans Black for the cover.

## Accessibility and fallback

Chapters are continuous articles in the document, and page breaks and numbers are hidden from screen readers. Keyboard arrows and Page Up and Page Down turn leaves. With reduced motion pages swap without flipping. Type is never under 16px on a 390px phone, and a "large print" switch sets 20px and paginates again. Without scripts the book is one long column under its cover.

## Not this

Sketchbook is a spiral-bound book of drawings the visitor can doodle in, Passport Stamps has pages that take inked stamps, and Cover Story is a magazine turned as posters with arrows. This one is prose in a worn book, and it should never pick up an e-reader's toolbars.
