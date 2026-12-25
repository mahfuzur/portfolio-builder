// "Read as a page": the same questions and answers as a plain document.
import { useEffect, useRef } from 'react'
import Card from './Cards'
import { initials } from './talk'
import { place } from '../../lib/format'
import s from './chat.module.css'

function Answer({ messages }) {
  const texts = messages.filter((m) => m.kind === 'text')
  const cards = messages.filter((m) => m.kind !== 'text')
  return (
    <>
      {texts.map((m, i) => (
        <p key={i}>
          <bdi>{m.text}</bdi>
        </p>
      ))}
      {cards.length > 0 && (
        <div className={s.pageCards}>
          {cards.map((m, i) => (
            <Card key={i} m={m} tone={i} />
          ))}
        </div>
      )}
    </>
  )
}

export default function PlainPage({ all, resume, intro }) {
  const head = useRef(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }, [])
  const { name, label, location } = resume.basics
  const facts = [label, place(location)].filter(Boolean)
  return (
    <main className={s.page}>
      <nav className={s.pageNav} aria-label="This page">
        <a href="#talk">Back to the conversation</a>
        <button type="button" onClick={() => window.print()}>
          Print or save it
        </button>
      </nav>
      <header className={s.pageHead}>
        <span className={s.badge} aria-hidden="true">
          {initials(name)}
        </span>
        <div>
          <h1 ref={head} tabIndex={-1}>
            <bdi>{name}</bdi>
          </h1>
          {facts.map((f) => (
            <p key={f} className={s.pageFact} dir="auto">
              {f}
            </p>
          ))}
          {intro && (
            <p className={s.pageIntro} dir="auto">
              {intro}
            </p>
          )}
        </div>
      </header>
      {all.map((a) => (
        <section key={a.id} className={s.pagePart}>
          <h2>
            <bdi>{a.q}</bdi>
          </h2>
          <div>
            <Answer messages={a.messages} />
            {a.more.map((b) => (
              <section key={b.id}>
                <h3>
                  <bdi>{b.q}</bdi>
                </h3>
                <Answer messages={b.messages} />
              </section>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
