import Sketch from './Sketch'
import * as d from './scenes'
import { describe, mark, study } from './library'
import { host, plainUrl } from '../../lib/format'
import { Out, Sticky, Tape, Title } from './Bits'
import { script } from './model'
import Route from './Route'
import s from './sketchbook.module.css'

// which handwriting a text can be set in
const hand = (text) => ({ 'data-script': script(text) || undefined })
// a handwritten line for something short, plain type for anything longer
const Words = ({ children }) => (
  <p className={s.words} {...hand(children)}>
    {children}
  </p>
)

const Desk = ({ page }) => (
  <>
    <Sketch draw={d.deskFor(page.view)} w={508} h={652} seed={11} time={2.4} label={d.deskText(page.view)} className={s.desk} />
    <Sticky className={s.noteHello}>
      <span dir="ltr">You can draw in here. Pick up a pencil!</span>
    </Sticky>
  </>
)

function TitlePage({ page }) {
  const { name, drawn, label, where, hello } = page
  return (
    <>
      <p className={s.belongs}>This sketchbook belongs to</p>
      <h1 className={s.name}>
        {drawn ? (
          <>
            <span className={s.hidden}>{name}</span>
            <Sketch draw={drawn.draw} w={476} h={drawn.height} seed={5} time={2.2} />
          </>
        ) : (
          <span className={s.plainName} style={{ '--size': `${Math.max(38, Math.min(92, 900 / Math.max(1, name.length)))}px` }} {...hand(name)}>
            {name}
          </span>
        )}
      </h1>
      {label && (
        <p className={s.label2} {...hand(label)}>
          {label}
        </p>
      )}
      {where && (
        <p className={s.where} {...hand(where)}>
          {where}
        </p>
      )}
      {hello.map((h, i) => (
        <p key={i} className={h.note ? s.hello : s.copy} {...(h.note ? hand(h.text) : {})}>
          {h.text}
        </p>
      ))}
      {!hello.length && (
        <div className={s.underNote} aria-hidden="true">
          <Sketch draw={d.smile} w={100} h={100} seed={8} time={1} />
        </div>
      )}
    </>
  )
}

const BLOCK = {
  title: (b) => (
    <Title seed={21 + b.text.length} {...hand(b.text)}>
      {b.text}
    </Title>
  ),
  head: (b) => (
    <h3 className={s.head} {...hand(b.text)}>
      {b.text}
    </h3>
  ),
  when: (b) => (
    <p className={s.when} {...hand(b.text)}>
      {b.text}
    </p>
  ),
  text: (b) => (b.note ? <Words>{b.text}</Words> : <p className={s.copy}>{b.text}</p>),
  point: (b) => <p className={s.point}>{b.text}</p>,
  line: (b) => <p className={s.line}>{b.text}</p>,
  tags: (b) => (
    <ul className={s.tags}>
      {b.items.map((t, i) => (
        <li key={i} {...hand(t)}>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  ),
  link: (b) => (
    <p className={s.link} {...hand(b.text)}>
      <Out href={b.url}>{b.text}</Out>
    </p>
  ),
  sticky: (b) => (
    <Sticky className={s.noteNext} tone="blue">
      <b>Next:</b> <span {...hand(b.text)}>{b.text}</span>
    </Sticky>
  ),
  card: (b) => (
    <div className={s.card}>
      <Tape className={s.tapeC} />
      <p className={s.cardWhat}>On the side</p>
      <h3 {...hand(b.name)}>{b.name}</h3>
      {b.text && <p className={s.copy}>{b.text}</p>}
      {b.url && (
        <p className={s.link}>
          <Out href={b.url}>See it at {host(b.url)}</Out>
        </p>
      )}
    </div>
  ),
  row: (b) => (
    <article className={s.row}>
      <Sketch draw={mark(b.sketch, b.seed)} w={120} h={100} seed={b.seed % 50} time={1.2} />
      <div>
        <h3 {...hand(b.name)}>{b.name}</h3>
        {b.when && <p className={s.stopWhen}>{b.when}</p>}
        {b.text && <p className={s.rowText}>{b.text}</p>}
        {b.url && (
          <p className={s.rowLink}>
            <Out href={b.url} aria-label={`${b.name}: ${plainUrl(b.url)}`}>
              {host(b.url)}
            </Out>
          </p>
        )}
      </div>
    </article>
  ),
  skill: (b) => (
    <div className={s.skill} data-colour={b.colour} onPointerEnter={(e) => lift(e, b.i, true)} onPointerLeave={(e) => lift(e, b.i, false)}>
      <h3 {...hand(b.name)}>{b.name}</h3>
      {b.items.length > 0 && <p {...hand(b.items.join(''))}>{b.items.join(', ')}</p>}
    </div>
  ),
}
// pointing at a kind of skill lifts its pencil out of the row
const lift = (e, i, on) => {
  const el = e.currentTarget.closest('[data-book]').querySelector(`[data-pencil="${i}"]`)
  if (on) el.dataset.up = ''
  else delete el.dataset.up
}

const Blocks = ({ blocks }) =>
  blocks.map((b, i) => {
    const Block = BLOCK[b.k]
    return <Block key={i} {...b} />
  })

const Flow = ({ page }) => <Blocks blocks={page.blocks} />

const Plan = ({ page }) => (
  <>
    <Sketch draw={d.plan} w={472} h={290} seed={24} className={s.plan} />
    <Blocks blocks={page.blocks} />
  </>
)

const Drawing = ({ page }) => <Sketch draw={study(page.sketch, page.seed)} w={472} h={690} seed={(page.seed % 200) + 1} time={2.3} label={describe(page.sketch)} className={s.study} />

const RoutePage = ({ page, rtl, pad }) => <Route {...page} rtl={rtl} pad={pad} />

const Pencils = ({ page }) => (
  <div className={s.pencils} aria-hidden="true">
    {page.kinds.map((k) => (
      <div key={k.i} data-pencil={k.i}>
        <Sketch draw={d.pencil(k.colour, k.tall, k.i * 7)} w={64} h={k.tall} seed={52 + k.i} time={1.8} />
        <span style={{ fontSize: k.label }} {...hand(k.name)}>
          {k.name}
        </span>
      </div>
    ))}
  </div>
)

const Tangle = ({ page }) => (
  <>
    <div className={s.way} data-side="L" aria-hidden="true">
      <Sketch draw={d.tangle(page.y)} w={620} h={800} seed={22} time={2.4} still />
    </div>
    <Sketch draw={d.smallTangle} w={472} h={260} seed={22} className={s.smallTangle} still />
  </>
)

const Links = ({ page }) => (
  <>
    <Title seed={101}>{page.title}</Title>
    <div className={s.way} data-side="R" aria-hidden="true">
      <Sketch draw={d.string(page.ys)} w={620} h={800} seed={23} time={2.4} still />
    </div>
    <ul className={s.links}>
      {page.links.map((l, i) => (
        <li key={i} style={{ '--y': `${page.ys[i]}px`, '--size': `${l.size}px` }}>
          <span className={s.linkName} {...hand(l.label)}>
            {l.label}
          </span>
          <Out href={l.url} {...hand(l.text)}>
            {l.text}
          </Out>
          <Sketch draw={d.rule} w={300} h={12} seed={102 + i} stretch still className={s.linkRule} time={0.8} />
        </li>
      ))}
    </ul>
  </>
)

const Blank = ({ page }) => (
  <div className={s.blank}>
    {page.first && (
      <>
        <h2 dir="ltr">This page is yours</h2>
        <p dir="ltr">It is blank on purpose. Pick up a pencil and finish the drawing. It stays in your browser, and nobody else sees it.</p>
      </>
    )}
    <Sketch draw={d.STARTS[page.start % d.STARTS.length]} w={472} h={300} seed={95 + page.start} still />
  </div>
)

export const KINDS = { desk: Desk, title: TitlePage, plan: Plan, flow: Flow, drawing: Drawing, route: RoutePage, pencils: Pencils, tangle: Tangle, links: Links, blank: Blank }
