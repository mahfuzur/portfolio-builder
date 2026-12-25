// The enlargement: a white-bordered print laid over the table, its picture, its caption and its story.
import { useEffect, useRef } from 'react'
import Shutter from './Shutter'
import Still from './Still'
import { isOther } from './model'
import s from './print.module.css'

const Words = ({ label, list }) =>
  list?.length > 0 && (
    <p className={s.words}>
      <span>{label}</span> {list.join(', ')}
    </p>
  )

// years read from left to right in every script
const When = ({ of }) =>
  (of.sub || of.when) && (
    <p className={s.sub}>
      {of.sub}
      {of.sub && of.when && ', '}
      {of.when && <bdi dir="ltr">{of.when}</bdi>}
    </p>
  )

// the words of one print; also what a page without scripts lists under the sheet
export function Story({ item, heading: H = 'h2', id }) {
  return (
    <>
      <H id={id} className={`${s.title} ${item.kind === 'moment' ? s.said : ''}`} data-long={item.title.length > 34 || undefined}>
        {item.title}
      </H>
      <When of={item} />
      {item.body?.map((p, i) => (
        <p key={i} className={s.para}>
          {p}
        </p>
      ))}
      {item.points?.length > 0 && (
        <ul className={s.points}>
          {item.points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      {item.groups?.length > 0 && (
        <dl className={s.groups}>
          {item.groups.map((g, i) => (
            <div key={i}>
              <dt>{g.name}</dt>
              {g.words.length > 0 && <dd>{g.words.join(', ')}</dd>}
            </div>
          ))}
        </dl>
      )}
      {item.more?.map((x, i) => (
        <div key={i} className={s.more}>
          <h3>{x.title}</h3>
          <When of={x} />
          {x.body?.map((p, j) => (
            <p key={j}>{p}</p>
          ))}
          {x.points?.length > 0 && (
            <ul className={s.points}>
              {x.points.map((p, j) => (
                <li key={j}>{p}</li>
              ))}
            </ul>
          )}
          {x.link && (
            <a className={s.link} href={x.link.url}>
              {x.link.text}
            </a>
          )}
        </div>
      ))}
      <Words label="Subjects" list={item.words} />
      <Words label="Used here" list={item.used} />
      {item.from && (
        <p className={s.words}>
          <span>{item.from[0]}</span> {item.from[1]}
        </p>
      )}
      {item.link && (
        <a className={s.link} href={item.link.url}>
          {item.link.text}
        </a>
      )}
    </>
  )
}

export default function Print({ item, big, small, strip, count, index, move, broken, onClose, onStep, rtl }) {
  const box = useRef(null)
  const text = useRef(null)
  const back = useRef(null)
  const isOpen = Boolean(item)

  useEffect(() => {
    const el = box.current
    if (!el) return
    if (isOpen && !el.open) {
      el.showModal()
      back.current?.focus()
    }
    if (!isOpen && el.open) el.close()
  }, [isOpen])
  useEffect(() => {
    if (text.current) text.current.scrollTop = 0
    if (box.current) box.current.scrollTop = 0
  }, [item])

  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      onStep((e.key === 'ArrowRight') !== rtl ? 1 : -1)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      // beside the picture the story scrolls by itself, under it the whole print does
      const by = e.key === 'ArrowDown' ? 60 : -60
      text.current?.scrollBy(0, by)
      box.current?.scrollBy(0, by)
      e.preventDefault()
    }
  }
  const photo = item?.photo && !broken ? item.photo : ''
  return (
    <dialog
      ref={box}
      className={s.table}
      aria-labelledby="print-title"
      onKeyDown={onKey}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {item && (
        <div className={s.paper}>
          <figure className={s.left}>
            <div className={s.picture}>
              {photo || big || small ? <img className={photo ? s.photo : undefined} src={photo || big || small} alt="" /> : <Still scene={item.frame.scene} id="print" />}
              {move && <Shutter key={`${item.id}-${move}`} move={move} />}
            </div>
            <figcaption>
              <span className={s.code}>
                roll {strip.roll}, frame {item.frame.n}
              </span>
              {item.starred && (
                <span className={s.stars} role="img" aria-label="Two stars: a project">
                  ★★
                </span>
              )}
              {item.note && <span className={isOther(item.note) ? `${s.note} ${s.other}` : s.note}>{item.note}</span>}
            </figcaption>
          </figure>
          <div className={s.text} ref={text} >
            <Story item={item} id="print-title" />
          </div>
          <div className={s.bar}>
            <button type="button" onClick={onClose} ref={back}>
              Back to the sheet
            </button>
            {count > 1 && (
              <span className={s.steps}>
                <button type="button" onClick={() => onStep(-1)} aria-label="Previous print">
                  <i aria-hidden="true">←</i>
                </button>
                <span className={s.code}>
                  {index + 1}/{count}
                </span>
                <button type="button" onClick={() => onStep(1)} aria-label="Next print">
                  <i aria-hidden="true">→</i>
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </dialog>
  )
}
