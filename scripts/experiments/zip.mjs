// EXPERIMENT (needs the owner): not part of the product yet
// Writes and reads a zip with what a browser already has, so the packer needs no new library.
// No Node imports here: the packer runs this file in a visitor's browser. Node 20.12 or newer runs it too.

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})
const crc32 = (bytes) => {
  let c = 0xffffffff
  for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())

// fields: [value, how many bytes], lowest byte first, as the format wants
const pack = (fields) => Uint8Array.from(fields.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 255)))

const UTF8 = 0x800 // the names are UTF-8
const DAY = 0x21 // 1980-01-01: the same files always make the same zip

// files: Map of path -> Uint8Array. Returns the zip as a Uint8Array.
export async function zip(files) {
  const parts = []
  const index = []
  let at = 0
  const add = (bytes) => {
    parts.push(bytes)
    at += bytes.length
  }
  for (const [path, bytes] of files) {
    const name = new TextEncoder().encode(path)
    const small = await through(bytes, new CompressionStream('deflate-raw'))
    const deflated = small.length < bytes.length
    const body = deflated ? small : bytes
    const common = [[20, 2], [UTF8, 2], [deflated ? 8 : 0, 2], [0, 2], [DAY, 2], [crc32(bytes), 4], [body.length, 4], [bytes.length, 4], [name.length, 2], [0, 2]]
    index.push(pack([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), name)
    add(pack([[0x04034b50, 4], ...common]))
    add(name)
    add(body)
  }
  const start = at
  index.forEach(add)
  add(pack([[0x06054b50, 4], [0, 2], [0, 2], [files.size, 2], [files.size, 2], [at - start, 4], [start, 4], [0, 2]]))
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}

// Reads a zip written by zip() above, and no other kind. Returns a Map of path -> Uint8Array.
export async function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const files = new Map()
  let at = 0
  while (view.getUint32(at, true) === 0x04034b50) {
    const deflated = view.getUint16(at + 8, true) === 8
    const size = view.getUint32(at + 18, true)
    const from = at + 30 + view.getUint16(at + 26, true)
    const body = bytes.slice(from, from + size)
    files.set(new TextDecoder().decode(bytes.subarray(at + 30, from)), deflated ? await through(body, new DecompressionStream('deflate-raw')) : body)
    at = from + size
  }
  return files
}
