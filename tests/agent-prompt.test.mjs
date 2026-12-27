// The prompt for a coding agent lives in two places: lib/agent-prompt.mjs and README.md. These tests keep them the
// same, and keep the placeholder address off the gallery until the owner fills in the real one.
//   node --test tests/agent-prompt.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { REPOSITORY, agentPrompt, installGuide, isPublic, writePrompt } from '../lib/agent-prompt.mjs'

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const PLACEHOLDER = 'https://github.com/OWNER/REPO'
const REAL = 'https://github.com/someone/portfolio-builder'
const design = { name: 'Console', slug: 'console' }

test('the README shows the general form of the same prompt', () => {
  const shown = read('README.md').match(/<!-- BEGIN:agent-prompt -->\n+```text\n([\s\S]*?)\n```\n+<!-- END:agent-prompt -->/)
  assert.ok(shown, 'README.md must hold the prompt in a ```text block between the agent-prompt markers')
  assert.equal(shown[1], writePrompt(REPOSITORY))
})

test('the skill clones the same address', () => {
  assert.ok(read('.claude/skills/portfolio/SKILL.md').includes(`\ngit clone ${REPOSITORY} <folder>\n`), `SKILL.md must say: git clone ${REPOSITORY} <folder>`)
})

test('the files the prompt and the link name are in the repository', () => {
  const skill = agentPrompt(design, REAL).match(/read (\S+) and follow/)[1]
  const guide = installGuide(REAL).split('/blob/main/')[1]
  for (const file of [skill, guide]) assert.ok(read(file).length > 0, file)
})

test('while the address is the placeholder, the prompt has no address and there is no link', () => {
  assert.equal(isPublic(PLACEHOLDER), false)
  assert.equal(installGuide(PLACEHOLDER), null)
  assert.equal(
    agentPrompt(design, PLACEHOLDER),
    'Make my portfolio website from my CV with the design "Console" (console). Clone the Portfolio Builder repository, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>',
  )
  assert.doesNotMatch(agentPrompt(undefined, PLACEHOLDER), /OWNER|https?:/)
})

test('with a real address, the prompt and the link use it', () => {
  assert.equal(isPublic(REAL), true)
  assert.equal(installGuide(REAL), `${REAL}/blob/main/docs/agents/installing.md`)
  assert.equal(
    agentPrompt(design, REAL),
    `Make my portfolio website from my CV with the design "Console" (console). Clone ${REAL}, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>`,
  )
  assert.equal(agentPrompt(undefined, REAL), writePrompt(REAL))
})
