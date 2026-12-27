// The visitor's own résumé, for looking at the demos with it. It is kept in this browser's storage and nowhere
// else: nothing here sends it anywhere, and it is never read from an address.
import { checkResume } from '../lib/check-resume.mjs'
import { slugify } from '../lib/format.js'

// where the raw JSON text is kept in localStorage
export const KEY = 'portfolio-builder:resume'

// whoever wants to know when the résumé changes in this tab; other tabs are told by the browser
const listeners = new Set()
const tell = () => {
  for (const fn of [...listeners]) fn()
}

// the kept text, or null when there is none or storage is switched off
const kept = () => {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

// { resume, name } when a valid résumé is kept here, otherwise null
export function readStored() {
  if (typeof window === 'undefined') return null
  const text = kept()
  if (!text) return null
  try {
    const { resume, errors } = checkResume(JSON.parse(text))
    return errors.length ? null : { resume, name: resume.basics.name }
  } catch {
    // what is kept is not JSON
    return null
  }
}

// Keeps the text when it holds a valid résumé: { ok: true, resume }, or { ok: false, errors } with nothing kept.
export function store(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (e) {
    return { ok: false, errors: [`this is not complete JSON; copy everything from the first { to the last } (${e.message})`] }
  }
  const { resume, errors } = checkResume(data)
  if (errors.length) return { ok: false, errors }
  try {
    window.localStorage.setItem(KEY, text)
  } catch (e) {
    if (e?.name === 'QuotaExceededError') return { ok: false, errors: ['this file is too large for the browser to keep; use a smaller photo in basics.image, or leave the photo out'] }
    return { ok: false, errors: ['this browser did not let the page keep the résumé; allow storage for this site, or leave private browsing, and try again'] }
  }
  tell()
  return { ok: true, resume }
}

// Removes what designs kept in storage for this person: which card was moved, which letter was opened.
// Only the keys those designs write are touched, never another program's.
async function forget(resume) {
  const { name } = resume.basics
  const slug = slugify(name)
  const keys = [`kanban-board:${slug}`, `sticky-wall:${slug}`, `passport-stamps:${name}`, `letter-box:${name}`]
  try {
    for (const key of keys) window.localStorage.removeItem(key)
    // these two name their keys with a sum over the résumé, so each design is asked for its own
    const [paperback, paperbackInfo, bento, bentoInfo] = await Promise.all([
      import('../designs/pulp-paperback/model'),
      import('../designs/pulp-paperback/design.json'),
      import('../designs/bento-grid/model'),
      import('../designs/bento-grid/design.json'),
    ])
    const { storeKey } = paperback.bind(resume, paperbackInfo.default.settings)
    const { key } = bento.model(resume, bentoInfo.default.settings)
    for (const k of [storeKey, `${storeKey}:large`, key]) window.localStorage.removeItem(k)
  } catch {
    // storage is switched off, or the designs' code did not load: what is left are choices, not the résumé
  }
}

export function clear() {
  const text = kept()
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // storage is switched off, so there is nothing to remove
  }
  tell()
  try {
    // a résumé that no longer passes the check still names its person
    const { resume } = checkResume(JSON.parse(text))
    if (resume?.basics.name) forget(resume)
  } catch {
    // what was kept is not JSON
  }
}

// Removes a kept text that no longer passes the check: no demo can show it, and the control could not name it.
export function clearInvalid() {
  if (kept() !== null && !readStored()) clear()
}

// Calls fn when the résumé changes, in this tab or another. Returns a function that stops listening.
export function onChange(fn) {
  // the key is null when another tab emptied the whole storage
  const other = (e) => (e.key === KEY || e.key === null) && fn()
  // a page brought back with the Back button was not told about changes made while it was away
  let left = null
  const away = () => {
    left = kept()
  }
  const back = (e) => e.persisted && kept() !== left && fn()
  listeners.add(fn)
  window.addEventListener('storage', other)
  window.addEventListener('pagehide', away)
  window.addEventListener('pageshow', back)
  return () => {
    listeners.delete(fn)
    window.removeEventListener('storage', other)
    window.removeEventListener('pagehide', away)
    window.removeEventListener('pageshow', back)
  }
}
