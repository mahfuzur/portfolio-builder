// One source tree, two builds.
//   npm run build        the gallery: every design, its brief and its live demo
//   npm run build:site   one person's own site: a single design at /, nothing else
// Page files end in .gallery.js or .site.js and each build only sees its own; .page.js is shared.
const site = process.env.SITE === '1'
// `npm run fit` sets this: a gallery build of the few designs a person is trying on
const fit = process.env.FIT === '1'
// `npm run profile` sets these two: a slow page is then measured to the end instead of being cut off at 60 seconds
const profile = process.env.PROFILE_OUT ? { staticPageGenerationTimeout: Number(process.env.PROFILE_LIMIT) || 600 } : {}
// BASE_PATH=/my-repo is for a site that lives under a path, such as a GitHub Pages project site at
// https://someone.github.io/my-repo/. Without it the site expects to be at the top of its address.
const base = (process.env.BASE_PATH || '').trim().replace(/^\/*(.*?)\/*$/, (_, path) => path && `/${path}`)
// A part made only of dots (/. or /..) means "this folder" or "the folder above" to a browser, so it is refused.
// A last part with a dot in it, such as /v1.2, is allowed, but Next reads an address that ends in such a part as a
// file and leaves the slash off the end of it, so prefer a path without one.
if (!/^(\/[\w.~-]+)*$/.test(base) || base.split('/').some((part) => /^\.+$/.test(part))) throw new Error(`BASE_PATH is "${process.env.BASE_PATH}". Write only the path the site is under, for example BASE_PATH=/my-repo`)

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // plain static files in out/, so the result can be hosted anywhere for free
  output: 'export',
  pageExtensions: site ? ['page.js', 'site.js'] : ['page.js', 'gallery.js'],
  turbopack: { root: __dirname },
  // Next puts the path in front of its own files and of every <Link>. A plain address in src/ (the tab icon, the
  // links to the demos) starts with process.env.BASE_PATH, which this fills in; it is empty when there is no path.
  // A person's site keeps the slash at the end of /my-repo/. Without trailingSlash, Next takes it off the address of
  // a visitor who arrives at /my-repo/?from=letter, and a reload then works only if the host puts it back.
  ...(base ? { basePath: base, trailingSlash: site } : {}),
  env: { BASE_PATH: base },
  // A site build compiles one design, and a fitting-room build only a few. Both leave the saved build cache alone,
  // because writing to it would drop every other design's downloaded fonts, and the next gallery build would have
  // to fetch all of them again.
  ...(site || fit ? { experimental: { turbopackFileSystemCacheForBuild: false } } : {}),
  ...profile,
}
