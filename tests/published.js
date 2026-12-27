// Compare every served file to its local release bytes. --live is read-only.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { extname, relative, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from '../tools/serve.js'

const live = process.argv.includes('--live')
const { url, server } = live ? { url: 'https://nearbycoder.github.io/errata-house/' } : await serve()
const root = new URL('../site/', import.meta.url)
const files = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
  .map(entry => relative(fileURLToPath(root), join(entry.parentPath, entry.name)).replaceAll('\\', '/')).sort()
const types = {
  '.wasm': ['application/wasm'], '.js': ['text/javascript', 'application/javascript'],
  '.css': ['text/css'], '.html': ['text/html'], '.webp': ['image/webp'],
  '.mp3': ['audio/mpeg', 'audio/mp3'], '.mp4': ['video/mp4'], '.vtt': ['text/vtt'],
  '.woff2': ['font/woff2', 'application/font-woff2'], '.svg': ['image/svg+xml'],
  '.pdf': ['application/pdf'], '.txt': ['text/plain'],
  '.png': ['image/png'], '.webmanifest': ['application/manifest+json']
}
const failed = []
let length = 0
async function compare (path) {
  const endpoint = url + path.replace(/index\.html$/, '')
  const r = await fetch(endpoint, { redirect: 'error', signal: AbortSignal.timeout(60000) })
  assert.equal(r.status, 200, endpoint + ' HTTP ' + r.status)
  const type = r.headers.get('content-type')?.split(';')[0]
  assert.ok(types[extname(path)]?.includes(type), path + ' was served as ' + type)
  const bytes = Buffer.from(await r.arrayBuffer())
  const source = await readFile(new URL(path, root))
  assert.ok(bytes.equals(source), path + ' release bytes differ')
  if (path.endsWith('.wasm')) assert.ok(WebAssembly.validate(bytes))
  length += bytes.length
}
try {
  const todo = files.slice()
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (todo.length) {
      const path = todo.shift()
      try { await compare(path) } catch (err) { failed.push([path, err.message, err.cause?.message]) }
    }
  }))
  assert.deepEqual(failed, [])
  console.log(url, files.length, 'responses matched MIME and release bytes,', length, 'bytes')
} finally {
  server?.close()
}
