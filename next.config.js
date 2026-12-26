// One source tree, two builds.
//   npm run build        the gallery: every design, its brief and its live demo
//   npm run build:site   one person's own site: a single design at /, nothing else
// Page files end in .gallery.js or .site.js and each build only sees its own; .page.js is shared.
const site = process.env.SITE === '1'
// `npm run profile` sets these two: a slow page is then measured to the end instead of being cut off at 60 seconds
const profile = process.env.PROFILE_OUT ? { staticPageGenerationTimeout: Number(process.env.PROFILE_LIMIT) || 600 } : {}

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // plain static files in out/, so the result can be hosted anywhere for free
  output: 'export',
  pageExtensions: site ? ['page.js', 'site.js'] : ['page.js', 'gallery.js'],
  turbopack: { root: __dirname },
  ...profile,
}
