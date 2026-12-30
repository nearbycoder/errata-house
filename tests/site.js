// These are player-facing interactions on the static project path. The
// optional live run is read-only and uses an isolated browser profile.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { serve } from '../tools/serve.js'
import { SAVE_KEY } from '../site/play/core.js'

const live = process.argv.includes('--live')
const { server, url } = live ? { url: 'https://nearbycoder.github.io/errata-house/' } : await serve()
const engine = process.argv.includes('--webkit') ? webkit : chromium
const browser = await engine.launch({ executablePath: process.env[engine.name().toUpperCase() + '_EXECUTABLE'] })
const errors = []
const cache = 'errata-house.bookmarks.v1'
const movie = url + 'media/trailer-720.mp4'
const screenshot = process.argv.includes('--capture')
const capture = async (p, id) => {
  if (screenshot) await p.screenshot({ path: '.studio/captures/site-' + id + '.png' })
}
async function visit (phone = false) {
  const p = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1
  })
  p.on('pageerror', e => errors.push(String(e)))
  p.on('response', r => {
    // WebKit exposes object URLs created by the native video player.
    // The front page counts visits at bloodhog.com.
    if (r.url().startsWith('https://app.bloodhog.com/')) return
    const local = r.url().startsWith(url) || r.url().startsWith('blob:' + new URL(url).origin + '/')
    if (r.status() >= 400 || !local) errors.push(r.status() + ' ' + r.url())
  })
  p.setDefaultTimeout(live ? 24000 : 12500)
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  assert.ok(await p.locator('a.primary[href="play/"]').first().isVisible())
  assert.equal(await p.locator('a[data-film]').first().getAttribute('href'), 'media/trailer-720.mp4')
  assert.equal(await p.locator('.coffee').getAttribute('href'), 'https://buymeacoffee.com/nearbycoder')
  assert.equal(await p.locator('#gift').isVisible(), false)
  return p
}

async function playTrailer (p, phone = false) {
  const link = p.locator('a[data-film]').first()
  if (phone) await link.tap()
  else { await link.focus(); await p.keyboard.press('Enter') }
  await p.locator('#theatre:modal').waitFor()
  await p.waitForFunction(() => {
    const video = document.querySelector('video')
    return video.videoWidth && video.currentTime > 0.17 && video.textTracks[0]?.cues?.length
  })
  const check = await p.locator('#trailer').evaluate(v => [
    v.videoWidth, v.videoHeight, v.duration, v.paused, v.textTracks[0].mode,
    v.textTracks[0].language, v.textTracks[0].cues.length
  ])
  assert.deepEqual(check.slice(0, 6), [1280, 720, 56, false, 'showing', 'en'])
  assert.ok(check[6] >= 19)
  for (const [sec, line] of [[1.3, 'lifetime'], [10.9, 'Folding the house'], [35.3, 'no family'], [43.5, 'both versions']]) {
    await p.locator('video').evaluate((v, time) => { v.pause(); v.currentTime = time }, sec)
    await p.waitForFunction(phrase => {
      const v = document.querySelector('video')
      return !v.seeking && v.readyState >= 2 && v.textTracks[0].activeCues[0]?.text.includes(phrase)
    }, line)
    await capture(p, (phone ? 'phone-film-' : 'film-') + sec)
  }
  if (phone) await p.locator('#shut').tap()
  else await p.keyboard.press('Escape')
  await p.locator('#theatre').waitFor({ state: 'hidden' })
  await p.waitForFunction(() => document.querySelector('video').paused && !document.querySelector('video').currentTime)
  if (!phone) assert.ok(await link.evaluate(el => document.activeElement === el))
}

async function sample (p) {
  await p.locator('#turn').scrollIntoViewIfNeeded()
  await p.locator('#turn:enabled').waitFor()
  const read = () => p.evaluate(k => localStorage.getItem(k), SAVE_KEY)
  assert.equal(await read(), null)
  await p.locator('#turn').click()
  await p.waitForTimeout(805)
  assert.match(await p.locator('#foldNote').textContent(), /other side/)
  await capture(p, 'folded')
  await p.locator('#sample').click()
  await p.waitForTimeout(805)
  assert.match(await p.locator('#sample').getAttribute('aria-label'), /left bank/)
  assert.equal(await read(), null)
}

async function reveal (p) {
  const notes = p.locator('.correction')
  await notes.first().scrollIntoViewIfNeeded()
  const box = await notes.first().boundingBox()
  await p.mouse.move(box.x + 44, box.y + 22)
  await p.mouse.down()
  await p.mouse.move(box.x + 134, box.y + 78, { steps: 14 })
  await p.mouse.up()
  assert.equal(await notes.first().getAttribute('aria-expanded'), 'true')
  await notes.nth(1).click()
  await notes.nth(2).focus()
  await p.keyboard.press('Space')
  await p.locator('#gift').waitFor()
  assert.equal(await p.locator('.found').count(), 3)
  assert.equal(await p.evaluate(k => localStorage.getItem(k), cache), '7')
  const download = p.waitForEvent('download')
  await p.locator('#gift').click()
  const pdf = await download
  assert.equal(pdf.suggestedFilename(), 'bookmarks.pdf')
  assert.equal(await pdf.failure(), null)
  await p.reload()
  assert.equal(await p.locator('.correction[aria-expanded=true]').count(), 3)
  assert.ok(await p.locator('#gift').isVisible())
}

async function gallery (p) {
  await p.locator('#enlarge').click()
  const large = p.locator('#large')
  for (const title of ['A Loose End', 'A recovered page', 'The Ferryman', 'House of Cards', 'A House in Two Halves']) {
    assert.equal(await p.locator('#showTitle').innerText(), title)
    await large.evaluate(el => el.decode())
    assert.ok(await large.evaluate(el => el.naturalWidth >= 1280))
    await p.keyboard.press('ArrowRight')
  }
  await p.locator('#shut').click()
  assert.equal(await p.locator('#figTitle').innerText(), 'A Loose End')
  await p.locator('#type-K').click()
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.locator('#type-P').getAttribute('aria-selected'), 'true')
  assert.ok(await p.locator('#keys-P').isVisible())
}

async function exercise () {
  const p = await visit()
  const voice = p.locator('#voice')
  await voice.click()
  await p.waitForFunction(() => document.querySelector('audio').currentTime > 0)
  assert.match(await voice.ariaSnapshot(), /Stop the recording/)
  await voice.click()
  assert.match(await voice.ariaSnapshot(), /Play the recording/)
  await playTrailer(p)
  await sample(p)
  await gallery(p)
  await reveal(p)
  await p.locator('a.primary[href="play/"]').first().click()
  await p.locator('#begin:enabled').waitFor()
  assert.equal(p.url(), url + 'play/')
  await p.keyboard.press('Enter')
  await p.locator('#liveCaption').waitFor()
  await p.keyboard.press('1')
  assert.equal(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).state[2], SAVE_KEY), 1)
  await p.close()
  console.log('Desktop voice, video and captions, sample fold, gallery, keyboard tabs, draggable secrets, PDF, persistence and play')
}

async function touch () {
  const p = await visit(true)
  await p.locator('.menu').tap()
  assert.ok(await p.locator('#links').isVisible())
  await p.locator('.menu').tap()
  await playTrailer(p, true)
  assert.equal(await p.locator('#type-T').getAttribute('aria-selected'), 'true')
  for (const el of await p.locator('.correction').all()) await el.tap()
  await p.locator('#gift').waitFor()
  await p.locator('#turn').scrollIntoViewIfNeeded()
  await p.locator('#turn:enabled').tap()
  await p.waitForTimeout(810)
  assert.match(await p.locator('#foldNote').textContent(), /other side/)
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(360)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.close()
  console.log('Touch phone navigation, inline video with English cues, all three footnotes, page fold and rotation')
}

try {
  const r = await fetch(movie, { headers: { Range: 'bytes=0-1023' } })
  assert.equal(r.status, 206)
  assert.equal(r.headers.get('content-type'), 'video/mp4')
  const bytes = Buffer.from(await r.arrayBuffer())
  assert.equal(bytes.length, 1024)
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp')
  assert.ok(bytes.includes('moov'))
  await exercise()
  await touch()
  assert.deepEqual(errors, [])
  console.log(engine.name(), url, 'passed')
} catch (err) {
  if (errors.length) console.error(errors)
  throw err
} finally {
  await browser.close()
  server?.close()
}
