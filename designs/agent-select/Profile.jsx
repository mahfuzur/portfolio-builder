// The right half of the screen: one role in full, or, once it is confirmed, the ways to write about it.
import Crest, { Mark } from './Crest'
import { isLatin, stem } from './model'
import s from './select.module.css'
import { plainUrl } from '../../lib/format'

// condensed capitals, unless the text is in a script that has none
export const caps = (text) => (isLatin(text) ? s.caps : '')

// The text again, with the words that earned a skill its slot marked out.
function Marked({ text, marks }) {
  if (!marks?.length) return text
  if (!isLatin(marks[0])) {
    const [before, ...after] = text.split(marks[0])
    return after.length ? (
      <>
        {before}
        <mark>{marks[0]}</mark>
        {after.join(marks[0])}
      </>
    ) : (
      text
    )
  }
  return text.split(/([\p{L}\p{M}\p{N}+#]+)/u).map((bit, i) => (i % 2 && marks.includes(stem(bit)) ? <mark key={i}>{bit}</mark> : bit))
}

// long titles, and titles with one long word, step down
const size = (text) => {
  const longest = Math.max(...text.split(/[\s-]+/).map((w) => w.length))
  return text.length > 40 || longest > 13 ? 'small' : text.length > 22 || longest > 11 ? 'medium' : 'large'
}

export function Role({ role, roles, slot, onSlot, onRole }) {
  const picked = role.slots[slot]
  const bare = !role.account.length && !role.slots.length && !role.notes.length
  const nameOf = (id) => roles.find((r) => r.id === id)
  const allNamesOnly = role.rest.every((x) => !x.line)
  return (
    <article className={s.role} data-bare={bare || undefined} aria-labelledby={`${role.id}-title`}>
      <header className={s.head} data-size={size(role.title)}>
        <Crest letters={role.letters} frame={role.frame} ring className={s.big} />
        <div>
          <h2 id={`${role.id}-title`} className={caps(role.title)} dir="auto">
            {role.title}
          </h2>
          {role.facts.length > 0 && (
            <p className={s.facts}>
              {role.facts.map((f, i) => (
                <span key={i}>
                  <bdi>{f}</bdi>
                </span>
              ))}
            </p>
          )}
        </div>
      </header>

      {role.account.length > 0 && (
        <div className={s.account} dir="auto">
          {role.account.map((p, i) => (
            <p key={i}>
              <Marked text={p} marks={picked && !picked.line ? picked.marks : null} />
            </p>
          ))}
        </div>
      )}

      {role.slots.length > 0 && (
        <section className={s.loadout} aria-labelledby={`${role.id}-loadout`}>
          <div className={s.loadHead}>
            <h3 id={`${role.id}-loadout`} className={s.caps}>
              Loadout
            </h3>
            {picked?.also.length > 0 && (
              <p className={s.also}>
                <span>Seen again in</span>
                {picked.also.slice(0, 2).map((id) => (
                  <button key={id} type="button" onClick={() => onRole(id)} dir="auto">
                    {nameOf(id).short}
                  </button>
                ))}
              </p>
            )}
          </div>
          <ul data-count={role.slots.length}>
            {role.slots.map((x, i) => (
              <li key={i}>
                <button type="button" className={`${s.slot} ${s.cut}`} aria-pressed={i === slot} data-slot={i} onClick={() => onSlot(i === slot ? -1 : i)}>
                  <Mark of={x.title} />
                  <span className={s.slotText}>
                    {x.title && (
                      <span className={`${s.slotName} ${caps(x.title)}`} dir="auto">
                        {x.title}
                      </span>
                    )}
                    {x.line && (
                      <span className={s.slotLine} dir="auto">
                        <Marked text={x.line} marks={i === slot ? x.marks : null} />
                      </span>
                    )}
                    {!x.line && x.also.length > 0 && <span className={s.slotLine}>Also in {nameOf(x.also[0]).short}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {role.rest.length > 0 &&
            (allNamesOnly ? (
              <p className={s.rest}>
                <span>Also carried:</span> {role.rest.map((x) => x.title).join(', ')}
              </p>
            ) : (
              <ul className={s.restList}>
                {role.rest.map((x, i) => (
                  <li key={i} dir="auto">
                    {x.title && x.line && <b>{x.title}: </b>}
                    {x.line || x.title}
                  </li>
                ))}
              </ul>
            ))}
        </section>
      )}

      {role.notes.length > 0 && (
        <dl className={s.notes} data-count={role.notes.length}>
          {role.notes.map(([k, v]) => (
            <div key={k}>
              <dt className={s.caps}>{k}</dt>
              <dd dir="auto">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {role.links.length > 0 && (
        <p className={s.links}>
          {role.links.map(([name, url], i) => (
            <a key={i} href={url} aria-label={`${name}: ${plainUrl(url)}`} dir="ltr">
              {plainUrl(url)}
            </a>
          ))}
        </p>
      )}
      <div className={s.hatch} aria-hidden="true" />
    </article>
  )
}

export function Sealed({ role, contact, firstLink }) {
  const mail = contact.some((c) => c.kind === 'email')
  return (
    <article className={s.sealed} aria-labelledby="sealed-title">
      <div className={s.stamp}>
        <Crest letters={role.letters} frame={role.frame} ring className={s.big} />
      </div>
      <h2 id="sealed-title" className={caps(role.subject)} dir="auto" data-size={size(role.subject)}>
        {role.subject}
      </h2>
      <p className={s.confirmed}>
        <bdi>{mail ? 'Confirmed. An email from here carries this role as its subject.' : 'Confirmed. Here is where to get in touch about it.'}</bdi>
      </p>
      <Contact contact={contact} subject={role.subject} firstLink={firstLink} />
    </article>
  )
}

export function Contact({ contact, subject, firstLink }) {
  return (
    <ul className={s.contact}>
      {contact.map((c, i) => (
        <li key={i}>
          <a ref={i ? undefined : firstLink} className={s.cut} href={c.kind === 'email' && subject ? `${c.href}?subject=${encodeURIComponent(subject)}` : c.href}>
            <span className={s.caps}>{c.label}</span>
            <span className={s.address}>
              <bdi dir="ltr">{c.text}</bdi>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
