// The prompt for a coding agent lives in two places: lib/agent-prompt.mjs and README.md. These tests keep them the
// same, and keep the address of the repository the same wherever a person or an agent reads it.
//   node --test tests/agent-prompt.test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { INSTALL_GUIDE, REPOSITORY, agentPrompt } from '../lib/agent-prompt.mjs'

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

test('the README shows the general form of the same prompt', () => {
  const shown = read('README.md').match(/<!-- BEGIN:agent-prompt -->\n+```text\n([\s\S]*?)\n```\n+<!-- END:agent-prompt -->/)
  assert.ok(shown, 'README.md must hold the prompt in a ```text block between the agent-prompt markers')
  assert.equal(shown[1], agentPrompt())
})

test('the prompt for one design names it, and clones the repository', () => {
  assert.equal(
    agentPrompt({ name: 'Console', slug: 'console' }),
    'Make my portfolio website from my CV with the design "Console" (console). Clone https://github.com/mahfuzur/portfolio-builder, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>',
  )
})

test('the skill and the install guide use the same address, and no placeholder is left', () => {
  const name = REPOSITORY.replace('https://github.com/', '')
  const skill = read('.claude/skills/portfolio/SKILL.md')
  const guide = read('docs/agents/installing.md')
  assert.ok(skill.includes(`\ngit clone ${REPOSITORY} <folder>\n`), `SKILL.md must say: git clone ${REPOSITORY} <folder>`)
  assert.ok(guide.includes(`\ngit clone ${REPOSITORY}.git `), `installing.md must clone ${REPOSITORY}.git`)
  assert.ok(guide.includes(`--marketplace ${name}\n`), `installing.md must install from ${name}`)
  for (const text of [skill, guide, read('README.md'), read('CONTRIBUTING.md')]) assert.doesNotMatch(text, /OWNER\/REPO/)
})

test('the files the prompt and the link name are in the repository', () => {
  const skill = agentPrompt().match(/read (\S+) and follow/)[1]
  const guide = INSTALL_GUIDE.split('/blob/main/')[1]
  for (const file of [skill, guide]) assert.ok(read(file).length > 0, file)
})
