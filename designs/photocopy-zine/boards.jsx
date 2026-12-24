// The pages of the booklet, one component each.
import { host, plainUrl } from '../../lib/format'
import { Arrow, Cut, Page, Picture, Scraps, Sheet, Strips, Tick, cx } from './Cut'
import { Fragment, useContext } from 'react'
import { cutLine, dice } from './paper'
import s from './zine.module.css'

const range = (l) => (l.to > l.from ? `${l.from}–${l.to}` : `${l.from}`)

function More({ href, children }) {
  return (
    <a className={s.more} href={href} draggable={false}>
      {children}
    </a>
  )
}

export function Cover({ cover }) {
  return (
    <>
      {cover.label && (
        <Cut id="label" kind="strip" look="black" tilt={2.2} z={6} label="What they do" under={cover.under.label} className={s.coverLabel} paper={s.coverLabelPaper}>
          <p dir="auto">{cover.label}</p>
        </Cut>
      )}
      {cover.where && (
        <Cut id="where" kind="snip" tilt={3} z={7} label="Where they are" tape="top" className={s.coverWhere} paper={s.coverWherePaper}>
          <p dir="auto">{cover.where}</p>
        </Cut>
      )}
      {cover.inside.length > 0 && (
        <Cut id="inside" kind="torn" look="pink" tilt={1.4} z={3} label="What is inside" className={s.coverInside} paper={s.coverInsidePaper}>
          <h2>Inside</h2>
          <ul>
            {cover.inside.map((l) => (
              <li key={l.part}>
                <a href={`#page-${l.from}`} draggable={false}>
                  <span>{l.part}</span>
                  <b>{range(l)}</b>
                </a>
              </li>
            ))}
          </ul>
        </Cut>
      )}
      {cover.sentence && (
        <Cut id="sentence" kind="snip" tilt={1.4} z={8} tape="top" label="In one sentence" under={cover.under.sentence} className={s.coverSentence} paper={s.coverSentencePaper}>
          <p dir="auto">{cover.sentence}</p>
        </Cut>
      )}
      <Picture id="disc" art="disc" z={2} className={s.coverDisc} />
      <Picture id="hand" art="hand" z={6} tilt={7} className={s.coverHand} />
      <Picture id="star" art="star" z={5} tilt={14} className={s.coverStar} />
      <Cut id="how-to" kind="tape" look="tapey" tilt={3} z={9} label="How to read this" className={s.coverNote} paper={s.scrawl}>
        <p>
          <span className={s.byMouse}>pick anything up &amp; look underneath</span>
          <span className={s.byTouch}>press &amp; hold any scrap, then move it</span>
        </p>
      </Cut>
      <Arrow kind="swoop" seed="cover" className={s.coverArrow} />
    </>
  )
}

export function About({ page }) {
  const { summary, why, how, under } = page
  return (
    <>
      <Sheet look="dots" seed="about-dots" className={s.aboutSheet} />
      <Cut id="head" bare headline={page.title} tilt={3} z={8} label="Heading" className={s.aboutHead}>
        <Strips text={page.title} seed="about" />
      </Cut>
      <div className={s.aboutMain}>
        {summary.length > 0 && <Scraps id="summary" parts={summary} label="Introduction" under={under} tape="top" className={s.lead} />}
        {summary.length === 0 && why.length > 0 && <Scraps id="why" parts={why} label="Why" under={under} tape="top" head={<h3>Why</h3>} />}
        <Picture id="flower" art="flower" className={s.aboutFlower} />
      </div>
      <div className={s.aboutSide}>
        <Picture id="burst" art="burst" className={s.aboutBurst} />
        {summary.length > 0 && why.length > 0 && <Scraps id="why" parts={why} label="Why" head={<h3>Why</h3>} />}
        {how.length > 0 && <Scraps id="how" parts={how} label="How" kinds={['snip', 'torn']} look="ruled" tape="top" head={<h3>How</h3>} />}
      </div>
    </>
  )
}

const JOB_ART = [['cube', 'star'], ['ring', 'bolt'], ['burst', 'moon'], ['disc', 'flower'], ['bolt', 'ring'], ['moon', 'cube'], ['star', 'disc'], ['flower', 'burst']]
const JOB_SHEETS = ['black', 'grid', 'dots', 'lines']
export const jobLayout = (page) => `job${'ABC'[page.i % 3]}`

export function Job({ page }) {
  const { job, i } = page
  const [big, small] = JOB_ART[i % JOB_ART.length]
  const quiet = !job.text.length && !job.points.length
  return (
    <>
      <Sheet look={JOB_SHEETS[i % 4]} seed={`job-${i}`} className={s.jobSheet} />
      <div className={s.jobHead}>
        <Cut id="title" bare tilt={2.6} z={8} label="Job title" under={job.under.title} headline={job.title}>
          <Strips text={job.title} seed={`job-${i}`} />
        </Cut>
        {job.at && (
          <Cut id="at" kind="strip" look={i % 2 ? 'black' : 'white'} tilt={2} z={9} label="Employer" className={s.employer} paper={s.employerPaper} tape={i % 3 === 1 ? 'end' : undefined}>
            <p dir="auto">{job.url ? <More href={job.url}>{job.at}</More> : job.at}</p>
          </Cut>
        )}
      </div>
      {job.years && (
        <div className={s.jobDates}>
          <Arrow kind={['swoop', 'flat', 'loop'][i % 3]} seed={`job-${i}`} />
          <Cut id="years" kind="snip" look={i % 4 === 2 ? 'pink' : 'white'} tilt={3.5} z={9} label="Dates" under={job.under.years} tape="top" className={s.years} paper={s.yearsPaper}>
            <p>{job.years}</p>
          </Cut>
        </div>
      )}
      {!quiet && (
        <div className={s.jobMain}>
          {job.text.length > 0 && <Scraps id="text" parts={job.text} label="What the job was" under={job.under.text} className={s.jobText} />}
          {job.points.length > 0 && (
            <Points id="p0" points={job.points[0]} label="Worth a mention" kind="foot" tape="top" />
          )}
          <Picture id="small" art={small} className={s.jobSmall} />
        </div>
      )}
      <div className={s.jobSide}>
        <Picture id="big" art={big} className={s.jobBig} />
        {job.points.slice(1).map((p, n) => (
          <Points key={n} id={`p${n + 1}`} points={p} label="Also worth a mention" kind={n ? 'snip' : 'torn'} look={n ? 'ruled' : 'white'} staple={!n} />
        ))}
        {quiet && <Picture id="small" art={small} className={s.jobSmall} z={5} />}
        {quiet && !job.years && <Picture id="third" art="moon" className={s.jobThird} z={6} />}
      </div>
    </>
  )
}

function Points({ id, points, label, ...rest }) {
  return (
    <Cut id={id} tilt={1.4} z={7} label={label} className={s.text} paper={s.body} {...rest}>
      <ul className={s.points}>
        {points.map((t, i) => (
          <li key={i} dir="auto">{t}</li>
        ))}
      </ul>
    </Cut>
  )
}

export function Back({ page }) {
  return (
    <>
      <Sheet look="lines" seed="back" className={s.jobSheet} />
      <Cut id="head" bare headline={page.title} tilt={3} z={8} label="Heading" className={s.backHead}>
        <Strips text={page.title} seed="back" />
      </Cut>
      <Picture id="key" art="key" className={s.backArt} />
      {page.lists.map((list, i) => (
        <Cut key={i} id={`list-${i}`} kind="torn" tilt={1} z={5 + i} tape={i ? 'top' : undefined} staple={!i} label={i ? 'Older jobs, continued' : 'Older jobs'} className={cx(s.text, s.backList)} paper={s.body}>
          {i > 0 && <p className={s.contd}>(cont.)</p>}
          <ul className={s.issues}>
            {list.map((j, n) => (
              <li key={n}>
                <span>
                  <b dir="auto">{j.title}</b>
                  {j.at && <span dir="auto">{j.url ? <More href={j.url}>{j.at}</More> : j.at}</span>}
                </span>
                {j.years && <i>{j.years}</i>}
              </li>
            ))}
          </ul>
        </Cut>
      ))}
      <Picture id="disc" art="moon" className={s.backArt2} />
    </>
  )
}

const REVIEW_ART = ['ring', 'burst', 'cube', 'star', 'moon', 'disc', 'bolt', 'flower', 'ring', 'cube', 'star', 'burst']

export function Reviews({ page }) {
  return (
    <>
      <Sheet look={page.i % 2 ? 'grid' : 'black'} seed={`reviews-${page.i}`} className={s.reviewSheet} />
      <Cut id="head" bare headline={page.title} tilt={2.6} z={9} label="Heading" className={s.reviewHead}>
        <Strips text={page.title} seed="reviews" pink={0} />
      </Cut>
      <div className={s.reviewList} data-count={page.set.length}>
        {page.set.map((p, i) => {
          const n = page.i * 3 + i
          const note = p.keywords.slice(0, 3).join(', ') || p.years
          return (
            <div key={i} className={s.review}>
              <Cut id={`box-${i}`} kind="snip" tilt={1.3} z={6} under={p.under} label={p.name} className={cx(s.text, s.box)} paper={s.body}>
                <div className={s.frame}>
                  <h3 className={n % 2 ? s.boxed : undefined} dir="auto">{p.name}</h3>
                  {p.years && <p className={s.when}>{p.years}</p>}
                  {p.description && <p dir="auto">{p.description}</p>}
                  {p.highlights.length > 0 && (
                    <ul className={s.points}>
                      {p.highlights.map((t, k) => (
                        <li key={k} dir="auto">{t}</li>
                      ))}
                    </ul>
                  )}
                  {p.url && <p><More href={p.url}>{host(p.url)}</More></p>}
                </div>
              </Cut>
              <div className={s.beside}>
                <Picture id={`art-${i}`} art={REVIEW_ART[n % REVIEW_ART.length]} className={s.reviewArt} />
                {note && (
                  <Cut id={`note-${i}`} kind="tape" look="tapey" tilt={4} z={8} label={`Note on ${p.name}`} className={s.reviewNote} paper={s.scrawl}>
                    <p dir="auto">{note}</p>
                  </Cut>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function Skills({ page }) {
  return (
    <>
      <Sheet look="dots" seed="skills" className={s.skillSheet} />
      <Cut id="head" bare headline={page.title} tilt={3} z={8} label="Heading" className={s.skillHead}>
        <Strips text={page.title} seed="skills" pink={1} />
      </Cut>
      <div className={s.pads} data-count={page.pads.length}>
        {page.pads.map((k, i) => (
          <Cut key={i} id={`pad-${i}`} kind="head" look="pad" tilt={1.4} z={5 + (i % 3)} under={k.under} label={k.name || 'More'} className={s.pad} paper={s.padPaper}>
            {k.name && <h3 dir="auto">{k.name}</h3>}
            <ul>
              {k.keywords.map((w, n) => (
                <li key={n}>
                  <Tick seed={`${i}/${n}`} />
                  <span dir="auto">{w}</span>
                </li>
              ))}
            </ul>
          </Cut>
        ))}
      </div>
      <Picture id="bolt" art="bolt" z={9} className={s.skillBolt} />
      <Picture id="star" art="star" z={3} className={s.skillStar} />
    </>
  )
}

export function School({ page }) {
  return (
    <>
      <Sheet look="grid" seed="school" className={s.schoolSheet} />
      <Cut id="head" bare headline={page.title} tilt={3} z={8} label="Heading" className={s.schoolHead}>
        <Strips text={page.title} seed="school" />
      </Cut>
      <div className={s.slips} data-count={page.slips.length}>
        {page.slips.map((e, i) => (
          <Cut key={i} id={`slip-${i}`} kind="snip" tilt={1.4} z={5 + (i % 3)} under={e.under} tape="top" label={e.title || e.institution} className={s.slip} paper={s.slipPaper}>
            <p className={s.slipTop} aria-hidden="true">
              <span>Library slip</span>
              <span>No. {i + 1}</span>
            </p>
            <h3 dir="auto">{e.title || e.institution}</h3>
            {e.title && <p className={s.slipFrom} dir="auto">{e.url ? <More href={e.url}>{e.institution}</More> : e.institution}</p>}
            {!e.title && e.url && <p className={s.slipFrom}><More href={e.url}>{plainUrl(e.url)}</More></p>}
            {(e.out || e.back) && (
              <dl className={s.stamps}>
                {[['Taken out', e.out], ['Returned', e.back]].map(([k, d], n) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{d && <span style={{ '--turn': `${(dice(`${i}/${n}/stamp`)() * 10 - 5).toFixed(1)}deg` }}>{d.replace(/-/g, ' · ')}</span>}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Cut>
        ))}
      </div>
      <div className={s.schoolSide}>
        <Picture id="moon" art="moon" className={s.schoolMoon} />
        <Picture id="key" art="key" z={6} className={s.schoolKey} />
        <Picture id="ring" art="ring" z={3} className={s.schoolRing} />
      </div>
    </>
  )
}

export function Loose({ page }) {
  const { outside, next, side, interests } = page
  const blocks = [
    outside.length > 0 && <Scraps key="o" id="outside" parts={outside} label="Outside work" head={<h3>Outside work</h3>} tape="top" />,
    side && (
      <Cut key="s" id="side" kind="snip" tilt={1.4} z={6} under={side.under} label="Side project" className={cx(s.text, s.box)} paper={s.body}>
        <div className={s.frame}>
          <p className={s.when}>Side project</p>
          <h3 className={s.boxed} dir="auto">{side.name}</h3>
          {side.description && <p dir="auto">{side.description}</p>}
          {side.url && <p><More href={side.url}>{host(side.url)}</More></p>}
        </div>
      </Cut>
    ),
    next.length > 0 && <Scraps key="n" id="next" parts={next} label="Next" kinds={['torn', 'torn']} head={<h3>Next</h3>} className={s.next} />,
    interests.length > 0 && (
      <Cut key="i" id="interests" bare tilt={2} z={9} label="Interests" className={s.interests}>
        <Labels items={interests} />
      </Cut>
    ),
  ].filter(Boolean)
  return (
    <>
      <Sheet look="lines" seed="loose" className={s.looseSheet} />
      <Cut id="head" bare headline={page.title} tilt={3} z={8} label="Heading" className={s.looseHead}>
        <Strips text={page.title} seed="loose" />
      </Cut>
      <div className={s.looseBits} data-count={blocks.length}>
        {blocks.map((b, i) => <Fragment key={i}>{b}</Fragment>)}
      </div>
      <Picture id="burst" art="burst" className={s.looseBurst} />
      <Picture id="cube" art="cube" z={6} className={s.looseCube} />
    </>
  )
}

function Labels({ items }) {
  const { seed } = useContext(Page)
  return (
    <ul className={s.labels}>
      {items.map((t, i) => (
        <li key={i} dir="auto" data-dark={i % 2 ? '' : undefined} style={{ '--turn': `${(dice(`${seed}/label/${i}`)() * 5 - 2.5).toFixed(1)}deg`, clipPath: cutLine('tape', `${seed}/label/${i}`) }}>
          {[t.name, t.keywords.join(', ')].filter(Boolean).join(': ')}
        </li>
      ))}
    </ul>
  )
}

export function Contact({ page }) {
  return (
    <>
      <Sheet look="black" seed="contact" className={s.contactSheet} />
      <Cut id="head" bare headline={page.title} tilt={2.6} z={8} label="Heading" className={s.contactHead}>
        <Strips text={page.title} seed="contact" pink={1} />
      </Cut>
      <Cut id="coupon" kind="snip" tilt={1.2} z={6} label="Coupon" className={s.coupon} paper={s.couponPaper}>
        <div className={s.dotted}>
          <p className={s.couponTop}>
            Clip this coupon
          </p>
          <p className={s.couponTo} dir="auto">
            To: <b>{page.name}</b>
            {page.where && <span>{page.where}</span>}
          </p>
          <dl>
            {page.lines.map(([k, text, href], i) => (
              <div key={i}>
                <dt dir="auto">{k}</dt>
                <dd>
                  <a href={href} draggable={false}>{text}</a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Cut>
      <Picture id="scissors" art="scissors" z={9} tilt={6} className={s.contactScissors} />
      <Picture id="envelope" art="envelope" z={5} tilt={8} className={s.contactEnvelope} />
      <Picture id="star" art="star" z={3} className={s.contactStar} />
    </>
  )
}
