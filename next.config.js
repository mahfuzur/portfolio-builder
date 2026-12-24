/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // plain static files in out/, so the site can be hosted anywhere for free
  output: 'export',
  turbopack: { root: __dirname },
}
