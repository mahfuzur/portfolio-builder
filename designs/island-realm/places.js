// Where things can stand on the island. The island never changes shape: plan.js
// chooses which of these sites are used, and in that case what stands on them.
// x points east, z points south, y is up. Angles are in degrees.
//   at          which bend of the footpath the walker waits at (see PATH)
//   target      what the camera looks at
//   az, el      where the camera stands around the target (0 = south, 90 = east)
//   r           radius that has to fit in the free part of the screen
//   side        which part of a wide screen the card covers
//   tall        overrides for portrait screens, where the card sits underneath;
//               across: a wider radius for the width on a tablet, to keep the walker in view
//   time        light and weather, as a position in env.js
//   lamp        where the place's own light sits after dark

// The footpath, from the landing in the south to the gate in the west.
export const PATH = [
  [-7.6, 18.2], // 0 the landing
  [-3, 18.1], // 1 cottage
  [0, 14.8],
  [2.2, 13.6], // 3 desk under the tree
  [5.4, 13.4],
  [8.4, 12.9], // 5 first plot
  [12.6, 12],
  [15.8, 9.6], // 7 second plot
  [16.6, 6],
  [15.4, 2.4], // 9 third plot
  [16.4, 0.2],
  [17, -1.8], // 11 fourth plot, on the quay
  [15.4, -6],
  [12, -7.8], // 13 fifth plot
  [7.6, -7],
  [3.4, -5], // 15 clearing
  [-1.6, -6.6],
  [-6.4, -9.4],
  [-13.2, -9.8],
  [-18.2, -10.4], // 19 lighthouse
  [-15.6, -6],
  [-12.2, -1.4], // 21 workshop
  [-8.4, 2.6], // 22 lookout
  [-12.2, 6],
  [-14.6, 9], // 24 gate
]

export const SITES = {
  top: { at: 0, target: [1.4, 1.2, -1], az: 18, el: 25, r: 27.5, side: 'left', time: 0, lamp: [-4, 3, 17.5], tall: { r: 26, shift: -0.22 } },
  cottage: { at: 1, target: [-3.8, 3, 14.6], az: 26, el: 14, r: 5.2, side: 'left', time: 1, lamp: [-4, 3, 17.5], tall: { r: 4.4 } },
  desk: { at: 3, target: [3.2, 3, 11], az: 6, el: 12, r: 3.7, side: 'right', time: 1.4, lamp: [3, 3, 12.6] },
  lighthouse: { at: 19, target: [-21, 7.2, -13], az: 12, el: 6, r: 8.4, side: 'right', time: 5.2, lamp: [-18.6, 4, -11], tall: { r: 8.4, az: 27 } },
  clearing: { at: 15, target: [2.7, 3.1, -7.8], az: -36, el: 17, r: 3.3, side: 'left', time: 4.2, lamp: [3, 3.6, -6], tall: { r: 3.3, az: -8, el: 26 } },
  workshop: { at: 21, target: [-7.4, 3, -4.4], az: -26, el: 19, r: 4.8, side: 'left', time: 6.2, lamp: [-7.6, 3.9, -3.4], tall: { r: 4, across: 4.7 } },
  lookout: { at: 22, target: [0.6, 2.9, 1.6], az: -34, el: 25, r: 7.6, side: 'left', time: 6.6, lamp: [2.6, 4.4, 1.4], tall: { r: 6.6, across: 8.1 } },
  gate: { at: 24, target: [-17.4, 3.3, 9], az: 84, el: 8, r: 5, side: 'right', time: 7, lamp: [-15.8, 3, 9], tall: { r: 3.1, az: 100 } },
}

// Five plots along the east shore. `stand` is where a building goes: x, y, z, turn.
export const PLOTS = [
  { at: 5, stand: [9.6, 1.5, 9.7, 0.12], target: [9.4, 3, 10.3], az: 20, el: 13, r: 3.9, side: 'right', time: 1.8, lamp: [9.2, 3.4, 12] },
  { at: 7, stand: [14.4, 1.5, 6.4, 0.75], target: [14.5, 3, 6.9], az: 46, el: 14, r: 3.9, side: 'right', time: 2.2, lamp: [15.6, 3.4, 7.8] },
  { at: 9, stand: [11.6, 1.7, 1.2, 1.6], target: [12.2, 3.2, 1.1], az: 100, el: 13, r: 3.9, side: 'right', time: 2.6, lamp: [14, 3.4, 1.5], tall: { r: 3.3, az: 84 } },
  { at: 11, stand: [18.4, 1.2, -7.6, 1.42], target: [20.6, 2.8, -5.2], az: 58, el: 15, r: 6, side: 'right', time: 3, lamp: [20.6, 3.6, -6.4] },
  { at: 13, stand: [11.6, 1.9, -11.2, 0.15], target: [11.7, 3.3, -10.6], az: 24, el: 15, r: 4, side: 'right', time: 3.5, lamp: [12, 3.6, -8.8] },
]
// Which plots a number of chapters takes: from the first towards the quay, spread out.
export const SPREAD = [[], [0], [0, 3], [0, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3, 4]]

// The market square, and up to eight stalls on it: newest project first.
export const MARKET = [3.9, 1.8, 0.8]
export function stallSpots(n) {
  const rows = n > 4 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n]
  return rows.flatMap((k, row) => Array.from({ length: k }, (_, i) => [(i - (k - 1) / 2) * 2.15 + (row ? 0.7 : 0), rows.length > 1 ? (row ? -1.7 : 1.6) : 0.4]))
}

// The cloth of each stall and the paint on each group of tools. The cards use the
// same colours as a key to what stands on the island.
export const CLOTH = ['#b9573d', '#2f7f83', '#dd9f3d', '#6c9147', '#3b5f8a', '#a5678f', '#c9803c', '#4f8f8a']
export const TOOLS = ['#2b2f33', '#b9573d', '#2f7f83', '#dd9f3d', '#6c9147', '#3b5f8a']

// What can be pointed at: two opposite corners of a box.
export const BOXES = {
  cottage: [-7.2, 1, 12.4, -0.8, 6, 17.4],
  desk: [0.4, 1, 9.2, 5.8, 6.4, 12.6],
  clearing: [0.4, 1.4, -9.6, 5, 4.6, -6.2],
  lighthouse: [-24, 2, -16, -17.4, 14, -10],
  workshop: [-11.2, 1, -8, -3.8, 5.8, -1.4],
  lookout: [-7.2, 1.4, 1.8, -4.2, 9, 4.8],
  harbour: [19.4, 0, -5.6, 27, 6.6, 1.4],
  gate: [-19, 1, 6, -16, 6.6, 12],
}
export const plotBox = ([x, y, z]) => [x - 2.4, y - 0.4, z - 2.2, x + 2.4, y + 4.2, z + 2.2]
export const stallBox = ([x, z]) => [MARKET[0] + x - 0.95, MARKET[1], MARKET[2] + z - 0.8, MARKET[0] + x + 0.95, MARKET[1] + 2.6, MARKET[2] + z + 0.9]

export const FOV = 32

// Camera framing: how far to stand so `r` fits the part of the screen the card
// leaves free, and how far to slide the picture into that part. On an upright tablet
// `room` is the share of the height left above this place's card, which varies.
export function framing(place, aspect, room) {
  const wide = aspect > 1
  const v = Math.tan((FOV * Math.PI) / 360)
  const tablet = !wide && room > 0
  const free = wide ? [0.56, 0.92] : tablet ? [0.94, room * 0.9] : [0.98, 0.45]
  const tall = (!wide && place.tall) || {}
  const r = tall.r || place.r
  const across = (tablet && tall.across) || r
  const dist = Math.max(r / (v * free[1]), across / (v * aspect * free[0]))
  const shift = wide ? [place.side === 'left' ? 0.2 : -0.2, 0] : [0, tablet ? (room - 1) / 2 : tall.shift ?? -0.25]
  return { dist, shift, az: tall.az ?? place.az, el: tall.el ?? place.el }
}
