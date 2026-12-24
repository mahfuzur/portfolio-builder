---
id: 099
slug: pinball
name: Pinball
family: game
origin: new
layout: onescreen
navigation: hold
motion: physics
storytelling: targets
complexity: 3
compute: medium
---

# Pinball

## Direction

A pinball table, viewed straight down, fills the height of the screen and never scrolls. Deep blue playfield, chrome rails, a steel ball. At the head of the table a dot-matrix display shows the person's name and, scrolling under it, one sentence about them. The table's furniture is the resume: a bank of drop targets on the left for jobs, round bumpers in the middle for projects, a row of standing targets on the right for skills, a looping ramp for study and a saucer at the top for getting in touch. The visitor has two flippers and one way to use them, pressing and holding. Hold a flipper up to catch the ball and the next unread target begins to glow. Let go, and the ball is sent to it.

## Visual identity

- **Palette:** playfield `#14365c`, chrome `#c9d1d9`, ball and inserts `#f7f7f2`, bumper red `#e5383b`, lamp amber `#ffb703`, flipper mint `#2ec4b6`.
- **Typefaces:** Bungee for playfield lettering; Doto for the dot-matrix display; Work Sans for story cards.
- **Texture and imagery:** the playfield art is typographic, the person's initials inlaid large under the bumpers with starburst inserts around them. Lamps are circles and arrows that light amber. No licensed theme, cabinet artwork or backglass characters.

## Layout and navigation

One screen: the table is centred at a 1 to 2 ratio, with story cards opening to its right. The left and right Shift keys, or the two halves of a touch screen, hold the flippers. Holding is the main action; a quick tap still flips. When a target is hit the ball is held on a magnet while its card is open. The ball cannot be lost: the drain returns it to the plunger. Each target is also a button that can be clicked. On a 390px phone the table fills the width and cards are bottom sheets.

## Signature interaction

Hold to aim. While a flipper is held with the ball cradled on it, the lamp in front of the next unread target pulses, and releasing fires an assisted shot that always arrives. Anyone can light the whole table with a dozen holds, in story order, while a player who wants to can ignore the help and shoot freely.

## Motion

Real two-dimensional physics on a fixed timestep: gravity down the slope, elastic bumpers that kick, flippers with angular impulse, a ball that rolls and spins. The authored moment is the first plunge, when the ball runs up the lane, curls over the top arch and the display spells the name letter by letter.

## Storytelling

Groups of targets stand for the parts of a resume.

| Resume part | Appears as |
| :--- | :--- |
| About | The top rollover lanes: lighting them opens the person's own account |
| Experience | The drop-target bank on the left: one target per job, falling as each is read |
| Projects | The bumpers in the middle: one per project, each opening its story when struck |
| Skills | Standing targets on the right, one per skill area, lighting a list |
| Education | The ramp: a shot round it opens courses and qualifications |
| Contact | The saucer at the top: the ball rests there while the links are shown |

## Any person's content

The table is fitted out from the person's sections. A missing section removes that feature and widens its neighbours, so there is never a dead ramp. The bank holds seven targets and the field five bumpers; with many jobs or projects, fifteen say, each further hit on the last target or bumper brings up the next item. The display shows progress as "lit 4 of 12" from real counts, never a score in millions. Playfield and display show no photo. On the display a long name scrolls. Right-to-left scripts scroll the display the other way and open cards on the left; non-Latin text on the display falls back to a dot grid of a Noto face.

## Accessibility and fallback

Reduced motion pauses the ball between shots and moves it directly to its target. Every target is in the keyboard order as a button, so the table can be read with Tab and Enter and no ball at all. Screen readers get a list of targets with read or unread state, and each card as a dialog. At 390px each half of the table is a flipper. No scripts, no table: the sections print as a list.

## Not this

In Gravity Room the words themselves fall and are thrown about; here a ball strikes fixed targets on a table. Eight-Bit Arcade is a stepped pixel game with levels and no physics. Aquarium is also held and on one screen, but everything in it drifts calmly. No licensed table's theme, no shouted scores, and no reading that depends on skill.
