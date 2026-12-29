// One design in the catalogue: its brief, and its live demo when it has been built.
import Head from 'next/head'
import Link from 'next/link'
import { findBuilt } from '../../../designs/built'
import { INSTALL_GUIDE, REPOSITORY, agentPrompt } from '../../../lib/agent-prompt.mjs'
import { FAMILIES, briefSlugs, loadBrief, loadCards } from '../../../lib/briefs.mjs'
import { CONVERT_PROMPT } from '../../../lib/convert-prompt.mjs'
import Brief from '../../gallery/Brief'
import Card from '../../gallery/Card'
import Chip from '../../gallery/Chip'
import Copy from '../../gallery/Copy'
import Frame from '../../gallery/Frame'
import { Out } from '../../gallery/Icons'
import Shell from '../../gallery/Shell'
import SiteZip from '../../gallery/SiteZip'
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
              {/* the key empties the "Copied" notes when the visitor goes on to another design */}
              <section className={s.use} id="use" key={brief.slug}>
                <h2>Use this design</h2>
                <div className={s.ways}>
                  <div className={s.way}>
                    <h3>Ask your coding agent</h3>
                    <p>
                      For Claude Code, Codex, Cursor or another agent that can run commands on your computer. Paste this and add your CV. The agent asks about anything unclear, shows you the result, and asks before it puts anything online.
                    </p>
                    <Copy text={agentPrompt(brief)} label="Prompt for a coding agent" button="Copy the agent prompt" />
                    <p className={s.wayNote}>
                      In Claude Code you can also <a href={INSTALL_GUIDE}>install the steps as a plugin</a>.
                    </p>
                  </div>
                  <div className={s.way}>
                    <h3>Only have an AI chat app?</h3>
                    <p>
                      For ChatGPT, Claude or Gemini in a browser. Paste this together with your CV: the chat app turns the CV into the résumé file this project reads. {process.env.BASE_PATH ? 'Building the site from that file still needs a computer with Node.js, or a coding agent.' : 'With that file you can download your site below.'}
                    </p>
                    <Copy text={CONVERT_PROMPT} label="Prompt for an AI chat app" button="Copy the chat prompt" long />
                    <p className={s.wayNote}>
                      Its first answer already holds the file. Paste that answer into “Try with your résumé” on <Link href="/">the home page</Link> to see the designs with your own name and work.
                    </p>
                  </div>
                </div>
                {/* the files in the zip expect to be at the top of their address, and so must the ones it is made from */}
                {!process.env.BASE_PATH && <SiteZip slug={brief.slug} design={brief.name} />}
                <div className={s.byHand}>
                  <h3>By hand</h3>
                  <ol>
                    <li>
                      <h4>Get the code</h4>
                      <p>
                        Get <a href={REPOSITORY}>the repository</a> and run <code>npm install</code>.
                      </p>
                    </li>
                    <li>
                      <h4>Add your résumé</h4>
                      <p>
                        Put your details in <code>content/resume.json</code>.
                      </p>
                    </li>
                    <li>
                      <h4>Build and host</h4>
                      <p>
                        Run <code>DESIGN={brief.slug} npm run build:site</code>. Your site is in the <code>out</code> folder, ready for any static host.
                      </p>
                    </li>
                  </ol>
                </div>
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
