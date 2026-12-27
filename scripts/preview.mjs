#!/usr/bin/env node
// Shows the built site in out/ on this computer, and only on this computer. Nothing is downloaded.
//
//   npm run build  (or npm run build:site)     first: it makes out/
//   npm run preview                            prints one line, preview: http://127.0.0.1:<port>, and runs until Ctrl+C
//   npm run preview -- --port 4000             use this port (without it: 3000, or the next free one)
//   npm run preview -- --for 60                stop by itself after 60 seconds
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createStaticServer } from './lib/static-server.mjs'

const HOST = '127.0.0.1'
const FIRST = 3000
const TRIES = 100
// the longest wait a timer can hold, in seconds
const LONGEST = 2147483

const fail = (message) => {
  console.error(message)
  process.exit(1)
}
const USAGE = 'Usage: npm run preview -- [--port <number>] [--for <seconds>]'

let opts
try {
  opts = parseArgs({ options: { port: { type: 'string' }, for: { type: 'string' } } }).values
} catch (e) {
  fail(`${e.message}\n${USAGE}`)
}
const chosen = opts.port === undefined ? null : Number(opts.port)
if (chosen !== null && !(Number.isInteger(chosen) && chosen >= 1 && chosen <= 65535)) fail(`--port needs a whole number from 1 to 65535.\n${USAGE}`)
const seconds = opts.for === undefined ? null : Number(opts.for)
if (seconds !== null && !(seconds >= 1 && seconds <= LONGEST)) fail(`--for needs a number of seconds from 1 to ${LONGEST}.\n${USAGE}`)

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out')
if (!fs.existsSync(path.join(out, 'index.html'))) fail('There is no built site in out/ yet. Run `npm run build` for the gallery, or `npm run build:site` for your own site, then try again.')

// Is another program already answering on this port? A program that listens on every address, as `npm run dev` does,
// does not always stop a second one from listening on 127.0.0.1, so listening alone does not tell.
const answers = (host, port) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port })
    const done = (yes) => {
      socket.destroy()
      resolve(yes)
    }
    socket.setTimeout(1000, () => done(true))
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
  })
const taken = async (port) => (await answers(HOST, port)) || (await answers('::1', port))

const server = createStaticServer(out, { headers: { 'cache-control': 'no-store' }, notFound: '404.html' })
const listen = (port) =>
  new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, HOST, () => {
      server.off('error', reject)
      resolve()
    })
  })

// true when the server now listens on this port, false when another program has it
const start = async (port) => {
  if (await taken(port)) return false
  try {
    await listen(port)
    return true
  } catch (e) {
    if (e.code === 'EADDRINUSE') return false
    if (e.code === 'EACCES') fail(`This computer does not allow port ${port}. Choose another one, for example --port 4000.`)
    throw e
  }
}

let port = chosen ?? FIRST
let ready = await start(port)
if (!ready && chosen !== null) fail(`Port ${port} is already in use. Choose another one, or leave out --port to get the next free one.`)
while (!ready && port < FIRST + TRIES - 1) ready = await start(++port)
if (!ready) fail(`Ports ${FIRST} to ${port} are all in use. Choose another one with --port.`)

// a browser keeps its connection open, so the connections are closed too
const stop = () => {
  server.close(() => process.exit(0))
  server.closeAllConnections()
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
if (seconds !== null) setTimeout(stop, seconds * 1000)

console.log(`preview: http://${HOST}:${port}`)
