// The title and the description of a page that shows one person, from the basics of their checked résumé.
// The page itself uses this (src/DesignPage.jsx), and so does the zip a visitor downloads (src/gallery/site-zip/).
export function pageHead({ name, label, summary }) {
  // one line for search results: whole words, 160 characters at most
  const line = summary.replace(/\s+/g, ' ')
  return {
    title: label ? `${name} · ${label}` : name,
    description: line.length > 160 ? line.slice(0, 160).replace(/\s+\S*$/, '') + '…' : line,
  }
}
