// The prompt a person pastes into a chat app together with their CV. The answer is the résumé file, ready to save.
// README.md shows the same text under "Ask your agent"; tests/convert-prompt.test.mjs fails when the two differ.
// Its field list is the one the résumé check accepts, without `basics.image`: a chat app has no address for a photo.
// No imports here: the gallery shows this text in the browser.
export const CONVERT_PROMPT = `Turn my CV into a résumé file for my portfolio website. My CV is in this message or attached to it. Do not write the website. Work in two steps.

STEP 1. Read the CV. Then send me one short message with these questions, and wait for my answer:
1. Which of these may appear on a public website: my email, my city, my own website, each of my other links, and anything my CV marks as confidential?
2. Anything in the CV that is unclear, or that does not fit the rules below without guessing.
3. The parts of my CV that have no place in the file (such as phone number, certificates, awards, publications, languages, volunteering and grades). List the ones my CV has, and ask if I want any of them added to a job, a project or a skill group.
4. Five questions I may skip: Why do I do this work? How do I work? What is my life like outside work? What do I want next? Is there one side project to show (name, one sentence, link)?
If you cannot read the CV, ask me to paste its text instead.

STEP 2. After my answer, reply with the finished JSON in one code block. Write nothing before it and nothing after it.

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
- basics.label is what I do, in a few words. basics.url is my own website.
- work.name is the employer. skills.name is the name of a group, and its keywords are the skills in it. If my CV has one list of skills with no groups, make one group and name it with the CV's own heading.
- education.studyType is the degree, for example BSc. education.area is the subject.
- extras holds my answers to question 4, in this order: why, how, outside, next, sideProject.

Rules:
- Never invent anything. Every value comes from my CV or from my answers, in my own words. Do not improve, shorten or translate the text. If my name is all in capitals, ask me how to write it, and keep it as it is if I do not answer.
- Leave out every field you have nothing for. Only basics.name is required.
- An entry needs its first field: name, or institution for a school. A profile needs both network and url.
- Write dates as 2024, 2024-06 or 2024-06-30. Do not guess a month: ask me about "Summer 2020", and write 2020 if I do not answer.
- Leave out endDate for a job I still have. A job with a startDate and no endDate is shown as my current job, so if it is not clear that a job has ended ("2014 -"), ask me, and leave out both dates if I do not answer.
- If something finished has only one date, such as a degree, put it in endDate and leave out startDate.
- A link starts with http:// or https://. Add https:// if it is missing. Never make up a link from a username.
- Put the newest first in every list that has dates.
- If I do not answer one of your other questions, leave that thing out. That includes my email, my city and my links.`
