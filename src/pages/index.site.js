// A person's own site: one design at /, filled with their résumé.
// Built with `npm run build:site`. DESIGN=<slug> chooses the design. Only that design is imported
// (designs/site.js is written for it), so the site carries no other design's code or fonts.
import { DESIGN, SLUGS } from '../../designs/site'
import { loadResume } from '../../lib/resume.mjs'
import DesignPage from '../DesignPage'

export function getStaticProps() {
  const slug = process.env.DESIGN
  if (slug && slug !== DESIGN.slug) throw new Error(SLUGS.includes(slug) ? `DESIGN=${slug} was not the design when the list was written. Run it through npm: DESIGN=${slug} npm run build:site` : `DESIGN=${slug} is not a built design. Built so far: ${SLUGS.join(', ')}`)
  return { props: { resume: loadResume() } }
}

export default function Site({ resume }) {
  return <DesignPage design={DESIGN} resume={resume} />
}
