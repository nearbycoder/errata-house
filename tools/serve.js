// Static, loopback-only server. Exercise the project path and media byte ranges.
import { createServer } from 'node:http'
import { stat, realpath } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { extname, sep } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8',
  '.json': 'application/json', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json'
}

export async function serve (port = 0) {
  const root = await realpath(fileURLToPath(new URL('../site', import.meta.url)))
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (path === '/' || path === '/errata-house') {
        res.writeHead(302, { location: '/errata-house/' }).end()
        return
      }
      if (!/^\/errata-house\//.test(path)) throw new Error()
      let file = await realpath(root + path.slice('/errata-house'.length))
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith('/')) return res.writeHead(302, { location: path + '/' }).end()
        file = await realpath(file + '/index.html')
      }
      if (!file.startsWith(root + sep)) throw new Error()
      const { size } = await stat(file)
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      const start = range ? Number(range[1]) : 0
      const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1
      if (range && (start >= size || start > end)) return res.writeHead(416).end()
      res.writeHead(range ? 206 : 200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes',
        ...(range && { 'Content-Range': `bytes ${start}-${end}/${size}` })
      })
      if (req.method === 'HEAD' || !size) res.end()
      else createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res)
    } catch {
      res.writeHead(404).end('This leaf is missing.')
    }
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => resolve({
      server, url: 'http://127.0.0.1:' + server.address().port + '/errata-house/'
    }))
  })
}
if (import.meta.main) console.log((await serve(Number(process.env.PORT || 4173))).url)
