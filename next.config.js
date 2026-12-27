// One source tree, two builds.
//   npm run build        the gallery: every design, its brief and its live demo
//   npm run build:site   one person's own site: a single design at /, nothing else
// Page files end in .gallery.js or .site.js and each build only sees its own; .page.js is shared.
const site = process.env.SITE === '1'
// `npm run fit` sets this: a gallery build of the few designs a person is trying on
const fit = process.env.FIT === '1'
// `npm run profile` sets these two: a slow page is then measured to the end instead of being cut off at 60 seconds
const profile = process.env.PROFILE_OUT ? { staticPageGenerationTimeout: Number(process.env.PROFILE_LIMIT) || 600 } : {}

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // plain static files in out/, so the result can be hosted anywhere for free
  output: 'export',
  pageExtensions: site ? ['page.js', 'site.js'] : ['page.js', 'gallery.js'],
  turbopack: { root: __dirname },
  // A site build compiles one design, and a fitting-room build only a few. Both leave the saved build cache alone,
  // because writing to it would drop every other design's downloaded fonts, and the next gallery build would have
  // to fetch all of them again.
  ...(site || fit ? { experimental: { turbopackFileSystemCacheForBuild: false } } : {}),
  ...profile,
}
