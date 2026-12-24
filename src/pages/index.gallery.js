// The gallery: all the designs in the catalogue.
import Head from 'next/head'
import { DESIGNS } from '../../designs'
import { FAMILIES, loadCards } from '../../lib/briefs.mjs'
import Gallery from '../gallery/Gallery'
import Shell from '../gallery/Shell'

export function getStaticProps() {
  const cards = loadCards()
  for (const d of DESIGNS) if (!cards.some((c) => c.slug === d.slug)) throw new Error(`designs/${d.slug} has no brief with that name in briefs/_registry.tsv`)
  return { props: { cards, families: Object.entries(FAMILIES).map(([key, name]) => ({ key, name })) } }
}

// what the gallery needs to know about each built design
const built = Object.fromEntries(DESIGNS.map((d) => [d.slug, { preview: d.preview || null }]))

export default function Home({ cards, families }) {
  return (
    <>
      <Head>
        <title>Portfolio Builder: {cards.length} open-source portfolio designs</title>
        <meta name="description" content="An open-source catalogue of portfolio website designs. Pick one, fill it with your résumé, host it for free." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Shell total={cards.length} built={DESIGNS.length}>
        <Gallery cards={cards} families={families} built={built} />
      </Shell>
    </>
  )
}
