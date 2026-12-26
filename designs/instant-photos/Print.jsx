// One print: the picture and its caption on the front, the story on the back.
import { plainUrl } from '../../lib/format'
import { byPen } from './lettering'
import { draw } from './scenes'
import s from './print.module.css'

const cx = (...list) => list.filter(Boolean).join(' ')

export default function Print({ p, t, live, open, picked, keep, onTurn, onFocus, onKey, onBack }) {
  const Title = p.kind === 'name' ? 'h1' : p.kind === 'moment' ? 'h2' : 'h3'
  const { seed } = p.scene
  // the streak of light that got into the camera: a side, a slant and a strength of its own
  const leak = { '--from': seed % 2 ? '90deg' : '270deg', '--slant': `${(seed % 13) - 6}deg`, '--wide': `${16 + (seed % 5) * 5}%`, '--strong': 0.38 + (seed % 7) * 0.06 }
  return (
    <article
      ref={keep}
      className={cx(s.print, s[p.shape], s[p.kind], open && s.open, picked && s.picked, p.bare && s.bare)}
      data-body={p.id}
      data-turns={p.turns ? '' : undefined}
    >
      <div className={s.shade} aria-hidden="true" />
      <div className={s.flip}>
        <div className={s.front} data-front>
          <div className={s.photo} aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" focusable="false" dangerouslySetInnerHTML={{ __html: draw(p.scene) }} />
            {p.image && <img src={p.image} alt="" draggable="false" onError={(e) => (e.currentTarget.style.display = 'none')} />}
            <i className={s.leak} style={leak} />
            <i className={s.fade} />
          </div>
          <div className={s.border}>
            <Title dir="auto" className={cx(s.caption, p.caption.round && s.round)} style={{ '--size': `${p.caption.size}em` }}>
              {p.caption.full && <span className={s.unseen}>{p.caption.full}</span>}
              {p.caption.lines.map((l, i) => (
                <span key={i} className={s.line} aria-hidden={p.caption.full ? true : undefined}>
                  {l}{' '}
                </span>
              ))}
            </Title>
            {p.line && <p dir="auto" className={cx(s.sentence, p.line.round && s.round)}>{p.line.text}</p>}
            {p.note && <p dir="auto" className={cx(s.note, p.note.round && s.round)}>{p.note.text}</p>}
          </div>
          {live && p.turns && (
            <>
              <button type="button" className={s.handle} aria-expanded={open} aria-label={`${t.turn}: ${p.title}`} onClick={(e) => e.detail === 0 && onTurn(p.id)} onFocus={() => onFocus(p.id)} onKeyDown={(e) => onKey(e, p.id)} />
              <span className={s.corner} data-corner aria-hidden="true">
                <i />
              </span>
            </>
          )}
        </div>
        {p.turns && <Back p={p} t={t} live={live} open={open} onBack={onBack} />}
      </div>
    </article>
  )
}

function Back({ p, t, live, open, onBack }) {
  const { back } = p
  const reach = live && !open ? -1 : undefined // a link on a back that is face down is not a stop for the Tab key
  return (
    <div className={cx(s.back, back.plain && s.plain)} data-back dir={p.rtl ? 'rtl' : undefined}>
      <p dir="auto" className={cx(s.title, p.caption.round && s.round)} data-cut={p.caption.full ? '' : undefined}>
        {back.title}
      </p>
      {back.sub && <p dir="auto" className={cx(s.sub, !byPen(back.sub) && s.round)}>{back.sub}</p>}
      <div className={s.story} data-story>
        {back.paras.map((x, i) => (
          <p key={i} dir="auto">
            {x}
          </p>
        ))}
        {back.points.length > 0 && (
          <ul>
            {back.points.map((x, i) => (
              <li key={i} dir="auto">
                {x}
              </li>
            ))}
          </ul>
        )}
        {back.tags.length > 0 && (
          <p className={s.tags}>
            {back.tags.map((x, i) => (
              <span key={i} dir="auto" className={byPen(x) ? undefined : s.round}>
                {x}
              </span>
            ))}
          </p>
        )}
      </div>
      {(back.url || live) && (
        <div className={s.foot}>
          {back.url && (
            <a href={back.url} tabIndex={reach} draggable="false">
              <span>{t.visit}</span> {plainUrl(back.url)}
            </a>
          )}
          {live && (
            <button type="button" data-keep dir="auto" tabIndex={reach} onClick={onBack}>
              {t.back}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
