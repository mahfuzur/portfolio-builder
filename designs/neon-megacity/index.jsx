import { useEffect, useMemo, useRef } from 'react'
import { FONTS } from './fonts'
import { JOBS_SHOWN, SHOPS_SHOWN, storeyName, tower } from './model'
import { Awning, Backdrop, Cables, cx, dirOf, Door, Mirror, padOf, RoofGear, Scaffold, shapeFor, ShopSign, Skybridge, Telephone, Tube, wordsOf, Worn } from './parts'
import { useTower } from './useTower'
import s from './neon-megacity.module.css'

// The colours of light, by number: 0 the first setting, 1 the second, 2 ice, 3 violet.
const RUN = [1, 0, 2, 0, 1, 3]

const Text = ({ as: Tag = 'p', children, ...rest }) => (
  <Tag dir={dirOf(children)} {...rest}>
    {children}
  </Tag>
)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <Text as="li" key={i}>
          {t}
        </Text>
      ))}
    </ul>
  )
const Plate = ({ bare }) => (
  <span className={cx(s.plate, bare && s.bare)} aria-hidden="true">
    <i />
  </span>
)

// A level: its slab, its name in tubes over a wet ledge, its storey painted on the wall, and what hangs there.
function Level({ level, ink, ghost, cable, children, className }) {
  const words = wordsOf(level.name)
  return (
    <section id={level.id} className={cx(s.level, className)} data-level={level.id} aria-labelledby={`${level.id}-name`}>
      <span className={s.slab} aria-hidden="true" />
      <span className={s.storey} aria-hidden="true">
        {storeyName(level.storey)}
      </span>
      {ghost !== undefined && <span className={s.ghost} data-ghost={ghost} aria-hidden="true" />}
      {cable !== undefined && <Cables kind={cable} />}
      <div className={s.head} data-sign={`${level.id}-name`} data-kind="name" data-ink={ink} data-strength="0.62">
        <h2 id={`${level.id}-name`} tabIndex={-1}>
          <Tube words={words} ink={ink} />
        </h2>
        <span className={s.ledge} aria-hidden="true">
          <Mirror words={words} ink={ink} />
        </span>
      </div>
      {children}
    </section>
  )
}

const Job = ({ job, i }) => (
  <li className={cx(s.job, !job.from && !job.to && s.undated)} data-sign={`job-${i}`} data-ink={RUN[i % RUN.length]}>
    {(job.from || job.to) && (
      <p className={s.blade}>
        <span className={s.arm} aria-hidden="true" />
        <Plate />
        <span>{job.from || job.to}</span>
        {job.from && job.to && job.to !== job.from && (
          <>
            <i aria-hidden="true" />
            <span className={s.sr}> to </span>
            <span>{job.to}</span>
          </>
        )}
      </p>
    )}
    <div className={s.board}>
      <Plate />
      {job.position ? (
        <>
          <Text as="h3">{job.position}</Text>
          <p className={s.where} dir={dirOf(job.name)}>
            {job.url ? <a href={job.url}>{job.name}</a> : job.name}
          </p>
        </>
      ) : (
        <h3 dir={dirOf(job.name)}>{job.url ? <a href={job.url}>{job.name}</a> : job.name}</h3>
      )}
      {job.summary && <Text>{job.summary}</Text>}
      <Points items={job.highlights} />
    </div>
  </li>
)

function Shop({ shop, i }) {
  const shape = shapeFor(i, shop.name)
  const more = shop.description || shop.highlights.length || shop.keywords.length || shop.when || shop.url || shop.side
  return (
    <li className={s.shop} data-sign={`shop-${i}`} data-ink={[0, 1, 3, 2][i % 4]} data-strength="0.8">
      <div className={s.shopSign} data-pad={padOf(shape)} data-long={shop.name.length > 34 ? '' : undefined}>
        <ShopSign shape={shape} />
        <h3 dir={dirOf(shop.name)}>{shop.name}</h3>
      </div>
      {more && (
        <div className={s.window}>
          {(shop.when || shop.side) && <p className={s.when}>{shop.when || 'Side project'}</p>}
          {shop.description && <Text>{shop.description}</Text>}
          <Points items={shop.highlights} />
          {shop.keywords.length > 0 && (
            <ul className={s.stickers}>
              {shop.keywords.map((k, j) => (
                <Text as="li" key={j}>
                  {k}
                </Text>
              ))}
            </ul>
          )}
          {shop.url && (
            <p className={s.visit}>
              <a href={shop.url} dir="ltr">
                {shop.link}
              </a>
            </p>
          )}
        </div>
      )}
    </li>
  )
}

// The first few, then one more sign that unfolds the rest. A <details>, so it opens without scripts too.
function Run({ id, items, most, className, render, more }) {
  const rest = items.length - most
  // one left over is not worth folding away
  const cut = rest > 1 ? most : items.length
  return (
    <>
      <ul className={className}>{items.slice(0, cut).map(render)}</ul>
      {cut < items.length && (
        <details className={s.lower}>
          <summary data-sign={`more-${id}`} data-ink="1" data-strength="0.7">
            <Plate />
            <span className={s.closed}>{more(rest)}</span>
            <span className={s.opened}>Fold them away</span>
          </summary>
          <ul className={className}>{items.slice(cut).map((x, i) => render(x, i + cut))}</ul>
        </details>
      )}
    </>
  )
}

export default function NeonMegacity({ resume, settings }) {
  const m = useMemo(() => tower(resume, settings), [resume, settings])
  const root = useRef(null)
  const jump = useTower(root, m)
  const level = (id) => m.levels.find((l) => l.id === id)
  const { sign } = m
  const breaks = { broad: sign.broad.cuts, narrow: sign.narrow.cuts }
  const about = m.account.length > 0 || m.asides.length > 0
  const label = m.basics.label
  const last = m.levels.length - 1

  return (
    <div
      ref={root}
      className={cx(s.root, FONTS)}
      dir={m.rtl ? 'rtl' : 'ltr'}
      style={{ '--first': m.first, '--second': m.second, '--broad': sign.broad.em, '--narrow': sign.narrow.em }}
    >
      <Worn />
      <div className={s.stage} data-stage="" aria-hidden="true">
        <Backdrop />
      </div>
      <span className={s.probe} data-probe="" aria-hidden="true" />

      <nav className={s.counter} aria-label="Levels" data-counter="">
        <p aria-hidden="true">
          <b data-now="">{storeyName(m.levels[0].storey)}</b>
          <span data-here="">{m.levels[0].name}</span>
        </p>
        <ol>
          {m.levels.map((l, i) => (
            <li key={l.id}>
              {i === 0 && <span className={s.cab} data-cab="" aria-hidden="true" />}
              <a href={`#${l.id}`} data-stop={l.id} aria-current={i === 0 ? 'true' : undefined} onClick={(e) => jump(e, l.id)}>
                <b aria-hidden="true">{storeyName(l.storey)}</b>
                <span>{l.name}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <main className={s.tower}>
        <header id="roof" className={s.roof} data-level="roof">
          <span className={cx(s.ghost, s.roofGhost)} data-ghost="0" aria-hidden="true" />
          <div className={s.rig}>
            <Scaffold />
            <div className={s.name} data-slim={sign.narrow.em > 6.8 ? '' : undefined} data-sign="name" data-kind="opening" data-ink="0" data-strength="1.15">
              <h1 id="roof-name" tabIndex={-1} dir={dirOf(m.basics.name)}>
                <Tube words={sign.words} breaks={breaks} ink={0} />
              </h1>
            </div>
            {(label || m.where || m.sentence) && (
              <div className={s.under} data-sign="under" data-kind="opening" data-ink="1" data-strength="0.8">
                <Plate />
                {label && (
                  <Text className={s.label} data-long={label.length > 44 ? '' : undefined}>
                    {label}
                  </Text>
                )}
                {m.where && <Text className={s.place}>{m.where}</Text>}
                {m.sentence && <Text className={s.sentence}>{m.sentence}</Text>}
              </div>
            )}
          </div>
          <div className={s.coping} data-roof="">
            <RoofGear />
            <Mirror words={sign.words} breaks={breaks} ink={0} className={s.nameMirror} />
          </div>
          {about && (
            <div className={s.about}>
              <h2 className={s.sr}>About</h2>
              {m.account.length > 0 && (
                <div className={cx(s.board, s.long)} data-sign="account" data-ink="0">
                  <Plate />
                  {m.account.map((t, i) => (
                    <Text key={i}>{t}</Text>
                  ))}
                </div>
              )}
              {m.asides.length > 0 && (
                <div className={s.asides} data-n={m.asides.length}>
                  {m.asides.map(([title, texts], i) => (
                    <div key={title} className={s.board} data-sign={`aside-${i}`} data-ink={[3, 1, 2][i]} data-strength="0.8">
                      <Plate />
                      <h3 dir="ltr">{title}</h3>
                      {texts.map((t, j) => (
                        <Text key={j}>{t}</Text>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </header>

        {m.has('experience') && (
          <Level level={level('experience')} ink={1} ghost={1} className={s.skybridge}>
            <Skybridge />
            <Run id="jobs" items={m.jobs} most={JOBS_SHOWN} className={s.jobs} render={(j, i) => <Job key={i} job={j} i={i} />} more={(n) => `${n} more on the lower floors`} />
          </Level>
        )}

        {m.has('projects') && (
          <Level level={level('projects')} ink={0} ghost={2} cable={0} className={s.arcade}>
            <Run id="shops" items={m.shops} most={SHOPS_SHOWN} className={cx(s.shops, m.shops.length === 1 && s.single)} render={(p, i) => <Shop key={i} shop={p} i={i} />} more={(n) => `${n} more round the corner`} />
          </Level>
        )}

        {m.has('skills') && (
          <Level level={level('skills')} ink={1} ghost={3} cable={1} className={s.market}>
            <ul className={s.stalls}>
              {m.stalls.map((stall, i) => (
                <li key={i} className={s.stall} data-sign={`stall-${i}`} data-ink={[0, 1, 3, 2][i % 4]} data-strength="0.7">
                  <Awning id={`nm-awning-${i}`} />
                  {stall.name && <Text as="h3">{stall.name}</Text>}
                  {stall.keywords.length > 0 && (
                    <ul className={s.hung}>
                      {stall.keywords.map((k, j) => (
                        <li key={j} data-drop={(i + j * 2) % 3} data-tone={[0, 1, 2, 3][(i * 2 + j) % 4]}>
                          <span dir={dirOf(k)}>{k}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </Level>
        )}

        {m.has('education') && (
          <Level level={level('education')} ink={3} ghost={4} cable={2} className={s.old}>
            <ul className={cx(s.doors, m.doors.length === 1 && s.single)}>
              {m.doors.map((e, i) => (
                <li key={i} data-sign={`door-${i}`} data-ink="1" data-strength="0.5">
                  <div className={s.painted} data-paint={i % 3}>
                    <span className={s.lamps} aria-hidden="true" />
                    <h3 dir={dirOf(e.institution)}>{e.url ? <a href={e.url}>{e.institution}</a> : e.institution}</h3>
                  </div>
                  <Door i={i} />
                  {(e.degree || e.when) && (
                    <div className={cx(s.board, s.brass)}>
                      <Plate bare />
                      {e.degree && <Text>{e.degree}</Text>}
                      {e.when && <p className={s.when}>{e.when}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Level>
        )}

        {m.has('contact') && (
          <Level level={level('contact')} ink={1} className={s.street}>
            <div className={s.box} data-sign="box" data-ink="1" data-strength="1.5">
              <span className={s.boxRoof} aria-hidden="true" />
              <ul>
                {m.links.map((l, i) => (
                  <li key={i}>
                    <a href={l.href}>
                      <b dir={dirOf(l.name)}>{l.name}</b>
                      <span dir={dirOf(l.text)}>{l.text}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <span className={s.handset} aria-hidden="true">
                <Telephone />
              </span>
            </div>
          </Level>
        )}
        <div className={s.ground} data-ground="" data-bare={m.levels[last].id === 'contact' ? undefined : ''} aria-hidden="true" />
      </main>
    </div>
  )
}
