// Reads a résumé file, checks it and fills in the gaps, so a design can rely
// on every list being a list and every text being a string.
// Node only: pages call this from getStaticProps, scripts call it directly.
import fs from 'node:fs'
import path from 'node:path'

const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/
const LINK = /^https?:\/\/\S+$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// field name -> kind, per section. The first field of each list is required.
const LISTS = {
  work: { name: 'text', position: 'text', url: 'link', startDate: 'date', endDate: 'date', summary: 'text', highlights: 'texts' },
  projects: { name: 'text', description: 'text', highlights: 'texts', keywords: 'texts', url: 'link', startDate: 'date', endDate: 'date' },
  skills: { name: 'text', keywords: 'texts' },
  education: { institution: 'text', studyType: 'text', area: 'text', url: 'link', startDate: 'date', endDate: 'date' },
  interests: { name: 'text', keywords: 'texts' },
}
const BASICS = { name: 'text', label: 'text', summary: 'text', email: 'email', url: 'link', image: 'text' }
const PROFILE = { network: 'text', username: 'text', url: 'link' }
const LOCATION = { city: 'text', region: 'text', countryCode: 'text' }
// Things a résumé has no place for. All optional; a design shows a scene for one only when it is filled in.
const EXTRAS = { why: 'text', how: 'text', outside: 'text', next: 'text' }
const SIDE_PROJECT = { name: 'text', description: 'text', url: 'link' }

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function field(value, kind, where, errors) {
  if (kind === 'texts') {
    if (value === undefined) return []
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
      errors.push(`${where} must be a list of texts`)
      return []
    }
    return value.map((v) => v.trim()).filter(Boolean)
  }
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') {
    errors.push(`${where} must be text`)
    return ''
  }
  const text = value.trim()
  if (!text) return ''
  if (kind === 'date' && !DATE.test(text)) errors.push(`${where} is "${text}"; write a date as 2024, 2024-06 or 2024-06-30`)
  if (kind === 'link' && !LINK.test(text)) errors.push(`${where} is "${text}"; a link must start with http:// or https://`)
  if (kind === 'email' && !EMAIL.test(text)) errors.push(`${where} is "${text}", which is not an email address`)
  return text
}

function record(value, shape, where, errors) {
  const out = {}
  for (const [key, kind] of Object.entries(shape)) out[key] = field(value[key], kind, `${where}.${key}`, errors)
  return out
}

function list(value, shape, where, errors) {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    errors.push(`${where} must be a list`)
    return []
  }
  const required = Object.keys(shape)[0]
  const out = []
  value.forEach((item, i) => {
    const at = `${where}[${i}]`
    if (!isObject(item)) return errors.push(`${at} must be an object`)
    const rec = record(item, shape, at, errors)
    if (!rec[required]) return errors.push(`${at}.${required} is missing`)
    out.push(rec)
  })
  return out
}

// Returns { resume, errors }. The résumé is always complete in shape, even when there are errors.
export function checkResume(data) {
  const errors = []
  if (!isObject(data)) return { resume: null, errors: ['the file must hold one JSON object'] }
  const b = isObject(data.basics) ? data.basics : {}
  if (!isObject(data.basics)) errors.push('basics is missing')
  const basics = record(b, BASICS, 'basics', errors)
  if (isObject(data.basics) && !basics.name) errors.push('basics.name is missing')
  if (b.location !== undefined && !isObject(b.location)) errors.push('basics.location must be an object')
  basics.location = record(isObject(b.location) ? b.location : {}, LOCATION, 'basics.location', errors)
  basics.profiles = list(b.profiles, PROFILE, 'basics.profiles', errors)
  for (const [i, p] of basics.profiles.entries()) if (!p.url) errors.push(`basics.profiles[${i}].url is missing`)
  const resume = { basics }
  for (const [key, shape] of Object.entries(LISTS)) resume[key] = list(data[key], shape, key, errors)
  if (data.extras !== undefined && !isObject(data.extras)) errors.push('extras must be an object')
  const x = isObject(data.extras) ? data.extras : {}
  resume.extras = record(x, EXTRAS, 'extras', errors)
  if (x.sideProject !== undefined && !isObject(x.sideProject)) errors.push('extras.sideProject must be an object')
  resume.extras.sideProject = record(isObject(x.sideProject) ? x.sideProject : {}, SIDE_PROJECT, 'extras.sideProject', errors)
  if (!resume.extras.sideProject.name && (resume.extras.sideProject.description || resume.extras.sideProject.url)) errors.push('extras.sideProject.name is missing')
  return { resume, errors }
}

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
