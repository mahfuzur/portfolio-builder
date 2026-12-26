// One design filled with one résumé, and the page head that goes with it.
// The gallery's demo pages and a person's own site both render this.
// The page that renders it chooses the design, so this file does not import the list of them.
import Head from 'next/head'

export default function DesignPage({ design, resume }) {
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
