# Sixty Seconds

The whole person in one minute. A dark screen holds a name, one sentence and a round play button marked "one minute". Pressed, it shows short lines of very large type one after another, each a fact from the résumé, while the seconds count down in one corner and the years roll by in the other. It ends on time, on how to reach them. Full brief: [199-sixty-seconds](../../briefs/199-sixty-seconds.md).

## What a visitor does

- **Presses play.** Nothing runs before that. The lines cut in and out without any effect; only the digits and the rail move.
- **Or chooses another way in,** in the small row under the button: ninety seconds, line by line (no clock at all), or the whole text to read.
- **Pauses, goes back or forward, starts again, or slows it** with the buttons beside the rail. Back and forward always pause, so whoever steps sets the pace from there on.
- **Presses a segment of the rail** to go to that line, or slides along it. The rail has a segment for each line, as wide as the time it gets, under the names of the sections.
- **Presses "Read it all"** for the full text. Entries that are in the minute carry the time they come at, and pressing a time plays the minute from there.

| Input | Does |
| :--- | :--- |
| Space | Play and pause |
| Left, Right | A line back or on, and pause. On the opening screen, Right starts line by line |
| Home, End | First line, last line |
| R | Start again |
| With the focus on the rail: Page Up, Page Down | A section on or back |
| Tap on the text | Play and pause |
| Swipe | A line back or on, and pause |

It pauses by itself when the page is hidden or scrolled out of sight.

## What it shows

Every line is in the résumé's own words, or a plain count of its entries such as "5 of 15 jobs". No joining words are added: a role and an employer stand on two lines, heavy and light. A line holds twelve words at most. A longer sentence is split at a comma, else before a joining word, over two or three lines that follow each other. It is never cut short.

| In the minute | Comes from | Left out when |
| :--- | :--- | :--- |
| Opening screen | `basics.name`; the first sentence of `summary`, else `label`, else the newest job | never; the sentence when there is none |
| About | `name` and `label`, then what they care about: `extras.why`, else more of `summary`, `how`, `outside` or `interests`, `next` | the second part when all are empty |
| Experience | `work`: position and employer of the five latest, and a point from `highlights` or `summary` for the first ones while there is room | there are no jobs |
| Projects | `projects`: the first three, each with its `description` when that fits, else its first `keywords` | there are none |
| Skills | `skills`: five keywords, taken from each group in turn, arriving one at a time | there are none |
| Education | `education`: the first in the list, in its place among the years | there is none |
| Last line | the name with the email address, else the first link, then the other links | the links when there are none; the name stays |

- **The year counter** shows the start of a job or course and the end of a project, with the period under it. It goes grey on lines that have no date and is left out when nothing is dated. The last year is the latest one in the résumé, not today's.
- **The full text** has everything, including what the minute left out: all jobs and projects, `extras`, `interests` and the side project. `basics.image` is not used: this design has no pictures.

### Too much or too little for a minute

Each line first gets a comfortable reading time: about a second to find it, then sixteen letters a second (five signs in scripts written without spaces). Then all of them are stretched or squeezed alike to fill sixty seconds to the millisecond.

- **Too much.** A line never gets less than 95% of that time. What does not fit stays in the full text, lowest rank first: second points of jobs, then full descriptions of projects, then projects, skills and education, and jobs last. When jobs or projects were left out, a line says so ("3 of 10 projects").
- **Too little.** First more is looked for: further points of jobs and projects, then more about the person. If the lines would still have to stand for more than 2.2 times their reading time, the clock is made shorter and the button says so, "ten seconds" for a name and one job, "four seconds" for a name alone. Holding three words on screen for half a minute would look broken, and a button that says "one minute" must mean it.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `seconds` | `60` or `90` | Which pace the big button plays. The other one is offered under it. |
| `first` | a list of names of employers, projects or schools | These get a place in the minute before the others. Without it, the latest do. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections exist, in the minute and in the full text. |
| `colors.ground`, `text`, `accent`, `rail`, `quiet` | a hex colour | The ground, the large type, the counters and play button, the empty rail, the small print. |

Fonts: Chivo and Chivo Mono (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** type up to 84px on three lines, everything that steers it in one row along the bottom.
- **Tablet (820px):** type up to 60px, the buttons above a rail that runs the full width.
- **Phone (390px):** type at 30px on up to five lines, a 64px play button in the middle with a step on each side, and the rail beneath it naming only the section being told. Everything pressed is at least 48px high.

The size of a line is worked out from its letters and the room there is, so a long name or an endless word gets smaller before it breaks.

## For everyone

- **Screen readers** find the full text on the page at all times, under headings. The timed lines are not announced. After something the visitor does (a step, a pause) the line then on screen is read out once.
- **Reduced motion:** the full text lies open under the opening screen, and the minute is still offered. Digits and rail then change without moving.
- **Without scripts** the page is the name, the sentence and the full text.
- **Right-to-left scripts:** the rail fills from the right, back and forward and the arrow keys change sides, and digits keep their order.
- Nothing flashes. The seconds roll once a second. Eight years or fewer go by one at a time, about five a second. Over a longer stretch, and after a jump, each digit goes the short way round, five places at most.

## Not done yet

- The brief asks for the lines in a polite live region. A line announced every four seconds would talk over the reader, so only lines reached by hand are announced.
- The brief says the minute is never short. For a résumé with next to nothing in it the clock is shorter; see above.
- The brief has the years roll forward. They do within the jobs and within the projects, but projects come after all the jobs, so the counter can step back once between the two (from 2021 to 2020 with the sample). Where some entries have no date, the order of the résumé is kept and the years may step back more often.
- The brief allows three lines of type. On a phone a line of twelve words at 30px needs four or five, and a very long name can take a fourth on the wider screens.
- Section names and buttons are in English whatever the language of the résumé.
