// The live demo of one design, filled with the résumé in content/resume.json.
import Head from 'next/head'
import { DESIGNS, findDesign } from '../../../designs'
import { loadResume } from '../../../lib/resume.mjs'

export function getStaticPaths() {
  return { paths: DESIGNS.map((d) => ({ params: { slug: d.slug } })), fallback: false }
}

export function getStaticProps({ params }) {
  return { props: { slug: params.slug, resume: loadResume() } }
}

export default function DesignPage({ slug, resume }) {
  const design = findDesign(slug)
  const { name, label, summary } = resume.basics
  const title = label ? `${name} · ${label}` : name
  // one line for search results: whole words, 160 characters at most
  const line = summary.replace(/\s+/g, ' ')
  const description = line.length > 160 ? line.slice(0, 160).replace(/\s+\S*$/, '') + '…' : line
  return (
    <>
      <Head>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <design.Component resume={resume} settings={design.settings} />
    </>
  )
}
