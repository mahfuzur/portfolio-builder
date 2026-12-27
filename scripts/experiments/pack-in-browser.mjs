// EXPERIMENT (needs the owner): not part of the product yet
// Packs one design with a visitor's résumé into a site of its own, inside the visitor's browser. No build, and
// nothing is sent: every request it makes is a plain GET for a file the gallery already serves.
//
// It has to run on the design's own demo page, /demo/<slug>, because that page is the only one that holds the
// design's code. On the real gallery that would be the page the visitor is looking at, or the design page's frame.
//
// Two forms:
//   html   the design is drawn to HTML here, and the zip holds a finished page
//   json   the zip holds an empty page and a resume.json, and the design is drawn when the page loads
//
// No Node imports here.
import { checkResume } from '../../lib/check-resume.mjs'
import { zip } from './zip.mjs'

const DEMO = '/demo/[slug]' // what the gallery's demo page calls itself
const ASSET = /static\/(?:chunks|media)\/[^"'`()\\\s?#,;]+/g
const RENDERER = 'react-dom/server'

const text = async (path) => {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`The gallery does not serve ${path} (${res.status})`)
  return res.text()
}

// The modules the page is running on, found by what they export. A second copy of React would not do: the
// design's hooks belong to the copy it was built with.
// STUB (needs the owner): this reaches into Turbopack's own chunk format, which can change with any Next.js
// release. In the product these four are ordinary imports in a gallery file, and this function goes away.
async function runningModules() {
  const ctx = await new Promise((resolve, reject) => {
    if (!globalThis.TURBOPACK?.push) return reject(new Error('This page was not built with Turbopack'))
    const name = 'static/chunks/pack-experiment.js'
    globalThis.TURBOPACK.push([name, 'pack-experiment', resolve])
    globalThis.TURBOPACK.push([name, { otherChunks: [], runtimeModuleIds: ['pack-experiment'] }])
    setTimeout(() => reject(new Error('The page did not hand over its modules: has the chunk format changed?')), 5000)
  })
  const find = (what, test) => {
    for (const [id, mod] of ctx.c) if (mod.exports && typeof mod.exports === 'object' && test(mod.exports)) return { id, exports: mod.exports }
    throw new Error(`${what} was not found among the page's modules`)
  }
  return {
    React: find('React', (x) => x.useState && x.createElement && x.version),
    ReactDOM: find('React DOM', (x) => x.createPortal && x.version),
    RouterContext: find("Next's router context", (x) => x.RouterContext?.Provider).exports.RouterContext,
    HeadManagerContext: find("Next's head context", (x) => x.HeadManagerContext?.Provider).exports.HeadManagerContext,
  }
}

// react-dom/server, joined to the page's own React. The gallery does not serve this file today.
async function renderer({ React, ReactDOM }, source) {
  const mod = { exports: {} }
  const need = (name) => ({ react: React.exports, 'react-dom': ReactDOM.exports })[name]
  new Function('require', 'exports', 'module', source)(need, mod.exports, mod)
  if (mod.exports.version !== React.exports.version) throw new Error(`${RENDERER} is ${mod.exports.version} but the gallery runs React ${React.exports.version}`)
  return mod.exports
}

// The design as HTML. The tree has the shape Next gives it on the server (render.js, "IsomorphicFiberStructure"),
// because useId makes its ids from the shape.
async function draw(modules, source, pageProps, identity) {
  const { renderToReadableStream } = await renderer(modules, source)
  const { createElement: h, Fragment } = modules.React.exports
  const { RouterContext, HeadManagerContext } = modules
  const { '/_app': app, [DEMO]: page } = window.next.router.components
  const Nothing = () => null
  const router = { route: identity.page, pathname: identity.page, query: identity.query, asPath: '/', basePath: '', isReady: true, isFallback: false, isPreview: false, events: { on() {}, off() {}, emit() {} }, push() {}, replace() {}, reload() {}, back() {}, forward() {}, prefetch() {}, beforePopState() {} }
  const tree = h('div', { id: '__next' }, h(Nothing), h(RouterContext.Provider, { value: router }, h(HeadManagerContext.Provider, { value: { mountedInstances: new Set(), updateHead() {} } }, h(Fragment, null, h(app.Component, { Component: page.Component, router, pageProps }), h(Nothing)))))
  // Some designs read a value back from the page they are on, such as the month it was built in. The page here shows
  // another person, so it is taken out of the document while the new one is drawn.
  const shown = document.getElementById('__next')
  const place = document.createComment('')
  shown.replaceWith(place)
  try {
    const failures = []
    const stream = await renderToReadableStream(tree, { onError: (e) => void failures.push(e) })
    await stream.allReady
    if (failures.length) throw failures[0]
    return await new Response(stream).text()
  } finally {
    place.replaceWith(shown)
  }
}

// Every file the design needs, and no other design's. The demo page's own script names the chunks and the pictures of
// all the designs, so only the scripts that came with this design are searched for more.
async function collect(slug, html, notFound) {
  const boot = self.__TURBOPACK_PAGE_BOOTSTRAP
  if (!boot?.[DEMO]) throw new Error('_buildManifest.js does not say which scripts the demo page shares')
  const shared = new Set([DEMO, '/_app', '/_error'].flatMap((p) => boot[p].otherChunks))
  const files = new Map()
  const queue = []
  const want = (path, follow) => {
    if (files.has(path)) return
    files.set(path, null)
    queue.push({ path, follow })
  }
  for (const page of [html, notFound]) for (const [, path] of page.matchAll(/(?:src|href)="\/(_next\/static\/[^"]+|favicon\.svg)"/g)) want(path, /^_next\/static\/chunks\/(?!turbopack-)/.test(path) && !shared.has(path.replace('_next/', '')))
  for (const path of shared) want(`_next/${path}`, path.endsWith('.css'))
  while (queue.length) {
    const { path, follow } = queue.shift()
    const res = await fetch(`/${path}`)
    if (!res.ok) throw new Error(`The gallery does not serve /${path} (${res.status})`)
    const bytes = new Uint8Array(await res.arrayBuffer())
    files.set(path, bytes)
    if (!follow || !/\.(js|css)$/.test(path)) continue
    const body = new TextDecoder().decode(bytes)
    // styles name their fonts and pictures as ../media/<name>; scripts name everything from /_next/. Any other url()
    // is a drawing inside the style itself, or a mark within such a drawing
    if (path.endsWith('.css')) for (const [, to] of body.matchAll(/url\(["']?\.\.\/media\/([^"')?#]+)/g)) want(`_next/static/media/${to}`, false)
    else for (const [to] of body.matchAll(ASSET)) want(`_next/${to}`, true)
  }
  return files
}

// The same escaping as React's for text and attributes, and Next's for data inside a script
const ENTITY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }
const escape = (s) => s.replace(/[&<>"']/g, (c) => ENTITY[c])
const data = (value) => JSON.stringify(value).replace(/[&<>\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)

// The page's title and description, by the rule in src/DesignPage.jsx. The product should share that rule, not copy it.
function head({ name, label, summary }) {
  const line = summary.replace(/\s+/g, ' ')
  const description = line.length > 160 ? line.slice(0, 160).replace(/\s+\S*$/, '') + '…' : line
  return `<title data-next-head="">${escape(label ? `${name} · ${label}` : name)}</title>` + (description ? `<meta name="description" content="${escape(description)}" data-next-head=""/>` : '')
}

// Replaces exactly one thing, or says that the gallery's page no longer looks as expected. Never guesses.
function swap(from, pattern, to, what) {
  const found = from.match(new RegExp(pattern, `${pattern.flags}g`)) || []
  if (found.length !== 1) throw new Error(`${what}: expected once in the gallery's files, found ${found.length} times`)
  return from.replace(pattern, () => to)
}

// Form json: the page is empty until resume.json is read. It starts empty in both the HTML and the first drawing, so
// React has nothing to complain about.
const LATE = `self.__lateResume=function(page,React){
  function Late(props){
    var state=React.useState(null)
    React.useEffect(function(){
      Promise.all([fetch('/resume.json').then(function(r){return r.json()}),import('/check-resume.mjs')]).then(function(got){
        var checked=got[1].checkResume(got[0])
        if(checked.errors.length)throw new Error('resume.json: '+checked.errors.join('; '))
        state[1](checked.resume)
      }).catch(function(e){console.error(e);document.getElementById('__next').textContent='This page could not read resume.json. '+e.message})
    },[])
    return state[0]?React.createElement(page.default,Object.assign({},props,{resume:state[0]})):null
  }
  return Object.assign({},page,{default:Late})
}`

// resume: what the person gave, not checked yet. renderSource: the text of react-dom/server's browser build.
// Options: form 'html' or 'json'; root false leaves the page calling itself /demo/[slug], to see what that breaks.
export async function packSite({ slug, resume: given, renderSource, form = 'html', root = true }) {
  const started = performance.now()
  const { resume, errors } = checkResume(given)
  if (errors.length) return { errors }
  if (window.next?.router?.query?.slug !== slug) throw new Error(`Run this on /demo/${slug}`)

  const demo = await text(`/demo/${slug}`)
  const notFound = await text('/404.html')
  const files = await collect(slug, demo, notFound)
  const collected = performance.now()
  const modules = await runningModules()

  const old = JSON.parse(demo.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)[1])
  const identity = root ? { page: '/', query: {} } : { page: old.page, query: old.query }
  const pageProps = form === 'html' ? { slug, resume } : { slug }
  const drawing = performance.now()
  const drawn = form === 'html' ? await draw(modules, renderSource, { slug, resume }, identity) : '<div id="__next"></div>'
  const drew = performance.now()

  let html = demo.replace(/<meta name="description"[^>]*data-next-head=""\/>/, '')
  html = swap(html, /<title data-next-head="">.*?<\/title>/s, head(resume.basics), 'the title')
  // to the last </div> before the data: the design's own HTML is replaced as a whole
  html = swap(html, /<body>.*<script id="__NEXT_DATA__" type="application\/json">.*?<\/script>/s, `<body>${drawn}<script id="__NEXT_DATA__" type="application/json">${data({ ...old, props: { ...old.props, pageProps }, ...identity })}</script>`, 'the page body')

  // The demo page's script says which page it is, and Next's list of pages says where that page's script is.
  const own = [...files.keys()].filter((p) => self.__TURBOPACK_PAGE_BOOTSTRAP[DEMO].otherChunks.some((c) => p === `_next/${c}`) && p.endsWith('.js'))
  const edit = (path, change) => files.set(path, new TextEncoder().encode(change(new TextDecoder().decode(files.get(path)))))
  const entry = own.filter((p) => new TextDecoder().decode(files.get(p)).includes(`"${DEMO}"`))
  if (entry.length !== 1) throw new Error(`the demo page's own script: expected one, found ${entry.length}`)
  if (root) {
    edit(entry[0], (js) => swap(js, /"\/demo\/\[slug\]"/, '"/"', "the page's name in its script"))
    const manifest = [...files.keys()].find((p) => p.endsWith('/_buildManifest.js'))
    const pages = self.__BUILD_MANIFEST
    const only = { '/': pages[DEMO], '/_error': pages['/_error'], __rewrites: pages.__rewrites, sortedPages: ['/', '/_app', '/_error'] }
    const boot = { '/': self.__TURBOPACK_PAGE_BOOTSTRAP[DEMO], '/_app': self.__TURBOPACK_PAGE_BOOTSTRAP['/_app'], '/_error': self.__TURBOPACK_PAGE_BOOTSTRAP['/_error'] }
    files.set(manifest, new TextEncoder().encode(`self.__BUILD_MANIFEST=${JSON.stringify(only)};self.__TURBOPACK_PAGE_BOOTSTRAP=${JSON.stringify(boot)};self.__TURBOPACK_CHUNK_LOADING_GLOBAL="TURBOPACK";self.__BUILD_MANIFEST_CB&&self.__BUILD_MANIFEST_CB()`))
    // every page this list names has its script in the zip
    for (const path of [...only['/'], ...only['/_error']]) if (!files.has(`_next/${path}`)) files.set(`_next/${path}`, new Uint8Array(await (await fetch(`/_next/${path}`)).arrayBuffer()))
  }
  if (form === 'json') {
    edit(entry[0], (js) => {
      const [whole, name, ctx, id] = js.match(/\.push\(\[([\w$]+|"\/"),\(\)=>([\w$]+)\.r\((\d+)\)\]\)/) || []
      if (!whole) throw new Error("the page's own script does not register its page in the usual way")
      return js.replace(whole, () => `.push([${name},()=>self.__lateResume(${ctx}.r(${id}),${ctx}.r(${JSON.stringify(modules.React.id)}))])`)
    })
    html = html.replace('</head>', () => `<script>${LATE}</script></head>`)
    // the checked résumé, not the one given: checking drops what no design reads, such as a phone number
    files.set('resume.json', new TextEncoder().encode(JSON.stringify(resume, null, 2) + '\n'))
    files.set('check-resume.mjs', new TextEncoder().encode(await text(new URL('../../lib/check-resume.mjs', import.meta.url))))
  }

  const site = new Map([['index.html', new TextEncoder().encode(html)], ['404.html', new TextEncoder().encode(notFound)], ...files])
  const zipping = performance.now()
  const archive = await zip(site)
  const done = performance.now()
  return { zip: archive, files: [...site].map(([path, bytes]) => ({ path, bytes: bytes.length })), ms: { collect: Math.round(collected - started), draw: Math.round(drew - drawing), zip: Math.round(done - zipping), all: Math.round(done - started) } }
}
