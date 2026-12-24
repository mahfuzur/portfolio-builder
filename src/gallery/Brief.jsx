// Draws a brief from the blocks lib/briefs.mjs makes of it.
import Link from 'next/link'
import s from './gallery.module.css'

const HEX = /^#[0-9a-f]{6}$/i

const Inline = ({ parts }) =>
  parts.map((p, i) => {
    if (p.b) return <strong key={i}>{p.b}</strong>
    if (p.link) return (
      <Link key={i} href={`/designs/${p.slug}`}>
        {p.link}
      </Link>
    )
    if (p.code)
      return HEX.test(p.code) ? (
        <span key={i} className={s.hex}>
          <i style={{ background: p.code }} />
          <code>{p.code}</code>
        </span>
      ) : (
        <code key={i}>{p.code}</code>
      )
    return p.t
  })

const Block = ({ block }) => {
  if (block.p) return (
    <p>
      <Inline parts={block.p} />
    </p>
  )
  if (block.ul)
    return (
      <ul>
        {block.ul.map((item, i) => (
          <li key={i}>
            <Inline parts={item} />
          </li>
        ))}
      </ul>
    )
  return (
    <div className={s.tableWrap}>
      <table>
        <thead>
          <tr>
            {block.head.map((c, i) => (
              <th key={i} scope="col">
                <Inline parts={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => (j === 0 ? <th key={j} scope="row"><Inline parts={c} /></th> : <td key={j}><Inline parts={c} /></td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Brief({ sections }) {
  return (
    <div className={s.brief}>
      {sections.map((sec) => (
        <section key={sec.title}>
          <h2>{sec.title}</h2>
          {sec.blocks.map((b, i) => (
            <Block key={i} block={b} />
          ))}
        </section>
      ))}
    </div>
  )
}
