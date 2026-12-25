// The smallest useful zip writer: files stored as they are, names and text in UTF-8.
const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const crc = (bytes) => {
  let c = 0xffffffff
  for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const pack = (parts) => {
  const out = new DataView(new ArrayBuffer(parts.reduce((n, [size]) => n + size, 0)))
  let at = 0
  for (const [size, v] of parts) {
    if (size === 2) out.setUint16(at, v, true)
    else out.setUint32(at, v, true)
    at += size
  }
  return new Uint8Array(out.buffer)
}

export function zip(files) {
  const enc = new TextEncoder()
  const now = new Date()
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const body = []
  const index = []
  let at = 0
  for (const f of files) {
    const name = enc.encode(f.name)
    const data = enc.encode('\ufeff' + f.text) // the mark tells other programs the text is UTF-8
    const about = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]]
    const head = pack([[4, 0x04034b50], ...about])
    body.push(head, name, data)
    index.push(pack([[4, 0x02014b50], [2, 20], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), name)
    at += head.length + name.length + data.length
  }
  const size = index.reduce((n, p) => n + p.length, 0)
  const end = pack([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])
  return new Blob([...body, ...index, end], { type: 'application/zip' })
}
