// What is on the glass: one component for each kind of card. A picture is an 800 by 600 drawing with
// slightly soft edges; the words lie over it as real text, sized in hundredths of the screen's width.
import { plainUrl } from '../../lib/format'
import { bow, box, line, path, size, slice } from './draw'
import { Chair, Emblem, Front, Model, diagram } from './objects'
import s from './screen.module.css'
import { unbroken } from './Words'

const Picture = ({ children, crisp }) => (
  <svg className={s.scene} viewBox="0 0 800 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g filter={crisp ? undefined : 'url(#tv-soft)'}>{children}</g>
  </svg>
)
const Ground = ({ fill }) => <rect width="800" height="600" fill={fill} />
const fit = (text, opts) => ({ fontSize: size(text, opts) })
const Lines = ({ text }) =>
  [].concat(text).map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))
const Out = ({ url, children }) =>
  url ? (
    <a className={s.out} href={url}>
      {children || plainUrl(url)}
    </a>
  ) : null

// ---- channel 1 ----

const GREYS = [96, 84, 70, 57, 44, 31, 18, 5]
function Test({ card, m }) {
  const grid = []
  for (let x = 50; x < 800; x += 50) grid.push(line(x, 0, x, 600))
  for (let y = 50; y < 600; y += 50) grid.push(line(0, y, 800, y))
  return (
    <>
      <Picture crisp>
        <Ground fill="var(--mid)" />
        <path d={grid.join('')} fill="none" stroke="var(--white)" strokeWidth="2.5" opacity=".62" />
        {/* the ladder of greys */}
        {GREYS.map((g, i) => (
          <path key={g} d={box(50, 100 + i * 50, 100, 50)} fill={`color-mix(in srgb, var(--white) ${g}%, var(--dark))`} />
        ))}
        {/* the three colours, and lines that get finer until the tube gives up */}
        <path d={box(650, 100, 100, 100)} fill="var(--yellow)" />
        <path d={box(650, 200, 100, 100)} fill="var(--teal)" />
        <path d={box(650, 300, 100, 100)} fill="var(--red)" />
        <path d={box(650, 400, 100, 100)} fill="var(--white)" />
        {[10, 7, 4.5, 2.5].map((w, r) =>
          Array.from({ length: Math.floor(50 / w) }, (_, i) => <path key={`${r}-${i}`} d={line(650 + w / 2 + i * w * 2, 400 + r * 25, 650 + w / 2 + i * w * 2, 425 + r * 25)} stroke="var(--dark)" strokeWidth={w} />)
        )}
        <circle cx="400" cy="300" r="250" fill="var(--white)" />
        <circle cx="400" cy="300" r="238" fill="var(--dark)" />
        <path d="M168 300A232 232 0 0 1 632 300Z" fill="var(--yellow)" />
        {/* the lower half opens like a fan */}
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={slice(400, 300, 232, 90 + i * 20, 110 + i * 20)} fill={i % 2 ? 'var(--white)' : i % 4 ? 'var(--red)' : 'var(--teal)'} />
        ))}
        <path d="M400 0V50M400 550V600M0 300H50M750 300H800" stroke="var(--red)" strokeWidth="12" />
        <Emblem kind={m.emblem} letters={m.letters} />
      </Picture>
      <div className={s.caption}>
        <p className={s.name} dir="auto" style={fit(card.name, { max: 8.6, min: 4.6, width: 76, rows: card.name.length > 20 ? 2 : 1 })}>
          <span>{unbroken(card.name, 24)}</span>
        </p>
        {card.line && (
          <p className={s.line} dir="auto" style={fit(card.line, { max: 4, min: 3.4, width: 62, rows: 3 })}>
            {card.line}
          </p>
        )}
      </div>
    </>
  )
}

function Station({ card }) {
  return (
    <>
      <Picture>
        <Ground fill="var(--yellow)" />
        {['var(--white)', 'var(--red)', 'var(--yellow)', 'var(--teal)', 'var(--dark)', 'var(--white)'].map((f, i) => (
          <circle key={i} cx="800" cy="600" r={330 - i * 54} fill={f} />
        ))}
        <path d={box(60, 104, 90, 12)} fill="var(--dark)" />
      </Picture>
      <div className={s.station} dir="auto">
        {card.label.map((t) => (
          <p key={t} className={s.stationLabel}>
            {t}
          </p>
        ))}
        <p className={s.big} style={fit(card.text, { max: 6.4, min: 4.3, width: 78, rows: 6 })}>
          {card.text}
        </p>
      </div>
    </>
  )
}

// ---- how each programme opens ----

const OPENERS = {
  work: () => (
    <>
      <Ground fill="var(--dark)" />
      <circle cx="560" cy="270" r="250" fill="var(--teal)" />
      <g fill="none" stroke="var(--white)" strokeWidth="6">
        <ellipse cx="560" cy="270" rx="90" ry="250" />
        <ellipse cx="560" cy="270" rx="180" ry="250" />
        <path d="M310 270H810M350 130Q560 190 770 130M350 410Q560 350 770 410M560 20V520" />
      </g>
      <g className={s.sweep}>
        <path d={box(-40, 352, 700, 150)} fill="var(--red)" />
        <path d={box(-40, 514, 600, 14)} fill="var(--yellow)" />
        <path d={box(-40, 540, 480, 14)} fill="var(--white)" />
      </g>
    </>
  ),
  projects: () => (
    <>
      <Ground fill="var(--yellow)" />
      <g fill="var(--dark)" opacity=".3">
        {Array.from({ length: 45 }, (_, i) => {
          const [x, y] = bow(80 + (i % 9) * 80, 50 + Math.floor(i / 9) * 62)
          return <circle key={i} cx={x} cy={y} r="6" />
        })}
      </g>
      <path d={path([[0, 440], [800, 440], [800, 600], [0, 600]])} fill="var(--red)" />
      <g className={s.drop}>
        <Model i={0} tint={2} transform="translate(80 300) scale(.62)" />
        <Model i={3} tint={0} transform="translate(300 246) scale(.8)" />
        <Model i={7} tint={2} transform="translate(560 300) scale(.62)" />
      </g>
      <path d={box(60, 480, 680, 22)} fill="var(--dark)" />
    </>
  ),
  skills: () => (
    <>
      <Ground fill="var(--teal)" />
      <path d="M120 540A280 280 0 0 1 680 540Z" fill="var(--white)" />
      <path d="M250 540A150 150 0 0 1 550 540Z" fill="var(--teal)" />
      {Array.from({ length: 19 }, (_, i) => (
        <path key={i} d={i % 3 ? 'M400 262V286' : 'M400 262V310'} stroke="var(--dark)" strokeWidth="5" transform={`rotate(${-90 + i * 10} 400 540)`} />
      ))}
      <path className={s.pointer} d="M400 540L392 300L400 270L408 300Z" fill="var(--red)" />
      <circle cx="400" cy="540" r="16" fill="var(--red)" />
      <path d={box(-10, 540, 820, 70)} fill="var(--dark)" />
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} d={line(i * 50, 540, i * 50, i % 2 ? 556 : 570)} stroke="var(--white)" strokeWidth="4" fill="none" />
      ))}
    </>
  ),
  education: () => (
    <>
      <Ground fill="var(--dark)" />
      <path d="M600 332Q450 560 -20 520V600H800V332Z" fill="var(--teal)" opacity=".5" />
      <path d="M-20 524Q450 566 592 420" stroke="var(--teal)" strokeWidth="30" fill="none" />
      <g className={s.reel}>
        <circle cx="600" cy="300" r="226" fill="var(--white)" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="600" cy="170" r="58" fill="var(--dark)" transform={`rotate(${a} 600 300)`} />
        ))}
        <circle cx="600" cy="300" r="34" fill="var(--red)" />
        <circle cx="600" cy="300" r="10" fill="var(--dark)" />
      </g>
    </>
  ),
  talk: () => (
    <>
      <Ground fill="var(--red)" />
      <path d="M400 30L190 500H610Z" fill="var(--yellow)" opacity=".5" />
      <ellipse cx="400" cy="512" rx="330" ry="44" fill="var(--dark)" opacity=".35" />
      <Chair fill="var(--teal)" transform="translate(110 272) scale(1.12)" />
      <Chair fill="var(--white)" transform="translate(690 272) scale(-1.12 1.12)" />
      <path d="M346 420H454M400 420V516M366 520H434" stroke="var(--dark)" strokeWidth="10" fill="none" />
      <path d="M382 376H418L412 416H388Z" fill="var(--white)" />
      <path d="M400 0V46" stroke="var(--dark)" strokeWidth="7" />
      <path d="M352 92Q354 46 400 46Q446 46 448 92Z" fill="var(--dark)" />
      <ellipse cx="400" cy="92" rx="48" ry="9" fill="var(--yellow)" />
    </>
  ),
}
function Title({ card }) {
  const Opener = OPENERS[card.kind]
  return (
    <>
      <Picture>
        <Opener />
      </Picture>
      <div className={s.title} data-kind={card.kind}>
        <h2 dir="auto" style={fit(card.title, card.kind === 'work' ? { max: 10, min: 5, width: 72, rows: 1 } : card.kind === 'education' ? { max: 11.5, min: 5, width: 50, rows: 3 } : { max: 11.5, min: 5, width: 80, rows: 1 })}>
          {card.title}
        </h2>
        <p>{card.part ? `${card.plain}, ${card.part.toLowerCase()}` : card.plain}</p>
      </div>
    </>
  )
}

// ---- the bulletin ----

function Headline({ card }) {
  const [from, to] = card.when.split('–')
  return (
    <>
      <Picture>
        <Ground fill="var(--dark)" />
        <svg x={from ? 230 : 0} y="0" width={from ? 570 : 800} height="356" viewBox={from ? '115 90 570 356' : '0 90 800 356'} preserveAspectRatio="xMidYMid slice">
          <Front seed={card.seed} tint={card.tint} />
        </svg>
        <path d={path([[from ? 230 : 0, 356], [800, 356], [800, 368], [from ? 230 : 0, 368]])} fill="var(--white)" />
        {from && (
          <g className={s.fall}>
            <path d={path([[0, 0], [230, 0], [230, 368], [0, 368]])} fill="var(--red)" />
            {to && <path d={line(66, 208, 150, 208)} stroke="var(--white)" strokeWidth="8" />}
          </g>
        )}
      </Picture>
      {from && (
        <p className={s.years} aria-label={card.when}>
          <span>{from}</span>
          {to && <span>{to}</span>}
        </p>
      )}
      <div className={s.headline}>
        <h3 dir="auto" style={fit(card.title, { max: card.url ? 6.4 : 7.6, min: 4.2, width: 80, rows: 2 })}>
          {card.title}
        </h3>
        {card.by && (
          <p dir="auto" style={fit(card.by, { max: 4.6, min: 3.6, width: 80, rows: 1 })}>
            {card.by}
          </p>
        )}
        <Out url={card.url} />
      </div>
    </>
  )
}

function Report({ card }) {
  return (
    <>
      <Picture>
        <Ground fill="color-mix(in srgb, var(--teal) 42%, var(--dark))" />
        <path d={path([[0, 0], [800, 0], [800, 206], [0, 206]])} fill="var(--dark)" />
        <svg x="0" y="0" width="290" height="206" viewBox="150 82 500 356" preserveAspectRatio="xMidYMid slice">
          <Front seed={card.seed} tint={card.tint} />
        </svg>
        <path d={path([[0, 206], [800, 206], [800, 216], [0, 216]])} fill="var(--red)" />
      </Picture>
      <div className={s.desk}>
        <h3 dir="auto" style={fit(card.name, { max: 5.4, min: 3.8, width: 50, rows: 2 })}>
          {card.name}
        </h3>
        {card.when && <p>{card.when}</p>}
      </div>
      <div className={s.say} dir="auto" style={fit(card.text.join(' '), { max: 6, min: 4.3, width: 78, rows: 5 })}>
        <Lines text={card.text} />
      </div>
    </>
  )
}

// ---- the makers ----

function Stand({ card }) {
  const back = ['color-mix(in srgb, var(--teal) 60%, var(--dark))', 'color-mix(in srgb, var(--red) 74%, var(--dark))', 'var(--yellow)'][card.tint % 3]
  const words = card.text.length > 0
  return (
    <>
      <Picture>
        <Ground fill={back} />
        <path d="M560 -40L330 372H790Z" fill="var(--white)" opacity=".2" />
        <g fill="var(--dark)" opacity=".2">
          {Array.from({ length: 50 }, (_, i) => {
            const [x, y] = bow(40 + (i % 10) * 80, 40 + Math.floor(i / 10) * 66)
            return <circle key={i} cx={x} cy={y} r="5" />
          })}
        </g>
        <g transform={words ? undefined : 'translate(-8 74)'}>
          <ellipse cx="560" cy="338" rx="186" ry="26" fill="var(--dark)" />
          <ellipse cx="560" cy="328" rx="186" ry="26" fill="var(--white)" />
          <g className={s.drop}>
            <Model i={card.model} tint={card.tint} transform={card.again ? 'translate(692 64) scale(-.88 .88)' : 'translate(428 64) scale(.88)'} />
          </g>
        </g>
        {words && <path d={path([[0, 382], [800, 382], [800, 600], [0, 600]])} fill="var(--dark)" />}
        {words && <path d={path([[0, 372], [800, 372], [800, 382], [0, 382]])} fill="var(--yellow)" />}
      </Picture>
      <div className={s.label} data-ground={card.tint % 3 === 2 ? 'light' : undefined}>
        <h3 dir="auto" style={fit(card.name, { max: 6.6, min: 3.9, width: 40, rows: card.name.length > 50 ? 6 : 4 })}>
          {card.name}
        </h3>
        {card.when && <p>{card.when}</p>}
        {!card.again && card.tags.length > 0 && <p className={s.tags}>{card.tags.slice(0, 4).join(', ')}</p>}
        <Out url={card.url} />
      </div>
      {words && (
        <div className={s.bench} dir="auto" style={fit(card.text.join(' '), { max: 5.2, min: 4.1, width: 80, rows: 4 })}>
          <Lines text={card.text} />
        </div>
      )}
    </>
  )
}

// ---- the schools' hour ----

function Diagram({ card }) {
  const { points, draw } = diagram(card.shape)
  const n = card.labels.length
  const left = Math.ceil(n / 2)
  // one size for all the names round a diagram: the size the longest of them needs
  const sizes = card.labels.map((t) => parseFloat(size(t, { max: 4.4, min: 3.25, width: 25, rows: 3 })))
  const even = { fontSize: `${Math.min(...sizes)}cqw` }
  const spots = card.labels.map((text, i) => {
    const onLeft = i < left
    const of = onLeft ? left : n - left
    const k = onLeft ? i : i - left
    const y = of === 1 ? 330 : of === 2 ? 230 + k * 190 : 200 + k * 130
    const end = points[(onLeft ? 0 : 3) + (of === 1 ? 1 : of === 2 ? k * 2 : k)]
    return { text, onLeft, y, d: onLeft ? `M262 ${y}H290L${end.join(' ')}` : `M538 ${y}H510L${end.join(' ')}`, end }
  })
  return (
    <>
      <Picture>
        <Ground fill="var(--white)" />
        <path d={path([[0, 0], [800, 0], [800, 108], [0, 108]])} fill="var(--dark)" />
        <g transform={n ? undefined : 'translate(-80 -52) scale(1.2)'}>{draw()}</g>
        {spots.map((p, i) => (
          <g key={i} className={s.lead} style={{ '--i': i }}>
            <path d={p.d} pathLength="1" fill="none" stroke="var(--dark)" strokeWidth="5" />
            <circle cx={p.end[0]} cy={p.end[1]} r="9" fill="var(--white)" stroke="var(--dark)" strokeWidth="5" />
          </g>
        ))}
      </Picture>
      <h3 className={s.lesson} dir="auto" style={fit(card.name, { max: 6.4, min: 3.7, width: 80, rows: card.name.length > 34 ? 2 : 1 })}>
        {card.name}
      </h3>
      {n > 0 && (
        <ul>
          {spots.map((p, i) => (
            <li key={i} className={p.onLeft ? s.leftLabel : s.rightLabel} dir="auto" style={{ top: `${(p.y / 600) * 100}%`, ...even }}>
              {p.text}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// ---- the archive ----

function Certificate({ card }) {
  const ink = ['var(--teal)', 'var(--red)', 'color-mix(in srgb, var(--yellow) 78%, var(--dark))'][card.tint % 3]
  const seal = ['var(--red)', 'var(--teal)', 'var(--red)'][card.tint % 3]
  const wave = (x0, x1, y, h) => {
    let d = `M${x0} ${y}`
    for (let x = x0; x < x1; x += 40) d += `Q${x + 10} ${y - h} ${x + 20} ${y}T${x + 40} ${y}`
    return d
  }
  return (
    <>
      <Picture>
        <Ground fill="var(--dark)" />
        {/* the edges of the film it was kept on */}
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} fill="var(--white)" opacity=".8">
            <path d={box(22, 14 + i * 66, 26, 36)} />
            <path d={box(752, 14 + i * 66, 26, 36)} />
          </g>
        ))}
        <path d={box(84, 44, 632, 512)} fill="var(--white)" />
        <path d={box(104, 64, 592, 472)} fill="none" stroke={ink} strokeWidth="10" />
        <path d={box(120, 80, 560, 440)} fill="none" stroke={ink} strokeWidth="3" />
        {[-6, 0, 6].map((o) => (
          <g key={o} fill="none" stroke={ink} strokeWidth="2.5">
            <path d={wave(200, 600, 128 + o, 26)} />
            <path d={wave(200, 600, 128 + o, -26)} />
          </g>
        ))}
        {[[120, 80, 0], [680, 80, 90], [680, 520, 180], [120, 520, 270]].map(([x, y, a]) => (
          <path key={a} d="M0 0H52A52 52 0 0 1 0 52Z" fill={ink} transform={`translate(${bow(x, y).join(' ')}) rotate(${a})`} />
        ))}
        <path d="M374 452L352 536L382 520L400 546V452ZM426 452L448 536L418 520L400 546V452Z" fill={seal} opacity=".75" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx="400" cy="404" r="11" fill={seal} transform={`rotate(${i * 30} 400 442)`} />
        ))}
        <circle cx="400" cy="442" r="38" fill={seal} />
        <path d="M400 418L406.500 434L423 435L410 446L414.500 462L400 453L385.500 462L390 446L377 435L393.500 434Z" fill="var(--white)" />
      </Picture>
      <div className={s.certificate}>
        <h3 dir="auto" style={fit(card.title, { max: 6.6, min: 3.9, width: 60, rows: 3 })}>
          {card.title}
        </h3>
        {card.by && (
          <p dir="auto" style={fit(card.by, { max: 4.4, min: 3.6, width: 58, rows: 2 })}>
            {card.by}
          </p>
        )}
        {card.when && <p>{card.when}</p>}
        <Out url={card.url} />
      </div>
    </>
  )
}

// ---- the two chairs ----

function Answer({ card, at }) {
  const flip = at % 2 === 0
  return (
    <>
      <Picture>
        <Ground fill="color-mix(in srgb, var(--red) 44%, var(--dark))" />
        <g transform={flip ? 'translate(800 0) scale(-1 1)' : undefined}>
          <ellipse cx="400" cy="592" rx="420" ry="46" fill="var(--dark)" opacity=".4" />
          <path className={s.beam} d="M646 300L470 600H820V600Z" fill="var(--yellow)" opacity=".34" />
          <Chair fill="var(--white)" transform="translate(736 368) scale(-.98 .98)" />
          <path d="M376 500H464M420 500V584M396 586H444" stroke="var(--dark)" strokeWidth="9" fill="none" />
          <path d="M406 466H434L430 496H410Z" fill="var(--white)" />
          <g opacity=".7">
            <Chair fill="var(--teal)" transform="translate(84 384) scale(.92)" />
          </g>
        </g>
      </Picture>
      <div className={s.answer}>
        <h3 style={fit(card.ask, { max: 6, min: 4.4, width: 80, rows: 1 })}>{card.ask}</h3>
        <p dir="auto" style={fit(card.text, { max: 5.6, min: 4.3, width: 80, rows: 5 })}>
          {card.text}
        </p>
      </div>
    </>
  )
}

// ---- goodnight ----

function Address({ card, m }) {
  return (
    <>
      <Picture>
        <Ground fill="var(--dark)" />
        <path d={path([[0, 330], [800, 330], [800, 600], [0, 600]])} fill="color-mix(in srgb, var(--teal) 34%, var(--dark))" />
        <path d={path([[0, 470], [800, 470], [800, 600], [0, 600]])} fill="color-mix(in srgb, var(--teal) 62%, var(--dark))" />
        <circle cx="608" cy="102" r="46" fill="var(--yellow)" />
        <circle cx="588" cy="90" r="42" fill="var(--dark)" />
        <g fill="var(--white)">
          {[[40, 104], [300, 26], [480, 44], [520, 150], [700, 130], [764, 210], [30, 300], [690, 40]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" />
          ))}
        </g>
        <path d="M0 600V540H70V506H150V548H210L262 510L314 548H380V600ZM470 600V546H540V500H600V546H660L706 512L752 546H800V600Z" fill="var(--dark)" />
        <rect x="560" y="520" width="18" height="22" fill="var(--yellow)" />
        <path d={box(64, 176, 672, 330)} fill="var(--white)" />
        <path d={path([[64, 176], [736, 176], [736, 190], [64, 190]])} fill="var(--red)" />
        <path d={path([[64, 492], [736, 492], [736, 506], [64, 506]])} fill="var(--teal)" />
        <path d={box(636, 204, 74, 84)} fill="var(--yellow)" stroke="var(--dark)" strokeWidth="4" strokeDasharray="7 5" />
        <text x="672" y="260" textAnchor="middle" fill="var(--dark)" style={{ fontFamily: 'var(--title)', fontSize: 34 }}>
          {m.letters}
        </text>
        <path d="M520 226Q540 214 560 226T600 226T640 226M520 244Q540 232 560 244T600 244T640 244M520 262Q540 250 560 262T600 262T640 262" fill="none" stroke="var(--dark)" strokeWidth="4" opacity=".5" />
      </Picture>
      <div className={s.goodnight}>
        <h2>{m.channels[m.channels.length - 1].title}</h2>
        <p>That is all for now. Do write in.</p>
      </div>
      <div className={s.envelope}>
        <p className={s.to} dir="auto" style={fit(card.name, { max: 5, min: 3.8, width: 48, rows: 1 })}>
          {card.name}
        </p>
        {card.where && <p dir="auto">{card.where}</p>}
        <ul data-count={card.links.length}>
          {card.links.map(([k, text, href]) => (
            <li key={href}>
              <a href={href}>
                <span>{k}</span>
                {text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

const KINDS = { test: Test, station: Station, title: Title, headline: Headline, report: Report, stand: Stand, diagram: Diagram, certificate: Certificate, answer: Answer, address: Address }

export default function Card(props) {
  const Kind = KINDS[props.card.type]
  return (
    <div className={s.card} data-type={props.card.type}>
      <Kind {...props} />
    </div>
  )
}
