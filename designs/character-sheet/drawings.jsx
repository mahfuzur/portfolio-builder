// The forty things that can lie in an inventory slot, as pencil line drawings on a 40 by 40 square, and the words
// that call for each. Every path is gone over twice, the second time lighter and a little askew, as a pencil would.
import { stems } from './words'

const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

const DRAWINGS = {
  pen: ['M20 5l7 14-4 9h-6l-4-9z', 'M20 5v14', o(20, 20.5, 1.6), 'M17 28v7h6v-7', 'M9 36c4-2 6 1 10-1'],
  pencil: ['M7 33l2.5-8L28 6.5l5.5 5.5L15 30.5z', 'M9.5 25l5.5 5.5', 'M25 9.5l5.5 5.5', 'M7 33l3.5-1', 'M20 35c4-2 7 1 13-1'],
  'set-square': ['M7 32V8l26 24z', 'M13 26v-7l8 7z', 'M7 28h2M7 24h2M7 20h2M7 16h2', 'M17 32v-2M21 32v-2M25 32v-2'],
  brush: ['M33 6L20 21', 'M35 8L23 24', 'M20 21l3 3c1 5-4 9-13 9 4-2 3-4 4-7 1-3 3-5 6-5z', 'M33 6l2 2', 'M15 28c1 1 1 2 0 3'],
  compass: [o(20, 8, 2.6), 'M19 10.5L11 33', 'M21 10.5L29 33', 'M15 22c3 2 7 2 10 0', 'M20 5V3', 'M8 35c8 3 16 3 24-1'],
  spanner: ['M12 16L27 31c3 3 7-1 4-4L16 12', 'M16 12c1-4-2-7-6-7l3 4-1 3-3 1-4-3c0 4 3 7 7 6', o(28.7, 28.7, 1)],
  hammer: ['M10 12c4-5 11-6 15-4l5-1v8l-5-1H16c-2 0-4 0-6 2z', 'M18.5 14.5L17 35h5l-.5-20.5', 'M18 30h4'],
  saw: ['M5 24L29 9l5 8-6 4z', 'M5 24l3 1 1-3 3 1 1-3 3 1 1-3 3 1 1-3 3 1 1-3', 'M29 9l5 8 2-1c1-4-1-7-5-8z', 'M28 21L7 27l-2-3'],
  gear: [o(20, 20, 4), 'M17.5 7h5l.8 4 3 1.3 3.4-2.3 3.5 3.5-2.3 3.4 1.2 3 4 .8v4.6l-4 .8-1.2 3 2.3 3.4-3.5 3.5-3.4-2.3-3 1.3-.8 4h-5l-.8-4-3-1.3-3.4 2.3-3.5-3.5 2.3-3.4-1.3-3-4-.8v-4.6l4-.8 1.3-3-2.3-3.4 3.5-3.5 3.4 2.3 3-1.3z'],
  trowel: ['M8 32c-3-6 1-13 8-15l7 7c-2 7-9 11-15 8z', 'M19.5 20.5l5-5', 'M24 13l3 3 7-7c2-2-1-5-3-3z', 'M8 32l7-7'],
  'watering-can': ['M12 17h15v16H12z', 'M12 27L4 15M12 31L3 17', 'M2 14l4 1.5-3 3z', 'M27 19c8-2 9 9 0 11', 'M14 17c1-9 11-9 12 0', 'M2 21v2M4 23v2M1 25v2'],
  sprig: ['M20 36C19 27 20 18 21 7', 'M20.5 13c-6 1-9-2-9-7 5 0 9 2 9 7z', 'M20 20c5 1 10-1 11-7-6-1-10 2-11 7z', 'M20 27c-6 1-11-1-12-7 6-1 11 2 12 7z', 'M20 31c4 0 8-1 9-6-5 0-8 2-9 6z'],
  waves: ['M3 14c4-5 7-5 11 0s7 5 11 0 7-5 11 0', 'M3 22c4-5 7-5 11 0s7 5 11 0 7-5 11 0', 'M3 30c4-5 7-5 11 0s7 5 11 0 7-5 11 0'],
  drop: ['M20 5c5 8 10 13 10 19a10 10 0 0 1-20 0c0-6 5-11 10-19z', 'M14 25c0 3 2 6 5 6', 'M5 36c5-2 9 1 15-1s9 1 15-1'],
  swing: ['M6 35L13 6h14l7 29', 'M13 6h14', 'M17 6v20M24 6v20', 'M15 26h11v2H15z', 'M4 35h32'],
  model: ['M20 5l13 7v15l-13 8-13-8V12z', 'M7 12l13 7 13-7', 'M20 19v16', 'M11 17v6l5 3v-6z', 'M24 26l5-3'],
  map: ['M5 10l10-4 10 4 10-4v24l-10 4-10-4-10 4z', 'M15 6v24M25 10v24', 'M8 24c4-1 3-7 9-6s4 6 9 4', 'M28 14l4 4M32 14l-4 4'],
  globe: [o(20, 17, 11), 'M9 17h22', 'M20 6c-7 6-7 16 0 22M20 6c7 6 7 16 0 22', 'M20 28v5M13 35c4-3 10-3 14 0', 'M11 11c5 2 13 2 18 0'],
  speech: ['M5 8h19v13H14l-5 5v-5H5z', 'M28 14h7v13h-3v5l-5-5H16v-3', 'M9 13h11M9 17h7'],
  'hard-hat': ['M6 27c0-19 28-19 28 0', 'M3 27h34v4H3z', 'M16 14V9h8v5', 'M16 13v9M24 13v9'],
  clipboard: ['M9 9h22v26H9z', 'M15 6h10v6H15z', 'M13 18l2 2 3-4M13 26l2 2 3-4', 'M21 19h7M21 27h7'],
  megaphone: ['M6 16v8l5 1 18 8V8L11 15z', 'M11 15v10', 'M13 26l2 8h4l-2-6.5', 'M33 15c2 3 2 7 0 10', 'M29 16c2 2 2 6 0 8'],
  book: ['M20 11c-5-4-10-4-15-3v22c5-1 10-1 15 3 5-4 10-4 15-3V8c-5-1-10-1-15 3z', 'M20 11v22', 'M9 14c3 0 5 0 7 1.5M9 19c3 0 5 0 7 1.5M24 15.5c2-1.5 4-1.5 7-1.5M24 20.5c2-1.5 4-1.5 7-1.5'],
  ledger: ['M9 5h21c2 0 3 1 3 3v24c0 2-1 3-3 3H9z', 'M13 5v30', 'M17 11h12v6H17z', 'M17 23h12M17 27h12', 'M6 10h5M6 20h5M6 30h5'],
  chart: ['M6 5v29h30', 'M11 34V24h5v10M20 34V17h5v17M29 34V11h5v23', 'M10 18l9-7 6 2 9-9'],
  magnifier: [o(17, 16, 10), 'M24 24l10 10', 'M26 22l10 10-2 2', 'M11 15c0-3 3-6 6-6'],
  scales: ['M20 5v28M12 35h16M14 33h12', 'M7 11c5-2 8 0 13-1s8-1 13-1', 'M7 11L3 24h9zM33 9l-5 13h9z', 'M3 24c1 4 8 4 9 0M28 22c1 4 8 4 9 0'],
  flask: ['M15 5h10M17 5v11L8 32c-1 2 0 3 2 3h20c2 0 3-1 2-3L23 16V5', 'M12.5 25c5-2 9 2 15 0', o(18, 30, 1.3), o(23, 29, 0.9)],
  stethoscope: ['M10 5H7v9c0 11 16 11 16 0V5h-3', 'M15 22v5c0 10 16 10 16 0v-6', o(31, 18, 3), o(31, 18, 0.8)],
  pot: ['M8 16h24v14c0 3-2 4-4 4H12c-2 0-4-1-4-4z', 'M8 20H4M32 20h4', 'M7 16c4-5 22-5 26 0', 'M18 10h4', 'M15 7c-1-2 1-2 0-4M25 7c-1-2 1-2 0-4'],
  scissors: [o(11, 30, 4), o(28, 30, 4), 'M13 26.5L27 5', 'M26 26.5L12 5', 'M19.5 17v.1'],
  camera: ['M5 12h7l3-4h10l3 4h7v20H5z', o(20, 21, 7), o(20, 21, 3.5), 'M30 16h2'],
  microphone: ['M15 9c0-6 10-6 10 0v10c0 6-10 6-10 0z', 'M10 18c0 13 20 13 20 0', 'M20 28v7M14 35h12', 'M15 12h4M15 16h4'],
  music: ['M14 29V9l18-4v20', 'M14 14l18-4', 'M14 29c0 5-9 6-9 1s9-5 9-1zM32 25c0 5-9 6-9 1s9-5 9-1z'],
  laptop: ['M9 8h22v17H9z', 'M9 25l-5 7h32l-5-7', 'M12 11h16v11H12z', 'M17 29h6', 'M15 15h6M15 18h9'],
  terminal: ['M5 8h30v24H5z', 'M5 13h30', 'M10 18l5 4-5 4', 'M18 26h8', 'M8 10.5h.1M11 10.5h.1'],
  database: ['M8 9c0-5 24-5 24 0s-24 5-24 0z', 'M8 9v22c0 5 24 5 24 0V9', 'M8 16c0 5 24 5 24 0M8 23.5c0 5 24 5 24 0'],
  satchel: ['M6 14h28v20H6z', 'M6 14c0 11 28 11 28 0', 'M13 14c0-10 14-10 14 0', 'M17.5 20h5v5h-5z'],
  key: [o(12, 13, 7), o(12, 13, 2.5), 'M17 18l16 16M27 28l4-4M31 32l3-3'],
  lantern: ['M13 15h14l2 16H11z', 'M12 35h16v-4H12z', 'M15 15c0-6 10-6 10 0', 'M14 11C12 1 28 1 26 11', 'M20 29c-4-3-2-6 0-9 2 3 4 6 0 9z'],
}

// The first drawing with a matching word wins, so the particular ones come before the general.
const CALLS = {
  terminal: 'node django laravel rails flask terminal shell bash linux unix cli backend code coding programming software javascript typescript python java rust go ruby php api apis compiler c',
  laptop: 'web website frontend css html react vue app apps mobile computer laptop figma ui ux interface wordpress digital photoshop',
  database: 'database databases sql postgres postgresql mysql mongodb data warehouse storage cloud server servers aws azure kubernetes docker redis hosting',
  stethoscope: 'nursing nurse medicine medical patient patients clinical triage health care diagnosis surgery doctor ward midwifery therapy anatomy',
  flask: 'chemistry lab laboratory experiment experiments science biology testing tests pharmacy fermentation',
  pot: 'cooking cook kitchen baking bread pastry food menu menus recipes chef sauces brewing catering dough',
  scissors: 'sewing tailoring textile textiles fabric pattern fashion cutting hair knitting weaving costume collage',
  camera: 'photography photo photos camera film video filming editing cinematography lighting',
  microphone: 'podcast podcasts radio voice audio sound interviewing interviews singing broadcasting recording speaking',
  music: 'music piano guitar composing composition violin choir band orchestra drums',
  scales: 'law legal contracts contract compliance policy ethics justice mediation negotiation regulation courts',
  ledger: 'accounting accounts bookkeeping finance budget budgets budgeting payroll tax audit invoicing excel spreadsheets stock',
  chart: 'data analytics analysis statistics forecasting forecast metrics seo growth sales reporting research economics',
  waves: 'water waterfront sea coast coastal river rivers marine sailing swimming harbour tidal ocean boats',
  drop: 'drainage rain irrigation plumbing flood hydrology drains watering wastewater',
  'watering-can': 'gardening garden gardens horticulture nursery allotment greenhouse',
  sprig: 'planting plant plants ecology botany trees forestry landscape meadow sustainability environment farming agriculture biodiversity',
  trowel: 'masonry brick bricklaying plaster plastering archaeology excavation concrete paving soil tiling',
  swing: 'play playground playgrounds children childcare youth games toys sport coaching',
  saw: 'carpentry joinery wood woodwork timber furniture cabinetry',
  hammer: 'construction building carpenter repair renovation smithing metalwork roofing upholstery',
  spanner: 'maintenance mechanics mechanical bicycle engine engines electrical wiring welding tools devops ci',
  gear: 'docker kubernetes engineering automation robotics systems system operations process processes manufacturing machines machine infrastructure integration',
  'hard-hat': 'site supervision safety contractor contractors foreman surveying demolition',
  'set-square': 'cad technical drafting draughting architecture architectural geometry blueprints detailing bim layout grading',
  compass: 'navigation strategy direction precision mathematics maths measuring roadmap',
  brush: 'css painting paint illustration art watercolour branding brand colour graphic decorating animation',
  pencil: 'sketching sketch drawing drawings storyboards wireframes concept design',
  model: 'model models physical prototype prototypes prototyping 3d sculpture packaging ceramics printing geometry product',
  map: 'map maps mapping gis cartography travel logistics routes route tourism transport driving delivery',
  globe: 'languages language translation international spanish french german english arabic mandarin localisation geography global',
  megaphone: 'marketing hearings hearing campaign campaigns advertising press publicity promotion events event presenting presentations pitching presentation fundraising advocacy',
  speech: 'community workshops workshop people communication facilitation consultation counselling customer clients support collaboration conversation listening mentoring hosting service',
  clipboard: 'planning management project leadership lead scheduling coordination administration agile scrum organising inventory checklists hiring quality team teams',
  book: 'teaching teacher teach reading literature library curriculum education training lessons history learning mentoring publishing',
  pen: 'writing copywriting editing journalism blogging poetry lettering calligraphy documentation reports copy grant grants essays content',
  magnifier: 'investigation inspection search archive archives forensics review survey surveys usability user observation debugging proofreading',
}
const SPARE = ['satchel', 'key', 'lantern'] // for things no word calls for
const calls = Object.entries(CALLS).map(([name, words]) => [name, new Set(stems(words))])

// Picks a drawing and marks it as taken, so that two slots differ whenever another drawing fits too.
export function drawingFor(name, taken, chosen) {
  const own = chosen && typeof chosen === 'object' ? chosen[name] : ''
  const found = stems(name)
  const fits = calls.filter(([, words]) => found.some((w) => words.has(w))).map(([k]) => k)
  const pick = DRAWINGS[own] ? own : [...fits, ...(fits.length ? [] : SPARE)].find((k) => !taken.has(k)) || fits[0] || SPARE[name.length % SPARE.length]
  taken.add(pick)
  return pick
}

export default function Drawing({ of, className }) {
  const paths = DRAWINGS[of].map((d, i) => <path key={i} d={d} />)
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g strokeWidth="1.5">{paths}</g>
      <g strokeWidth="1" opacity=".38" transform="rotate(1.8 20 20) translate(.5 -.5)">
        {paths}
      </g>
    </svg>
  )
}
