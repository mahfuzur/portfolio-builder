// Characters VT323 does not have. The borders are box-drawing characters and the
// arrows are block ones, each drawn here inside one cell, 10 wide and 24 high.
import { Fragment } from 'react'
import s from './boot-screen.module.css'

const BOX = {
  '╔': 'M10 10H3V24M10 14H7V24',
  '╗': 'M0 10H7V24M0 14H3V24',
  '╚': 'M10 14H3V0M10 10H7V0',
  '╝': 'M0 14H7V0M0 10H3V0',
  '═': 'M0 10H10M0 14H10',
  '║': 'M3 0V24M7 0V24',
  '┌': 'M10 12H5V24',
  '┐': 'M0 12H5V24',
  '└': 'M10 12H5V0',
  '┘': 'M0 12H5V0',
  '─': 'M0 12H10',
  '│': 'M5 0V24',
}

// Three rows of three characters become one picture; CSS repeats its edges to any length.
export function box(rows, color) {
  const cells = rows.flatMap((row, y) => [...row].map((c, x) => (BOX[c] ? `<path transform="translate(${x * 10} ${y * 24})" d="${BOX[c]}"/>` : '')))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="72" viewBox="0 0 30 72"><g fill="none" stroke="${color}" stroke-width="1.5">${cells.join('')}</g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
export const DOUBLE = ['╔═╗', '║ ║', '╚═╝']
export const SINGLE = ['┌─┐', '│ │', '└─┘']

const RIGHT = ['1....', '11...', '111..', '1111.', '11111', '1111.', '111..', '11...', '1....']
const turn = (rows) => [...rows[0]].map((_, x) => rows.map((r) => r[x]).join(''))
const mirror = (rows) => rows.map((r) => [...r].reverse().join(''))
const ARROWS = { right: RIGHT, left: mirror(RIGHT), down: turn(RIGHT), up: turn(mirror(RIGHT)) }
const path = (rows) => rows.flatMap((r, y) => [...r].map((c, x) => (c === '1' ? `M${x} ${y}h1v1h-1z` : ''))).join('')

// `flip` turns the arrow round on a right-to-left screen
export const Arrow = ({ to, flip }) => {
  const rows = ARROWS[to]
  return (
    <svg
      className={flip ? `${s.arrow} ${s.flip}` : s.arrow}
      data-tall={to === 'up' || to === 'down' || undefined}
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={path(rows)} fill="currentColor" />
    </svg>
  )
}

// Text on the tube. Runs in a script VT323 lacks are set in the Noto face, a size down so they stay in their row.
const OTHER = /([^\u0000-\u024f\u0300-\u036f\u1e00-\u1eff\u2000-\u206f\u20ac\u2122\u2212]+(?:\s+[^\u0000-\u024f\u0300-\u036f\u1e00-\u1eff\u2000-\u206f\u20ac\u2122\u2212]+)*)/u
// Years such as 2016–2021 stay on one line.
const SPAN = /(\d{4}–(?:\d{4}|now))/
const years = (text) => {
  const parts = text.split(SPAN)
  if (parts.length === 1) return text
  return parts.map((p, i) =>
    i % 2 ? (
      <span key={i} className={s.keep}>
        {p}
      </span>
    ) : (
      p
    )
  )
}
export const T = ({ children }) => {
  const parts = String(children ?? '').split(OTHER)
  if (parts.length === 1) return years(parts[0])
  return parts.map((p, i) =>
    i % 2 ? (
      <span key={i} className={s.noto}>
        {p}
      </span>
    ) : (
      <Fragment key={i}>{years(p)}</Fragment>
    )
  )
}
