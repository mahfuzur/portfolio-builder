import { useEffect, useMemo, useRef } from 'react'
import { fontVars } from './fonts'
import { makeIssue, scriptOf } from './issue'
import Piece from './Piece'
import { useFade, usePlace } from './reading'
import s from './weekly.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['paper', 'ink', 'rule', 'grey', 'tint']

// The numbered headlines. Read alone they are the argument, so nothing here is shortened.
function Contents({ issue }) {
  return (
    <>
      <ol className={s.list}>
        {issue.numbered.map((p) => (
          <li key={p.id}>
            <a href={`#${p.id}`} data-to={p.id}>
              <span className={s.listNo}>{p.no}</span> <span className={s.listLine}>{p.headline}</span>
            </a>
          </li>
        ))}
      </ol>
      {issue.others.length > 0 && (
        <p className={s.also}>
          {issue.others.map((p) => (
            <a key={p.id} href={`#${p.id}`} data-to={p.id}>
              {p.label}
            </a>
          ))}
        </p>
      )}
    </>
  )
}

export default function RedRuleWeekly({ resume, settings }) {
  const issue = useMemo(() => makeIssue(resume, settings), [resume, settings])
  const root = useRef(null)
  const tab = useRef(null)

  useFade(root, issue)
  usePlace(root, tab, issue)

  // the page behind the design is the same paper
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  return (
    <div ref={root} className={`${s.weekly} ${fontVars}`} style={style} dir={issue.script.rtl ? 'rtl' : 'ltr'} data-cased={issue.script.cased}>
      <a className={s.skip} href="#leader">
        Skip to the first piece
      </a>

      <header className={`${s.column} ${s.masthead}`}>
        <h1 className={s.title} data-cased={scriptOf(issue.name).cased}>
          {issue.name}
        </h1>
        {issue.standfirst && <p className={s.standfirst}>{issue.standfirst}</p>}
      </header>

      <nav id="contents" className={`${s.column} ${s.contents}`} aria-label="Contents" tabIndex={-1}>
        <Contents issue={issue} />
      </nav>

      {/* The same list, kept at the top edge. A plain details element, so it opens without scripts too. */}
      {issue.pieces.length > 1 && (
        <nav className={s.tab} aria-label="Contents, from where you are">
          <details ref={tab}>
            <summary>
              <span className={s.tabFace}>
                <span className={s.srOnly}>Contents. You are at </span>
                <span data-now="">{`1–${issue.numbered.length}`}</span>
              </span>
            </summary>
            <div className={s.sheet}>
              <div className={s.column}>
                <Contents issue={issue} />
              </div>
            </div>
          </details>
        </nav>
      )}

      <main>
        {issue.pieces.map((p) => (
          <Piece key={p.id} piece={p} />
        ))}
      </main>
    </div>
  )
}
