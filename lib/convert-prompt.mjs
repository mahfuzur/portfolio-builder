// The prompt a person pastes into a chat app together with their CV. The first answer already holds the résumé file,
// so the person sees their own site before they answer anything; the questions come under the file.
// README.md shows the same text under "Ask your agent"; tests/convert-prompt.test.mjs fails when the two differ.
// Its field list is the one the résumé check accepts, without `basics.image`: a chat app has no address for a photo.
// No imports here: the gallery shows this text in the browser.
export const CONVERT_PROMPT = `Turn my CV into a résumé file for my portfolio website. My CV is in this message or attached to it. Do not write the website. Do not ask me anything first: your first reply already holds the file. Only if you cannot read the CV, ask me to paste its text instead.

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
- Keep the breaks between paragraphs as a blank line inside the text, written so that the JSON stays valid.`
