// Times how long each page takes to render while the site is built.
// It is off unless PROFILE_OUT names a file, which only `npm run profile` does: an ordinary build is not touched.
// One line of JSON is appended to that file when a page starts and another when it is done, so a page that
// never finishes can still be named. `pid` is the build worker: pages of one worker wait for one another.
import fs from 'node:fs'

export function timed(Page, Base) {
  const file = process.env.PROFILE_OUT
  if (!file) return Page
  const write = (row) => fs.appendFileSync(file, JSON.stringify({ pid: process.pid, ...row }) + '\n')
  Page.getInitialProps = async (ctx) => {
    const page = ctx.asPath || ctx.pathname
    const start = Date.now()
    const cpu = process.cpuUsage()
    const t = performance.now()
    write({ page, start })
    const props = await Base.getInitialProps(ctx)
    const used = process.cpuUsage(cpu)
    write({ page, start, ms: Math.round(performance.now() - t), cpu: Math.round((used.user + used.system) / 1000), bytes: Buffer.byteLength(props.html || '') })
    return props
  }
  return Page
}
