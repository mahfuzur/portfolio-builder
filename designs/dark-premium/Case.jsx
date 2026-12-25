import Drawing from './Drawing'
import { isLatin } from './model'
import s from './dark.module.css'

export const Cross = () => <i className={s.cross} aria-hidden="true" />

// A box with a one-pixel border the lamp can catch. `as` makes it a button when it opens something.
export function Panel({ as: As = 'div', className = '', children, ...rest }) {
  return (
    <As className={`${s.panel} ${className}`} {...rest}>
      <i className={s.edge} data-lit="" aria-hidden="true" />
      <span className={s.face}>{children}</span>
    </As>
  )
}

// The closed state of a case: its drawing, what the drawing says, and the way in.
export function Preview({ c, open, onOpen, rtl, hero, className = '' }) {
  const can = c.blocks.length > 0
  const inside = (
    <>
      <Drawing of={c.drawing} rtl={rtl} />
      <span className={s.foot}>
        <span className={s.caption}><bdi>{c.drawing.caption}</bdi></span>
        {can && (
          <span className={s.more}>
            Open <Cross />
          </span>
        )}
      </span>
    </>
  )
  if (!can) return <Panel className={`${s.preview} ${className}`}>{inside}</Panel>
  return (
    <Panel
      as="button"
      type="button"
      className={`${s.preview} ${className}`}
      data-opener={hero ? undefined : c.id}
      aria-label={`Open ${c.title}`}
      aria-expanded={open}
      aria-controls={`${c.id}-case`}
      onClick={(e) => onOpen(c.id, e.currentTarget)}
    >
      {inside}
    </Panel>
  )
}

const Lead = ({ text }) => {
  const parts = text.split(/\n\s*\n/)
  // the serif is for a line or two; a long text is easier to read in the sans
  const serif = parts[0].length <= 240 && isLatin(parts[0])
  return (
    <>
      <p className={serif ? s.lead : s.leadSans}><bdi>{parts[0]}</bdi></p>
      {parts.slice(1).map((p, i) => (
        <p key={i}>
              <bdi>{p}</bdi>
            </p>
      ))}
    </>
  )
}

function Block({ b, onGo }) {
  return (
    <section className={s.block} data-fade="">
      <i className={s.edge} data-lit="" aria-hidden="true" />
      <div className={s.blockFace}>
        <h3>{b.label}</h3>
        <div className={s.blockText}>
          {b.lead && <Lead text={b.lead} />}
          {b.paras?.map((p, i) => (
            <p key={i}>
              <bdi>{p}</bdi>
            </p>
          ))}
          {b.quote && <p className={isLatin(b.quote) ? s.lead : s.leadSans}><bdi>{b.quote}</bdi></p>}
          {b.points?.length > 0 && (
            <ul className={s.points}>
              {b.points.map((p, i) => (
                <li key={i}>
                  <bdi>{p}</bdi>
                </li>
              ))}
            </ul>
          )}
          {b.facts?.length > 0 && (
            <dl className={s.facts}>
              {b.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    <bdi>{v}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {b.side && (
            <div className={s.side}>
              <p className={s.sideName}>{b.side.url ? <a href={b.side.url}>{b.side.name}</a> : <bdi>{b.side.name}</bdi>}</p>
              {b.side.description && <p><bdi>{b.side.description}</bdi></p>}
            </div>
          )}
          {b.cases?.length > 0 && (
            <ul className={s.links}>
              {b.cases.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => onGo(c.id)}>
                    <span>
                      <bdi>{c.title}</bdi>
                    </span>
                    <small>
                      <bdi>{c.when}</bdi>
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {b.links?.length > 0 && (
            <ul className={s.links}>
              {b.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>
                    <bdi>{l.text}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

// The opened case. It sits in the page beside its preview, shown in place when scripts are off,
// and grows from the preview's own rectangle when they are on.
// `own` says that nothing beside it already carries its title.
export function Sheet({ c, open, own, onClose, onGo, rtl }) {
  if (!c.blocks.length) return null
  return (
    <article id={`${c.id}-case`} className={s.sheet} data-open={open ? '' : undefined} data-own={own ? '' : undefined} role="region" aria-labelledby={`${c.id}-title`}>
      <i className={s.edge} data-lit="" aria-hidden="true" />
      <div className={s.sheetFace}>
        <i className={s.pool} aria-hidden="true" />
        <div className={s.scroll} data-scroll="">
          <div className={s.inner} data-inner="">
            <div className={s.bar} data-fade="">
              <span>{c.no}</span>
              <span>{c.kindLabel}</span>
              <span>{c.when && <bdi>{c.when}</bdi>}</span>
            </div>
            <header className={s.head} data-art={c.drawing ? '' : undefined}>
              <div data-fade="">
                <h2 id={`${c.id}-title`} tabIndex={-1} data-long={c.title.length > 34 ? '' : undefined}>
                  <bdi>{c.title}</bdi>
                </h2>
                {c.sub && (
                  <p>
                    <bdi>{c.sub}</bdi>
                  </p>
                )}
              </div>
              {c.drawing && open && (
                <div className={s.art}>
                  <div className={s.artBox} data-artbox="">
                    <Drawing of={c.drawing} rtl={rtl} labels={false} />
                  </div>
                </div>
              )}
            </header>
            <div className={s.blocks} data-n={Math.min(c.blocks.length, 3)}>
              {c.blocks.map((b, i) => (
                <Block key={i} b={b} onGo={onGo} />
              ))}
            </div>
          </div>
        </div>
        <button type="button" className={s.close} onClick={onClose} data-close="">
          Close <Cross />
        </button>
      </div>
    </article>
  )
}
