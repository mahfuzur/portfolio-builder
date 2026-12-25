// The fixed kinds of object: certificate, rack of vials, luggage tags, pressed fern, spare drawer.
import { B, C, Hid, INK, L, P, S, T, at, box, el, range, wob } from './pen'

const RIBBONS = [C.red, C.blue, C.moss, C.plum, C.rust]
const DRAUGHTS = ['#b5583c', '#6e93a6', '#d3a144', '#7f9560', '#94677f', '#c98a72', '#56707f', '#a5803f']

export function Scroll({ seed = 0 }) {
  const ribbon = RIBBONS[seed % RIBBONS.length]
  return (
    <>
      <P d="M96 432l14 -76q22 26 44 0l14 76Z" f={C.bark} /><P d="M272 432l14 -112q22 26 44 0l14 112Z" f={C.bark} />
      <P d={box(120, 404, 200, 18, 4)} f={C.wood} />
      <g transform="rotate(-9 220 300)">
        <Hid d={-14}><P d="M20 262q-30 38 0 78h30v-78Z" f={C.stone} /></Hid>
        <P d="M40 236H400Q424 290 400 344H40Q16 290 40 236Z" f={C.cream} shade="under" w={5} />
        <T d={5}>
          <P d={el(402, 290, 25, 54)} f={C.paper} shade="under" />
          <L d="M402 250q18 8 16 40q-4 34 -18 34q-14 -4 -14 -34q2 -24 14 -26q10 4 9 26q-2 18 -9 18q-6 -4 -6 -16" w={2.8} />
        </T>
        <L d="M44 258H384M38 322H384" w={1.8} o={0.35} />
        <S d="M52 248H190M256 248H370" w={7} o={0.6} />
        <T d={10}>
          <P d="M200 234h40q9 56 0 112h-40q9 -56 0 -112Z" f={ribbon} shade="under" />
          <P d="M214 300L176 408l26 -10l16 22L228 306ZM226 300L262 408l-24 -8l-18 20L214 306Z" f={ribbon} shade="under" w={4} />
          <P d="M220 288C190 236 138 250 146 284S200 306 220 288ZM220 288C250 236 302 250 294 284S240 306 220 288Z" f={ribbon} shade="under" w={4} />
          <P d={el(220, 290, 17, 15)} f={ribbon} shade="ball" w={4} />
          <L d="M206 284q-18 -16 -38 -10M234 284q18 -16 38 -10" w={2} o={0.6} />
        </T>
      </g>
    </>
  )
}

const wide = (t) => [...t].reduce((n, c) => n + (c.codePointAt(0) > 0x2e80 ? 1 : 0.5), 0)

export function Rack({ vials, hues }) {
  const n = vials.length
  const pitch = Math.min(400 / n, 84)
  const w = Math.min(pitch - 9, 62)
  const x0 = 220 - (pitch * n) / 2
  const side = Math.max(pitch * n + 24, 190)
  return (
    <>
      <P d={box(220 - side / 2, 214, side, 22, 5)} f={C.bark} shade="under" />
      {vials.map((v, i) => {
        const x = x0 + pitch * i + (pitch - w) / 2
        const top = 62 + (hues[i] % 5) * 7
        const f = DRAUGHTS[hues[i] % DRAUGHTS.length]
        const fill = 122 + (hues[i] % 5) * 8
        const glass = `M${x + w * 0.2} ${top + 26}V${top + 46}Q${x} ${top + 52} ${x} ${top + 74}V398Q${x} 412 ${x + 14} 412H${x + w - 14}Q${x + w} 412 ${x + w} 398V${top + 74}Q${x + w} ${top + 52} ${x + w * 0.8} ${top + 46}V${top + 26}Z`
        const word = [...v].length > 40 ? `${[...v].slice(0, 38).join('').trim()}…` : v
        const size = Math.min(29, 184 / wide(word), w * 0.6)
        return (
          <T key={i} d={i % 2 ? 5 : -4}>
            <path d={glass} fill={C.glass} stroke={C.glass} strokeWidth="6" opacity="0.6" />
            <path d={`M${x + 4} ${fill}H${x + w - 4}V396Q${x + w - 4} 408 ${x + w - 16} 408H${x + 16}Q${x + 4} 408 ${x + 4} 396Z`} fill={f} />
            <L d={`M${x + 4} ${fill}H${x + w - 4}`} w={2.6} />
            {hues[i] % 3 === 0 && range(9).map((k) => <circle key={k} cx={x + 10 + ((k * 19) % (w - 20))} cy={fill + 8 + ((k * 7) % 22)} r="3.4" fill={C.white} opacity="0.75" stroke={INK} strokeWidth="1" />)}
            <path d={glass} fill="url(#cc-glass)" />
            <L d={glass} w={3.8} />
            <P d={`M${x + w * 0.24} ${top}h${w * 0.52}l${-w * 0.05} 32h${-w * 0.42}Z`} f={C.wood} w={3.4} />
            <path d={`M${x + 3} 196h${w - 6}v198h${-(w - 6)}Z`} fill={C.cream} stroke={INK} strokeWidth="2" />
            <text transform={`translate(${x + w / 2} 386) rotate(-90)`} dominantBaseline="central" fontSize={size} fill={INK}>{word}</text>
            <S d={`M${x + 8} ${top + 78}V150`} w={5} o={0.7} />
          </T>
        )
      })}
      <P d={box(220 - side / 2, 404, side, 28, 5)} f={C.wood} shade="under" />
      <L d={`M${220 - side / 2 + 12} 418h${side - 24}`} w={1.8} o={0.45} />
    </>
  )
}

// Mounted on its sheet, the sheet standing behind the calling card
export function Fern() {
  const n = 15
  const stem = (t) => [150 + Math.sin(t * 2.6) * 26 - t * 6, 418 - t * 372]
  return (
    <svg viewBox="0 0 330 450" aria-hidden="true" focusable="false">
      <P d={box(12, 8, 300, 436, 3)} f={C.paper} shade="under" w={4} />
      <L d={box(24, 20, 276, 412)} w={1.4} o={0.4} />
      {range(n).map((i) => {
        const t = 0.1 + (i / n) * 0.86
        const [x, y] = stem(t)
        const len = 118 * Math.sin(Math.PI * Math.min(0.94, 0.24 + t * 0.74)) + 8
        return [-1, 1].map((k) => {
          const a = k < 0 ? 200 + t * 26 : -20 - t * 26
          const [ex, ey] = at(x, y, len, a)
          const m = Math.max(4, Math.round(len / 13))
          const leaf = range(m).map((j) => {
            const [px, py] = at(x, y, (len * (j + 0.8)) / m, a)
            const r = (1 - j / m) * 13 + 5
            return `M${px} ${py}L${at(px, py, r, a - 62 * k - 0).join(' ')}L${at(px, py, r * 0.9, a - 20 * k).join(' ')}ZM${px} ${py}L${at(px, py, r, a + 62 * k).join(' ')}L${at(px, py, r * 0.9, a + 20 * k).join(' ')}Z`
          })
          return (
            <g key={k + i}>
              <path d={leaf.join('')} fill={(i + (k > 0)) % 3 ? '#7d8a56' : '#94935a'} stroke="#7d8a56" strokeWidth="3" strokeLinejoin="round" />
              <path d={`M${x} ${y}L${ex} ${ey}`} stroke="#4a4a2a" strokeWidth="1.8" />
            </g>
          )
        })
      })}
      <path d={`M${range(20).map((i) => stem(i / 19).map((v) => Math.round(v * 10) / 10).join(' ')).join('L')}`} fill="none" stroke="#5a4b2a" strokeWidth="4.5" strokeLinecap="round" />
      {[0.14, 0.5].map((t) => {
        const [x, y] = stem(t)
        return <path key={t} d={`M${x - 22} ${y - 4}l44 -8v14l-44 8Z`} fill={C.white} stroke={INK} strokeWidth="1.4" opacity="0.92" />
      })}
    </svg>
  )
}

// The key in the cabinet's lock, with one luggage tag for each link.
export function Tags({ names }) {
  const shown = names.slice(0, 6)
  const n = shown.length
  const spread = Math.min(24, 84 / Math.max(n, 1))
  return (
    <svg viewBox="0 0 420 640" aria-hidden="true" focusable="false">
      <P d="M210 8C250 8 262 34 256 62C250 86 252 102 240 120Q226 134 210 136Q194 134 180 120C168 102 170 86 164 62C158 34 170 8 210 8Z" f={C.gold} shade="metal" />
      <L d={el(210, 26, 5)} w={2.4} />
      <P d={el(210, 78, 20)} f={C.dark} shade={null} w={3} />
      <path d="M196 74h28v44h-28Z" fill={C.brass} stroke={INK} strokeWidth="3.4" />
      <path d={`${el(210, 156, 50, 48)}${el(210, 158, 25, 24)}`} fill={C.brass} fillRule="evenodd" stroke={C.brass} strokeWidth="6" />
      <path d={`${el(210, 156, 50, 48)}${el(210, 158, 25, 24)}`} fill="url(#cc-metal)" fillRule="evenodd" stroke={INK} strokeWidth="4" />
      {shown.map((name, i) => {
        const a = (i - (n - 1) / 2) * spread
        const drop = 62 + ((i * 47) % 64)
        const word = [...name].length > 22 ? `${[...name].slice(0, 20).join('')}…` : name
        return (
          <g key={i} transform={`translate(210 186) rotate(${-a})`}>
            <path d={`M-2 0Q${8 + wob(i, 8)} ${drop * 0.6} 0 ${drop + 18}M3 0Q${-6 + wob(i, 8)} ${drop * 0.5} 0 ${drop + 18}`} fill="none" stroke="#cbb68c" strokeWidth="3.4" />
            <P d={`M-22 ${drop}h44l24 28v232h-92v-232Z`} f={i % 2 ? C.paper : C.cream} w={4} />
            <P d={el(0, drop + 20, 11)} f={C.rust} shade={null} w={3} />
            <circle cy={drop + 20} r="4.6" fill={INK} />
            <text transform={`translate(0 ${drop + 246}) rotate(-90)`} dominantBaseline="central" fontSize={Math.min(42, 196 / wide(word))} fill={INK}>{word}</text>
            <B d={`M-46 ${drop + 248}h92v12h-92Z`} f={C.stone} o={0.6} />
          </g>
        )
      })}
    </svg>
  )
}
