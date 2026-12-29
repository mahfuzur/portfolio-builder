// Makes a person's own site from one design, inside the visitor's browser: no build, and nothing is sent. Every
// request made here is a plain GET for a file the gallery already serves.
//
// The gallery's demo page of the design is taken as it is, and what differs from person to person is put in anew: the
// title, the description, the design's HTML and the data React starts from. The files that page loads go along.
// The page keeps its own name (/demo/[slug]) inside its scripts; the address it is served at does not matter to it.
//
// This file and react-dom/server are only loaded when a visitor asks for the zip (src/gallery/SiteZip.jsx). Do not
// import it from a demo page: whatever a demo page can load ends up in every zip.
import { HeadManagerContext } from 'next/dist/shared/lib/head-manager-context.shared-runtime'
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime'
import { renderToReadableStream } from 'react-dom/server'
import { LOADERS } from '../../../designs/load'
import DesignPage from '../../DesignPage'
import { pageHead } from '../../page-head'
import App from '../../pages/_app.page'
import { zip } from './zip'

const DEMO = '/demo/[slug]' // what Next calls the demo page
const DATA = /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s
const ASSET = /static\/(?:chunks|media)\/[^"'`()\\\s?#,;]+/g
const AT_ONCE = 8 // how many files are asked for at the same time

// The rule of public/_headers, which a host reads but does not hand out. tests/e2e/site-zip.spec.mjs compares the two.
const HEADERS = `# Read by hosts that take a _headers file, such as Netlify and Cloudflare. Other hosts ignore it.
# The files under /_next/static/ never change under the same name, so a browser can keep them for a year.
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
`

const bytesOf = (text) => new TextEncoder().encode(text)
const textOf = (bytes) => new TextDecoder().decode(bytes)

async function get(path) {
  const res = await fetch(`/${path}`)
  if (!res.ok) throw new Error(`the gallery did not give /${path} (${res.status})`)
  return new Uint8Array(await res.arrayBuffer())
}

// A host may add things of its own to a page it hands out. Netlify puts a comment into the head and, after the end of
// the page, the script of its badge, which names the gallery's project there. None of that belongs in someone else's
// site, so a page is cut back to what the build wrote: nothing after </html>, no comment before <body>, and no script
// from outside /_next/. The build writes none of these, so its own page comes out as it went in.
function asBuilt(html, what) {
  const body = html.indexOf('<body>')
  const end = html.indexOf('</html>')
  if (body < 0 || end < body) throw new Error(`${what} is not the page that was expected`)
  const head = html.slice(0, body).replace(/\s*<!--.*?-->/gs, '')
  return (head + html.slice(body, end + '</html>'.length)).replace(/<script\b[^>]*\ssrc="(?!\/_next\/)[^"]*"[^>]*><\/script>/g, '')
}

// a host may hand this page out with the status 404, so its contents are looked at instead
async function getNotFound() {
  const html = asBuilt(await (await fetch('/404.html')).text(), '/404.html')
  if (JSON.parse(html.match(DATA)?.[1] || '{}').page !== '/_error') throw new Error('/404.html is not the page that was expected')
  return html
}

// Replaces exactly one thing, or says that the gallery's page no longer looks as expected. Never guesses.
function swap(from, pattern, to, what) {
  const found = [...from.matchAll(new RegExp(pattern, `${pattern.flags}g`))]
  if (found.length !== 1) throw new Error(`${what} was expected once in the demo page and is there ${found.length} times`)
  return from.replace(pattern, () => to)
}

// The design as HTML. The tree has the shape Next gives it in a build (AppContainerWithIsomorphicFiberStructure in
// next/dist/server/render.js) and in the browser, because useId makes its ids from the shape.
async function draw(design, resume, { page, query }) {
  const Nothing = () => null
  const idle = () => {}
  const router = { route: page, pathname: page, query, asPath: '/', basePath: '', isReady: true, isFallback: false, isPreview: false, events: { on: idle, off: idle, emit: idle }, push: idle, replace: idle, reload: idle, back: idle, forward: idle, prefetch: idle, beforePopState: idle }
  const failures = []
  const stream = await renderToReadableStream(
    <div id="__next">
      <Nothing />
      <RouterContext.Provider value={router}>
        <HeadManagerContext.Provider value={{ mountedInstances: new Set(), updateHead: idle }}>
          <>
            <App Component={DesignPage} pageProps={{ design, resume }} router={router} />
            <Nothing />
          </>
        </HeadManagerContext.Provider>
      </RouterContext.Provider>
    </div>,
    { onError: (e) => void failures.push(e) },
  )
  await stream.allReady
  if (failures.length) throw failures[0]
  return new Response(stream).text()
}

// the scripts and styles a page starts with, whichever design it shows
const startsWith = (html) => {
  const paths = [...html.matchAll(/\.push\((\{"otherChunks":.*?\})\)/g)].flatMap(([, start]) => JSON.parse(start).otherChunks)
  if (!paths.length) throw new Error('a page does not say which scripts it starts with')
  return paths.map((path) => `_next/${path}`)
}

// Every file the design needs, and no other design's: Map of path -> bytes. The demo page's own scripts name the files
// of all the designs, so they are taken along but not searched. The scripts every page has, and the ones that came
// with this design, are searched for what they load later.
async function collect(demoPage, notFound) {
  const files = new Map()
  const queue = []
  const want = (path, search) => {
    if (files.has(path)) return
    files.set(path, null)
    queue.push({ path, search })
  }
  for (const path of startsWith(notFound)) want(path, true)
  for (const path of startsWith(demoPage)) want(path, path.endsWith('.css'))
  // Next goes by this list when it opens a page by its name, which it does for its error page
  const { [DEMO]: demo, '/_error': error } = window.__BUILD_MANIFEST || {}
  if (!demo || !error) throw new Error("Next's list of pages does not have the demo page")
  for (const path of [...demo, ...error]) want(`_next/${path}`, false)
  for (const html of [notFound, demoPage]) for (const [, path] of html.matchAll(/(?:src|href)="\/(_next\/static\/[^"]+|favicon\.svg)"/g)) want(path, /^_next\/static\/chunks\/(?!turbopack-)/.test(path))

  const fetchOne = async ({ path, search }) => {
    const bytes = await get(path)
    files.set(path, bytes)
    if (!search) return
    // styles name their fonts and pictures as ../media/<name>; scripts name everything from /_next/
    if (path.endsWith('.css')) for (const [, name] of textOf(bytes).matchAll(/url\(["']?\.\.\/media\/([^"')?#]+)/g)) want(`_next/static/media/${name}`, false)
    else if (path.endsWith('.js')) for (const [name] of textOf(bytes).matchAll(ASSET)) want(`_next/${name}`, /\/chunks\//.test(name))
  }
  while (queue.length) await Promise.all(queue.splice(0, AT_ONCE).map(fetchOne))
  return files
}

// The same escaping as React's for text and attributes, and as Next's for data inside a script
const ENTITY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }
const escape = (s) => s.replace(/[&<>"']/g, (c) => ENTITY[c])
const data = (value) => JSON.stringify(value).replace(/[&<>\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)

// resume: a checked one, from readStored(). Returns { blob, count }: the zip, and how many files are in it.
export async function packSite(slug, resume) {
  if (process.env.NODE_ENV !== 'production') throw new Error('this works on the built gallery only: npm run build, then npm run preview')
  const design = await LOADERS[slug]()
  const [demo, notFound] = await Promise.all([get(`demo/${slug}`).then((bytes) => asBuilt(textOf(bytes), `/demo/${slug}`)), getNotFound()])
  const old = JSON.parse(demo.match(DATA)?.[1] || '{}')
  if (old.page !== DEMO || old.query?.slug !== slug) throw new Error(`/demo/${slug} is not the page that was expected`)
  // the design's code belongs to the build this page is from, so everything else must be from that build too
  if ([demo, notFound].some((page) => JSON.parse(page.match(DATA)[1]).buildId !== window.__NEXT_DATA__.buildId)) throw new Error('the gallery was updated after this page was opened')
  const files = await collect(demo, notFound)

  const { title, description } = pageHead(resume.basics)
  const head = `<title data-next-head="">${escape(title)}</title>` + (description ? `<meta name="description" content="${escape(description)}" data-next-head=""/>` : '')
  // `own` makes the page show this résumé and nothing else (src/pages/demo/[slug].gallery.js)
  const own = { ...old, props: { ...old.props, pageProps: { slug, resume, own: true } } }
  let html = demo.replace(/<meta name="description"[^>]*data-next-head=""\/>/, '')
  html = swap(html, /<title data-next-head="">.*?<\/title>/s, head, 'the title')
  html = swap(html, /<body>.*<script id="__NEXT_DATA__" type="application\/json">.*?<\/script>/s, `<body>${await draw(design, resume, old)}<script id="__NEXT_DATA__" type="application/json">${data(own)}</script>`, 'the body')

  // After some ways of going back Next's router reads the page's data from a file, as a build writes it. It takes the
  // one named after the page, and then checks the one named after the address (getRouteInfo in
  // next/dist/shared/lib/router/router.js).
  const props = bytesOf(JSON.stringify(own.props))
  const again = [`demo/${slug}`, 'index'].map((name) => [`_next/data/${old.buildId}/${name}.json`, props])
  const site = new Map([['index.html', bytesOf(html)], ['404.html', bytesOf(notFound)], ['_headers', bytesOf(HEADERS)], ...again, ...files])
  return { blob: await zip(site), count: site.size }
}
