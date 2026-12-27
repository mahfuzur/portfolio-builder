// Reads a résumé file and checks it with the rules in check-resume.mjs.
// Node only: pages call this from getStaticProps, scripts call it directly.
import fs from 'node:fs'
import path from 'node:path'
import { checkResume } from './check-resume.mjs'

export { checkResume }

// The file to read: RESUME=path/to/file.json, or content/resume.json.
export const resumePath = () => path.resolve(process.cwd(), process.env.RESUME || 'content/resume.json')

export function loadResume(file = resumePath()) {
  let data
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (e) {
    throw new Error(`Could not read ${file}: ${e.message}`)
  }
  const { resume, errors } = checkResume(data)
  if (errors.length) throw new Error(`${file} has ${errors.length} problem${errors.length > 1 ? 's' : ''}:\n  - ${errors.join('\n  - ')}`)
  return resume
}
