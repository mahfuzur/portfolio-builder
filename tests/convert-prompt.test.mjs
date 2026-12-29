// The conversion prompt lives in two places: lib/convert-prompt.mjs and README.md. These tests keep them the same,
// keep the fields it names the same as the ones the résumé check accepts, and keep its rules about dates.
//   node --test tests/convert-prompt.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { CONVERT_PROMPT } from '../lib/convert-prompt.mjs'
import { checkResume } from '../lib/resume.mjs'

const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('the README shows the same conversion prompt', () => {
  const shown = readme.match(/<!-- BEGIN:convert-prompt -->\n+```text\n([\s\S]*?)\n```\n+<!-- END:convert-prompt -->/)
  assert.ok(shown, 'README.md must hold the prompt in a ```text block between the convert-prompt markers')
  assert.equal(shown[1], CONVERT_PROMPT)
})

test('the prompt names every field the résumé check accepts, and no other', () => {
  // the shape in the prompt, with every empty text filled in, must come back from the check with nothing lost
  const shape = CONVERT_PROMPT.slice(CONVERT_PROMPT.indexOf('{'), CONVERT_PROMPT.lastIndexOf('}') + 1)
  const sample = { url: 'https://example.com', email: 'someone@example.com', startDate: '2024', endDate: '2024-06' }
  const filled = JSON.parse(shape, (key, value) => (value === '' ? sample[key] || 'text' : value))
  const { resume, errors } = checkResume(filled)
  assert.deepEqual(errors, [])
  delete resume.basics.image
  assert.deepEqual(resume, filled)
})

// The person sees their own site only after they have the file, so the first answer must hold it.
test('the prompt gives the file first, and the questions under it', () => {
  for (const rule of [
    'Do not ask me anything first: your first reply already holds the file.',
    'PART 1. The finished JSON in one code block. Write nothing before it.',
    'do not wait for my answer: write the file the way that rule says for no answer, and put the question in part 2.',
    'When I answer, reply the same way: the whole JSON again in one code block',
  ]) assert.ok(CONVERT_PROMPT.includes(rule), `the prompt must say: ${rule}`)
  assert.ok(!/wait for my answer\.|STEP 1/.test(CONVERT_PROMPT), 'the prompt must not tell the chat app to stop before it gives the file')
  assert.ok(CONVERT_PROMPT.indexOf('PART 1.') < CONVERT_PROMPT.indexOf('PART 2.'))
})

// A website is for anyone, so what a person may want to keep to themselves is not in the first file.
test('the prompt keeps private details out until the person says yes', () => {
  for (const rule of [
    'What you left out until I say yes. These are not in the file yet: my email, my city (with its region and country), my own website, each of my profile links, and anything my CV marks as confidential.',
    'My email, my city, my profile links, my own website and anything confidential are different: leave them out unless I say yes.',
  ]) assert.ok(CONVERT_PROMPT.includes(rule), `the prompt must say: ${rule}`)
})

// Without these sentences the file can say that the person still works, builds or studies somewhere they left.
test('the prompt keeps the rules about things that may have ended', () => {
  for (const rule of [
    'Leave out endDate only for a job I still have.',
    'A job with no endDate can be shown as my current job, even with no startDate.',
    'ask me, and leave that job out if I do not answer.',
    'A project or a school with a startDate and no endDate is shown as still going on.',
    'Keep a month my CV gives: "Sep 2014" is 2014-09, and it needs no day.',
  ]) assert.ok(CONVERT_PROMPT.includes(rule), `the prompt must say: ${rule}`)
})
