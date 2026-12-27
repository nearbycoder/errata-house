// Check the renderer by observing its public canvas, without setting a
// frame-rate target for a particular GPU or timing a game logic shortcut.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'

const { server, url } = await serve()
const browser = await chromium.launch()
try {
  const p = await browser.newPage({
    viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3
  })
  p.setDefaultTimeout(8000)
  const errors = [], requests = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', r => requests.push(r.url()))
  await p.addInitScript(() => {
    // Sound can be unavailable, for example in an embedded browser.
    window.AudioContext = window.webkitAudioContext = undefined
    window.framesDrawn = []
    const original = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.id === 'scene') window.framesDrawn.push(performance.now())
      return original.apply(this, args)
    }
  })
  const tap = name => p.locator('[data-do="' + name + '"]:visible').first().tap()
  const sample = async name => {
    await p.waitForTimeout(240)
    const metrics = await p.evaluate(async () => {
      const c = document.querySelector('#scene')
      const ratio = c.width / c.getBoundingClientRect().width
      const start = performance.now()
      window.framesDrawn.length = 0
      await new Promise(resolve => setTimeout(resolve, 1200))
      const draws = window.framesDrawn.length
      return { ratio, draws, rate: draws * 1000 / (performance.now() - start) }
    })
    console.log(name, metrics.ratio + 'x,', metrics.draws, 'draws,', metrics.rate.toFixed(1), 'per second')
    return metrics
  }
  await p.goto(url + 'play/')
  await p.locator('#begin:enabled').waitFor()
  await p.evaluate(() => document.fonts.ready)
  const initial = await p.evaluate(() => performance.getEntriesByType('resource')
    .reduce((sum, entry) => sum + entry.decodedBodySize, 0))
  assert.ok(initial > 0 && initial < 1000000, initial + ' bytes on title')
  console.log(initial, 'title resource bytes, before opening the book')
  await tap('start')
  await p.locator('#liveCaption').waitFor()
  assert.match(await p.locator('#liveCaption').textContent(), /deleting you/)
  const full = await sample('Normal')
  assert.equal(full.ratio, 2)
  assert.ok(full.draws > 0)
  await tap('pause')
  assert.equal((await sample('Paused')).draws, 0)
  await tap('options')
  await tap('opt-eco')
  await tap('back')
  await tap('resume')
  const eco = await sample('Low power')
  assert.equal(eco.ratio, 1)
  assert.ok(eco.draws > 0 && eco.rate < 34)
  await tap('pause')
  await tap('options')
  await tap('opt-reduce')
  await tap('back')
  await tap('resume')
  assert.equal((await sample('Steady')).draws, 0)
  await tap('fold-0')
  await p.locator('[data-do="fold-0"][aria-pressed=true]').waitFor()
  await p.waitForFunction(() => window.framesDrawn.length > 0)
  assert.equal((await sample('Fold landed')).draws, 0)
  assert.ok(requests.every(file => file.startsWith(url)))
  assert.ok(requests.some(file => file.endsWith('/stacks-tall.webp')))
  assert.ok(requests.every(file => !/\.(mp4|mp3|pdf)$|stacks\.webp$|atlas\.webp$/.test(file)))
  assert.deepEqual(errors, [])
  console.log('Local dependencies, alternate art, no dormant media, captions without Web Audio, idle canvas')
} finally {
  await browser.close()
  server.close()
}
