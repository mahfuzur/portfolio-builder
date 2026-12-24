// One design in the catalogue: its brief, and its live demo when it has been built.
import Head from 'next/head'
import Link from 'next/link'
import { DESIGNS, findDesign } from '../../../designs'
import { FAMILIES, briefSlugs, loadBrief } from '../../../lib/briefs.mjs'
import Brief from '../../gallery/Brief'
import Chip from '../../gallery/Chip'
import Frame from '../../gallery/Frame'
import Shell from '../../gallery/Shell'
import s from '../../gallery/gallery.module.css'

export function getStaticPaths() {
  return { paths: briefSlugs().map((slug) => ({ params: { slug } })), fallback: false }
}

export function getStaticProps({ params }) {
  const brief = loadBrief(params.slug)
  return { props: { brief, family: FAMILIES[brief.family], total: briefSlugs().length } }
}

const EFFORT = { 1: 'small', 2: 'medium', 3: 'large' }

export default function Design({ brief, family, total }) {
  const design = findDesign(brief.slug)
  return (
    <>
      <Head>
        <title>{`${brief.name} · Portfolio Builder`}</title>
        <meta name="description" content={brief.line} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Shell total={total} built={DESIGNS.length}>
        <main className={s.main}>
          <p className={s.back}>
            <Link href="/">All designs</Link>
          </p>
          <header className={s.head}>
            <p className={s.meta}>
              <span>{brief.number}</span>
              <span>{family}</span>
            </p>
            <h1>{brief.name}</h1>
            <p className={s.lede}>{brief.lede}</p>
            <dl className={s.facts}>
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
                <dd>{brief.cost}</dd>
              </div>
            </dl>
          </header>

          {design ? (
            <>
              <Frame slug={brief.slug} name={brief.name} />
              <section className={s.use}>
                <h2>Use this design</h2>
                <ol>
                  <li>Get the repository and run <code>npm install</code>.</li>
                  <li>Put your details in <code>content/resume.json</code>.</li>
                  <li>
                    Run <code>DESIGN={brief.slug} npm run build:site</code>. Your site is in the <code>out</code> folder, ready for any static host.
                  </li>
                </ol>
              </section>
            </>
          ) : (
            <Chip colors={brief.colors} number={brief.number} large />
          )}

          <Brief sections={brief.sections} />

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
