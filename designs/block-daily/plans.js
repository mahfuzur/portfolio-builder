// The page plans. Each is a small map of the sheet: every string is one row, every letter one cell,
// and a letter that covers several cells is one block. The sheet is always twelve columns wide, so
// "LLab" gives the lead six columns and the others three each.
//
//   L  the lead story        a to f  the stories after it      M  the "More" list
//   s  the strip of items    X       the index block           #  an ornament      .  bare colour
//
// The number is how many stories there are, the lead among them. "more" is seven and a list of the rest.

const DESKTOP = {
  profile: {
    1: ['LLLs', 'LLLs', 'LLLX'],
    2: ['LLaa', 'LLaa', 'sssX'],
    3: ['LLaa', 'LLbb', 'sssX'],
    4: ['LLaa', 'LLbc', 'sssX'],
    5: ['LLaa', 'LLbc', 'ssdX'],
    6: ['LLab', 'LLcd', 'sseX'],
  },
  work: {
    1: ['LLLL', 'LLLL', 'X...'],
    2: ['aLLL', 'aLLL', 'XLLL'],
    3: ['aaLL', 'bbLL', 'X#LL'],
    4: ['aaLL', 'bcLL', 'X#LL'],
    5: ['abLL', 'cdLL', 'X#LL'],
    6: ['abLL', 'cdLL', 'XeLL'],
    7: ['abLL', 'cdLL', 'Xeff'],
    more: ['abLL', 'cdLL', 'XefM'],
  },
  // equal blocks here: no story leads
  projects: {
    1: ['LLLL', 'LLLL', '...X'],
    2: ['LLaa', 'LLaa', '###X'],
    3: ['La', 'bX'],
    4: ['LaX', 'bcX'],
    5: ['Lab', 'cdX'],
    6: ['Lab', 'cde', 'XXX'],
    7: ['Lab', 'cde', 'fXX'],
    more: ['Lab', 'cde', 'fMX'],
  },
  skills: {
    1: ['LLLX', 'LLL.', 'LLL.'],
    2: ['LLLX', 'LLLa', 'LLLa'],
    3: ['LLLX', 'LLLa', 'bbba'],
    4: ['LLaX', 'LLab', 'cccb'],
    5: ['LLaX', 'LLbc', 'ddbc'],
    6: ['LLaX', 'LLbc', 'ddec'],
    7: ['LLaX', 'LLbc', 'ddef'],
    more: ['LLaX', 'LLbc', 'defM'],
  },
  background: {
    1: ['XLLL', '.LLL', '.LLL'],
    2: ['XLLL', 'XLLL', 'aaaa'],
    3: ['XLLL', 'XLLL', 'aabb'],
    4: ['XLLL', 'aLLL', 'bbcc'],
    5: ['XLLa', 'bLLa', 'ccdd'],
    6: ['XLLa', 'bLLc', 'ddee'],
    7: ['XLLa', 'bLLc', 'ddef'],
    more: ['XLLa', 'bLLc', 'defM'],
  },
}

// A tablet held upright takes the same sheet the other way up: three blocks across and four down.
const TABLET = {
  profile: {
    1: ['LLL', 'LLL', 'LLL', 'ssX'],
    2: ['LLL', 'LLL', 'aaa', 'ssX'],
    3: ['LLa', 'LLa', 'bbb', 'ssX'],
    4: ['LLa', 'LLb', 'ccc', 'ssX'],
    5: ['LLa', 'LLb', 'ccd', 'ssX'],
    6: ['LLa', 'LLb', 'cde', 'ssX'],
  },
  work: {
    1: ['LLL', 'LLL', 'LLL', 'X..'],
    2: ['LLL', 'LLL', 'aaa', 'X##'],
    3: ['aLL', 'aLL', 'bbb', 'X##'],
    4: ['aLL', 'bLL', 'ccc', 'X##'],
    5: ['aLL', 'bLL', 'cdd', 'X##'],
    6: ['aLL', 'bLL', 'cde', 'X##'],
    7: ['aLL', 'bLL', 'cde', 'Xff'],
    more: ['aLL', 'bLL', 'cde', 'XfM'],
  },
  projects: {
    1: ['LLL', 'LLL', 'LLL', '..X'],
    2: ['LLL', 'aaa', '##X'],
    3: ['La', 'bX'],
    4: ['La', 'bc', 'XX'],
    5: ['Lab', 'cdX'],
    6: ['Lab', 'cde', 'XXX'],
    7: ['Lab', 'cde', 'fXX'],
    more: ['Lab', 'cde', 'fMX'],
  },
  skills: {
    1: ['LLX', 'LL.', 'LL.', 'LL.'],
    2: ['LLX', 'LLa', 'LLa', 'LLa'],
    3: ['LLX', 'LLa', 'LLa', 'bbb'],
    4: ['LLX', 'LLa', 'bba', 'ccc'],
    5: ['LLX', 'LLa', 'bbc', 'ddc'],
    6: ['LLX', 'LLa', 'bbc', 'dec'],
    7: ['LLX', 'LLa', 'bbc', 'def'],
    more: ['LLX', 'LLa', 'bcd', 'efM'],
  },
  background: {
    1: ['LLL', 'LLL', 'LLL', 'X..'],
    2: ['LLL', 'LLL', 'Xaa', 'Xaa'],
    3: ['LLL', 'LLL', 'aaa', 'Xbb'],
    4: ['LLL', 'LLL', 'aab', 'Xcc'],
    5: ['LLL', 'LLL', 'abc', 'Xdd'],
    6: ['LLa', 'LLb', 'Xcd', 'Xee'],
    7: ['LLa', 'LLb', 'Xcd', 'eff'],
    more: ['LLa', 'LLb', 'Xcd', 'efM'],
  },
}

const LETTERS = 'Labcdef'

// where each letter stands: left, top, right and bottom, counted in cells
function boxes(map) {
  const out = {}
  map.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') return
      const b = (out[c] ||= { l: x, t: y, r: x + 1, b: y + 1 })
      b.l = Math.min(b.l, x)
      b.r = Math.max(b.r, x + 1)
      b.b = Math.max(b.b, y + 1)
    })
  )
  return out
}

// Takes a block off the map. A neighbour that can grow over the gap and still be a rectangle does;
// if none can, the gap shows the section's colour.
function without(map, letter) {
  const at = boxes(map)
  const gone = at[letter]
  if (!gone) return map
  const beside = Object.keys(at).filter((c) => {
    const b = at[c]
    if (c === letter) return false
    const row = b.t === gone.t && b.b === gone.b && (b.r === gone.l || b.l === gone.r)
    const column = b.l === gone.l && b.r === gone.r && (b.b === gone.t || b.t === gone.b)
    return row || column
  })
  const heir = beside.find((c) => c !== 'L' && c !== '#') || beside[0] || '.'
  return map.map((row) => row.replaceAll(letter, heir))
}

// Plain rows for blocks that have no plan of their own, the last row stretched to the full width.
function rows(count, across) {
  const names = [...'ghijklmnopqrtuvwyz'].slice(0, count)
  const out = []
  for (let i = 0; i < names.length; i += across) {
    const row = names.slice(i, i + across)
    out.push(row[0].repeat(across - row.length + 1) + row.slice(1).join(''))
  }
  return { map: out, names }
}

// The plan of a sheet, with one block opened to a full row if there is one.
// Gives the grid area of every block, and the heights of the rows.
function sheet(plans, page, openKey) {
  const across = plans === DESKTOP ? 4 : 3
  const down = plans === DESKTOP ? 3 : 4
  const plan = (skip) => {
    const stories = page.stories.filter((k) => k !== skip)
    const strip = page.strip && skip !== 's'
    const index = page.index && skip !== 'X'
    const more = page.more && skip !== 'M'
    if (!stories.length || (skip && skip === page.stories[0])) {
      // the lead is open: what is left stands in even rows under it
      const keys = [...stories, strip && 's', more && 'M', index && 'X'].filter(Boolean)
      const { map, names } = rows(keys.length, across)
      return { map, keyOf: Object.fromEntries(names.map((c, i) => [c, keys[i]])), even: true }
    }
    const set = plans[page.section]
    let map = set[more ? 'more' : stories.length]
    for (const c of LETTERS.slice(stories.length)) map = without(map, c)
    if (!strip) map = without(map, 's')
    if (!index) map = without(map, 'X')
    if (Object.keys(boxes(map)).length === 1) map = ['L'.repeat(across)] // alone on the page: it takes all of it
    return { map, keyOf: { s: 's', X: 'X', M: 'M', '#': '#', ...Object.fromEntries(stories.map((k, i) => [LETTERS[i], k])) } }
  }

  const { map, keyOf, even } = plan(openKey)
  const height = (n) => `calc(var(--sheet) / ${even ? down : n})`
  const heights = map.map(() => height(map.length))

  // the opened block goes in at the nearest place where a line runs right across the sheet
  let cut = -1
  if (openKey) {
    const before = plan(null)
    const letter = Object.keys(before.keyOf).find((c) => before.keyOf[c] === openKey)
    const was = (boxes(before.map)[letter]?.t || 0) / before.map.length
    const free = [0]
    for (let y = 1; y <= map.length; y++) if (y === map.length || ![...map[y]].some((c, x) => c !== '.' && c === map[y - 1][x])) free.push(y)
    cut = free.reduce((a, b) => (Math.abs(b / (map.length || 1) - was) < Math.abs(a / (map.length || 1) - was) ? b : a))
    heights.splice(cut, 0, `minmax(calc(var(--sheet) / ${down}), auto)`)
  }

  const areas = {}
  const line = (y) => (cut >= 0 && y >= cut ? y + 2 : y + 1)
  for (const [c, b] of Object.entries(boxes(map))) {
    const col = 12 / map[0].length
    areas[keyOf[c]] = [line(b.t), b.l * col + 1, line(b.b - 1) + 1, b.r * col + 1]
  }
  if (openKey) areas[openKey] = [cut + 1, 1, cut + 2, 13]
  return { areas, rows: heights.join(' ') || 'none' }
}

// On a phone there are two columns. The lead goes across both, a story with much to say goes across
// both as well, and short ones stand side by side. Nothing is ever left alone in half a row.
function phone(page, openKey) {
  const items = [
    ...page.stories.map((key, i) => ({ key, lead: i === 0 && !page.equal, wide: page.wide[key] })),
    page.strip && { key: 's', wide: true, tall: page.strip > 2 },
    page.more && { key: 'M', wide: false },
    page.index && { key: 'X', wide: true },
  ].filter(Boolean)
  const areas = {}
  const heights = []
  let waiting = null
  const full = (key, tall, open) => {
    const y = heights.length + 1
    areas[key] = [y, 1, y + tall, 3]
    for (let i = 0; i < tall; i++) heights.push(open ? 'minmax(var(--unit), auto)' : ROW)
  }
  const flush = () => {
    if (waiting) full(waiting, 1)
    waiting = null
  }
  for (const { key, lead, wide, tall } of items) {
    if (key === openKey || lead || wide) {
      flush()
      full(key, (lead || tall) && key !== openKey ? 2 : 1, key === openKey)
    } else if (waiting) {
      const y = heights.length + 1
      areas[waiting] = [y, 1, y + 1, 2]
      areas[key] = [y, 2, y + 1, 3]
      heights.push(ROW)
      waiting = null
    } else waiting = key
  }
  flush()
  return { areas, rows: heights.join(' ') }
}

// a row stretches when there is too little to fill the screen
const ROW = 'minmax(var(--unit), 1fr)'

export function layout(page, openKey = null) {
  const sizes = { d: sheet(DESKTOP, page, openKey), t: sheet(TABLET, page, openKey), p: phone(page, openKey) }
  const grid = {}
  const blocks = {}
  for (const [size, { areas, rows: r }] of Object.entries(sizes)) {
    grid[`--rows-${size}`] = r
    const order = Object.keys(areas).sort((a, b) => areas[a][0] - areas[b][0] || areas[a][1] - areas[b][1])
    for (const key of [...page.stories, 's', 'M', 'X', '#']) {
      const style = (blocks[key] ||= {})
      style[`--area-${size}`] = areas[key] ? areas[key].join(' / ') : 'auto'
      style[`--show-${size}`] = areas[key] ? 'block' : 'none'
      style[`--turn-${size}`] = Math.max(0, order.indexOf(key))
    }
  }
  return { grid, blocks }
}
