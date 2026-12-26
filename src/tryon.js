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
  } catch {
    return { ok: false, errors: ['this browser did not let the page keep the résumé; allow storage for this site, or leave private browsing, and try again'] }
  }
  tell()
  return { ok: true, resume }
}

export function clear() {
  const name = readStored()?.name
  try {
    window.localStorage.removeItem(KEY)
    // some designs remember what was moved or opened under the person's name, as "kanban-board:their-name"
    const theirs = name ? [name, slugify(name)].filter(Boolean) : []
    for (const key of Object.keys(window.localStorage)) if (theirs.includes(key.slice(key.indexOf(':') + 1))) window.localStorage.removeItem(key)
  } catch {
    // storage is switched off, so there is nothing to remove
  }
  tell()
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
