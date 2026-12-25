// What this design remembers, in the visitor's own browser only. Browsers may refuse, so nothing depends on it.
const KEY = 'nineties-homepage'

export function read(name, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(`${KEY}:${name}`)) ?? fallback
  } catch {
    return fallback
  }
}

export function write(name, value) {
  try {
    window.localStorage.setItem(`${KEY}:${name}`, JSON.stringify(value))
  } catch {}
}

// Counts one visit for each tab that is opened, not one for each reload. 0 when the browser keeps nothing.
export function countVisit() {
  try {
    const before = Number(read('visits', 0)) || 0
    if (before && window.sessionStorage.getItem(`${KEY}:here`)) return before
    write('visits', before + 1)
    window.sessionStorage.setItem(`${KEY}:here`, '1')
    return Number(read('visits', 0)) || 0
  } catch {
    return 0
  }
}
