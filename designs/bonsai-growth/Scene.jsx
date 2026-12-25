// The drawing: wall shadow, tree, pot, stand, bench. All of it is decoration for a screen reader.
import { useMemo } from 'react'
import { mix, still, stipple, tuft } from './tree'
import s from './bonsai.module.css'

// Tools a grower keeps by the pot, lying flat, about 70 units long. Which one stands for which skill group is only the order.
const TOOLS = [
  // long-handled shears
  (c) => (
    <>
      <path d="M2 0C-8-3-14-11-25-11c-7 0-11 4-11 7 0 5 7 6 14 4C-13-2-7 0 2 1z" fill="none" stroke={c.iron} strokeWidth="3.2" />
      <path d="M2 0C-8 3-14 11-25 11c-7 0-11-4-11-7" fill="none" stroke={c.iron} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M0-2.6 36-5.4 6 2.6z" fill={c.steel} />
      <path d="M0 2.6 36 5.2 6-2.4z" fill={c.steelDark} />
      <circle r="2.4" cx="2" fill={c.iron} />
    </>
  ),
  // a coil of training wire
  (c) => (
    <>
      <ellipse rx="25" ry="11" fill="none" stroke={c.copperDark} strokeWidth="8" />
      <ellipse rx="26" ry="11.6" fill="none" stroke={c.copper} strokeWidth="1.8" />
      <ellipse rx="24" ry="10.2" fill="none" stroke={c.copperLight} strokeWidth="1.2" />
      <ellipse rx="22.4" ry="8.8" fill="none" stroke={c.copper} strokeWidth="1.6" />
      <path d="M22 6C32 10 34 2 40 5" fill="none" stroke={c.copper} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // a soil brush
  (c) => (
    <>
      <path d="M-37-2.6C-20-4-8-3.6 4-4.4V4.4C-8 3.6-20 4-37 2.6c-2-1.4-2-3.8 0-5.2z" fill={c.wood} />
      <path d="M4-6h7V6H4z" fill={c.copperDark} />
      <path d="M11-6 36-10C38-3 38 3 36 10L11 6z" fill={c.straw} />
      <path d="M12-3 36-6M12-1 37-2M12 1 37 2M12 3 36 6" stroke={c.wood} strokeWidth=".9" />
    </>
  ),
  // a branch cutter
  (c) => (
    <>
      <path d="M10-2C-6-3-18-13-37-10M10 2C-6 3-18 13-37 10" fill="none" stroke={c.iron} strokeWidth="4" strokeLinecap="round" />
      <path d="M8-5C18-12 32-9 36-1 28-5 20-3 14 0z" fill={c.steel} />
      <path d="M8 5C18 12 32 9 36 1 28 5 20 3 14 0z" fill={c.steelDark} />
      <circle cx="9" r="3.2" fill={c.iron} />
    </>
  ),
  // a small rake
  (c) => (
    <>
      <path d="M-37-2.4H8V2.4H-37c-2.6-1-2.6-3.8 0-4.8z" fill={c.wood} />
      <path d="M8-1.6h10v3.2H8z" fill={c.steelDark} />
      <path d="M18-10V10M18-9.4C28-10 32-10 36-7M18 0h19M18 9.4C28 10 32 10 36 7M18-4.6C28-5 32-5 37-3.4M18 4.6C28 5 32 5 37 3.4" fill="none" stroke={c.steelDark} strokeWidth="1.9" strokeLinecap="round" />
    </>
  ),
  // a soil scoop
  (c) => (
    <>
      <path d="M-37-3H-4v6H-37c-2.6-1.4-2.6-4.6 0-6z" fill={c.wood} />
      <path d="M-4-3C4-11 26-11 37-8V8C26 11 4 11-4 3z" fill={c.steel} />
      <path d="M2-1C8-6 24-7 34-5V2C24 3 8 3 2-1z" fill={c.steelDark} />
    </>
  ),
]

const inks = (c) => ({
  iron: mix(c.ink, c.glaze, 0.35),
  steel: mix(c.glaze, '#ffffff', 0.45),
  steelDark: mix(c.glaze, c.ink, 0.15),
  copper: '#b4693c',
  copperDark: '#86492a',
  copperLight: '#dc9c6c',
  wood: mix(c.bark, '#d9a970', 0.5),
  straw: mix(c.wall, '#c79a55', 0.62),
})

export const ToolIcon = ({ i, colors, className }) => (
  <svg viewBox="-40 -15 82 30" className={className} aria-hidden="true">
    {TOOLS[i % TOOLS.length](inks(colors))}
  </svg>
)

export const toolX = (i, n, mirror) => (n > 1 ? (i - (n - 1) / 2) * Math.min(150, 430 / (n - 1)) : 0) * mirror - 14 * mirror

export function box(tree) {
  const half = Math.max(tree.left, tree.right, 210) + 24
  return { x: -half, y: tree.top - 8, w: half * 2, h: 196 - tree.top }
}

function Pad({ id, pad, a, tones }) {
  return pad.lumps.map((_, j) => (
    <g key={j}>
      <g data-k={`${id}-${j}-g`} fill={a[`${id}-${j}-g`].fill}>
        <path id={`bg-${id}-${j}`} data-k={`${id}-${j}-b`} d={a[`${id}-${j}-b`].d} />
      </g>
      <path data-k={`${id}-${j}-0`} d={a[`${id}-${j}-0`].d} fill={mix(tones.dark, tones.foliage, 0.45)} />
      <path data-k={`${id}-${j}-1`} d={a[`${id}-${j}-1`].d} fill={tones.foliage} />
      <path data-k={`${id}-${j}-2`} d={a[`${id}-${j}-2`].d} fill={tones.lit} />
    </g>
  ))
}

const PETALS = [0, 72, 144, 216, 288]
const Buds = ({ id, pad, a, notes, onBud, isOpen }) =>
  pad.budAt.map((_, j) => (
    <g key={j} data-k={`${id}-bud${j}`} transform={a[`${id}-bud${j}`].transform} className={s.bud} data-open={isOpen(notes[j]) || undefined} onClick={() => onBud(notes[j])}>
      <title>{notes[j].name}</title>
      <circle r="13" fill="transparent" />
      <g className={s.shut}>
        <path d="M-1.5 6C-1 9-1 10 0 13" stroke="#6d7f45" strokeWidth="1.8" fill="none" />
        <path d="M0 7C-7 5-7-5 0-10 7-5 7 5 0 7z" fill="#c9745f" />
        <path d="M0 7C-3 3-3-5 0-10 3-5 4 3 0 7z" fill="#e6a18c" />
        <path d="M-5 5C-2 9 2 9 5 5 2 6-2 6-5 5z" fill="#6d7f45" />
      </g>
      <g className={s.bloom}>
        {PETALS.map((r) => (
          <path key={r} d="M0 0C-8-4-7-14 0-15 7-14 8-4 0 0z" transform={`rotate(${r})`} fill="#f6ddd2" stroke="#d58d78" strokeWidth=".9" />
        ))}
        <circle r="3.4" fill="#c9745f" />
        <circle r="1.6" fill="#f3cf8c" />
      </g>
    </g>
  ))

function Limb({ limb, id, a, tones, station, onGo, onRest }) {
  return (
    <g className={s.limb} onClick={() => onGo(station)} onPointerEnter={(e) => e.pointerType === 'mouse' && onRest(station)} onPointerLeave={() => onRest(null)}>
      {limb.pads.map((_, k) => (
        <path key={k} data-k={`${id}-p${k}-twigs`} d={a[`${id}-p${k}-twigs`].d} fill="none" stroke={tones.bark} strokeWidth="2.6" strokeLinecap="round" />
      ))}
      <g data-k={`${id}-g`} fill={a[`${id}-g`].fill}>
        <path id={`bg-${id}`} data-k={id} d={a[id].d} />
      </g>
      <path data-k={`${id}-shade`} d={a[`${id}-shade`].d} fill={tones.ink} opacity=".26" />
      <path data-k={`${id}-marks`} d={a[`${id}-marks`].d} fill="none" stroke={tones.ink} strokeWidth="1.1" strokeLinecap="round" opacity=".45" />
      <path data-k={`${id}-wire`} d="" fill="none" stroke="#8a4a29" strokeWidth="3" strokeLinecap="round" />
      <path data-k={`${id}-glint`} d="" fill="none" stroke="#d68c5a" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  )
}

export default function Scene({ m, onGo, onRest, onBud, isOpen }) {
  const { tree, tones, colors, mirror } = m
  const a = useMemo(() => still(tree, tones), [tree, tones])
  const soil = useMemo(() => [stipple(m.name, -16 * mirror, 136), tuft(m.name)], [m.name, mirror])
  const b = box(tree)
  const c = inks(colors)
  const pot = -16 * mirror
  const limbs = [...(tree.low ? [['low', tree.low]] : []), ...tree.limbs.map((l, i) => [`limb${i}`, l])]
  const find = (id, k) => m.stations.find((x) => (id === 'low' ? x.limb === 'low' : `limb${x.limb}` === id) && x.pad === k)
  const wash = mix(colors.wall, colors.bark, 0.115)
  const bench = mix(colors.wall, '#a9804f', 0.44)
  const stand = mix(colors.bark, colors.ink, 0.5)
  const glazeDark = mix(colors.glaze, colors.ink, 0.38)
  const glazeLight = mix(colors.glaze, '#ffffff', 0.22)

  return (
    <svg className={s.drawing} viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bg-pot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(colors.glaze, '#ffffff', 0.07)} />
          <stop offset=".55" stopColor={colors.glaze} />
          <stop offset="1" stopColor={glazeDark} />
        </linearGradient>
        <radialGradient id="bg-shine">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bg-cast">
          <stop offset="0" stopColor={colors.ink} stopOpacity=".42" />
          <stop offset=".6" stopColor={colors.ink} stopOpacity=".2" />
          <stop offset="1" stopColor={colors.ink} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bg-below" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.bark} stopOpacity=".34" />
          <stop offset="1" stopColor={colors.bark} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* the tree's shadow on the plaster: one flat wash */}
      <g fill={wash} transform="translate(46 30)">
        <use href="#bg-trunk" />
        {limbs.map(([id, l]) => (
          <g key={id}>
            <use href={`#bg-${id}`} />
            {l.pads.map((p, k) => p.lumps.map((_, j) => <use key={`${k}-${j}`} href={`#bg-${id}-p${k}-${j}`} />))}
          </g>
        ))}
        {tree.crown.lumps.map((_, j) => (
          <use key={j} href={`#bg-crown-${j}`} />
        ))}
      </g>

      {/* the bench */}
      <path d="M-3000 92H3000V152H-3000z" fill={bench} />
      <path d="M-3000 98C-1800 96-900 101 0 99S1800 96 3000 100M-3000 112C-1400 115-500 109 300 113S2000 109 3000 112M-3000 129C-1700 125-700 132 200 128S2100 132 3000 127M-3000 143C-1500 146-600 140 100 144S1700 140 3000 145" fill="none" stroke={mix(bench, colors.bark, 0.26)} strokeWidth="1.1" />
      <path d="M-3000 152H3000V170H-3000z" fill={mix(bench, colors.bark, 0.42)} />
      <path d="M-3000 152.8H3000" stroke={mix(bench, '#ffffff', 0.35)} strokeWidth="1.4" />
      <path d="M-3000 170H3000V206H-3000z" fill="url(#bg-below)" />

      {/* the stand */}
      <ellipse cx={pot + 8} cy="110" rx="196" ry="12" fill="url(#bg-cast)" />
      <path d={`M${pot - 158} 82h316l-6 13c-60-5-244-5-304 0z`} fill={mix(stand, colors.ink, 0.25)} />
      <path d={`M${pot - 160} 80h20l-5 31h-17zM${pot + 160} 80h-20l5 31h17z`} fill={stand} />
      <path d={`M${pot - 172} 71h344c3 0 3 11 0 11h-344c-3 0-3-11 0-11z`} fill={mix(stand, colors.bark, 0.45)} />
      <path d={`M${pot - 170} 73.4h340`} stroke={mix(colors.bark, colors.wall, 0.35)} strokeWidth="1.2" opacity=".7" />
      <ellipse cx={pot} cy="72" rx="132" ry="4" fill={colors.ink} opacity=".35" />

      {/* soil and roots, then the pot in front of them */}
      <path d={`M${pot - 140} 10C${pot - 120}-3 ${pot - 60}-9 ${pot}-9S${pot + 120}-3 ${pot + 140} 10z`} fill={mix(colors.bark, colors.ink, 0.68)} />
      <path d={soil[0][2]} fill={mix(colors.bark, colors.ink, 0.35)} />
      <path d={soil[0][1]} fill={mix(colors.foliage, colors.moss, 0.25)} />
      <path d={soil[0][0]} fill={colors.moss} />
      <g fill={mix(tones.bark, colors.wall, 0.13)} stroke={mix(colors.bark, colors.ink, 0.75)} strokeWidth="1.1">
        <path data-k="roots" d={a.roots.d} />
      </g>

      {limbs
        .filter(([, l]) => l.side * mirror < 0)
        .concat(limbs.filter(([, l]) => l.side * mirror > 0))
        .map(([id, l]) => (
          <Limb key={id} limb={l} id={id} a={a} tones={tones} station={find(id, 0)?.id} onGo={onGo} onRest={onRest} />
        ))}

      <g fill={tones.bark}>
        <path id="bg-trunk" data-k="trunk" d={a.trunk.d} />
      </g>
      <path data-k="trunkShade" d={a.trunkShade.d} fill={colors.ink} opacity=".3" />
      <path data-k="trunkDark" d={a.trunkDark.d} fill="none" stroke={colors.ink} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
      <path data-k="trunkLight" d={a.trunkLight.d} fill="none" stroke={mix(colors.bark, colors.wall, 0.42)} strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      <path data-k="tip" d={a.tip.d} fill={mix(colors.moss, colors.foliage, 0.22)} />

      {limbs.map(([id, l]) => (
        <g key={id}>
          {l.pads.map((p, k) => {
            const st = find(id, k)
            return (
              <g key={k}>
                <g className={s.limb} onClick={() => onGo(st.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && onRest(st.id)} onPointerLeave={() => onRest(null)}>
                  <Pad id={`${id}-p${k}`} pad={p} a={a} tones={tones} />
                </g>
                {st.job && <Buds id={`${id}-p${k}`} pad={p} a={a} notes={st.job.projects} onBud={onBud} isOpen={isOpen} />}
              </g>
            )
          })}
        </g>
      ))}

      <path data-k="shoot" d={a.shoot.d} fill={mix(colors.moss, colors.foliage, 0.3)} />
      <path data-k="shootLeaves" d={a.shootLeaves.d} fill={mix(colors.moss, '#f4f7d8', 0.42)} stroke={mix(colors.moss, colors.foliage, 0.4)} strokeWidth="1" />
      <path data-k="crown-twigs" d={a['crown-twigs'].d} fill="none" stroke={tones.bark} strokeWidth="2.6" strokeLinecap="round" />
      <Pad id="crown" pad={tree.crown} a={a} tones={tones} />
      <Buds id="crown" pad={tree.crown} a={a} notes={m.stations.find((x) => x.kind === 'projects')?.list || []} onBud={onBud} isOpen={isOpen} />

      <path d={`M${pot - 96} 6C${pot - 82}-1 ${pot - 58}-3 ${pot - 34} 6zM${pot + 58} 6C${pot + 70}-3 ${pot + 104}-2 ${pot + 122} 6z`} fill={mix(colors.moss, colors.foliage, 0.45)} opacity=".9" />
      <g>
        <path d={`M${pot - 118} 62h30l-4 10h-24zM${pot + 118} 62h-30l4 10h24z`} fill={glazeDark} />
        <path d={`M${pot - 144} 12h288c0 22-8 41-20 53-60 4-188 4-248 0-12-12-20-31-20-53z`} fill="url(#bg-pot)" />
        <path d={`M${pot - 150} 3h300c3 1 3 11 0 12h-300c-3-1-3-11 0-12z`} fill={glazeLight} />
        <path d={`M${pot - 148} 15h296`} stroke={glazeDark} strokeWidth="1.6" opacity=".7" />
        <path d={`M${pot - 134} 38C${pot - 60} 41 ${pot + 60} 36 ${pot + 134} 39M${pot - 126} 53C${pot - 40} 50 ${pot + 50} 55 ${pot + 126} 52`} fill="none" stroke={glazeDark} strokeWidth="1" opacity=".35" />
        <ellipse cx={pot - 74} cy="29" rx="52" ry="9" fill="url(#bg-shine)" />
      </g>

      {m.pot && (
        <g transform={`translate(${244 * mirror} 0)`}>
          <ellipse cx="4" cy="116" rx="40" ry="6" fill="url(#bg-cast)" />
          <g transform="translate(0 90)">
            <path d={soil[1][0]} fill={mix(colors.foliage, colors.ink, 0.12)} />
            <path d={soil[1][1]} fill={mix(colors.foliage, colors.moss, 0.6)} />
          </g>
          <path d="M-22 88h44c0 15-5 24-9 28h-26c-4-4-9-13-9-28z" fill={mix(colors.bark, '#b9785a', 0.55)} />
          <path d="M-24 86h48v5h-48z" fill={mix(colors.bark, '#c98d6e', 0.7)} />
        </g>
      )}

      {m.tools.map((_, i) => (
        <g key={i} transform={`translate(${toolX(i, m.tools.length, mirror)} 133)`}>
          <ellipse cx="2" cy="8" rx="42" ry="6" fill="url(#bg-cast)" opacity=".7" />
          <g transform={`rotate(${[-4, 0, 5, -3, 4, -5][i]}) scale(1 .86)`}>{TOOLS[i](c)}</g>
        </g>
      ))}
    </svg>
  )
}
