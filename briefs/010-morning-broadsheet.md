---
id: 010
slug: morning-broadsheet
name: Morning Broadsheet
family: print
origin: draft
layout: broadsheet
navigation: open
motion: press
storytelling: articles
complexity: 2
compute: light
---

# Morning Broadsheet

## Direction

This is the front page of a morning paper from the 1950s, printed on warm ivory newsprint that lets the reverse side show through faintly. A blackletter nameplate carries the person's name between two small boxed "ears", and below it an issue line gives today's date, a city, and a volume number counted from their first working year. Six columns divided by hairline rules hold a banner headline, a lead story that opens with one human sentence, and shorter items around it that break off at a "Continued" line. There are no cards and no buttons, only type meant to be read. Press any headline and that item opens where it lies into the whole article, pushing its neighbours further down their columns as if the page had been made up again.

## Visual identity

- **Palette:** newsprint `#f3ead6`, ink `#1c1a17`, faded ink `#5b554b` for bylines, datelines and rules, show-through `#e4d8bf` for the ghost of the reverse page, edition red `#a3231c`, used once for the stamp.
- **Typefaces:** UnifrakturCook for the nameplate, Playfair Display at 900 for headlines, Old Standard TT for justified body text, Sofia Sans Extra Condensed capitals for decks and datelines.
- **Texture and imagery:** slight ink gain from an SVG filter, paper fibre noise, and line ornaments drawn in SVG where a paper would put a picture: a weather vignette, column-end dashes, a small engraved rule.

## Layout and navigation

A single page with six columns above 1100px and four on a tablet. The banner spans the page, the lead takes three columns and the rest take one or two. An "Inside today" box in the last column lists every article. Clicking a headline or its "Continued" line opens the article in place across the columns it already held, between a thick and a thin rule, with a "Fold" link to close it. On a 390px phone there is one column, column rules turn into horizontal ones, and items follow in editorial order with the lead first.

## Signature interaction

Opening a clipping where it lies. Neighbouring items slide down, rules are redrawn, and the page stays a front page however much of it has been unfolded. A visitor can read one paragraph of everything or all of one thing without ever leaving the sheet.

## Motion

The page is printed, not loaded. It starts as blank ivory, then all the type comes down in one impression: a two-pixel settle and a moment of heavy inking that eases to normal in under half a second. An opened article is pressed the same way, headline first. The authored moment is the red edition stamp landing last, slightly crooked, beside the nameplate.

## Storytelling

Every part of the resume is an article on the front page.

| Resume part | Appears as |
| :--- | :--- |
| About | The lead story under the banner headline, bylined to the person |
| Experience | News articles datelined with place and year, each headline saying what changed |
| Projects | Boxed two-column features with a drawn ornament at the head |
| Skills | The "Inside today" index box, grouped under small capitals |
| Education | A short "Notices" item at the foot of a column |
| Contact | The two ears beside the nameplate and the imprint line at the foot |

## Any person's content

Seven articles fit on the front. With many jobs the older ones run on a "Page two" sheet below a fold rule, on the same grid. Headline size steps down with age, so the newest job is largest. With one job, the lead widens to four columns and ornament rules close the short columns. A headline is set in up to three lines, then at the next size down. Where a paper would print a photo, this one prints an ornament or nothing. A missing section's box is never set and the grid is made up without it. A long name scales the nameplate, and past about 22 characters it changes to condensed capitals on two lines. Right-to-left scripts flow the columns from the right; non-Latin names use a Noto face in place of blackletter, with justification turned off.

## Accessibility and fallback

Headlines are real headings containing buttons that report open or closed, and they work from the keyboard. Screen readers get the lead first whatever its column. With reduced motion the page is simply there. Below 600px, and so at 390px, text is ragged to avoid rivers. Without scripts every article is printed in full.

## Not this

Not Experimental Gazette, which breaks its grid on an oversized sheet you drag across. Not Block Daily, a modern paper of colour blocks and tabs. Not Classified Ads, which is small notices only. It must never become a blog with a newspaper header.
