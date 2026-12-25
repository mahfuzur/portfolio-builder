import { plainUrl } from '../../lib/format'
import s from './atlas.module.css'

// Names in a row, the first few of a long list
export const Names = ({ list, most = 6 }) => {
  const shown = list.length > most + 1 ? list.slice(0, most) : list
  return (
    <>
      {shown.map((x, i) => (
        <span key={x.key}>
          {i > 0 && ', '}
          <bdi>{x.name}</bdi>
        </span>
      ))}
      {shown.length < list.length && ` and ${list.length - shown.length} more`}
    </>
  )
}

// Everything the résumé says about one label, and how it is joined to the others.
export function Entry({ item, m }) {
  const skills = item.all || item.skills || []
  const group = item.kind === 'skill' && item.sub ? m.groups[item.group] : null
  return (
    <>
      {item.text?.map((t, i) => <p key={i} dir="auto">{t}</p>)}
      {item.points?.length > 0 && (
        <ul className={s.points}>
          {item.points.map((t, i) => <li key={i} dir="auto">{t}</li>)}
        </ul>
      )}
      {item.tags?.length > 0 && <p className={s.tags}><bdi>{item.tags.join(', ')}</bdi></p>}
      {item.home && (
        <p className={`${s.joined} ${s.en}`} dir="ltr" data-leaf="vessel">
          {item.how === 'named' ? 'Named together with ' : 'Falls within the years at '}
          <bdi>{item.home.name}</bdi>.
        </p>
      )}
      {item.organs?.length > 0 && <p className={`${s.joined} ${s.en}`} dir="ltr" data-leaf="vessel">Projects of these years: <Names list={item.organs} />.</p>}
      {skills.length > 0 && <p className={`${s.joined} ${s.en}`} dir="ltr" data-leaf="muscle">Skills that appear in {item.kind === 'job' && item.organs.length ? 'this post and its projects' : 'its text'}: <Names list={skills} most={12} />.</p>}
      {group && group.items.length > 1 && <p className={s.en} dir="ltr">One of {group.items.length} under <bdi>{group.name}</bdi>.</p>}
      {item.usedIn?.length > 0 && <p className={`${s.joined} ${s.en}`} dir="ltr" data-leaf="vessel">Appears in: <Names list={item.usedIn} />.</p>}
      {item.next && <p className={`${s.joined} ${s.en}`} dir="ltr" data-leaf="vessel">The first post after it: <bdi>{item.next.name}</bdi>, {item.next.start.slice(0, 4)}.</p>}
      {item.url && (
        <p>
          <a className={s.link} href={item.url}><bdi>{item.link || plainUrl(item.url)}</bdi></a>
        </p>
      )}
    </>
  )
}

