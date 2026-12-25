// The sheet itself. It is drawn twice: once to use, and once more, three times as large, under the loupe.
// The enlarged copy is a picture of the first one: hidden from readers, with nothing in it to press.
import Marks from './pencil'
import Shutter from './Shutter'
import Still from './Still'
import { isOther } from './model'
import s from './contact-sheet.module.css'

const face = (text, base = '') => (isOther(text) ? `${base} ${s.other}` : base)

// as many terms as the margin holds, and how many are left
function margin(words, room = 82) {
  const out = []
  let used = 0
  for (const w of words) {
    if (out.length && used + w.length > room) break
    out.push(w)
    used += w.length + 2
  }
  return [out, words.length - out.length]
}

function Picture({ frame, pics, id, broken, onBroken }) {
  if (frame.photo && !broken) return <img className={s.photo} src={frame.photo} alt="" onError={onBroken} draggable="false" style={frame.item ? undefined : { transform: `scale(${1.08 + (frame.n % 4) * 0.05}) translate(${(frame.n % 3) - 1}%, ${(frame.n % 5) - 2}%)` }} />
  const url = pics[frame.key]
  return url ? <img src={url} alt="" draggable="false" /> : <Still scene={frame.scene} id={id} />
}

export default function Sheet({ m, sheet, pics, edge, lens, current, focused, blink, onOpen, onFocus, onBlur, broken, onBroken, buttons, children }) {
  const strips = m.sheets[sheet] || []
  const Name = lens ? 'p' : 'h1'
  const Role = lens ? 'p' : 'h2'
  const long = m.name.length > 40
  const first = m.name.length > 22 ? s.nameLong : ''
  return (
    <div className={s.sheet} data-lens={lens || undefined}>
      <header className={s.top}>
        <Name className={long ? s.typed : face(m.name, `${s.name} ${first}`)}>{m.name}</Name>
        {m.line && <p className={face(m.line, s.line)}>{m.line}</p>}
        {m.sheets.length > 1 && (
          <p className={s.which}>
            sheet {sheet + 1} of {m.sheets.length}
          </p>
        )}
      </header>

      {strips.map((strip) => {
        const [words, more] = margin(strip.words || [])
        return (
          <section key={strip.key} className={s.strip} aria-label={lens ? undefined : [strip.role, strip.at, strip.when].filter(Boolean).join(', ')}>
            <div className={s.label}>
              <p className={s.roll}>roll {strip.roll}</p>
              <Role className={face(strip.role, `${s.role} ${strip.role.length > 44 ? s.roleLong : ''}`)}>{strip.role}</Role>
              {(strip.at || strip.when) && (
                <p className={face(strip.at, s.at)}>
                  {strip.at}
                  {strip.at && strip.when && ', '}
                  {strip.when && <bdi dir="ltr" className={s.keep}>{strip.when}</bdi>}
                </p>
              )}
            </div>
            <ol className={s.film}>
              {strip.frames.map((frame, f) => {
                const { item } = frame
                const shut = item && blink?.id === item.id ? blink.move : null
                const inside = (
                  <>
                    <Picture frame={frame} pics={pics} id={`${lens ? 'l' : 's'}${strip.roll}-${f}`} broken={broken} onBroken={onBroken} />
                    {shut && <Shutter move={shut} />}
                  </>
                )
                return (
                  <li key={f} className={s.cell} data-filler={item ? undefined : ''} aria-hidden={item || lens ? undefined : true} data-cell={item && !lens ? item.id : undefined}>
                    <div className={s.stock} aria-hidden="true">
                      <span className={s.print}>{f % 2 ? `roll ${strip.roll}` : edge}</span>
                      <span className={s.number}>{frame.n}</span>
                      <span className={s.half}>▸{frame.n}A</span>
                    </div>
                    {item && !lens ? (
                      <button
                        type="button"
                        id={`frame-${item.id}`}
                        className={s.frame}
                        ref={(el) => {
                          if (el) buttons.current.set(item.id, el)
                          else buttons.current.delete(item.id)
                        }}
                        tabIndex={item.id === current ? 0 : -1}
                        onClick={() => onOpen(item.id)}
                        onFocus={(e) => onFocus(item.id, e.currentTarget)}
                        onBlur={onBlur}
                      >
                        {inside}
                        <span className={s.sr}>
                          {[item.name, item.sub, item.when].filter(Boolean).join(', ')}
                          {item.starred && '. Project, two stars'}
                          {item.crossed && '. Crossed out'}
                          {item.note && `. Pencilled note: ${item.note}`}. Open the print.
                        </span>
                      </button>
                    ) : (
                      <div className={s.frame} data-focused={item && item.id === focused ? '' : undefined}>
                        {inside}
                      </div>
                    )}
                    <Marks frame={frame} />
                    {(item?.note || frame.note) && (
                      <p className={face(item?.note || frame.note, s.note)} aria-hidden={lens ? undefined : true}>
                        {item?.note || frame.note}
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
            {words.length > 0 && (
              <p className={s.words}>
                {!lens && <span className={s.sr}>{strip.kind === 'about' ? 'Skills: ' : 'Used here: '}</span>}
                {words.map((w, i) => (
                  <span key={i} className={face(w)}>
                    {w}
                    {i < words.length - 1 ? ', ' : ''}
                  </span>
                ))}
                {more > 0 && <span> +{more}</span>}
              </p>
            )}
          </section>
        )
      })}

      <footer className={s.foot}>
        <div className={s.legend}>{children}</div>
        {m.contact.length > 0 && (
          <div className={s.stamp} data-two={m.contact.length > 1 || undefined}>
            <p className={s.stampName}>
              {m.name}
              {m.where && <span>{m.where}</span>}
            </p>
            <ul>
              {m.contact.map((c, i) => (
                <li key={i}>
                  {lens ? (
                    <span className={s.link}>
                      <span>{c.label}</span> <b>{c.text}</b>
                    </span>
                  ) : (
                    <a className={s.link} href={c.url}>
                      <span>{c.label}</span> <b>{c.text}</b>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </footer>
    </div>
  )
}
