// What an opened card drops under its strip: the synopsis, and for a job its episodes.
import { plainUrl } from '../../lib/format'
import Mark, { paint } from './Mark'
import { CAP } from './model'
import s from './screening.module.css'

const Tags = ({ list }) =>
  list?.length > 0 && (
    <ul className={s.tags}>
      {list.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

export default function Panel({ card, ep, more, alone, on }) {
  const { panel, episodes = [], titles = [] } = card
  const { title, facts, paras = [], outcomes = [], tags = [], url } = panel
  const shown = more ? episodes : episodes.slice(0, CAP)
  const folded = episodes.length - shown.length
  const wide = episodes.length + outcomes.length + titles.length > 0

  const keys = episodes.length ? 'Arrow keys step through the episodes' : alone ? '' : 'Arrow keys change the title'

  return (
    <div className={s.panel} id="opened" role="region" aria-label={card.season ? `${card.season}, ${title}` : title} data-wide={wide || undefined}>
      <div className={s.synopsis}>
        <h3 dir="auto">{title}</h3>
        {facts && <p className={s.facts}>{facts}</p>}
        {paras.map((p, i) => (
          <p key={i} dir="auto">
            {p}
          </p>
        ))}
        <Tags list={tags} />
        {url && (
          <p>
            <a className={s.link} href={url} dir="ltr">
              {plainUrl(url)}
            </a>
          </p>
        )}
      </div>

      {episodes.length > 0 && (
        <div className={s.more}>
          <h4>Episodes</h4>
          <div className={s.strip} data-episodes="">
            <ol className={s.row}>
              {shown.map((text, i) => (
                <li key={i} className={s.episode}>
                  <button
                    type="button"
                    data-ep={i}
                    data-lit={ep === i || undefined}
                    aria-current={ep === i || undefined}
                    tabIndex={i === Math.max(0, ep) ? 0 : -1}
                    onFocus={(e) => on.focusEpisode(e, i)}
                    onClick={() => on.episode(i)}
                  >
                    <span className={s.frame} style={paint(card.look)}>
                      <Mark look={card.look} frame={i + 1} className={s.mark} />
                      <span className={s.no}>
                        <span className={s.sr}>Episode </span>
                        {i + 1}
                      </span>
                    </span>
                    <span className={s.story} dir="auto">
                      {text}
                    </span>
                  </button>
                </li>
              ))}
              {folded > 0 && (
                <li className={s.episode}>
                  <button type="button" data-ep={shown.length} data-lit={ep === shown.length || undefined} tabIndex={ep === shown.length ? 0 : -1} onFocus={(e) => on.focusEpisode(e, shown.length)} onClick={on.unfold}>
                    <span className={`${s.frame} ${s.fold}`}>
                      <span className={s.no} dir="ltr">
                        +{folded}
                      </span>
                    </span>
                    <span className={s.story}>More from this season</span>
                  </button>
                </li>
              )}
            </ol>
          </div>
        </div>
      )}

      {outcomes.length > 0 && (
        <div className={s.more}>
          <h4>Outcome</h4>
          <ul className={s.outcomes}>
            {outcomes.map((t, i) => (
              <li key={i} dir="auto">
                {t}
              </li>
            ))}
          </ul>
        </div>
      )}

      {titles.length > 0 && (
        <div className={s.more}>
          <h4>Titles that mention it</h4>
          <ul className={s.titleList}>
            {titles.map((t, i) => (
              <li key={i}>
                <button type="button" onClick={() => on.jump(t.s, t.i)}>
                  <span className={s.thumb} style={paint(t.look)}>
                    <Mark look={t.look} className={s.mark} />
                  </span>
                  <span dir="auto">
                    {t.title}
                    {t.tag && <small>{t.tag}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={s.bar}>
        <p className={s.hint} aria-hidden="true">
          {keys}
        </p>
        <button type="button" className={s.close} onClick={on.close}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" />
        </svg>
        Close
      </button>
      </div>
    </div>
  )
}
