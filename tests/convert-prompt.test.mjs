// The conversion prompt lives in two places: lib/convert-prompt.mjs and README.md. These tests keep them the same,
// and keep the fields it names the same as the ones the résumé check accepts.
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
