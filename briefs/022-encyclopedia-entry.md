---
id: 022
slug: encyclopedia-entry
name: Encyclopedia Entry
family: print
origin: new
layout: sidebar
navigation: search
motion: still
storytelling: entries
complexity: 2
compute: light
---

# Encyclopedia Entry

## Direction

Picture a page from a printed reference work, the kind that fills a shelf in twenty volumes. Cream paper, dense serif text in two columns, guide words in the top corners, and a headword in bold capitals: the person's family name, then given name, then a sentence that defines them as an encyclopedia defines anything, in the present tense and without adjectives. A ruled infobox to one side lists labelled facts such as field, based in, active since and languages. Some words in the text are in small capitals behind a small arrow, which means they have entries of their own, because every job, project and skill is a separate entry in the same volume. A search field in the side rail takes the reader from one entry to the next, and the page simply changes.

## Visual identity

- **Palette:** cream `#f6f1e3`, ink `#20201d`, oxblood `#7a1f1f` for headwords and cross-reference arrows, tan `#b9ae94` for rules, infobox tint `#ebe3cf`, marker yellow `#f0d77a` for search matches.
- **Typefaces:** EB Garamond for entries, with true small capitals. Jost for infobox labels, guide words and the search field.
- **Texture and imagery:** a thin double rule under the guide words and thumb-index notches lettered down the outer edge. Entries with dates may carry one small line figure, a strip of ticks marking the years.

## Layout and navigation

The side rail is 260px wide: search field first, then an index of every entry, then the infobox for the entry in view. The entry fills the main area in two columns. Search is the way around. Typing filters entries by headword and by body text, results list in the rail with their kind (person, post, work, skill), arrow keys move through them, Enter opens one, and the slash key returns to the field. Matches are marked in yellow in the opened entry. On a 390px phone the search field becomes a fixed bar along the top, the infobox sits under the headword, text is one column, and an empty search lists everything.

## Signature interaction

Looking something up and landing on an entry that points onward. Search a skill and its entry says where it was learned, then ends "Used in:" with cross-references to posts and works; each of those lists what refers back to it. The person reads as a small body of linked knowledge.

## Motion

Nothing is animated. Entries replace one another at once, result lists appear as typed, and marks are static. The authored moment is quiet and printed: with each new entry the guide words in the top corners change to its first and last headwords, as on the page of a real volume.

## Storytelling

Everything is an entry in one volume.

| Resume part | Appears as |
| :--- | :--- |
| About | The main entry under the person's name: definition sentence, three paragraphs, infobox |
| Experience | An entry per post, headed by role and organisation, dates in the infobox, "followed by" link |
| Projects | An entry per work: what it was, why it was made, what came of it |
| Skills | One-paragraph entries, each closing with "Used in:" and its cross-references |
| Education | "Early life and training" in the main entry, plus entries for major qualifications |
| Contact | A "Correspondence" row in the infobox and a closing list of external references |

## Any person's content

Entries are generated from the data and are as short as the data: one sentence is normal in a reference book. The index is alphabetical, switches to grouping by kind when there are many entries, more than thirty, and the result list shows eight at a time. An infobox row without a value is not printed, and it has no portrait slot, so no photo is ever expected. A missing kind disappears from the index, and cross-references are only made to entries that exist. Headword order follows a sort-name field, for names where family name first does not apply. Long headwords wrap with a hanging indent. Right-to-left scripts put the rail on the right and use their own alphabetical order; non-Latin scripts without capitals mark cross-references by underline and arrow.

## Accessibility and fallback

The search field is a combobox whose result count is announced to screen readers, and the whole lookup works from the keyboard. Each entry has its own address, so the back button retraces a reading path. The infobox is a description list. Reduced motion needs no changes. At 390px the top bar is 48px. Without scripts all entries are printed in order with working cross-reference anchors.

## Not this

Not Academic Paper, a single argued article with numbered sections and footnotes. Not Search Results, a results page of ranked snippets. Not Card Catalogue, drawers of index cards. It keeps to print conventions throughout: no tabs, no edit links, nothing borrowed from an online encyclopedia.
