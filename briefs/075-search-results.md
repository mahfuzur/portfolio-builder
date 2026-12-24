---
id: 075
slug: search-results
name: Search Results
family: screen
origin: new
layout: column
navigation: search
motion: still
storytelling: results
complexity: 1
compute: light
---

# Search Results

## Direction

The page that comes back after typing someone's name into a search engine, except that every result is about them and all of it is true. A white page; at the top a rounded query field already filled with the person's name, and a quiet row of tabs: All, Work, Projects, Skills. Below, in one column, comes a knowledge box first: the name in large serif type, a one-sentence description of who they are and a few labelled facts. Then the ranked results, each with a small breadcrumb, a blue title and a two-line snippet in which the matching words are bold. The query field works. Type "budget" or "night shift" and the page re-ranks to what this person has to say about it.

## Visual identity

- **Palette:** page white `#ffffff`, ink `#1f2328`, title blue `#1a3fb8`, visited violet `#6b3fa0`, muted `#5f6672` for breadcrumbs and counts, match highlight `#fff3bf` behind the term in an opened result.
- **Typefaces:** Arimo for the field, titles and snippets. Lora for the name in the knowledge box.
- **Texture and imagery:** none. The mark beside the field is the person's initials in a single-colour circle. Each breadcrumb starts with a small coloured square bearing the first letter of its section.

## Layout and navigation

One column, 652px wide, set toward the leading edge on a wide screen, with the knowledge box at its head and not off to the side. Any questions the person has answered sit between results and open in place. Searching is the navigation. Every keystroke filters and re-ranks the results against all the text the person has supplied; suggestions under the field come from their own skills and employers; the tabs are preset queries. A query with no match says so plainly and offers three that do. On a 390px phone the field spans the width, the tabs scroll and the knowledge box shows three facts with "more".

## Signature interaction

Snippets that depend on the question. Each result's two lines are cut from the part of that entry which mentions the query, so the same job reads one way for "budget" and another for "team". A small true count sits above the list. The visitor goes straight to what they care about and sees the evidence in the person's own words.

## Motion

Nothing moves. Results are replaced in the same frame on each keystroke, with no fades and no loading shapes, and a question opens at once. The authored moment is arrival: the name is already in the field and the page is already complete, as though the visitor had just searched for this person themselves.

## Storytelling

Every part turns up as a kind of result.

| Resume part | Appears as |
| :--- | :--- |
| About | The knowledge box: name, description sentence, labelled facts and an opening paragraph |
| Experience | Results with a work breadcrumb of employer and years, the role as the blue title |
| Projects | Results with a projects breadcrumb, a snippet ending in the result, up to three sub-links |
| Skills | Related searches at the foot and suggestions in the field, each ranking the entries that use it |
| Education | A result with an education breadcrumb, and one fact row in the knowledge box |
| Contact | Outlined buttons along the bottom of the knowledge box, and the top result for "contact" |

## Any person's content

Results rank by recency until a query is typed. Ten show at a time; with many entries a "more results" button appends ten more. One job gives a single work result, and the knowledge box carries the page. An empty section loses its tab. No photo is expected, since the box has no picture slot. A long name wraps in the box and scrolls inside the field. Long text never matters: snippets are always two lines. Right-to-left scripts align the column to the right and turn the breadcrumb arrows. For non-Latin scripts, matching ignores case and accents and uses plain substring search where words are not spaced.

## Accessibility and fallback

The field is a labelled search region, results are a list of headed items, and a live region tells screen readers "6 results for budget". The slash key focuses the field and Tab walks the results from the keyboard. Reduced motion needs no special handling because the page is still. At 390px titles are 18px and targets 44px. With scripting off, the default results are all listed and the field is hidden.

## Not this

Encyclopedia Entry is one long reference article with an infobox and cross-references. Raw Brutalist is a bare index of links with nothing to query, and in Chat Thread questions are chosen from a tray. No search company's wordmark, colours or page furniture are copied, and there are no adverts, invented totals or timing figures.
