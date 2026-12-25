// Where everything stands. Units are those of a band 420 high (or 333 on a phone, where everything reads larger).
import { clamp, smooth } from './paper'

export function layOut(walk, vw, narrow) {
  const gap = narrow ? 250 : 270
  const half = narrow ? 238 : 300
  const arch = Math.max(vw / 2, half + (narrow ? 92 : 128))
  const start = arch - half - (narrow ? 50 : 82)
  const last = walk.stages.length - 1
  const stages = []
  const stopX = []
  const parcelX = []
  const badgeX = []
  const lane = gap * 0.8
  let x0 = 0

  walk.stages.forEach((st, i) => {
    const own = walk.stops.map((s, n) => [s, n]).filter(([s]) => s.stage === i)
    const g = st.kind === 'yard' ? gap * 0.92 : walk.hasNarrow && (st.kind === 'street' || st.kind === 'lane') ? lane : gap
    let from = x0 + (st.kind === 'post' ? 420 : walk.hasNarrow && st.kind === 'street' ? 170 : 220)
    if (st.kind === 'home') from = arch + half + 150
    let n = 0
    let end = st.kind === 'home' ? arch + half : from
    for (const [s, k] of own) {
      if (s.kind === 'start') stopX[k] = start
      else end = stopX[k] = from + g * n++
    }
    // parcels hang between the signposts
    walk.parcels.forEach((p, k) => {
      if (p.stage !== i) return
      const m = walk.parcels.slice(0, k).filter((q) => q.stage === i).length
      const x = st.kind === 'home' ? from + g * (m + 0.5) : st.kind === 'post' ? x0 + 210 + m * 120 : from + g * (m + 0.5)
      parcelX[k] = x
      if (st.kind !== 'post') end = Math.max(end, x)
    })
    let x1 = end + (st.kind === 'school' ? 560 : g * 0.85)
    if (st.kind === 'street') x1 = Math.max(x1, x0 + (walk.hasNarrow ? 440 : 760))
    // badges lie where the path is free, evenly along the stage
    const lying = walk.badges.map((b, k) => [b, k]).filter(([b]) => b.stage === i)
    const free = []
    for (let x = st.kind === 'home' ? from + 62 : x0 + 90; free.length < lying.length || x < x1 - 50; x += 58) {
      if (Object.values(stopX).every((s) => Math.abs(s - x) > (st.kind === 'yard' ? 82 : 44))) free.push(x)
    }
    lying.forEach(([, k], n) => (badgeX[k] = free[Math.floor(((n + 0.5) * free.length) / lying.length)]))
    if (lying.length) x1 = Math.max(x1, badgeX[lying[lying.length - 1][1]] + 70)
    if (i === last) x1 = Math.max(vw, st.kind === 'post' ? end + Math.max(vw * 0.5, 260) : x1 + 90)
    stages.push({ x0, x1, first: own.find(([s]) => s.kind !== 'start')?.[1] ?? own[0]?.[1] })
    x0 = x1
  })

  const end = stages[last].x1
  const post = walk.stops.findIndex((s) => s.kind === 'post')
  const school = walk.stages.findIndex((s) => s.kind === 'school')
  const rise = (x) => {
    if (school < 0) return 0
    const s = stages[school]
    return 38 * smooth(s.x0 + 10, s.x0 + 260, x) * (1 - smooth(s.x1 - 260, s.x1 - 10, x))
  }
  return {
    vw,
    narrow,
    arch,
    half,
    start,
    stages,
    stopX,
    parcelX,
    badgeX,
    end,
    rise,
    goal: post >= 0 ? stopX[post] + 6 : end - 130,
    cam: (x) => clamp(x - vw * 0.4, 0, end - vw),
    stageAt: (x) => Math.max(0, stages.findLastIndex((s) => x >= s.x0)),
  }
}
