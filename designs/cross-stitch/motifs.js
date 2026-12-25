// The pictures, as small bitmaps: one letter for one cross.
//   R red   I indigo   M moss   G gold   . bare linen
// A picture marked `half` is drawn to its middle column and mirrored. All of them are this design's own.

const half = (rows) => rows.map((r) => r + [...r.slice(0, -1)].reverse().join(''))
const art = (text) => text.trim().split('\n').map((r) => r.trim())

const DRAWN = {
  // kept for one use each
  house: half(art(`
    ............I
    ...........II
    ..........III
    .........IIII
    ........IIIII
    .......IIIIII
    ......IIIIIII
    .....IIIIIIII
    ....IIIIIIIII
    ...IIIIIIIIII
    ....R........
    ....R.GGG...R
    ....R.G.G..RR
    ....R.GGG..RR
    ....R.G.G....
    ....R.GGG..RR
    ....R.....RRR
    ....R.....RRR
    .M..R.M...RRR
    MMM.RMMM..RRR
    MMMMMMMMMMMMM`)),
  tree: half(art(`
    ..........M
    .........MM
    .......MMMM
    ......MMMRM
    .....MMMMMM
    ....MMRMMMM
    ...MMMMMMMR
    ..MMMMMMMMM
    ..MMRMMMRMM
    .MMMMMMMMMM
    .MMMMMRMMMM
    .MRMMMMMMRM
    ..MMMMMMMMM
    ..MMMMRMMMM
    ....MM..MMG
    .........GG
    .........GG
    .........GG
    .........GG
    ........GGG
    .M..M..GGGG
    MMMMMMMMMMM`)),
  scissors: half(art(`
    ....I......
    ....II.....
    ....III....
    .....III...
    .....III...
    ......III..
    ......III..
    .......III.
    .......III.
    ........III
    ........IIG
    ........III
    .......III.
    ......III..
    ...GGGGI...
    ..GG..GG...
    .GG....GG..
    .GG....GG..
    .GG....GG..
    ..GG..GG...
    ...GGGG....`)),
  bird: art(`
    ................IIII.....
    ...............IIIIII....
    ...............III.IIGG..
    ...............IIIIIIGGG.
    II..............IIIIII...
    IIII.........IIIIRRRI....
    .IIIII.....IIIIIRRRRR....
    ..IIIIII.IIIIIIRRRRRR....
    ...IIIIIIIIIIIIRRRRRR....
    .....IIIGIGIGIIRRRRRR....
    ......IIIGIGIIRRRRRR.....
    .......IIIIIIRRRRRR......
    .........IIRRRRRR........
    ...........G...G.........
    ...........G...G.........
    MM........GGG.GGG......MM
    .MMMMMMMMMMMMMMMMMMMMMMM.
    ....MM.....MM.....MM.....
    ...MRM....MRM....MRM.....
    ....M......M......M......`),
  basket: half(art(`
    .......GGGGG
    .....GGG....
    ....GG......
    ...GG.......
    ...G...R....
    ..GG..RRR..M
    ..G..RRGRR.M
    ..G.M.RRR.II
    ..GMMM.R.IIG
    ..G.MMM.M.II
    GGGGGGGGGGGG
    G.GG.GG.GG.G
    GG.GG.GG.GG.
    GGGGGGGGGGGG
    .GG.GG.GG.GG
    .G.GG.GG.GG.
    .GGGGGGGGGGG
    ..G.GG.GG.GG
    ..GG.GG.GG.G
    ..GGGGGGGGGG`)),

  // one for each job
  townhouse: half(art(`
    ............R
    ..........RRR
    ..........R.R
    ........RRR.R
    ........R...G
    ......RRR..GG
    ......R....GG
    ....RRR.....R
    ....R........
    ....RRRRRRRRR
    ....R........
    ....R.III..II
    ....R.I.I..I.
    ....R.III..II
    ....R.I.I..I.
    ....R.III..II
    ....R........
    ....RRRRRRRRR
    ....R.GGG....
    ....R.GGG..II
    ....R.GGG..II
    ....R......II
    MMMMMMMMMMMMM`)),
  windmill: half(art(`
    I..........
    III........
    .I.I.......
    ..I.I......
    ...I.I..GGG
    ....I.IGGGG
    .....I.GGGG
    ......I.GGG
    .......IGGG
    ......I.RRR
    .....I.IRRR
    ....I.I.RRR
    ...I.I.RRRR
    ..I.I..RR..
    .I.I...RR..
    III...RRRRR
    I.....RRRRR
    ......RRRRR
    .....RRRRII
    .....RRRRII
    .M...RRRRII
    MMMMMMMMMMM`)),
  barn: half(art(`
    ...........G
    ...........G
    .........RRR
    .......RRRRR
    .....RRRR...
    ...RRRR.....
    ..RRR....GGG
    .RRR.....G.G
    .RR......GGG
    .R..........
    .RRRRRRRRRRR
    .R..........
    .R..IIIIIIII
    .R..II.....I
    .R..I.I...II
    .R..I..I.I.I
    .R..I...I..I
    .R..I..I.I.I
    .R..I.I...II
    .R..II.....I
    .R..IIIIIIII
    MMMMMMMMMMMM`)),
  lighthouse: half(art(`
    ............I
    ...........II
    ..........III
    .........IIII
    ..........G.G
    GG.GG.GG..GGG
    ..........G.G
    .........IIII
    .........IIII
    ..........RRR
    ..........RRR
    ..........R..
    ..........R..
    .........RRRR
    .........RRRR
    .........R...
    .........R...
    ........RRRRR
    ........RRRRR
    ........R..II
    ....MM..R..II
    .MMMMMMMMMMMM
    II.II.II.II.I`)),
  clocktower: half(art(`
    ..........G
    .........II
    ........III
    .......IIII
    ......IIIII
    .....IIIIII
    ......R....
    ......R.GGG
    ......RGG.I
    ......RG..I
    ......RG..I
    ......RGG..
    ......R.GGG
    ......R....
    .....RRRRRR
    ......R....
    ......R...I
    ......R..II
    ......R..II
    ......R..II
    ......R....
    ....RRRRRRR
    MMMMMMMMMMM`)),
  shop: half(art(`
    ...GGGGGGGGGG
    ...G.........
    ...G.II.II.II
    ...G.........
    ...GGGGGGGGGG
    ..RRR...RRR..
    .RRRR...RRRR.
    .RRRR...RRRR.
    RRRR...RRRR..
    RRRR...RRRR..
    .RR.....RR...
    .I...........
    .I.IIIIII..II
    .I.I....I..I.
    .I.I.RR.I..I.
    .I.IRRRRI..I.
    .I.I.MM.I..I.
    .I.I.MM.I..II
    .I.IIIIII..II
    .I.........II
    .I.........II
    MMMMMMMMMMMMM`)),
  castle: half(art(`
    ....G........
    ....GRRR.....
    ....GRR......
    ....G........
    II.II.II.....
    II.II.II.....
    IIIIIIII.....
    .I....I......
    .I.GG.I......
    .I.GG.I......
    .I....IRR.RRR
    .I....IRR.RRR
    .IIIIIIRRRRRR
    .I....I......
    .I.GG.I...RRR
    .I.GG.I..RR..
    .I....I..R.I.
    .I....I..RI.I
    .IIIIII..R.I.
    .I....I..RI.I
    .I....I..R.I.
    MMMMMMMMMMMMM`)),
  greenhouse: half(art(`
    ............I
    ..........III
    ........III.I
    ......III...I
    ....III.I...I
    ..III...I...I
    ..I.....I...I
    ..IIIIIIIIIII
    ..I.....I...I
    ..I..R..I..GI
    ..I.RGR.I.GGI
    ..I..R..I..GI
    ..I.M...I...M
    ..I.MM..I.M.M
    ..I..M.MIMMMM
    ..I..MMMI..MM
    ..I..M..I...M
    ..IRRRRRIRRRR
    ..I.RRR.I.RRR
    ..IIIIIIIIIII
    MMMMMMMMMMMMM`)),

  // one for each project
  boat: art(`
    ............I............
    ............IRRR.........
    ............IRRRRR.......
    ............I............
    ..........G.I.G..........
    .........GG.I.GG.........
    ........GGG.I.GGG........
    .......GGGG.I.GGGG.......
    ......GGGGG.I.GGGGG......
    .....GGGGGG.I.GGGGGG.....
    ....GGGGGGG.I.GGGGGGG....
    ...GGGGGGGG.I.GGGGGGGG...
    ............I............
    .RRRRRRRRRRRRRRRRRRRRRRR.
    ..RRRR.RRRR.RRRR.RRRRRR..
    ...RRRRRRRRRRRRRRRRRRR...
    ....RRRRRRRRRRRRRRRRR....
    .........................
    .II...III...III...III..II
    I..III...III...III...III.
    .........................
    ...II...III...III...II...`),
  key: art(`
    .......GGGGG.......
    .....GGG...GGG.....
    ....GG..RRR..GG....
    ....G..RR.RR..G....
    ....G..R...R..G....
    ....G..RR.RR..G....
    ....GG..RRR..GG....
    .....GGG...GGG.....
    .......GGGGG.......
    .........G.........
    .......IIIII.......
    ........GGG........
    ........GGG........
    ........GGG........
    ........GGG........
    ........GGG........
    ........GGGGGG.....
    ........GGG..G.....
    ........GGGGGG.....
    ........GGG........
    ........GGGGGGG....
    ........GGG.G.G....
    ........GGGGGGG....`),
  lamp: half(art(`
    .......GGG
    ......GG..
    ......G...
    ......GG..
    .......GGG
    ........II
    ......IIII
    ....IIIIII
    ...IIIIIII
    ....I.....
    ....I....R
    ....I...RR
    ....I...RR
    ....I..RRG
    ....I..RGG
    ....I..RGG
    ....I...RG
    ....I....I
    ....IIIIII
    ...IIIIIII
    ..IIIIIIII`)),
  kettle: art(`
    .........GGGGGGG.........
    .......GGG.....GGG.......
    ......GG.........GG......
    ......G...........G......
    ......G....RRR....G......
    ......G.....R.....G......
    ......G..IIIIIII..G......
    ..II..GIIIIIIIIIIIG......
    .IIII.IIIIIIIIIIIII......
    ..III.IIII.III.IIII......
    ...IIIIII.R.I.R.IIII.....
    ...IIIIIIR.RIR.RIIII.....
    ....IIIIII.R.R.IIIII.....
    .....IIIIIIIRIIIIIII.....
    ......IIIIIIIIIIIIII.....
    ......IIIIIIIIIIIIII.....
    .......IIIIIIIIIIII......
    ........IIIIIIIIII.......
    .......RR.RRRRRR.RR......
    .....GGGGGGGGGGGGGGG.....`),
  umbrella: half(art(`
    ............I
    ............I
    .........RRRR
    .......RRRGRR
    .....RRRRGGRR
    ....RRRRRGGRR
    ...RRRRRGGGRR
    ..RRRRRRGGGRR
    ..RRRRRGGGGRR
    .RRRRRRGGGGRR
    .RRRRRRGGGGRR
    .R..RR..GG..I
    ............I
    ............I
    ............I
    ............I
    ............I
    ............I
    ............I
    ............I`)).concat(['............I...I........', '............II.II........', '.............III.........']),
  bell: half(art(`
    ........RRR
    .......RR..
    ........RRR
    .........GG
    .......GGGG
    ......GGGGG
    .....GGGGGG
    .....GG.GGG
    .....G.GGGG
    .....G.GGGG
    .....G.GGGG
    ....IIIIIII
    ....I.I.I.I
    ....IIIIIII
    ....GG.GGGG
    ...GGGGGGGG
    ..GGGGGGGGG
    .GGGGGGGGGG
    .........II
    .........II
    ..........I`)),
  fish: art(`
    .........IIII............
    .......IIIIIII...........
    ......RRRRRRRRRR........I
    ....RRRRRGRRRGRRRR.....II
    ...RRRRRG.GRG.GRRRR...III
    ..RR.RRR.G.R.G.RRRRR.IIII
    .RR...RIR.RRR.RRGRRRRIII.
    RRR.I.RIRRRGRRRG.GRRRII..
    RRR...RIRRG.GRG.GRRRRII..
    RRRR.RRIRR.G.R.GRRRRRIII.
    RRRRRRRIRRRRRRRRRRR..IIII
    ..RRRRIRRGRRRGRRRR....III
    ....RIRRG.GRG.GR.......II
    ......RRRRRRRR..........I
    ........III..............
    .........III.............
    .........................
    .II...III...III...III..II
    I..III...III...III...III.`),
  flowerpot: half(art(`
    ..........R
    .......RRRR
    ......RRRRR
    ......RR.GG
    ..R....RRGG
    .RRR....RRR
    RRGRR.....M
    .RRR......M
    ..RM......M
    ...MM.....M
    ....M..MM.M
    ....MMMMM.M
    .....MMM.MM
    ......MM.MM
    .......MMMM
    ....IIIIIII
    ....IIIIIII
    .....I.II.I
    .....IIIIII
    ......IIIII
    ......IIIII
    ......IIIII`)),

  // one for each course
  openbook: half(art(`
    ............R
    ............R
    ...IIIIII...R
    .III....III.R
    .I........III
    .I.GGGGGG...I
    .I..........I
    .I.GGGGGGGG.I
    .I..........I
    .I.GGGGGGGG.I
    .I..........I
    .I.GGGGG....I
    .I..........I
    .I.IIIIII...I
    .III....III.I
    .R........III
    .RRRRRRRRRR.I
    ..........RRR`)),
  shutbook: art(`
    ..RRRRRRRRRRRRRRRR.
    .RRRRRRRRRRRRRRRRR.
    RR.RRRRRRRRRRRRRRR.
    RR.RRRGGGGGGGGGRRR.
    RR.RRRG.......GRRR.
    RR.RRRG.III.I.GRRR.
    RR.RRRG.......GRRR.
    RR.RRRG.I.III.GRRR.
    RR.RRRG.......GRRR.
    RR.RRRGGGGGGGGGRRR.
    RR.RRRRRRRRRRRRRRR.
    RR.RRRRRRRGRRRRRRR.
    RR.RRRRRRGGGRRRRRR.
    RR.RRRRRRRGRRRRRRR.
    RR.RRRRRRRRRRRRRRR.
    RRRRRRRRRRRRRRRRRR.
    R................I.
    R.GGGGGGGGGGGGGGGI.
    RR...............I.
    .RRRRRRRRRRRRRRRRR.`),
  bookstack: art(`
    ..........M..............
    ........MMM.RR...........
    .......MM.M.RRR..........
    ..........MRRRRR.........
    ........RRRRRRRRR........
    ........RRRRRRRRR........
    .........RRRRRRR.........
    ..........RRRRR..........
    ...IIIIIIIIIIIIIIIIIII...
    ...I.GG.IIIIIIIII.GG.I...
    ...I.GG.IIIIIIIII.GG.I...
    ...IIIIIIIIIIIIIIIIIII...
    .RRRRRRRRRRRRRRRRRRRR....
    .R...................R...
    .R.GGGGGGGGGGGGGGGGG.R...
    .R...................R...
    .RRRRRRRRRRRRRRRRRRRR....
    ...MMMMMMMMMMMMMMMMMMMMM.
    ...MM.MMMMMMMMMMMMMM.MMM.
    ...MM.MMMMMMMMMMMMMM.MMM.
    ...MMMMMMMMMMMMMMMMMMMMM.`),

  // what grows in the spaces, and the mark for initials the alphabet has no letters for
  sprig: half(art(`
    .....R
    ....RR
    ...RRG
    ....RR
    .....R
    .....M
    .I...M
    IGI..M
    .I...M
    .MM..M
    ..MM.M
    ...MMM
    .....M
    ..M..M
    ..MM.M
    ...MMM
    .....M
    MMMMMM`)),
  daisy: half(art(`
    ....GG
    ...GGR
    ...GRR
    ...GGR
    ....GG
    .....M
    .MM..M
    ..MM.M
    ...MMM
    .....M
    MMMMMM`)),
  heart: half(art(`
    ...RRR...
    ..RRRRR..
    .RRRRRRR.
    .RRRRRRRR
    .RRRRRRRR
    ..RRRRRRR
    ...RRRRRR
    ....RRRRR
    .....RRRR
    ......RRR
    .......RR
    ........R`)),
}

// a list of [x, y, thread], and the size of the picture
const load = (rows) => {
  const px = []
  rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && px.push([x, y, c])))
  return { w: Math.max(...rows.map((r) => r.length)), h: rows.length, px }
}

export const MOTIFS = Object.fromEntries(Object.entries(DRAWN).map(([k, rows]) => [k, load(rows)]))

export const SETS = {
  building: ['townhouse', 'windmill', 'barn', 'lighthouse', 'clocktower', 'shop', 'castle', 'greenhouse'],
  object: ['boat', 'key', 'lamp', 'kettle', 'umbrella', 'bell', 'fish', 'flowerpot'],
  book: ['openbook', 'shutbook', 'bookstack'],
}

// When a section has more items than pictures, the later ones are worked with the threads changed round.
const DYES = [{}, { R: 'I', I: 'R' }, { R: 'M', I: 'G', G: 'I' }]
export const dye = (motif, n) => (n % DYES.length ? { ...motif, px: motif.px.map(([x, y, c]) => [x, y, DYES[n % DYES.length][c] || c]) } : motif)

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 13
  return (Math.imul(h, 0x5bd1e995) ^ (h >>> 15)) >>> 0
}

// Each title asks for a picture by its hash. If that one is taken in this section, the next free one is given.
export function assign(titles, set) {
  const names = SETS[set]
  const used = new Map()
  return titles.map((t) => {
    const least = Math.min(...names.map((n) => used.get(n) || 0))
    let i = hash(t) % names.length
    while ((used.get(names[i]) || 0) > least) i = (i + 1) % names.length
    const times = used.get(names[i]) || 0
    used.set(names[i], times + 1)
    return dye(MOTIFS[names[i]], times)
  })
}
