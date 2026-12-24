---
id: 199
slug: sixty-seconds
name: Sixty Seconds
family: spatial
origin: new
layout: onescreen
navigation: play
motion: counter
storytelling: beats
complexity: 1
compute: light
---

# Sixty Seconds

## Direction

A dark screen with three things on it: the person's name, one sentence about them, and a round play button with the words "one minute" beside it. Nothing starts until that button is pressed. Then the page does what a good introduction does and keeps to time. Short lines appear one after another in large type, each a single fact or moment, held just long enough to read and then replaced. In the corner a seconds counter rolls down like the digits on a meter, and a year counter rolls forward as the story passes through the person's life. A segmented rail along the bottom shows how far the minute has gone. It can be paused, stepped, replayed or left for the full text, and it always ends on how to reach them.

## Visual identity

- **Palette:** ground `#111111`, text `#f5f2ea`, counter and play accent `#ff4d2e`, idle rail `#3a3a3a`, quiet text `#9b978c`.
- **Typefaces:** Chivo for the name and the beats, Chivo Mono for both counters and the rail labels, so digits keep the same width as they roll.
- **Texture and imagery:** none. Type, two small counters and a rail on a flat ground. The counters are modest in size and sit in the corners; the largest thing on screen is always a sentence.

## Layout and navigation

One screen. Each beat is centred, twelve words at most on up to three lines. The seconds counter is at top right, the year counter at top left, and the rail runs along the bottom with one segment per beat under six section labels. The visitor plays it: a transport beside the rail has play and pause, back, forward, replay and "read it all", and any segment jumps to its beat. On a 390px phone the arrangement is the same with 30px type, the rail above the safe area and a 64px play button.

## Signature interaction

A fixed budget. Whatever the person supplies, the sequence lasts exactly one minute: each beat's time comes from its length, then all are scaled to fit, and the lowest-ranked beats are left for the full text. The visitor knows the cost before pressing play and gets a whole person inside it.

## Motion

Digits roll. Each column of a counter turns like a wheel, the seconds once a second and the year spinning through the years between two beats. Beat text cuts in without animation so reading is not disturbed. The end is the authored moment: both counters stop together as the last beat lands.

## Storytelling

The minute is divided between the sections.

| Resume part | Appears as |
| :--- | :--- |
| About | Two opening beats, about eight seconds: who they are and what they care about |
| Experience | Up to five beats over some twenty-two seconds, one job each, the year rolling between |
| Projects | Three beats of four seconds: a thing made and what came of it |
| Skills | One beat in which five words arrive one at a time |
| Education | One five-second beat, placed where it falls in the years |
| Contact | The final beat, which stays on screen with the links when the counter stops |

## Any person's content

With many jobs, five get beats: those the person ranks highest, or else the latest. One job is given more time and split into two beats, the role and what changed. A missing section's seconds are shared among the rest, so the minute is never short. A long line is split at a comma into two beats. A long name wraps on the opening screen. The minute contains no photo. The rail fills from the right in right-to-left scripts, while digits keep their order. In non-Latin scripts written without spaces, a beat's time is worked out from characters.

## Accessibility and fallback

It never plays by itself. Beats are real text in a polite live region for screen readers, and "read it all" gives every section under headings, which is also the page shown without scripts. A slower setting stretches the sequence to ninety seconds. On a keyboard, Space plays and pauses, the arrows step and R replays. Digits change without rolling under reduced motion. At 390px controls are 48px or larger.

## Not this

Documentary is a film in chapters with stills and captions that runs as long as it needs. Slide Deck lets the visitor page through slides at their own pace, and Title Sequence is credits driven by scrolling. Only this one keeps a clock. It must never start unasked, and never turn the counter into the hero.
