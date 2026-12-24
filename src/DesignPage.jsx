// One design filled with one résumé, and the page head that goes with it.
// The gallery's demo pages and a person's own site both render this.
import Head from 'next/head'
import { findDesign } from '../designs'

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
