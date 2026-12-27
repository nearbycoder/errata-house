// Use the browser's measured boxes with the shipped fonts. Check the same
// tab after repeated resizes, including low-height landscape and portrait.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { SAVE_KEY } from '../site/play/core.js'
import { replay } from './checkpoints.js'
import { serve } from '../tools/serve.js'

const sizes = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932], [540, 800],
  [568, 320], [640, 360], [667, 375], [740, 360], [800, 360], [844, 390], [854, 480],
  [896, 414], [915, 412], [940, 500], [1024, 500], [1024, 768], [1024, 1366], [768, 1024],
  [1366, 768], [1280, 720], [1536, 864], [1920, 1080], [2560, 1080]
]
const checkpoints = await replay()
const browser = await chromium.launch()
const { server, url } = await serve()
const capture = process.argv.includes('--capture')
const issues = []
let count = 0

function measure (mode) {
  const rejected = []
  const dialog = document.querySelector('#panel')
  const row = dialog?.open ? '#inner button, #panel input, #panel a' :
    mode === 'website' ? 'img,a,button,h1,h2,p,dl,.secret' :
      mode === 'title' ? '#jacket button,#jacket #frontNav a' :
        '#hud button,#stats,#pageTitle,#series,#clue,#prompt'
  const test = [...document.querySelectorAll(row)].filter(e => e.getClientRects().length && !e.matches('.skip'))
  if (dialog?.open && dialog.scrollWidth > dialog.clientWidth + 1) rejected.push('Panel overflow')
  if (document.documentElement.scrollWidth > innerWidth + 1) rejected.push('Page overflow')
  for (const el of test) {
    const r = el.getBoundingClientRect()
    const name = el.id || el.dataset.do || el.getAttribute('aria-label') || String(el.className)
    const tolerance = mode === 'website' ? 2 : 0.5
    if (r.left < -tolerance || r.right > innerWidth + tolerance) rejected.push(name + ' clips horizontally')
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) rejected.push(name + ' overflows its box')
    if (mode === 'website') continue
    if (!dialog?.open && (r.y < -0.5 || r.bottom > innerHeight + 0.5)) rejected.push(name + ' clips vertically')
    for (const peer of test) {
      if (el === peer || el.contains(peer) || peer.contains(el)) continue
      const b = peer.getBoundingClientRect()
      if (Math.min(r.right, b.right) > Math.max(r.x, b.x) + 1 && Math.min(r.bottom, b.bottom) > Math.max(r.y, b.y) + 1) {
        rejected.push(name + ' touches ' + (peer.id || peer.dataset.do || peer.getAttribute('aria-label')))
      }
    }
  }
  return rejected
}

async function inspect (p, mode) {
  await p.evaluate(() => document.fonts.ready)
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(108)
    const found = await p.evaluate(measure, mode)
    if (found.length) issues.push([mode, width, height, found])
    count++
    if (capture && [320, 390, 568, 844, 768, 1280].includes(width)) {
      await p.screenshot({ path: `.studio/captures/layout-${mode}/${width}.png`, fullPage: mode === 'website' })
    }
  }
  console.log(mode, sizes.length, 'viewports')
}

try {
  const p = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
  p.on('pageerror', e => issues.push(e.message))
  await p.goto(url)
  await p.evaluate(() => Promise.all([...document.images].filter(el => el.src).map(el => {
    el.loading = 'eager'
    return el.decode()
  })))
  await p.locator('#turn').scrollIntoViewIfNeeded()
  await p.locator('#turn:enabled').waitFor()
  await p.evaluate(() => scrollTo(0, 0))
  await inspect(p, 'website')
  await p.goto(url + 'play/')
  await p.locator('#begin:enabled').waitFor()
  await inspect(p, 'title')
  await p.locator('#begin').tap()
  await inspect(p, 'first')
  const q = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
  q.on('pageerror', e => issues.push(e.message))
  await q.addInitScript(([k, data]) => localStorage.setItem(k, JSON.stringify(data)), [SAVE_KEY, { ...checkpoints[7], played: true }])
  await q.goto(url + 'play/')
  await q.locator('#begin:enabled').tap()
  const tap = op => q.locator('button[data-do="' + op + '"]:visible').last().tap()
  await tap('press')
  for (const i of [0, 1, 5]) await tap('buy-' + i)
  await tap('back')
  await inspect(q, 'pursuit')
  await q.keyboard.press('l')
  await q.locator('#report').waitFor()
  await inspect(q, 'text')
  await q.keyboard.press('l')
  await tap('press')
  await inspect(q, 'press')
  await tap('atlas')
  await inspect(q, 'map')
  console.log(count, 'layouts checked')
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
  server.close()
}
