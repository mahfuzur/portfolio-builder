// A person's own site: one design at /, filled with their résumé.
// Built with `npm run build:site`. DESIGN=<slug> chooses the design.
import { DESIGNS, findDesign } from '../../designs'
import { loadResume } from '../../lib/resume.mjs'
import DesignPage from '../DesignPage'

export function getStaticProps() {
  const slug = process.env.DESIGN || DESIGNS[0].slug
  if (!findDesign(slug)) throw new Error(`DESIGN=${slug} is not a built design. Built so far: ${DESIGNS.map((d) => d.slug).join(', ')}`)
  return { props: { slug, resume: loadResume() } }
}

export default DesignPage
