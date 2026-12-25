// The page as it is built: every menu printed as a heading with its rows and help texts.
// Scripts replace it within a moment; without them it is what a visitor reads.
import { T } from './glyphs'
import s from './boot-screen.module.css'

const Row = ({ r }) => {
  const extra = (r.prose ? [] : r.help).filter((t) => t !== r.value)
  return (
    <li>
      <p>
        {r.label}
        {r.value && ': '}
        {r.value && (r.href ? <a href={r.href}><T>{r.value}</T></a> : <T>{r.value}</T>)}
        {!r.value && r.href && <a href={r.href}> link</a>}
      </p>
      {r.sub && !r.lines && <p><T>{r.sub}</T></p>}
      {extra.length > 0 && (r.lines ? <p><T>{extra.join(', ')}</T></p> : extra.map((t, i) => <p key={i} className={s.sheetHelp}><T>{t}</T></p>))}
      {r.screen && !r.lines && (
        <ul>
          {r.screen.rows.filter((x) => x.prose || x.href).map((x, i) => (
            <li key={i}>{x.href ? <a href={x.href}><T>{x.value}</T></a> : <T>{x.value}</T>}</li>
          ))}
        </ul>
      )}
    </li>
  )
}

export default function Sheet({ m }) {
  return (
    <div className={s.sheet}>
      <noscript>
        <style>{`.${s.sheet}{animation:none!important;visibility:visible!important}`}</style>
      </noscript>
      <h1><T>{m.name}</T></h1>
      {m.menus.map((x) => (
        <section key={x.id}>
          <h2>{x.title}</h2>
          <ul>
            {x.rows.filter((r) => !r.off && !r.action).map((r, i) => (
              <Row key={i} r={r} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
