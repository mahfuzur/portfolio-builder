// The whole conversation written out: what is read without scripts, printed, or asked for as plain text.
import { chapters } from './story'
import s from './novel.module.css'

const Lines = ({ of }) =>
  of.map((line, i) => (
    <div key={i}>
      <p dir="auto">
        {line.text}
        {line.link && (
          <>
            {' '}
            <a href={line.link.href} dir="ltr">
              {line.link.text}
            </a>
          </>
        )}
      </p>
      {line.rows?.map(([name, text], k) => (
        <p key={k} dir="auto">
          <b>{name}:</b> {text}
        </p>
      ))}
    </div>
  ))

export default function Transcript({ story, children }) {
  const { scenes, contact, name } = story
  const hello = scenes.hello.parts.flat()
  return (
    <main className={s.transcript} data-vn-text="">
      {children}
      <h1 dir="auto">{name}</h1>
      <Lines of={hello.slice(0, -1)} />
      {chapters(story).map((c) => (
        <section key={c.id}>
          <h2 dir="auto">{c.q}</h2>
          {/* with every answer written out below, there is nothing to choose from */}
          {!c.more.length && <Lines of={c.parts.flat()} />}
          {c.more.map((m) => (
            <section key={m.id}>
              <h3 dir="auto">{m.q}</h3>
              <Lines of={m.parts.flat()} />
            </section>
          ))}
        </section>
      ))}
      {contact.length > 0 && (
        <section>
          <h2>How do I reach you?</h2>
          <ul>
            {contact.map(([k, text, href], i) => (
              <li key={i}>
                <bdi>{k}</bdi>:{' '}
                <a href={href} dir="ltr">
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
