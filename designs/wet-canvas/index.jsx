import { useEffect, useMemo, useRef } from 'react'
import { Gloock, Noto_Naskh_Arabic, Noto_Serif, Noto_Serif_Devanagari, Noto_Serif_Hebrew, Sorts_Mill_Goudy } from 'next/font/google'
import Hero from './Hero'
import Mural from './Mural'
import Study from './Study'
import { Chart, LastWall, Outside, Side, Works } from './Walls'
import { model } from './model'
import { PAPER, pigmentSet } from './pigments'
import s from './wet.module.css'

const display = Gloock({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--display' })
const text = Sorts_Mill_Goudy({ subsets: ['latin', 'latin-ext'], weight: '400', style: ['normal', 'italic'], variable: '--text' })
// For names and words outside the Latin alphabet. The browser only fetches one when the page has such letters.
const serif = Noto_Serif({ subsets: ['latin', 'cyrillic', 'greek'], weight: ['400', '700'], variable: '--serif', preload: false })
const arabic = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: ['400', '700'], variable: '--arabic', preload: false })
const hebrew = Noto_Serif_Hebrew({ subsets: ['hebrew'], weight: ['400', '700'], variable: '--hebrew', preload: false })
const devanagari = Noto_Serif_Devanagari({ subsets: ['devanagari'], weight: ['400', '700'], variable: '--devanagari', preload: false })
const FONTS = [display, text, serif, arabic, hebrew, devanagari].map((f) => f.variable).join(' ')

const NAV = { story: 'Story', study: 'About', outside: 'Outside', work: 'Work', side: 'Side project', skills: 'Skills', contact: 'Contact' }
const NAV_FIRST = ['story', 'study', 'work', 'skills'] // a narrow strip of tape: not every wall is on it

export default function WetCanvas({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const P = useMemo(() => pigmentSet(settings?.colors), [settings])
  const tags = settings?.motifs && typeof settings.motifs === 'object' ? settings.motifs : undefined
  const canvasApi = useRef(null)
  const mirror = m.name.rtl

  // the page behind the design is primed canvas too, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = PAPER
    return () => {
      document.body.style.background = before
    }
  }, [])

  const walls = {
    story: () => <Mural P={P} chapters={m.chapters} mirror={mirror} tags={tags} />,
    study: () => <Study P={P} steps={m.steps} />,
    outside: () => <Outside P={P} text={m.outside} interests={m.interests} />,
    work: () => <Works P={P} hung={m.hung} listed={m.listed} />,
    side: () => <Side P={P} side={m.side} />,
    skills: () => <Chart P={P} skills={m.skills} />,
  }

  return (
    <div
      className={`${s.root} ${FONTS}`}
      dir={mirror ? 'rtl' : undefined}
      style={{ '--prussian': P.prussian, '--vermilion': P.vermilion, '--naples': P.naples, '--celadon': P.celadon }}
    >
      <main>
        <Hero P={P} name={m.name} quiet={m.quiet} start={settings?.brush} mirror={mirror} canvasApi={canvasApi}>
          <nav className={s.nav} aria-label="Walls" data-tape="">
            {[...m.walls.filter((k) => NAV_FIRST.includes(k)), 'contact'].map((k) => (
              <a key={k} href={`#${k}`}>
                {NAV[k]}
              </a>
            ))}
          </nav>
        </Hero>
        {m.walls.map((k) => {
          const Wall = walls[k]
          return <div key={k}>{Wall()}</div>
        })}
        <LastWall canvasApi={canvasApi} name={m.name.text} where={m.where} links={m.links} />
      </main>
    </div>
  )
}
