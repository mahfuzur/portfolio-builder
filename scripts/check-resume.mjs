#!/usr/bin/env node
// Checks the résumé file before a build.
// Usage: node scripts/check-resume.mjs [path/to/resume.json]
import { loadResume, resumePath } from '../lib/resume.mjs'
import path from 'node:path'

const file = process.argv[2] ? path.resolve(process.argv[2]) : resumePath()
try {
  const r = loadResume(file)
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  console.log(`résumé ok: ${r.basics.name} · ${count(r.work.length, 'job')}, ${count(r.projects.length, 'project')}, ${count(r.skills.length, 'skill group')}, ${count(r.education.length, 'school')}`)
} catch (e) {
  console.error(e.message)
  process.exit(1)
}
