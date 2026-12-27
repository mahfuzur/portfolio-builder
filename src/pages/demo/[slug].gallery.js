// The live demo of one design, full screen, filled with the résumé in content/resume.json, or with the visitor's
// own when they gave one on the gallery.
// Nothing of the gallery is drawn here: this is what a person's own site looks like.
import { DESIGNS, findDesign } from '../../../designs'
import { loadResume } from '../../../lib/resume.mjs'
import DesignPage from '../../DesignPage'
import VisitorDemo from '../../VisitorDemo'

export function getStaticPaths() {
  return { paths: DESIGNS.map((d) => ({ params: { slug: d.slug } })), fallback: false }
}

export function getStaticProps({ params }) {
  return { props: { slug: params.slug, resume: loadResume() } }
}

// own: set in the data of a page that a visitor downloaded as their own site (src/gallery/site-zip/pack.js). It shows
// that résumé the way index.site.js does, and never looks in the browser's storage.
export default function Demo({ slug, resume, own }) {
  if (own) return <DesignPage design={findDesign(slug)} resume={resume} />
  return <VisitorDemo key={slug} design={findDesign(slug)} resume={resume} />
}
