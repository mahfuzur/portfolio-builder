// The shape of a clinker boat, shared by the boatyard, the harbour and the slip.
export function hullPoint(u, t, L, B, D, inset = 1) {
  const half = B * (1 - Math.abs(u) ** 2.6) ** 0.75 * inset
  const top = D + 0.5 * D * u * u
  const bottom = 0.5 * D * u ** 4
  const a = (t * Math.PI) / 2
  return [(u * L) / 2, bottom + (top - bottom) * (1 - Math.cos(a)), half * Math.sin(a)]
}
export function planks(kit, L, B, D, colors, inset = 1) {
  const bands = 6
  const n = 12
  for (let b = 0; b < bands; b++)
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const u0 = -1 + (2 * i) / n
        const u1 = -1 + (2 * (i + 1)) / n
        const p = (u, t) => hullPoint(u, t * s, L, B, D, inset)
        const A = p(u0, b / bands)
        const C = p(u1, (b + 1) / bands)
        if (s > 0) kit.quad(A, p(u0, (b + 1) / bands), C, p(u1, b / bands), colors[b % colors.length])
        else kit.quad(A, p(u1, b / bands), C, p(u0, (b + 1) / bands), colors[b % colors.length])
      }
}
