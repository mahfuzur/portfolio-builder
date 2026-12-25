// The screen at the top. It carries the name until a title is opened, then the title, then the episode in focus.
// It stays pinned in a low form while the shelves pass under it, so a step along the episodes is always seen here.
import Mark, { paint } from './Mark'
import s from './screening.module.css'

export default function Banner({ lead, feature, look, frame = 0, reel, stuck, open, screenRef }) {
  return (
    <header ref={screenRef} className={s.screen} data-stuck={stuck || undefined} data-open={open || undefined}>
      <div className={s.picture} style={paint(look)} data-picture="">
        <Mark look={look} frame={frame} className={s.bigMark} />
        <div className={s.titles} data-feature={feature ? '' : undefined}>
          {/* the key drops the size that was fitted to the large form */}
          <div key={feature ? 'small' : 'large'} className={feature ? s.corner : s.head}>
            <h1 className={feature ? undefined : s.name} data-head={feature ? undefined : ''} style={feature ? undefined : { '--len': longest(lead.name) }} dir="auto">
              {lead.name}
            </h1>
          </div>
          {feature ? (
            // the opened panel says all of this too, so it is not read out twice
            <>
              <p className={s.corner2} aria-hidden="true">
                {feature.kicker}
              </p>
              <div className={s.head} aria-hidden="true">
                <p className={feature.spoken ? s.spoken : s.feature} data-head="" dir="auto">
                  {feature.head}
                </p>
              </div>
              {feature.line && (
                <p className={s.line} aria-hidden="true" dir="auto">
                  {feature.line}
                </p>
              )}
            </>
          ) : (
            <>
              {lead.label && (
                <p className={s.corner} dir="auto">
                  {lead.label}
                </p>
              )}
              {lead.where && (
                <p className={s.corner2} dir="auto">
                  {lead.where}
                </p>
              )}
              {lead.line && (
                <p className={s.line} dir="auto">
                  {lead.line}
                </p>
              )}
            </>
          )}
        </div>
        {!open &&
          reel.map((r, i) => (
            <div key={i} className={s.cut} style={{ ...paint(r.look), '--n': i + 1 }} aria-hidden="true">
              <Mark look={r.look} frame={r.frame} className={s.bigMark} />
              <span style={{ '--len': longest(r.title), '--all': r.title.length }}>{r.title}</span>
            </div>
          ))}
      </div>
    </header>
  )
}

// letters in the longest word: sizes a headline before the browser can measure it
export const longest = (text) => Math.min(24, Math.max(6, ...text.split(/\s+/).map((w) => w.length)))
