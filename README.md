# Portfolio Builder

An open-source catalogue of portfolio website designs. Pick one, fill it with your résumé, and host it yourself for free.

- **One résumé file.** Every design reads the same `content/resume.json`, so you type your details once and can switch designs without retyping.
- **Your own site.** The build is plain static files. Put them on any free host. Nothing is stored for you and there are no accounts.
- **200 designs.** Each brief in [`briefs/`](briefs/README.md) describes one distinct site, and each is built in [`designs/`](designs/). The gallery shows every design with its brief and a live demo.

Status: all 200 designs are built. They have been checked in one browser (Chrome) at phone, tablet and desktop width, and are still being reviewed one by one.

![The gallery: 200 designs with search and filters](docs/screenshots/gallery-light.webp)

## Try it on your computer

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. That is the gallery: all 200 designs, with search and filters. Each design has its own page with its brief and a live demo. The sample person in the demos, Linnea Okafor, is invented, and so is everything about her.

## Ask your agent

An AI agent can do the work with you: it turns your CV into the résumé file, shows you your own name and work in twelve designs side by side, and builds the one you pick. It asks before it uploads anything. The designs are already made, so the agent does not design; it converts, and you choose by looking.

**With a coding agent** that can run commands on your computer (Claude Code, Cursor, Codex or similar), paste this and add your CV:

<!-- BEGIN:agent-prompt -->

```text
Make my portfolio website from my CV. Clone https://github.com/mahfuzur/portfolio-builder, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>
```

<!-- END:agent-prompt -->

This works once the repository is public; until then, only people with access can clone it. If you have a clone already, open your agent in it and ask for a portfolio from your CV. The steps are in [the skill file](.claude/skills/portfolio/SKILL.md), and you can read them first.

To install the skill as a Claude Code plugin, or for another agent, see [Installing the portfolio skill](docs/agents/installing.md).

**With a chat app** that cannot run commands, paste this together with your CV. Its first answer is the résumé file, with a short list under it of what it left out or was unsure about. Answer any of those and it sends the file again:

<!-- BEGIN:convert-prompt -->

```text
Turn my CV into a résumé file for my portfolio website. My CV is in this message or attached to it. Do not write the website. Do not ask me anything first: your first reply already holds the file. Only if you cannot read the CV, ask me to paste its text instead.

Your reply has two parts, in this order.

PART 1. The finished JSON in one code block. Write nothing before it. Where a rule below says "ask me", do not wait for my answer: write the file the way that rule says for no answer, and put the question in part 2.

PART 2. Under the code block, the points below, a line or two for each thing. Write them in the language of my CV, unless I wrote to you in another language myself (this prompt does not count). Leave out a point you have nothing for.
1. What you left out until I say yes. These are not in the file yet: my email, my city (with its region and country), my own website, each of my profile links, and anything my CV marks as confidential. Name the ones my CV has, and ask which may appear on a public website. Links of a job, a project or a school are part of the CV: keep them without asking.
2. Anything in the CV that is unclear, or that does not fit the rules below without guessing. Beside each one, say what you wrote and what you need from me to change it. If my CV has no headline, say here what you wrote in basics.label.
3. The parts of my CV that have no place in the file (such as phone number, certificates, awards, publications, languages, volunteering, grades and the place of each job). List the ones my CV has, and ask if I want any of them added to a job, a project or a skill group. Without a yes they stay out.
4. Five questions I may skip: Why do I do this work? How do I work? What is my life like outside work? What do I want next? Is there one side project to show (name, one sentence, link)? Ask only the ones my CV does not already answer.
End with one line: the file is ready to use as it is, and when I answer a point you send the whole file again.

When I answer, reply the same way: the whole JSON again in one code block, then only the points that are still open.

The JSON has this shape:
{
  "basics": {
    "name": "", "label": "", "summary": "", "email": "", "url": "",
    "location": { "city": "", "region": "", "countryCode": "" },
    "profiles": [{ "network": "", "username": "", "url": "" }]
  },
  "work": [{ "name": "", "position": "", "url": "", "startDate": "", "endDate": "", "summary": "", "highlights": [""] }],
  "projects": [{ "name": "", "description": "", "highlights": [""], "keywords": [""], "url": "", "startDate": "", "endDate": "" }],
  "skills": [{ "name": "", "keywords": [""] }],
  "education": [{ "institution": "", "studyType": "", "area": "", "url": "", "startDate": "", "endDate": "" }],
  "interests": [{ "name": "", "keywords": [""] }],
  "extras": { "why": "", "how": "", "outside": "", "next": "", "sideProject": { "name": "", "description": "", "url": "" } }
}

What the fields mean:
- basics.label is my headline: what I do, in a few words. If my CV has none, use the title of my current job. If I have no current job, leave it out.
- basics.summary is the text that introduces me, under a heading such as Profile, Summary or About. basics.url is my own website.
- basics.location: write a country my CV names as its two-letter code, such as DE for Germany, in countryCode. If my CV names no country, leave countryCode out. In a place such as "Port Halden, Westmark", the second part goes in region, unless it is clearly a country.
- basics.profiles: username may be taken from the end of a profile link when it is plainly a user name.
- work.name is the employer, and work.position is the job title. Two jobs at one employer are two entries.
- Under a job, plain text goes in summary and bullet points go in highlights. Under a project, plain text goes in description, bullet points go in highlights, and a line of tags or tools goes in keywords.
- skills.name is the name of a group, and its keywords are the skills in it. If my CV has one list of skills with no groups, make one group and name it with the CV's own heading. If a skill stands alone beside named groups, make it an entry of its own: its name is the skill, with no keywords.
- education.studyType is the degree and education.area is the subject: "BSc Landscape Architecture" is BSc and Landscape Architecture. If you cannot tell them apart, put the whole phrase in studyType.
- interests has one entry for each interest. Words in brackets after an interest are its keywords.
- extras.why, how, outside and next are the answers to the first four questions in point 4. If my CV already says one of these, in a second text about me ("About me" beside "Profile") or under a label such as "Why I do this:", put that text there in the CV's own words. Drop a label that only repeats what the field means, and keep the rest. Do not put one sentence in two fields; if my CV itself repeats a sentence, keep each copy where it is. A sentence that fits none of the four goes at the end of basics.summary.
- extras.sideProject is one side project. If my CV itself calls something a side project, put it here only, not in projects too. If it has more than one, the first goes here and the others go in projects. What is under a plain heading such as "Projects" stays in projects.

Rules:
- Never invent anything. Every value comes from my CV or from my answers, in my own words. Do not improve, shorten or translate the text. If my name is all in capitals, ask me how to write it, and keep it as it is if I do not answer.
- If I do not answer a question about something that is in my CV, keep it as my CV has it. Leave out only a value that cannot be written without guessing, such as a date or a link, and keep the rest of that entry. A rule below says so when a whole entry must go. My email, my city, my profile links, my own website and anything confidential are different: leave them out unless I say yes.
- Leave out every field you have nothing for. Only basics.name is required.
- An entry needs its first field: name, or institution for a school. A profile needs both network and url. If one is missing, ask me. For a job with no employer, use "Freelance" or "Self-employed" if my CV says so. If I do not answer, leave that entry out.
- Write dates as 2024, 2024-06 or 2024-06-30. Keep a month my CV gives: "Sep 2014" is 2014-09, and it needs no day. Do not guess a month or a day: ask me about "Summer 2020" or "03/04/2020", and write the year alone, 2020, if I do not answer. If the year is not certain either, leave the date out.
- A degree or course with only one date: put it in endDate and leave out startDate. A past job or project dated to one year or one season ("2020", "Summer 2020"): write that year in both startDate and endDate.
- Leave out endDate only for a job I still have. A job with no endDate can be shown as my current job, even with no startDate. So if it is not clear that a job has ended ("2014 -", or no dates at all), ask me, and leave that job out if I do not answer. If it has ended, it needs at least the year it ended. A job my CV marks as current ("Present") is fine, even with no startDate.
- A project or a school with a startDate and no endDate is shown as still going on. Write it that way only if my CV says so ("2020 - present", "since 2020"). If it is not clear ("2020 -", "started 2020"), ask me. If I do not answer, keep the entry and leave its date out.
- A link starts with http:// or https://, has a domain with a dot in it, and has no spaces. Add https:// if only that is missing. A bare word such as "kilnyard" is not a link: ask me, and leave the link out if I do not answer. Never make up a link from a username.
- An email address looks like name@example.com. If mine is written another way, ask me.
- In every list that has dates, put the newest first, schools too: what is still going on, then by end date, then by start date. Entries with no dates come last, in the order of my CV.
- Keep the breaks between paragraphs as a blank line inside the text, written so that the JSON stays valid.
```

<!-- END:convert-prompt -->

Save the code block from the answer as `content/me.json`, check it with `npm run check:resume -- content/me.json`, and build your site with `RESUME=content/me.json DESIGN=console npm run build:site`, using the name of the design you chose.

`npm run preview` shows the site in `out/` on your own computer: it prints its address, for example `preview: http://127.0.0.1:3000`, needs no download, and runs until you press Ctrl+C (`npm run preview -- --for 60` stops it after 60 seconds).

Everything in `content/me.json` is inside the code of the finished site, even a part your design does not show. Take out what should stay private before you build.

Git ignores `content/me.json`, so your CV does not end up in a public repository by accident. Your agent or chat app reads the CV itself, so the company that runs it receives it. This project does not.

## Download your site without a terminal

In the gallery, press "Try with your résumé" on the home page and add your résumé file. Every design's page then has a button, "Download the zip", under "Download your site". The zip holds your own site in that design, ready for a host. After the download the page lists the steps to put it online with Netlify, which takes the unzipped folder by drag and drop.

The zip is made in your browser and your résumé is not uploaded. All of it is inside the code of the finished site, even a part your design does not show. Take out what should stay private before you add the file.

The page looks and works like the one `npm run build:site` makes. These things differ:

- Its scripts also carry the names and settings of all the designs, and the code of "Try with your résumé", which never runs there.
- Next's list of pages inside it still names the gallery's pages, though they are not in the zip.
- It only works at the top of an address, not under a path. A gallery built with `BASE_PATH` does not offer the button.
- A few drawn lines differ slightly, because a browser drew them: in Weather Map, in Assembly Manual, and in Safari also in Open City Map.

## Use your own details

To have an AI agent or a chat app do this with you, see [Ask your agent](#ask-your-agent).

1. Edit `content/resume.json`. Only `basics.name` is required; leave out anything you do not have.
2. Run `npm run check:resume`. It tells you in plain words what to fix.
3. Run `DESIGN=console npm run build:site`, with the name of the design you chose. Your site is in the `out/` folder: one design at `/`, nothing else. `npm run dev:site` shows it while you edit.

The file follows [JSON Resume](https://jsonresume.org/schema), so a résumé exported in that format needs few or no changes. `npm run check:resume` lists anything it does not accept. These are the parts the designs read:

| Part | Fields |
| :--- | :--- |
| `basics` | `name`, `label`, `summary`, `email`, `url`, `location.city`, `location.region`, `profiles[]` (`network`, `url`) |
| `work[]` | `name`, `position`, `startDate`, `endDate`, `summary`, `highlights[]` |
| `projects[]` | `name`, `description`, `highlights[]`, `keywords[]`, `url`, `startDate`, `endDate` |
| `skills[]` | `name`, `keywords[]` |
| `education[]` | `institution`, `studyType`, `area`, `startDate`, `endDate` |
| `interests[]` | `name` |
| `extras` | `why`, `how`, `outside`, `next`, `sideProject` (`name`, `description`, `url`) |

`extras` is this project's own addition, for what a résumé has no place for: why you do this work, how you work, life outside it, what you want next, and one side project. All of it is optional, and a design shows a scene for one only when you fill it in.

Dates are written `2024`, `2024-06` or `2024-06-30`. Leave out `endDate` for a job you still have. Links must start with `http://` or `https://`.

To build from another file without touching the sample: `RESUME=path/to/file.json DESIGN=console npm run build:site`.

If your site will not be at the top of its address but under a path, such as `https://example.com/me/`, give the path when you build: `BASE_PATH=/me DESIGN=console npm run build:site`. The files in `out/` then expect to be served from that path.

## Change how a design looks

Each design has a `design.json` in its folder with the settings it supports, and a README that explains them. For Console that is the opening theme, which commands exist and in what order, and two colours per theme. Past those settings the code is yours to change.

## How the repo is laid out

```
briefs/                the 200 design briefs, their registry and a checker
content/resume.json    the one file you edit (ships with an invented person)
designs/<slug>/        one folder per built design: index.jsx, styles, design.json, README, and pictures at desktop, tablet and phone width
designs/index.js       the lists of built designs, written from the folders (not in git): index.js for the demo pages,
                       built.js for the gallery's own pages, load.js for the zip a visitor downloads,
                       site.js for a person's own site
scripts/               the résumé check, the design list, the picture tool, the build profile, the tests with other résumés, and the two browser measurements
lib/                   reading and checking the résumé and the briefs, small text helpers, the build's page timer
src/gallery/           the gallery's own components and styles
src/pages/             page files; each ends in .gallery.js, .site.js or .page.js (see below)
tests/fixtures/        résumés used to test designs: almost empty, very full, right to left, and broken
tests/e2e/             browser tests of the built site, and the list of known failures
```

One source tree makes two different sites:

| Command | What it builds | Page files it uses |
| :--- | :--- | :--- |
| `npm run build` | The gallery: `/`, `/designs/<slug>` for all 200, `/demo/<slug>` for built designs, and `/catalog.json`, a list of all 200 designs with their tags for programs and agents | `*.gallery.js` and `*.page.js` |
| `npm run build:site` | One person's site: the chosen design at `/` | `*.site.js` and `*.page.js` |

## Build a design

A design is one folder, `designs/<slug>/`, built from one brief in `briefs/`. There is nothing to register: the list of designs is made from the folders.

[CONTRIBUTING.md](CONTRIBUTING.md) is the full contract: what the folder holds, what the résumé looks like, the rules every design follows, and how to take its pictures.

## Checks

```bash
npm run check:resume    # is content/resume.json valid?
npm run check:briefs    # do all 200 briefs still follow the template?
npm run build           # does the gallery build to static files?
npm run build:site      # does a person's own site build?
npm run shot <slug>     # take a built design's pictures
npm run profile         # which designs are slow to build, and with which résumé?
npm test                # browser tests of the built site, in Chromium and WebKit
npm run test:firefox    # the same tests in Firefox (reported, not yet required)
npm run test:resumes    # the demo tests again, with the site built from other résumés
npm run test:tools      # tests of the fitting room, the preview server, the base path setting and the conversion prompt
npm run lighthouse      # Lighthouse scores for the gallery and every demo, as a phone loads them
npm run cost            # how hard each design works the browser, beside what its brief says
```

`npm run profile` builds the gallery once for each résumé in `tests/fixtures/`, times every page inside the build, and writes the tables to `profile/build-times.md`. It takes a few minutes. Run it alone, because other heavy work on the computer makes every number larger.

`npm test` needs `npm run build` first and the browsers that [Playwright](https://playwright.dev) downloads with `npx playwright install`. It opens every design's demo at phone, tablet and desktop width and fails if a page has a script error, a file that does not load, almost no text, or sideways scrolling on a phone or tablet. It also walks through the gallery: search, families, a design page, the theme and the card size. It takes about fifteen minutes. `ONLY=console,blackboard npm test` tests only those designs' demos.

The tests of the downloaded zip try a few designs. `ZIPS=all npx playwright test site-zip --project=chromium` packs every design in `out/` and opens each as a site of its own. `tests/e2e/site-zip.spec.mjs` says how to compare them with real `build:site` builds.

`npm run test:tools` needs `npm run build` first and Chrome on the computer. One of its tests builds two designs itself, which replaces `out/`, so run `npm run build` again afterwards. The test of the catalogue file is not in it, because its small gallery build can drop the other designs' downloaded fonts from the build cache: run `node --test tests/catalog.test.mjs` in a copy of the repository.

`npm run lighthouse` and `npm run cost` also need `npm run build` first, and use the Chrome already on the computer. They measure one page at a time and write their tables to `profile/lighthouse.md` and `profile/browser-cost.md`. `npm run lighthouse` also writes `profile/lighthouse-elements.md`: for each check that fails, the elements it points at in each design, and for each page whose layout shifts, what moved. Both record a baseline: nothing passes or fails. `npm run lighthouse` takes about fifteen minutes for all 200 demos and `npm run cost` about thirty. Give either some design names to measure only those.

A failure that is known and not yet fixed is written down in `tests/e2e/known-failures.json` with what is wrong. Such a test is expected to fail, and the run complains when it starts passing, so the entry is taken out once the design is fixed.

## Licence

MIT. See [LICENSE](LICENSE).
