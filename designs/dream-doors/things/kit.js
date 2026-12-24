// The sixteen things that can stand behind a door or a window.
//
// Each is drawn in a box from -50 to 50 with its feet at 46. `s` is its outline,
// used whole for the rules that need a silhouette (its shadow, or the weather or
// sky inside it). `parts` are the flat shapes laid over that, `ink` thin lines,
// `hi` the one crisp highlight. `tags` picks it for matching work.

export const RULES = ['floats', 'huge', 'weather', 'shadow', 'sky']

const CREAM = '#fff3df', SAND = '#e9c3a0', TEAL = '#3d8486', DEEP = '#1f5560', PLUM = '#4a3a6e', OCHRE = '#e0aa62', BROWN = '#9a5f3f', ROSE = '#c56d5d'

export const KIT = {
  clock: {
    tags: /\b(clock|time|plan(s|ning)?|schedul|manage|operation|logistic|coordinat|deadline)/i,
    s: 'M-34 4A34 34 0 1 1 34 4A34 34 0 1 1 -34 4ZM-26 24L-34 46H-26L-14 32ZM26 24L34 46H26L14 32ZM-36 -22A15 15 0 0 1 -12 -38ZM12 -38A15 15 0 0 1 36 -22ZM-3 -40H3V-28H-3Z',
    parts: [['M-26 24L-34 46H-26L-14 32ZM26 24L34 46H26L14 32ZM-3 -40H3V-28H-3Z', BROWN], ['M-36 -22A15 15 0 0 1 -12 -38ZM12 -38A15 15 0 0 1 36 -22Z', OCHRE], ['M-34 4A34 34 0 1 1 34 4A34 34 0 1 1 -34 4Z', TEAL], ['M-27 4A27 27 0 1 1 27 4A27 27 0 1 1 -27 4Z', CREAM]],
    ink: 'M0 4V-15M0 4L13 11M0 -20V-17M0 25V28M-24 4H-21M21 4H24',
    hi: 'M-30 -4A31 31 0 0 1 -12 -24',
  },
  bird: {
    alive: true,
    tags: /\b(bird|mail|letter|messag|newsletter|communicat|social|press|writing|copy|journalis)/i,
    s: 'M44 -14L30 -10L34 -18L10 0L-20 -44L-11 2L-46 -10L-20 8L0 16L20 8L34 -10Z',
  },
  fish: {
    alive: true,
    tags: /\b(fish|water|sea|ocean|marine|river|coast|harbou?r|ecolog|swim)/i,
    s: 'M44 0C32 -20 2 -24 -20 -5L-42 -22C-35 -6 -35 6 -42 22L-20 5C2 24 32 20 44 0Z',
  },
  key: {
    tags: /\b(key|secur|access|propert|estate|privacy|legal|law|rights|trust)/i,
    s: 'M-19 -26A19 19 0 1 1 19 -26A19 19 0 1 1 -19 -26ZM-8 -26A8 8 0 1 0 8 -26A8 8 0 1 0 -8 -26ZM-5 -9H5V46H-5ZM4 20H20V28H13V33H18V41H4Z',
    parts: [['M-19 -26A19 19 0 1 1 19 -26A19 19 0 1 1 -19 -26ZM-8 -26A8 8 0 1 0 8 -26A8 8 0 1 0 -8 -26ZM-5 -9H5V46H-5ZM4 20H20V28H13V33H18V41H4Z', OCHRE], ['M1 -9H5V46H1ZM-9 -10H9V-5H-9Z', BROWN]],
    hi: 'M-14 -30A15 15 0 0 1 -2 -41M-2 0V40',
  },
  umbrella: {
    tags: /\b(umbrella|rain|storm|drain|insur|care|health|nurs|protect|support|safety)/i,
    s: 'M-46 4C-44 -24 -24 -40 0 -40C24 -40 44 -24 46 4C38 -4 26 -4 20 3C14 -4 4 -4 0 1C-4 -4 -14 -4 -20 3C-26 -4 -38 -4 -46 4ZM-2.500 -2H2.500V36C3 42 12 42 12 35H17C17 49 -2 49 -2.500 36ZM-1.500 -47H1.500V-39H-1.500Z',
    parts: [['M-2.500 -2H2.500V36C3 42 12 42 12 35H17C17 49 -2 49 -2.500 36ZM-1.500 -47H1.500V-39H-1.500Z', BROWN], ['M-46 4C-44 -24 -24 -40 0 -40C24 -40 44 -24 46 4C38 -4 26 -4 20 3C14 -4 4 -4 0 1C-4 -4 -14 -4 -20 3C-26 -4 -38 -4 -46 4Z', TEAL], ['M0 -40C24 -40 44 -24 46 4C38 -4 26 -4 20 3C18 -16 12 -30 0 -40Z', DEEP], ['M0 -40C-14 -30 -20 -14 -20 3C-14 -4 -4 -4 0 1Z', CREAM]],
    hi: 'M-39 -8C-35 -20 -27 -29 -16 -34',
  },
  teacup: {
    tags: /\b(teacup|tea|coffee|caf|bak(e|er|ing)|bread|cook|chef|kitchen|food|hospitality|restaurant|workshop)/i,
    s: 'M-34 -10H28C28 20 18 36 4 39H-10C-24 36 -34 20 -34 -10ZM26 -4C46 -10 48 22 18 26L20 19C38 15 36 0 27 4ZM-46 40C-20 36 14 36 40 40C30 48 -36 48 -46 40Z',
    parts: [['M-46 40C-20 36 14 36 40 40C30 48 -36 48 -46 40Z', SAND], ['M26 -4C46 -10 48 22 18 26L20 19C38 15 36 0 27 4Z', SAND], ['M-34 -10H28C28 20 18 36 4 39H-10C-24 36 -34 20 -34 -10Z', CREAM], ['M10 -10H28C28 20 18 36 4 39C12 26 12 6 10 -10Z', SAND], ['M-33 2H27.500L27 8H-32Z', TEAL]],
    ink: 'M-14 -20C-20 -28 -8 -32 -14 -42M4 -20C-2 -28 10 -32 4 -42',
    hi: 'M-27 12C-25 21 -22 27 -17 31',
  },
  book: {
    tags: /\b(book|educat|school|teach|train|learn|librar|research|publish|edit|stud(y|ent)|histor|curricul)/i,
    s: 'M0 -20C-12 -32 -32 -34 -47 -28V34C-32 28 -12 32 0 44C12 32 32 28 47 34V-28C32 -34 12 -32 0 -20Z',
    parts: [['M0 -20C-12 -32 -32 -34 -47 -28V34C-32 28 -12 32 0 44C12 32 32 28 47 34V-28C32 -34 12 -32 0 -20Z', ROSE], ['M0 -18C-11 -29 -28 -31 -42 -27V28C-28 23 -11 27 0 38Z', CREAM], ['M0 -18C11 -29 28 -31 42 -27V28C28 23 11 27 0 38Z', SAND]],
    ink: 'M-35 -17C-26 -19 -16 -17 -8 -11M-35 -7C-26 -9 -16 -7 -8 -1M-35 3C-26 1 -16 3 -8 9M8 -11C16 -17 26 -19 35 -17M8 -1C16 -7 26 -9 35 -7M8 9C16 3 26 1 35 3',
    hi: 'M-39 -23V22',
  },
  lamp: {
    tags: /\b(lamp|light|energ|electric|power|idea|innovat|strateg|consult)/i,
    s: 'M-18 -44H18L34 -4H-34ZM-3.500 -5H3.500V38H-3.500ZM-22 46C-22 34 22 34 22 46Z',
    parts: [['M-3.500 -5H3.500V38H-3.500Z', BROWN], ['M-22 46C-22 34 22 34 22 46Z', PLUM], ['M-18 -44H18L34 -4H-34Z', OCHRE], ['M4 -44H18L34 -4H10Z', BROWN]],
    ink: 'M20 -4V12',
    hi: 'M-15 -38L-27 -9',
  },
  boat: {
    tags: /\b(boat|ship|sail|ferry|waterfront|port|navigat|export|trade|deliver)/i,
    s: 'M-44 24H44C38 40 28 46 16 46H-18C-30 46 -40 38 -44 24ZM3 -46C26 -28 36 -4 36 18H3ZM-3 -36C-18 -20 -30 0 -32 18H-3ZM-3 -47H3V26H-3Z',
    parts: [['M-1.500 -47H1.500V26H-1.500Z', BROWN], ['M3 -46C26 -28 36 -4 36 18H3Z', CREAM], ['M-3 -36C-18 -20 -30 0 -32 18H-3Z', SAND], ['M-44 24H44C38 40 28 46 16 46H-18C-30 46 -40 38 -44 24Z', TEAL], ['M-44 24H44L42 29H-42Z', DEEP]],
    hi: 'M8 -34C20 -22 28 -6 31 11',
  },
  chair: {
    tags: /\b(chair|furnitur|interior|architect|carpent|wood|joiner|home|hous|urban|public)/i,
    s: 'M-24 -46H24V-34H-24ZM-24 -28H24V-20H-24ZM-24 -46H-17V6H-24ZM17 -46H24V6H17ZM-29 4H29V14H-29ZM-27 12H-19V46H-27ZM19 12H27V46H19ZM-20 26H20V31H-20Z',
    parts: [['M-24 -46H-17V6H-24ZM17 -46H24V6H17ZM-20 26H20V31H-20Z', BROWN], ['M-24 -46H24V-34H-24ZM-24 -28H24V-20H-24Z', OCHRE], ['M-27 12H-19V46H-27ZM19 12H27V46H19Z', BROWN], ['M-29 4H29V14H-29Z', CREAM], ['M-29 10H29V14H-29Z', SAND]],
    hi: 'M-21 -43H14',
  },
  kite: {
    tags: /\b(kite|play|sport|child|kid|game|toy|youth|motion|animat|film|video)/i,
    s: 'M2 -48L32 -14L4 26L-26 -14ZM-4 28L7 33L-5 37L7 41L-3 47L-1 41L-8 36L0 33Z',
    parts: [['M2 -48L-26 -14H2Z', CREAM], ['M2 -48L32 -14H2Z', OCHRE], ['M-26 -14H2L4 26Z', ROSE], ['M2 -14H32L4 26Z', PLUM], ['M-4 28L7 33L-5 37L7 41L-3 47L-1 41L-8 36L0 33Z', CREAM]],
    ink: 'M2 -48L4 26M-26 -14H32',
    hi: 'M-1 -40L-19 -18',
  },
  suitcase: {
    tags: /\b(suitcase|travel|touris|transport|international|hotel|remote|sales|market|business)/i,
    s: 'M-40 -18H40C43 -18 45 -16 45 -13V41C45 44 43 46 40 46H-40C-43 46 -45 44 -45 41V-13C-45 -16 -43 -18 -40 -18ZM-16 -17V-28C-16 -33 -13 -36 -8 -36H8C13 -36 16 -33 16 -28V-17H9V-29H-9V-17Z',
    parts: [['M-16 -17V-28C-16 -33 -13 -36 -8 -36H8C13 -36 16 -33 16 -28V-17H9V-29H-9V-17Z', PLUM], ['M-40 -18H40C43 -18 45 -16 45 -13V41C45 44 43 46 40 46H-40C-43 46 -45 44 -45 41V-13C-45 -16 -43 -18 -40 -18Z', ROSE], ['M-31 -18H-21V46H-31ZM21 -18H31V46H21Z', CREAM], ['M-30 6H-22V13H-30ZM22 6H30V13H22Z', OCHRE]],
    hi: 'M-40 -8V32',
  },
  shell: {
    tags: /\b(shell|archiv|museum|nature|wild|conserv|geolog|heritage|craft|pottery|ceramic)/i,
    s: 'M-13 46L-11 35C-36 25 -48 2 -44 -14C-40 -22 -34 -26 -29 -26C-27 -36 -19 -41 -12 -38C-8 -46 8 -46 12 -38C19 -41 27 -36 29 -26C34 -26 40 -22 44 -14C48 2 36 25 11 35L13 46Z',
    parts: [['M-13 46L-11 35C-36 25 -48 2 -44 -14C-40 -22 -34 -26 -29 -26C-27 -36 -19 -41 -12 -38C-8 -46 8 -46 12 -38C19 -41 27 -36 29 -26C34 -26 40 -22 44 -14C48 2 36 25 11 35L13 46Z', SAND], ['M0 34L-12 -38C-19 -41 -27 -36 -29 -26L-4 34ZM0 34L12 -38C19 -41 27 -36 29 -26L4 34Z', CREAM], ['M-13 46L-11 35H11L13 46Z', ROSE]],
    ink: 'M-2 33L-12 -36M2 33L12 -36M-5 33L-29 -24M5 33L29 -24M-8 33L-43 -10M8 33L43 -10',
    hi: 'M-39 -8C-40 2 -35 12 -28 19',
  },
  can: {
    tags: /\b(watering|garden|plant|landscape|park|farm|agricult|forest|reuse|sustainab|green)/i,
    s: 'M-24 -10H20L24 46H-28ZM19 22L36 -14L31 -17L45 -30L49 -12L43 -13L26 36ZM-25 0C-50 -4 -50 34 -26 32L-26 25C-41 26 -41 6 -25 8ZM-17 -9C-17 -34 13 -34 13 -9H7C7 -26 -11 -26 -11 -9Z',
    parts: [['M-25 0C-50 -4 -50 34 -26 32L-26 25C-41 26 -41 6 -25 8ZM-17 -9C-17 -34 13 -34 13 -9H7C7 -26 -11 -26 -11 -9Z', BROWN], ['M19 22L36 -14L43 -13L26 36Z', DEEP], ['M31 -17L45 -30L49 -12Z', OCHRE], ['M-24 -10H20L24 46H-28Z', TEAL], ['M6 -10H20L24 46H8Z', DEEP], ['M-25.500 6H21L21.500 12H-26Z', CREAM]],
    hi: 'M-19 -4L-20 2M-21 18L-22.500 40',
  },
  bell: {
    tags: /\b(bell|music|sound|audio|event|theat|perform|concert|festival|public relation)/i,
    s: 'M-6 -46H6V-36H-6ZM0 -40C20 -40 24 -22 25 -2C26 16 34 22 40 32H-40C-34 22 -26 16 -25 -2C-24 -22 -20 -40 0 -40ZM-10 31H10C10 46 -10 46 -10 31Z',
    parts: [['M-6 -46H6V-36H-6Z', PLUM], ['M-10 31H10C10 46 -10 46 -10 31Z', PLUM], ['M0 -40C20 -40 24 -22 25 -2C26 16 34 22 40 32H-40C-34 22 -26 16 -25 -2C-24 -22 -20 -40 0 -40Z', OCHRE], ['M8 -38C21 -34 24 -20 25 -2C26 16 34 22 40 32H12C16 10 16 -20 8 -38Z', BROWN], ['M-35.500 25H35.500L40 32H-40Z', CREAM]],
    hi: 'M-19 0C-18 -14 -15 -25 -8 -31',
  },
  pencil: {
    tags: /\b(pencil|design|draw|illustrat|art|graphic|paint|sketch|print|typograph|brand)/i,
    s: 'M-11 -46H11V20L0 46L-11 20Z',
    parts: [['M-11 -36H11V20H-11Z', OCHRE], ['M3 -36H11V20H3Z', BROWN], ['M-11 -46H11V-38H-11Z', ROSE], ['M-11 -39H11V-32H-11Z', CREAM], ['M-11 20C-7 16 -4 16 -3.500 20C-2 16 2 16 3.500 20C4 16 7 16 11 20L0 46Z', CREAM], ['M-4.200 36H4.200L0 46Z', PLUM]],
    hi: 'M-7 -28V12',
  },
}
