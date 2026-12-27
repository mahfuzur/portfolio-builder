// One design in the catalogue: its brief, and its live demo when it has been built.
import Head from 'next/head'
import Link from 'next/link'
import { findBuilt } from '../../../designs/built'
import { FAMILIES, briefSlugs, loadBrief, loadCards } from '../../../lib/briefs.mjs'
import Brief from '../../gallery/Brief'
import Card from '../../gallery/Card'
import Chip from '../../gallery/Chip'
import Frame from '../../gallery/Frame'
import { Out } from '../../gallery/Icons'
import Shell from '../../gallery/Shell'
import s from '../../gallery/gallery.module.css'

export function getStaticPaths() {
  return { paths: briefSlugs().map((slug) => ({ params: { slug } })), fallback: false }
}

export function getStaticProps({ params }) {
  const brief = loadBrief(params.slug)
  // up to four designs of the same family, the nearest in catalogue order first
  const all = loadCards()
  const here = all.findIndex((c) => c.slug === brief.slug)
  const related = all
    .map((card, i) => ({ card, far: Math.abs(i - here) }))
    .filter((x) => x.card.family === brief.family && x.card.slug !== brief.slug)
    .sort((a, b) => a.far - b.far)
    .slice(0, 4)
    .map((x) => x.card)
  return { props: { brief, family: FAMILIES[brief.family], related } }
}

const EFFORT = { 1: 'Small', 2: 'Medium', 3: 'Large' }
const capital = (word) => word[0].toUpperCase() + word.slice(1)

export default function Design({ brief, family, related }) {
  const design = findBuilt(brief.slug)
  return (
    <>
      <Head>
        <title>{`${brief.name} · Portfolio Builder`}</title>
        <meta name="description" content={brief.line} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Shell>
        <main className={s.main}>
          <nav className={s.crumbs} aria-label="Breadcrumb">
            <Link href="/">Designs</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/?family=${brief.family}`}>{family}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{brief.name}</span>
          </nav>

          <header className={s.head}>
            <div>
              <p className={s.eyebrow}>Design {brief.number}</p>
              <h1>{brief.name}</h1>
              <p className={s.lede}>{brief.lede}</p>
              {design && (
                <p className={s.actions}>
                  <a className={s.primary} href={`${process.env.BASE_PATH}/demo/${brief.slug}`}>
                    Open live demo <Out />
                  </a>
                  <a className={s.secondary} href="#use">
                    Use this design
                  </a>
                </p>
              )}
            </div>
            <dl className={s.facts}>
              <div>
                <dt>Family</dt>
                <dd>{family}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{design ? 'Built, with a live demo' : 'Brief only, not built yet'}</dd>
              </div>
              <div>
                <dt>Build effort</dt>
                <dd>{EFFORT[brief.effort]}</dd>
              </div>
              <div>
                <dt>Device load</dt>
                <dd>{capital(brief.cost)}</dd>
              </div>
            </dl>
          </header>

          {design ? (
            <>
              <Frame slug={brief.slug} name={brief.name} />
              <section className={s.use} id="use">
                <h2>Use this design</h2>
                <ol className={s.howSteps}>
                  <li>
                    <h3>Get the code</h3>
                    <p>
                      Get the repository and run <code>npm install</code>.
                    </p>
                  </li>
                  <li>
                    <h3>Add your résumé</h3>
                    <p>
                      Put your details in <code>content/resume.json</code>.
                    </p>
                  </li>
                  <li>
                    <h3>Build and host</h3>
                    <p>
                      Run <code>DESIGN={brief.slug} npm run build:site</code>. Your site is in the <code>out</code> folder, ready for any static host.
                    </p>
                  </li>
                </ol>
              </section>
            </>
          ) : (
            <Chip colors={brief.colors} number={brief.number} large />
          )}

          <h2 className={s.briefTitle}>The brief</h2>
          <Brief sections={brief.sections} />

          {related.length > 0 && (
            <section className={s.related}>
              <h2>More in {family}</h2>
              <ul className={s.grid}>
                {related.map((c) => {
                  const d = findBuilt(c.slug)
                  return <Card key={c.slug} card={c} preview={d?.preview} built={Boolean(d)} />
                })}
              </ul>
            </section>
          )}

          <nav className={s.steps} aria-label="Neighbouring designs">
            {brief.prev ? (
              <Link href={`/designs/${brief.prev.slug}`}>
                <span>{brief.prev.number}</span>
                {brief.prev.name}
              </Link>
            ) : (
              <span />
            )}
            {brief.next && (
              <Link href={`/designs/${brief.next.slug}`} className={s.stepNext}>
                <span>{brief.next.number}</span>
                {brief.next.name}
              </Link>
            )}
          </nav>
        </main>
      </Shell>
    </>
  )
}
