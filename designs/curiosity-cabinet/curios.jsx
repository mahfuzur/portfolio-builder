// Thirty small odd things in line and wash. Each is drawn in a 440 by 440 box and stands on y = 432.
// They are pictures of nothing in particular: no maker, no brand, no famous original.
import { B, C, Hid, INK, L, P, S, T, at, box, el, range, wob } from './pen'

const j = (pts, close = true) => `M${pts.map((p) => p.join(' ')).join('L')}${close ? 'Z' : ''}`

// a turned wooden foot for things that cannot stand by themselves
const Foot = ({ y = 392, w = 150, f = C.bark }) => (
  <>
    <P d={`M${220 - w / 2} 432q2 -18 20 -20q${w * 0.18} -2 ${w * 0.2} ${y - 412}h${w * 0.6 - 40}q${w * 0.02} ${412 - y} ${w * 0.2} ${412 - y}q18 2 20 20Z`} f={f} />
    <L d={`M${220 - w / 2 + 14} 421h${w - 28}`} w={2} o={0.6} />
  </>
)

function Shell() {
  const n = 9
  const hinge = [220, 408]
  const rim = range(n + 1).map((i) => at(220, 300, 176, 180 + (180 / n) * i, 208))
  const scallop = rim.slice(1).reduce((d, p, i) => {
    const q = at(220, 300, 200, 180 + (180 / n) * (i + 0.5), 236)
    return `${d}Q${q.join(' ')} ${p.join(' ')}`
  }, `M${hinge.join(' ')}Q90 392 ${rim[0].join(' ')}`)
  return (
    <>
      <Hid d={26}><P d={`${scallop}Q350 392 ${hinge.join(' ')}Z`} f={C.rust} shade="under" /></Hid>
      <P d="M150 432q-8 -34 22 -44h96q30 10 22 44Z" f={C.blush} shade="under" />
      <T d={-8}>
        <P d={`${scallop}Q350 392 ${hinge.join(' ')}Z`} f={C.blush} />
        {[0.45, 0.66, 0.86].map((k) => (
          <S key={k} d={`M${at(220, 300, 176 * k, 186, 208 * k).join(' ')}A${176 * k} ${208 * k} 0 0 1 ${at(220, 300, 176 * k, 354, 208 * k).join(' ')}`} k={C.rust} w={13} o={0.32} />
        ))}
        {rim.slice(1, -1).map((p, i) => (
          <L key={i} d={`M220 402Q${(p[0] + 220) / 2 + (p[0] - 220) * 0.16} ${(p[1] + 402) / 2} ${p.join(' ')}`} w={3} />
        ))}
        {range(n).map((i) => <S key={i} d={`M${at(220, 330, 92, 190 + (180 / n) * (i + 0.12)).join(' ')}L${at(220, 300, 160, 184 + (180 / n) * (i + 0.16), 190).join(' ')}`} w={5} o={0.45} />)}
      </T>
    </>
  )
}

function Key() {
  const bow = `${el(220, 116, 74)}${el(220, 116, 38)}`
  return (
    <>
      <Hid d={16}><P d="M209 200h26v176h-26Z" f={C.bark} /></Hid>
      <path d={bow} fill={C.brass} fillRule="evenodd" stroke={C.brass} strokeWidth="9" transform="translate(4 3)" />
      <path d={bow} fill="url(#cc-metal)" fillRule="evenodd" />
      <L d={bow} w={4.5} />
      <L d={el(220, 116, 56)} w={2} o={0.6} />
      {[-90, -30, 210].map((a) => <P key={a} d={el(...at(220, 116, 82, a), 15)} f={C.gold} shade="ball" w={4} />)}
      <P d={box(192, 190, 56, 18, 8)} f={C.gold} shade="metal" />
      <P d={box(200, 212, 40, 12, 5)} f={C.brass} shade="metal" />
      <P d="M208 226h24v168h-24Z" f={C.brass} shade="metal" />
      <T d={7}>
        <P d="M232 306h60v24h-18v14h18v28h-24v-14h-14v14h-22Z" f={C.brass} shade="metal" />
        <L d="M242 316h40M242 350h14" w={2} o={0.6} />
      </T>
      <P d="M132 432l12 -42h152l12 42Z" f={C.bark} />
      <L d="M150 404h140M146 418h148" w={2} o={0.5} />
    </>
  )
}

function Geode() {
  const blob = (k, seed = 0) => {
    const pts = range(26).map((i) => at(220, 262, (168 + wob(i + seed, 9)) * k, (360 / 26) * i, (160 + wob(i * 2 + seed, 8)) * k))
    return j(pts)
  }
  return (
    <>
      <Hid d={30}><P d={blob(0.98, 3)} f={C.bark} shade="ball" /></Hid>
      <P d="M128 432q10 -22 40 -26h106q30 4 40 26Z" f={C.dark} />
      <T d={-10}>
        <P d={blob(1)} f={C.stone} w={5} shade="ball" />
        <B d={blob(0.9, 2)} f={C.cream} o={0.9} />
        <B d={blob(0.82, 5)} f={C.sky} o={0.9} />
        <B d={blob(0.74, 7)} f={C.blue} o={0.75} />
        <B d={blob(0.64, 9)} f={C.plum} o={0.85} />
        <B d={blob(0.46, 4)} f="#4d3547" o={0.9} />
        {[0.9, 0.82, 0.74, 0.64].map((k, i) => <L key={k} d={blob(k, [2, 5, 7, 9][i])} w={2.2} o={0.75} />)}
        {range(18).map((i) => {
          const a = 20 * i + wob(i, 6)
          const tip = at(220, 262, 40 + Math.abs(wob(i + 3, 30)), a + wob(i, 8))
          return (
            <g key={i}>
              <path d={j([at(220, 262, 106, a - 9), tip, at(220, 262, 106, a + 9)])} fill={i % 3 ? '#cda9bd' : '#efdce2'} opacity="0.92" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
              <path d={`M${tip.join(' ')}L${at(220, 262, 106, a + 1).join(' ')}`} stroke={INK} strokeWidth="1.4" opacity="0.6" />
            </g>
          )
        })}
      </T>
    </>
  )
}

function Feather() {
  const vane = 'M206 318C120 262 128 120 262 26C330 120 318 262 230 322Z'
  return (
    <>
      <T d={-9}>
        <Hid d={20}><path d={vane} fill={C.moss} stroke={C.moss} strokeWidth="8" opacity="0.8" /></Hid>
        <P d={vane} f={C.sky} />
        <B d="M150 176C164 118 204 66 262 26C298 74 310 130 306 184C250 156 200 156 150 176Z" f={C.blue} o={0.75} />
        <B d="M176 112C196 78 226 50 262 26C284 54 296 84 302 116C258 92 216 92 176 112Z" f="#33424c" o={0.7} />
        <S d="M146 214Q222 176 308 214" k={C.cream} w={11} o={0.75} />
        {range(17).map((i) => {
          const y = 72 + i * 14.6
          const x = 256 - i * 2.4 + wob(i, 1)
          return <L key={i} d={`M${x} ${y}Q${x - 34} ${y - 2 + i} ${x - 62 - Math.min(i, 9) * 3 + Math.max(0, i - 11) * 10} ${y + 16 - i}M${x} ${y}Q${x + 28} ${y - 2 + i} ${x + 34 + Math.min(i, 9) * 3 - Math.max(0, i - 11) * 10} ${y + 12 - i}`} w={1.9} o={0.7} />
        })}
        <L d="M150 214q14 0 30 12q-18 -2 -28 4M300 236q-16 -8 -30 -8q14 4 22 18" w={2.8} />
        <L d="M262 26C256 150 232 270 214 398" w={6} k={C.cream} o={1} />
        <L d="M265 26C259 150 235 270 217 398M258 40C252 150 228 270 210 398" w={2.4} />
      </T>
      <P d="M132 432c-4 -34 26 -52 78 -54c62 0 98 18 96 54Z" f={C.slate} shade="ball" />
      <L d="M160 414q20 -14 44 -16M240 420q22 -2 36 -14" w={2} o={0.6} />
    </>
  )
}

function Ship() {
  const bottle = 'M58 236C58 184 92 160 144 160H262C300 160 306 204 336 208H384V268H336C306 272 300 316 262 316H144C92 316 58 292 58 236Z'
  return (
    <>
      <Hid d={14}><P d="M330 214h70v48h-70Z" f={C.glass} shade="glass" /></Hid>
      <path d={bottle} fill={C.glass} stroke={C.glass} strokeWidth="8" opacity="0.72" transform="translate(4 3)" />
      <B d="M66 268C92 252 116 280 144 266S198 282 226 266S274 276 298 262C288 302 278 316 262 316H144C98 316 70 298 66 268Z" f={C.blue} o={0.85} />
      <L d="M66 268C92 252 116 280 144 266S198 282 226 266S274 276 298 262" w={3} />
      <L d="M96 290q16 -8 32 0M160 296q16 -8 32 0M222 288q16 -8 32 0" w={2} o={0.6} k={C.white} />
      <T d={8}>
        <P d="M118 240h118l-18 30h-80Z" f={C.bark} w={3.6} />
        <L d="M124 249h106" w={2} k={C.gold} o={1} />
        <L d="M152 240V176M190 240V170M236 240l18 -14" w={3.4} />
        <P d="M130 184q22 8 44 0q6 22 0 46q-22 -8 -44 0q6 -24 0 -46Z" f={C.cream} w={3} shade="under" />
        <P d="M170 178q22 8 42 0q6 24 0 50q-20 -8 -42 0q6 -26 0 -50Z" f={C.cream} w={3} shade="under" />
        <P d="M214 184l32 40h-30Z" f={C.white} w={2.6} shade={null} />
        <path d="M152 176l-18 -5l18 -5ZM190 170l-18 -5l18 -5Z" fill={C.red} stroke={INK} strokeWidth="2" />
      </T>
      <path d={bottle} fill="url(#cc-glass)" />
      <L d={bottle} w={4.5} />
      <S d="M92 196C104 178 124 174 146 174H232" w={7} o={0.75} />
      <S d="M338 220h38" w={5} o={0.6} />
      <P d={box(372, 204, 16, 68, 5)} f={C.glass} shade="glass" />
      <P d="M388 214h34v48h-34Z" f={C.wood} />
      <L d="M396 224v6M408 238v8M400 250v4" w={2.4} o={0.6} />
      {[118, 252].map((x) => <P key={x} d={`M${x - 26} 432L${x - 14} 318Q${x} 334 ${x + 14} 318L${x + 26} 432Z`} f={C.bark} />)}
      <P d={box(76, 388, 218, 20, 4)} f={C.wood} />
    </>
  )
}

function Hourglass() {
  const g = 'M142 78H298C298 160 236 190 236 226S298 292 298 376H142C142 292 204 262 204 226S142 160 142 78Z'
  return (
    <>
      <Hid d={-18}><P d="M118 74h16v306h-16Z" f={C.bark} /></Hid>
      <T d={16}><P d="M212 70h15v310h-15Z" f={C.bark} /></T>
      <path d={g} fill={C.glass} stroke={C.glass} strokeWidth="7" opacity="0.62" />
      <B d="M160 134Q220 150 280 134C268 170 232 188 226 216H214C208 188 172 170 160 134Z" f={C.ochre} o={1} />
      <B d="M142 376C144 352 176 330 218 316C264 330 296 352 298 376Z" f={C.ochre} o={1} />
      <L d="M160 134Q220 150 280 134M144 366C160 340 190 326 218 316C250 326 280 340 296 366" w={2.6} />
      <L d="M220 214V318" w={3} k="#a8792f" o={1} />
      {range(16).map((i) => <circle key={i} cx={170 + ((i * 37) % 104)} cy={356 + (i % 4) * 5} r="1.7" fill={INK} opacity="0.55" />)}
      <path d={g} fill="url(#cc-glass)" />
      <L d={g} w={4.2} />
      <S d="M160 96C162 140 184 166 204 188M160 356C162 316 182 296 200 276" w={7} o={0.7} />
      {[[126, -6], [300, 6]].map(([x, d]) => (
        <T key={x} d={d}>
          <P d={`M${x} 74h14v306h-14Z`} f={C.wood} />
          <P d={el(x + 7, 226, 13, 20)} f={C.wood} shade="ball" />
          <P d={el(x + 7, 120, 11, 8)} f={C.wood} shade={null} w={3} />
          <P d={el(x + 7, 336, 11, 8)} f={C.wood} shade={null} w={3} />
        </T>
      ))}
      <P d={box(100, 40, 240, 34, 12)} f={C.wood} shade="under" />
      <P d={box(100, 380, 240, 34, 12)} f={C.wood} shade="under" />
      <P d={box(118, 412, 24, 20, 6)} f={C.bark} /><P d={box(298, 412, 24, 20, 6)} f={C.bark} />
      <L d="M118 52h204M118 394h204" w={2} o={0.55} />
    </>
  )
}

function Teacup() {
  return (
    <>
      <T d={12}>
        <L d="M318 238c62 -22 84 26 60 64c-16 26 -48 34 -72 30" w={26} o={1} />
        <L d="M318 238c62 -22 84 26 60 64c-16 26 -48 34 -72 30" w={17} k={C.white} o={1} />
      </T>
      <P d="M70 398q150 44 300 0q-24 34 -98 34H168q-74 0 -98 -34Z" f={C.white} shade="under" />
      <P d={el(220, 396, 152, 20)} f={C.cream} shade={null} />
      <P d="M104 200C108 300 138 384 190 392H250C302 384 332 300 336 200Z" f={C.white} />
      <P d={el(220, 200, 116, 26)} f={C.cream} shade="under" />
      <B d={el(222, 206, 98, 17)} f={C.rust} o={0.85} />
      <L d={el(222, 206, 98, 17)} w={2} o={0.6} />
      <S d="M160 204q30 -8 62 -8" w={4} o={0.5} />
      <B d="M112 242q108 34 216 0l-4 22q-104 32 -208 0Z" f={C.blue} o={0.85} />
      <L d="M112 242q108 34 216 0M116 264q104 32 208 0" w={2.2} />
      {[-60, 0, 60].map((x, i) => (
        <g key={x} transform={`translate(${220 + x} ${316 - (i % 2 ? 0 : 8)}) scale(${i === 1 ? 1.1 : 0.85})`}>
          <L d="M0 38C-4 16 4 -4 0 -26" w={2.6} />
          {[[-1, 14], [1, 2], [-1, -8]].map(([k, y]) => <path key={y} d={`M0 ${y}q${k * 10} -18 ${k * 26} -14q${-k * 6} 18 ${-k * 26} 14Z`} fill={C.sage} stroke={INK} strokeWidth="2" />)}
          <circle cy="-32" r="8" fill={C.red} stroke={INK} strokeWidth="2" />
        </g>
      ))}
      <L d="M270 226l-8 26l10 14l-8 30l8 18" w={2.4} />
      <path d="M262 176l12 -2l10 14l-14 6Z" fill="var(--back)" stroke={INK} strokeWidth="2.4" />
      <Hid><S d="M122 216q2 46 14 84" k={C.gold} w={6} o={0.9} /></Hid>
    </>
  )
}

function Top() {
  return (
    <g transform="rotate(14 220 432)">
      <P d="M206 60h28v96h-28Z" f={C.wood} />
      <P d={el(220, 56, 24, 16)} f={C.rust} shade="ball" />
      <P d="M82 232C96 176 160 152 220 152S344 176 358 232C340 300 268 330 238 408L220 432L202 408C172 330 100 300 82 232Z" f={C.cream} shade="ball" />
      <B d="M96 200C124 168 172 152 220 152S316 168 344 200Q220 236 96 200Z" f={C.red} o={0.85} />
      <B d="M82 232Q220 288 358 232C352 254 338 270 324 284Q220 318 116 284C100 270 88 254 82 232Z" f={C.blue} o={0.85} />
      <B d="M148 312Q220 332 292 312C280 326 270 340 262 354Q220 364 178 354C170 340 160 326 148 312Z" f={C.ochre} o={0.95} />
      <L d="M96 200Q220 236 344 200M82 232Q220 288 358 232M116 284Q220 318 324 284M148 312Q220 332 292 312M178 354Q220 364 262 354" w={2.6} />
      <S d="M126 214q18 -34 58 -44" w={8} o={0.6} />
      <T d={34}>{[-70, 0, 70].map((x) => <P key={x} d={el(220 + x, 250 - Math.abs(x) * 0.12, 11)} f={C.gold} w={2.6} shade={null} />)}</T>
      <P d="M210 404h20l-10 28Z" f={C.dark} shade="metal" />
    </g>
  )
}

function Compass() {
  return (
    <>
      <T d={18}>
        <P d={el(294, 166, 118, 122)} f={C.brass} shade="metal" />
        <L d={el(294, 166, 100, 104)} w={2.4} o={0.7} />
        <B d={el(294, 166, 92, 96)} f={C.dark} o={0.3} />
        <Hid><L d="M294 84l14 62l58 20l-58 20l-14 62l-14 -62l-58 -20l58 -20Z" w={3} /></Hid>
      </T>
      <P d={box(262, 262, 40, 32, 8)} f={C.gold} shade="metal" />
      <P d={el(196, 292, 146, 140)} f={C.brass} shade="metal" w={5} />
      <P d={el(196, 290, 120, 115)} f={C.white} shade="under" />
      <T d={-5}>
        {range(32).map((i) => <L key={i} d={`M${at(196, 290, 108, i * 11.25, 103).join(' ')}L${at(196, 290, i % 4 ? 100 : 90, i * 11.25, i % 4 ? 95 : 86).join(' ')}`} w={i % 4 ? 1.8 : 3.4} />)}
        {[0, 90, 180, 270].map((a) => <path key={a} d={j([at(196, 290, 78, a, 74), at(196, 290, 18, a + 45), [196, 290]])} fill={C.dark} stroke={INK} strokeWidth="2" />)}
        {[0, 90, 180, 270].map((a) => <path key={a} d={j([at(196, 290, 78, a, 74), at(196, 290, 18, a - 45), [196, 290]])} fill={C.cream} stroke={INK} strokeWidth="2" />)}
        <g transform="rotate(38 196 290)">
          <path d="M184 290l12 -92l12 92Z" fill={C.red} stroke={INK} strokeWidth="2.6" />
          <path d="M184 290l12 92l12 -92Z" fill={C.sky} stroke={INK} strokeWidth="2.6" />
        </g>
        <P d={el(196, 290, 9)} f={C.gold} w={2.6} shade="ball" />
      </T>
      <S d="M106 250q18 -50 62 -62" w={9} o={0.6} />
    </>
  )
}

function Pinecone() {
  const rows = 9
  return (
    <>
      <Hid d={20}><P d="M220 96C330 130 344 330 270 412H180C104 330 116 130 220 96Z" f={C.dark} /></Hid>
      <P d="M210 40q-4 40 6 72h18q4 -36 -8 -70Z" f={C.bark} />
      <P d="M220 92C322 130 338 330 266 420H178C104 330 118 130 220 92Z" f={C.bark} />
      {range(rows).map((r) => {
        const y = 120 + r * 34
        const half = 118 * Math.sin(Math.PI * (0.16 + (r / rows) * 0.72))
        const n = r % 2 ? 4 : 5
        return range(n).map((i) => {
          const x = 220 + ((i - (n - 1) / 2) / ((n - 1) / 2)) * half * (r % 2 ? 0.76 : 0.98)
          const w = 32 - Math.abs(x - 220) * 0.07
          return (
            <g key={`${r}-${i}`}>
              <path d={`M${x - w} ${y}Q${x - w * 0.7} ${y + 34} ${x} ${y + 40}Q${x + w * 0.7} ${y + 34} ${x + w} ${y}Q${x} ${y - 22} ${x - w} ${y}Z`} fill={(i + r) % 3 ? C.wood : '#c08d57'} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
              <path d={`M${x - w * 0.6} ${y + 8}Q${x} ${y + 22} ${x + w * 0.6} ${y + 8}M${x} ${y + 24}v8`} fill="none" stroke={INK} strokeWidth="1.8" opacity="0.7" />
              <path d={`M${x - w * 0.7} ${y - 3}Q${x} ${y - 16} ${x + w * 0.5} ${y - 6}`} fill="none" stroke={C.gold} strokeWidth="4" opacity="0.6" strokeLinecap="round" />
            </g>
          )
        })
      })}
      <path d="M220 92C322 130 338 330 266 420H178C104 330 118 130 220 92Z" fill="url(#cc-side)" />
    </>
  )
}

function Marbles() {
  const jar = 'M128 120C108 134 98 150 98 176V396Q98 430 132 430H308Q342 430 342 396V176C342 150 332 134 312 120Z'
  const balls = [[134, 396, C.blue], [190, 398, C.rust], [248, 396, C.sage], [305, 397, C.plum], [160, 350, C.gold], [218, 352, C.sky], [276, 349, C.red], [132, 306, C.moss], [190, 304, C.cream], [248, 305, C.blue], [306, 304, C.ochre], [164, 260, C.rose], [226, 258, C.moss], [284, 262, C.rust]]
  return (
    <>
      <path d={jar} fill={C.glass} stroke={C.glass} strokeWidth="8" opacity="0.4" />
      {balls.map(([x, y, f], i) => (
        <T key={i} d={i % 2 ? 7 : -5}>
          <P d={el(x, y, 27)} f={f} w={3} shade="ball" o={[2, 2]} />
          <path d={`M${x - 16} ${y + 8}Q${x} ${y - 20} ${x + 18} ${y - 4}Q${x + 2} ${y + 2} ${x - 16} ${y + 8}`} fill={C.white} opacity="0.65" />
          <circle cx={x - 9} cy={y - 11} r="5" fill="#fff" opacity="0.8" />
        </T>
      ))}
      <path d={jar} fill="url(#cc-glass)" />
      <L d={jar} w={4.6} />
      <S d="M118 184V380" w={10} o={0.5} />
      <P d={box(118, 100, 204, 24, 9)} f={C.glass} shade="glass" />
      <P d="M136 100L144 44H296L304 100Z" f={C.wood} />
      <L d="M160 60l-4 26M200 56v14M232 74v18M270 60l4 22" w={2.4} o={0.5} />
      <Hid d={14}><P d={el(300, 226, 22)} f={C.gold} w={3} shade="ball" /></Hid>
    </>
  )
}

function Bell() {
  return (
    <>
      <P d="M196 40Q220 22 244 40L238 96Q252 128 236 160H204Q188 128 202 96Z" f={C.bark} />
      <L d="M202 96h36M204 108h33" w={2.4} />
      <P d={box(192, 158, 56, 18, 7)} f={C.gold} shade="metal" />
      <Hid d={30}><P d={el(220, 402, 24, 28)} f={C.dark} shade="ball" /></Hid>
      <P d="M176 178Q220 164 264 178C288 238 292 320 340 388Q220 420 100 388C148 320 152 238 176 178Z" f={C.brass} shade="metal" w={5} />
      <P d="M90 388Q220 420 350 388Q356 402 348 412Q220 446 92 412Q84 402 90 388Z" f={C.gold} shade="metal" />
      <L d="M158 262Q220 276 282 262M154 274Q220 288 286 274M126 356Q220 380 314 356" w={2.6} />
      <T d={24}>
        {[-44, 0, 44].map((x) => <L key={x} d={`M${220 + x} 300q-14 14 0 34q14 -20 0 -34M${220 + x} 334v12`} w={2.4} />)}
      </T>
      <S d="M190 196C180 250 176 310 152 362" w={11} o={0.6} />
    </>
  )
}

function Spool() {
  return (
    <>
      <P d="M126 108h188v256h-188Z" f={C.red} />
      {range(22).map((i) => <L key={i} d={`M126 ${116 + i * 11.4}Q220 ${126 + i * 11.4 + wob(i, 2)} 314 ${110 + i * 11.4}`} w={2.1} o={0.72} />)}
      <S d="M160 118V352" k={C.rose} w={16} o={0.35} />
      <P d="M84 82Q220 50 356 82L346 118Q220 146 94 118Z" f={C.wood} shade="under" />
      <P d={el(220, 78, 136, 22)} f="#c99a62" shade={null} />
      <P d={el(220, 78, 30, 7)} f={C.dark} shade={null} w={3} />
      <L d={el(220, 78, 92, 14)} w={1.8} o={0.5} />
      <P d="M94 366Q220 392 346 366L356 402Q220 446 84 402Z" f={C.wood} shade="under" />
      <T d={16}>
        <L d="M286 210L372 60" w={9} k={C.white} o={1} />
        <L d="M283 208L369 58M290 212L376 62M283 208q-6 14 -8 22q10 -6 15 -18" w={2.4} />
        <L d="M371 66l-8 15" w={2.8} />
        <L d="M368 74C410 120 392 210 366 262S352 352 384 420" w={3.4} k={C.red} o={1} />
      </T>
      <Hid d={-6}><L d="M84 128C60 200 104 260 74 330S62 400 90 428" w={3.4} k={C.red} o={1} /></Hid>
    </>
  )
}

function Bird() {
  return (
    <>
      <L d="M196 330V404M246 326V404" w={13} o={1} />
      <L d="M196 330V404M246 326V404" w={7} k={C.ochre} o={1} />
      <Foot w={210} y={404} />
      <T d={-12}><P d="M130 246C80 264 52 300 34 340C80 336 130 330 164 300Z" f={C.bark} /></T>
      <P d="M128 268C126 190 180 172 222 150C232 92 312 76 340 126C356 154 344 190 336 214C330 292 268 340 206 332C160 326 130 306 128 268Z" f={C.sage} shade="ball" w={5} />
      <B d="M336 214C330 292 268 340 206 332C250 312 262 250 288 214Q316 196 336 214Z" f={C.cream} o={0.9} />
      <T d={12}>
        <P d="M148 250C176 214 236 214 264 246C240 296 184 312 128 300Q134 274 148 250Z" f={C.moss} />
        <L d="M166 256q34 -14 72 0M156 272q36 -14 76 -2M150 288q32 -8 62 -4" w={2.4} />
        <circle cx="300" cy="132" r="11" fill={C.white} stroke={INK} strokeWidth="3" /><circle cx="302" cy="132" r="5" fill={INK} />
      </T>
      <P d="M344 134l44 16l-42 14Z" f={C.ochre} w={3.6} />
      <L d="M200 190q14 -6 24 -14M216 204q12 -4 22 -14M300 236q12 4 22 0M286 266q12 6 24 2M264 292q10 6 20 4" w={2.2} o={0.7} />
      <Hid d={-4}><L d="M344 164q-10 8 -20 6" w={3} /></Hid>
    </>
  )
}

function Spyglass() {
  return (
    <>
      <L d="M214 292L140 428M226 292L300 428M220 292V424" w={13} o={1} />
      <L d="M214 292L140 428M226 292L300 428M220 292V424" w={7} k={C.wood} o={1} />
      <P d={el(220, 288, 24, 18)} f={C.brass} shade="metal" />
      <g transform="rotate(-24 220 240)">
        <T d={-10}>
          <P d="M22 220h74v40h-74Z" f={C.gold} shade="under" />
          <P d={box(10, 212, 18, 56, 6)} f={C.dark} shade="under" />
        </T>
        <P d="M92 208h104v64H92Z" f={C.brass} shade="under" />
        <P d="M194 196h170v88H194Z" f={C.bark} shade="under" />
        <L d="M208 214h140M208 262h140" w={2} o={0.5} />
        <P d={box(184, 190, 20, 100, 6)} f={C.gold} shade="under" />
        <P d={box(92, 202, 14, 76, 5)} f={C.gold} shade="under" />
        <T d={9}>
          <P d={box(354, 184, 40, 112, 8)} f={C.gold} shade="under" />
          <Hid d={6}><P d={el(396, 240, 14, 50)} f={C.sky} shade="ball" w={3} /></Hid>
        </T>
        <S d="M110 218h70M212 206h136M362 196h22" w={6} o={0.6} />
      </g>
    </>
  )
}

function Lantern() {
  return (
    <>
      <L d="M146 116C146 10 294 10 294 116" w={12} o={1} /><L d="M146 116C146 10 294 10 294 116" w={6} k={C.brass} o={1} />
      <Hid d={26}><P d="M280 150h22v230h-22Z" f={C.dark} /></Hid>
      <P d="M176 72h88l12 40h-112Z" f={C.brass} shade="metal" />
      <P d="M120 150L166 110H274L320 150Z" f={C.brass} shade="metal" />
      <path d="M134 152h172v226H134Z" fill={C.gold} opacity="0.75" stroke={C.gold} strokeWidth="6" />
      <B d={el(220, 286, 74, 88)} f={C.white} o={0.7} />
      <P d="M200 300h40v76h-40Z" f={C.cream} />
      <T d={5}><path d="M220 222C246 256 242 292 220 296C198 292 194 256 220 222Z" fill={C.white} stroke={C.rust} strokeWidth="7" /><L d="M220 300v-18" w={3} /></T>
      <path d="M134 152h172v226H134Z" fill="url(#cc-glass)" />
      <P d="M126 150h16v230h-16ZM298 150h16v230h-16Z" f={C.brass} shade="metal" />
      <T d={20}><P d="M213 150h12v230h-12Z" f={C.brass} shade="metal" w={3} /></T>
      <S d="M156 172v110" w={7} o={0.6} />
      <P d={box(108, 376, 224, 28, 7)} f={C.brass} shade="metal" />
      <P d={box(126, 404, 188, 28, 7)} f={C.gold} shade="metal" />
    </>
  )
}

function Snowglobe() {
  return (
    <>
      <path d={el(220, 196, 160)} fill={C.sky} stroke={C.sky} strokeWidth="8" opacity="0.8" />
      <B d="M72 254C120 224 160 250 208 244S320 226 368 254C346 320 290 356 220 356S94 320 72 254Z" f={C.white} o={1} />
      <T d={-4}>
        {[[120, 252, 1], [158, 262, 0.7]].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path d="M0 -120l34 52h-16l28 44h-18l26 38h-108l26 -38h-18l28 -44h-16Z" fill={C.moss} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M0 -118l18 28q-18 8 -36 0ZM-32 -30q30 14 64 0" fill={C.white} stroke={INK} strokeWidth="1.6" />
          </g>
        ))}
      </T>
      <T d={12}>
        <P d="M206 206h110v76h-110Z" f={C.rust} w={3.6} />
        <P d="M192 210L262 146L330 210Z" f={C.white} w={3.6} shade="under" />
        <P d="M286 150h18v34l-18 -16Z" f={C.bark} w={3} />
        <P d="M250 236h24v46h-24Z" f={C.dark} w={2.6} /><P d="M216 230h22v20h-22ZM286 230h20v20h-20Z" f={C.gold} w={2.4} shade={null} />
      </T>
      <L d="M72 254C100 238 124 238 150 246M330 246Q352 246 368 254M140 306q40 14 84 6" w={2.4} o={0.6} />
      {range(30).map((i) => {
        const [x, y] = at(220, 186, 28 + ((i * 59) % 112), i * 137.5)
        return <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill="#fff" />
      })}
      <path d={el(220, 196, 160)} fill="url(#cc-ball)" opacity="0.65" />
      <L d={el(220, 196, 160)} w={5} />
      <S d="M94 164C108 112 142 82 182 68" w={12} o={0.75} />
      <P d="M112 334Q220 372 328 334L352 418Q220 452 88 418Z" f={C.bark} />
      <L d="M106 360Q220 396 334 360M94 398Q220 432 346 398" w={2.6} />
      <Hid d={10}><P d={box(300, 372, 18, 30, 5)} f={C.gold} w={3} shade="metal" /></Hid>
    </>
  )
}

function Watch() {
  return (
    <>
      <L d="M126 414C70 300 90 40 220 40C246 40 252 58 250 76" w={16} o={1} /><L d="M126 414C70 300 90 40 220 40C246 40 252 58 250 76" w={9} k={C.wood} o={1} />
      <P d="M70 432q4 -26 34 -28h232q30 2 34 28Z" f={C.bark} />
      <L d={el(250, 92, 17, 20)} w={8} /><L d={el(250, 92, 17, 20)} w={3.4} k={C.gold} o={1} />
      <P d={box(236, 112, 28, 24, 6)} f={C.gold} shade="metal" />
      <Hid d={22}><P d={el(250, 250, 114)} f={C.dark} shade="metal" /></Hid>
      <T d={-4}>
        <P d={el(250, 250, 118)} f={C.gold} shade="metal" w={5} />
        <P d={el(250, 250, 96)} f={C.white} shade="under" w={3.4} />
        {range(12).map((i) => <L key={i} d={`M${at(250, 250, 88, i * 30).join(' ')}L${at(250, 250, i % 3 ? 78 : 68, i * 30).join(' ')}`} w={i % 3 ? 3.4 : 6} />)}
        <L d="M250 250L214 206M250 250L300 218" w={6.5} />
        <L d={el(250, 296, 18)} w={1.8} o={0.7} /><L d="M250 296v-12" w={2.4} />
        <P d={el(250, 250, 8)} f={C.gold} w={2.6} shade={null} />
        <S d="M172 224q14 -40 46 -52" w={9} o={0.65} />
      </T>
    </>
  )
}

function Coral() {
  // branches fork three times from one stem
  const out = []
  const grow = (x, y, a, len, w, n, k) => {
    const [x2, y2] = at(x, y, len, a)
    const [mx, my] = at(x, y, len * 0.55, a + (k % 2 ? 9 : -9))
    out.push([`M${x} ${y}Q${mx} ${my} ${x2} ${y2}`, w])
    if (!n) return
    grow(x2, y2, a - 25 - wob(k, 6), len * 0.76, w * 0.74, n - 1, k * 2)
    grow(x2, y2, a + 23 + wob(k + 1, 6), len * 0.76, w * 0.74, n - 1, k * 2 + 1)
  }
  grow(220, 392, -90, 104, 36, 3, 1)
  grow(206, 384, -146, 74, 24, 2, 3)
  grow(234, 384, -36, 76, 24, 2, 4)
  const all = [...out].reverse()
  return (
    <>
      <Hid d={26}>{all.map(([d, w], i) => <path key={i} d={d} fill="none" stroke="#8d4430" strokeWidth={w} strokeLinecap="round" />)}</Hid>
      <T d={-8}>
        {all.map(([d, w], i) => <path key={i} d={d} fill="none" stroke={INK} strokeWidth={w + 8} strokeLinecap="round" />)}
        {all.map(([d, w], i) => <path key={i} d={d} fill="none" stroke="#d27a5c" strokeWidth={w} strokeLinecap="round" />)}
        {all.map(([d, w], i) => <path key={i} d={d} fill="none" stroke="#f2bfa4" strokeWidth={w * 0.28} strokeLinecap="round" transform={`translate(${-w * 0.2} ${-w * 0.1})`} opacity="0.85" />)}
        {all.map(([d, w], i) => <path key={i} d={d} fill="none" stroke={INK} strokeWidth="3" strokeDasharray="0 15" strokeLinecap="round" transform={`translate(${w * 0.2} 0)`} opacity="0.5" />)}
      </T>
      <Foot w={230} y={390} f={C.dark} />
    </>
  )
}

function Paperboat() {
  return (
    <>
      <Hid d={22}><P d="M220 116L304 312H136Z" f={C.sky} /></Hid>
      <T d={-10}><P d="M220 104L318 318H122Z" f={C.white} /><L d="M220 104V318" w={3} /><B d="M220 104L318 318H220Z" f={C.stone} o={0.6} /></T>
      <P d="M40 268L132 330H308L400 268L330 432H110Z" f={C.cream} shade="under" w={5} />
      <B d="M400 268L308 330L272 432H330Z" f={C.stone} o={0.7} />
      <L d="M132 330L110 432M308 330L272 432M132 330L190 432M40 268L190 432" w={2.6} />
      <L d="M152 352q30 6 60 0M156 368q36 6 70 0M168 384q30 5 52 0" w={2.2} o={0.5} k={C.blue} />
      <L d="M196 160l-34 82M204 176l-26 66M180 262h26" w={2} o={0.45} k={C.blue} />
    </>
  )
}

function Pinwheel() {
  const vane = 'M0 0L0 -118Q56 -118 84 -64Z'
  return (
    <>
      <P d="M212 190h16v170h-16Z" f={C.wood} />
      <P d="M136 330h168l-20 102H156Z" f={C.rust} />
      <P d={box(124, 316, 192, 30, 6)} f={C.rust} shade="under" />
      <L d="M150 370q70 18 140 0" w={2.2} o={0.6} />
      <Hid d={24}><g transform="translate(220 170) rotate(45)">{[0, 90, 180, 270].map((a) => <path key={a} d={vane} transform={`rotate(${a})`} fill={C.bark} stroke={INK} strokeWidth="4" />)}</g></Hid>
      <g transform="translate(220 170) rotate(14)">
        {[C.blue, C.cream, C.red, C.gold].map((f, i) => (
          <g key={f} transform={`rotate(${i * 90}) scale(1.16)`}>
            <P d={vane} f={f} w={4} />
            <path d="M0 0L84 -64Q50 -60 34 -26Z" fill={C.white} opacity="0.75" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <T d={-9}><P d={el(220, 170, 15)} f={C.gold} shade="ball" /></T>
    </>
  )
}

function Globe() {
  return (
    <>
      <L d="M136 62A150 150 0 1 0 330 292" w={18} o={1} /><L d="M136 62A150 150 0 1 0 330 292" w={10} k={C.brass} o={1} />
      <P d={el(230, 184, 128)} f={C.sky} shade="ball" w={5} />
      <T d={14}>
        <path d="M170 92q34 -22 58 -4q-4 24 -28 30q-2 30 -26 36q-28 -8 -26 -36ZM182 184q30 -6 46 18q2 32 -26 62q-14 -8 -14 -36q-18 -22 -6 -44ZM262 104q38 0 56 28q12 30 -14 46q-22 -4 -28 12q-22 -6 -22 -34q-12 -30 8 -52ZM286 218q24 -2 34 14q-8 22 -28 20q-14 -16 -6 -34Z" fill={C.sage} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      </T>
      <L d="M104 162Q230 214 356 162M124 114Q230 152 336 114M116 244Q230 286 344 244" w={1.8} o={0.55} />
      <L d="M208 58Q160 184 214 310M252 58Q304 184 248 310" w={1.8} o={0.55} />
      <Hid><L d="M110 200q30 12 44 -6t50 10" w={2.4} k={C.red} o={0.9} /></Hid>
      <path d={el(230, 184, 128)} fill="url(#cc-ball)" opacity="0.6" />
      <P d={el(136, 62, 13)} f={C.gold} shade="ball" /><P d={el(330, 294, 13)} f={C.gold} shade="ball" />
      <P d="M208 334h28l6 56h-40Z" f={C.brass} shade="metal" />
      <Foot w={210} y={392} />
    </>
  )
}

function Urchin() {
  return (
    <>
      <Hid d={16}><P d="M60 330C60 190 130 120 220 120S380 190 380 330Z" f={C.plum} /></Hid>
      <P d="M52 332C52 190 124 116 220 116S388 190 388 332C388 392 320 410 220 410S52 392 52 332Z" f={C.rose} shade="ball" w={5} />
      <T d={-7}>
        {[-150, -96, -34, 34, 96, 150].map((x, k) => (
          <g key={x}>
            <path d={`M${220 + x * 0.1} 128Q${220 + x * 1.1} 200 ${220 + x} ${398 - Math.abs(x) * 0.13}`} fill="none" stroke={C.white} strokeWidth={18 - Math.abs(x) * 0.06} opacity="0.55" />
            {range(13).map((i) => {
              const t = (i + 0.6) / 13
              const px = (1 - t) ** 2 * (220 + x * 0.1) + 2 * t * (1 - t) * (220 + x * 1.1) + t * t * (220 + x)
              const py = (1 - t) ** 2 * 128 + 2 * t * (1 - t) * 200 + t * t * (396 - Math.abs(x) * 0.13)
              return <circle key={i} cx={px + (k % 2 ? 1 : -1) * (i % 2 ? 6 : -6)} cy={py} r={2.4 + t * 2.6} fill={INK} opacity="0.72" />
            })}
          </g>
        ))}
      </T>
      <P d={el(220, 124, 26, 11)} f={C.dark} shade={null} w={3.4} />
      <S d="M92 270C104 206 138 164 178 146" w={12} o={0.5} />
      <P d="M120 432q6 -24 30 -26h140q24 2 30 26Z" f={C.bark} />
    </>
  )
}

function Inkwell() {
  return (
    <>
      <T d={14}>
        <g transform="rotate(28 250 170)">
          <P d="M242 18h16q6 70 0 140h-16q-6 -70 0 -140Z" f={C.red} />
          <P d={box(240, 156, 20, 28, 4)} f={C.gold} shade="metal" w={3.4} />
          <P d="M242 184h16l-8 52Z" f={C.slate} shade="metal" w={3.4} />
        </g>
      </T>
      <P d="M96 258Q96 236 122 234H318Q344 236 344 258V404Q344 430 318 430H122Q96 430 96 404Z" f={C.glass} shade="glass" w={5} />
      <path d="M124 300H316V392Q316 404 304 404H136Q124 404 124 392Z" fill="#33475c" opacity="0.92" />
      <L d="M124 300H316V392Q316 404 304 404H136Q124 404 124 392Z" w={2.6} />
      <L d="M96 258L124 300M344 258L316 300M100 420L132 402M340 420L308 402" w={2.2} o={0.6} />
      <P d={box(166, 184, 108, 52, 8)} f={C.glass} shade="glass" />
      <P d={el(220, 184, 60, 14)} f={C.brass} shade="metal" />
      <P d={el(220, 182, 36, 7)} f={INK} shade={null} w={2.6} />
      <S d="M112 268V392" w={8} o={0.65} />
      <Hid d={18}><path d="M280 236q12 40 4 76q-10 -34 -4 -76Z" fill="#33475c" stroke={INK} strokeWidth="2" /></Hid>
    </>
  )
}

function Nest() {
  const twig = (i, r) => {
    const a = (i * 41) % 360
    const p = at(220, 332, r, a, r * 0.44)
    const q = at(220, 332, r + wob(i, 26), a + 40 + wob(i, 14), r * 0.44 + wob(i + 5, 14))
    const m = at(220, 332, r * 1.12, a + 20, r * 0.52)
    return `M${p.join(' ')}Q${m.join(' ')} ${q.join(' ')}`
  }
  return (
    <>
      <P d="M44 322C46 270 130 250 220 250S394 270 396 322C392 392 320 428 220 428S48 392 44 322Z" f={C.bark} shade="ball" />
      {range(54).map((i) => <L key={i} d={twig(i, 142 + (i % 4) * 11)} w={i % 3 ? 4 : 7} k={[C.wood, C.dark, C.ochre, INK][i % 4]} o={0.95} />)}
      <path d={el(220, 312, 128, 46)} fill={C.dark} stroke={INK} strokeWidth="3" />
      {range(22).map((i) => <L key={i} d={twig(i, 118)} w={3.4} k={i % 2 ? C.ochre : C.wood} o={0.9} />)}
      <T d={14}>{[[166, 286, -14], [226, 274, 6], [282, 290, 16]].map(([x, y, r], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <P d="M-34 6C-34 -34 -16 -52 0 -52S34 -34 34 6C32 28 14 34 0 34S-32 28 -34 6Z" f={C.sky} shade="ball" />
          {range(9).map((n) => <circle key={n} cx={-20 + ((n * 17 + i * 7) % 42)} cy={-32 + ((n * 23) % 56)} r={1.8 + (n % 3)} fill={C.bark} />)}
        </g>
      ))}</T>
      {range(12).map((i) => <L key={i} d={`M${92 + i * 23} ${330 + wob(i, 6)}q26 ${20 + wob(i, 8)} 52 ${4 + wob(i, 10)}`} w={i % 2 ? 5 : 3.4} k={i % 2 ? C.wood : INK} />)}
      <Hid d={-4}><path d="M92 300q-34 -34 -18 -76q34 24 18 76Z" fill={C.cream} stroke={INK} strokeWidth="2.4" /></Hid>
    </>
  )
}

function Candle() {
  return (
    <>
      <T d={16}><L d="M296 372c74 -34 96 30 38 40" w={20} o={1} /><L d="M296 372c74 -34 96 30 38 40" w={12} k={C.brass} o={1} /></T>
      <P d="M54 376Q208 424 362 376Q344 432 208 432T54 376Z" f={C.brass} shade="metal" />
      <P d={el(208, 376, 154, 26)} f={C.gold} shade="under" />
      <P d="M168 296h80v78q-40 12 -80 0Z" f={C.brass} shade="metal" />
      <P d="M174 112Q208 100 242 112V300Q208 312 174 300Z" f={C.cream} />
      <path d="M174 112q34 -14 68 0q4 26 0 60q-8 20 -14 -4q-6 -26 -14 -6q-4 60 -14 10q-6 -30 -14 -4q-8 10 -12 -8Z" fill={C.white} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <P d={box(158, 288, 100, 18, 8)} f={C.gold} shade="metal" />
      <L d="M208 108V78" w={5} />
      <path d="M208 14C240 54 236 90 208 96C180 90 178 54 208 14Z" fill={C.gold} stroke={C.rust} strokeWidth="4" />
      <path d="M208 50C222 70 220 90 208 92C196 90 194 70 208 50Z" fill={C.white} />
      <S d="M186 190V280" w={8} o={0.6} />
      <Hid d={10}><path d="M242 160q14 50 4 128q-12 -20 -4 -128Z" fill={C.white} stroke={INK} strokeWidth="2.6" /></Hid>
    </>
  )
}

function Pebbles() {
  const stones = [[222, 392, 158, 40, C.slate], [208, 318, 122, 36, C.stone], [232, 252, 98, 32, C.rust], [212, 194, 74, 28, C.cream], [224, 144, 50, 24, C.blue], [218, 104, 27, 17, C.paper]]
  return stones.map(([x, y, rx, ry, f], i) => (
    <T key={y} d={i % 2 ? 9 : -7}>
      <P d={`M${x - rx} ${y + 4}C${x - rx} ${y - ry * 1.1} ${x - rx * 0.4} ${y - ry * 1.05} ${x} ${y - ry}S${x + rx} ${y - ry * 0.8} ${x + rx} ${y + wob(i, 6)}S${x + rx * 0.5} ${y + ry} ${x} ${y + ry}S${x - rx} ${y + ry * 0.9} ${x - rx} ${y + 4}Z`} f={f} shade="ball" />
      <L d={`M${x - rx * 0.7} ${y + ry * 0.1}q${rx * 0.6} ${-ry * 0.5} ${rx * 1.3} ${ry * 0.1}`} w={2.6} o={0.4} />
      {range(7).map((n) => <circle key={n} cx={x - rx * 0.6 + ((n * 47) % (rx * 1.2))} cy={y + ry * 0.15 + ((n * 13) % (ry * 0.6))} r="2" fill={INK} opacity="0.5" />)}
      <Hid><S d={`M${x + rx * 0.45} ${y - ry * 0.7}q${rx * 0.14} ${ry * 0.7} 0 ${ry * 1.4}`} w={5} o={0.8} /></Hid>
    </T>
  ))
}

function Knight() {
  return (
    <>
      <Hid d={20}><P d="M170 330C150 240 170 120 240 90C320 110 330 240 300 330Z" f={C.dark} /></Hid>
      <P d="M152 334C150 280 196 262 204 226C176 232 150 256 124 250C104 244 98 220 108 204C130 176 142 128 176 104L178 62L208 92C292 92 334 170 318 334Z" f={C.cream} w={5} />
      <T d={8}>
        <P d="M208 92C292 92 334 170 318 334H282C296 230 272 150 208 128Z" f={C.stone} />
        <L d="M236 104q-4 14 -14 24M264 120q-6 14 -20 24M288 150q-10 12 -26 18M304 188q-12 8 -26 10M312 230q-14 6 -26 6M316 272q-14 4 -28 2" w={2.8} />
      </T>
      <circle cx="184" cy="150" r="8" fill={INK} /><L d="M168 138q14 -14 32 -6M118 222q8 -2 12 4M124 238q18 0 30 -10" w={3} />
      <P d={box(134, 332, 192, 26, 10)} f={C.cream} shade="under" />
      <P d="M126 358h208q-6 26 18 42H108q24 -16 18 -42Z" f={C.cream} />
      <P d={box(94, 400, 252, 32, 10)} f={C.paper} shade="under" />
    </>
  )
}

function Poppies() {
  const pod = (x, y, r) => (
    <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
      <P d="M-34 0C-34 -36 -20 -50 0 -50S34 -36 34 0S14 40 0 42S-34 34 -34 0Z" f={C.ochre} shade="ball" />
      <L d="M-18 -44Q-26 0 -6 40M18 -44Q26 0 6 40M0 -48V40" w={2} o={0.6} />
      <P d="M-32 -50Q0 -78 32 -50Q22 -44 16 -52Q8 -42 0 -52Q-8 -42 -16 -52Q-22 -44 -32 -50Z" f={C.bark} w={3} />
    </g>
  )
  return (
    <>
      <L d="M212 300C204 230 146 200 136 140M222 300C222 220 226 180 222 116M230 300C240 240 296 220 306 168" w={8} o={1} />
      <L d="M212 300C204 230 146 200 136 140M222 300C222 220 226 180 222 116M230 300C240 240 296 220 306 168" w={3.6} k={C.sage} o={1} />
      <Hid d={26}>{pod(262, 120, 18)}</Hid>
      <T d={-10}>{pod(134, 116, -16)}</T>
      <T d={10}>{pod(310, 142, 16)}</T>
      {pod(222, 82, 2)}
      <P d="M186 246h68v44C254 312 316 330 316 384Q316 432 270 432H170Q124 432 124 384C124 330 186 312 186 290Z" f={C.moss} shade="glass" w={5} />
      <B d="M130 372Q220 386 310 372Q318 426 270 428H170Q122 426 130 372Z" f="#3d4a2f" o={0.5} />
      <P d={box(176, 234, 88, 20, 8)} f={C.moss} shade="glass" />
      <S d="M150 366Q154 338 180 322" w={9} o={0.6} />
    </>
  )
}

function Fish() {
  return (
    <>
      <T d={-12}><P d="M92 250L22 178Q48 246 22 330L96 268Z" f={C.red} /><L d="M34 200l50 48M34 306l50 -40M40 252h40" w={2.4} /></T>
      <Hid d={10}><P d="M190 340l-20 48h64Z" f={C.rust} /></Hid>
      <P d="M176 166Q220 104 278 156Z" f={C.red} />
      <P d="M82 258C130 160 300 130 402 240Q412 254 402 268C300 372 130 352 82 258Z" f={C.sky} shade="metal" w={5} />
      <B d="M96 270C150 320 300 340 402 266C300 372 130 352 96 270Z" f={C.gold} o={0.85} />
      <L d="M318 172Q286 254 318 336" w={3.4} />
      {range(4).map((r) => range(5).map((i) => <L key={`${r}${i}`} d={`M${142 + i * 36 + (r % 2) * 16} ${204 + r * 28}q16 14 0 28`} w={2.6} o={0.75} />))}
      <T d={10}><P d={el(350, 230, 16)} f={C.white} w={3.4} shade={null} /><circle cx="353" cy="230" r="7" fill={INK} /></T>
      <L d="M400 256q-18 12 -38 6" w={3.4} />
      {[[120, 256], [306, 188], [306, 320], [388, 236]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="4.4" fill={C.gold} stroke={INK} strokeWidth="1.8" />)}
      <T d={18}>
        <L d="M222 252v-46" w={9} o={1} />
        <P d="M222 214C196 214 184 190 198 176S222 184 222 196C222 184 232 162 246 176S248 214 222 214Z" f={C.brass} shade="metal" w={3.6} />
      </T>
      <P d={el(158, 402, 28)} f={C.bark} shade="ball" /><P d={el(284, 402, 28)} f={C.bark} shade="ball" />
      <P d="M132 372h178v16H132Z" f={C.brass} shade="metal" />
      <L d="M212 344v28" w={9} k={C.brass} />
      <circle cx="158" cy="402" r="7" fill={C.gold} /><circle cx="284" cy="402" r="7" fill={C.gold} />
    </>
  )
}

export const CURIOS = {
  shell: Shell, key: Key, geode: Geode, feather: Feather, ship: Ship, hourglass: Hourglass, teacup: Teacup, top: Top, compass: Compass, pinecone: Pinecone,
  marbles: Marbles, bell: Bell, spool: Spool, bird: Bird, spyglass: Spyglass, lantern: Lantern, snowglobe: Snowglobe, watch: Watch, coral: Coral, paperboat: Paperboat,
  pinwheel: Pinwheel, globe: Globe, urchin: Urchin, inkwell: Inkwell, nest: Nest, candle: Candle, pebbles: Pebbles, knight: Knight, poppies: Poppies, fish: Fish,
}
