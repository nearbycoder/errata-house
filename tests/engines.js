// Smoke the first ride and purchase in each Playwright engine.
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { serve } from '../tools/serve.js'
import { SAVE_KEY } from '../site/play/core.js'

const { server, url } = await serve()
async function test (engine) {
  const executablePath = process.env[engine.name().toUpperCase() + '_EXECUTABLE']
  const browser = await engine.launch({ executablePath })
  try {
    const p = await browser.newPage()
    p.setDefaultTimeout(12000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
    const state = () => p.evaluate(k => JSON.parse(localStorage.getItem(k))?.state, SAVE_KEY)
    await p.goto(url + 'play/')
    await p.locator('#begin:enabled').waitFor()
    assert.equal(await state(), undefined)
    await p.keyboard.press('Enter')
    await p.locator('#liveCaption').waitFor()
    assert.match(await p.locator('#liveCaption').textContent(), /distinctly remember deleting you/)
    for (const [i, input] of ['ArrowRight', 'ArrowUp', '1', 'ArrowDown', 'ArrowRight', 'ArrowRight'].entries()) {
      await p.keyboard.press(input)
      await p.waitForTimeout(input === '1' ? 850 : 320)
      const s = await state()
      assert.equal(s[5], i + 1)
      if (i === 2) {
        assert.deepEqual(s.slice(0, 4), [0, 29, 1, 0])
        if (process.argv.includes('--capture')) await p.screenshot({ path: '.studio/captures/' + engine.name() + '.png' })
      }
    }
    await p.locator('#panel[data-page=bound]').waitFor()
    assert.equal((await state())[16], 1)
    await p.locator('#panel [data-do=starter]').click()
    assert.equal((await state())[18], 1)
    await p.locator('#panel [data-do=next]').click()
    await p.waitForTimeout(640)
    assert.equal((await state())[0], 1)
    await p.keyboard.press('l')
    await p.locator('#report').waitFor()
    assert.match(await p.locator('#report').textContent(), /Lands on/)
    await p.keyboard.press('l')
    await p.locator('#panel').waitFor({ state: 'hidden' })
    await p.reload()
    await p.locator('#begin:enabled').click()
    assert.equal((await state())[0], 1)
    assert.equal((await state())[18], 1)
    // On some players a default track still starts disabled. Check the
    // presentation and a subsequent user choice, including after closing.
    await p.goto(url)
    const trailer = p.locator('a[data-film]').first()
    const video = p.locator('#trailer')
    await trailer.click()
    await p.waitForFunction(() => {
      const v = document.querySelector('video')
      return v.currentTime > 0.4 && v.videoWidth && v.textTracks[0]?.activeCues?.length
    })
    assert.deepEqual(await video.evaluate(v => [
      v.videoWidth, v.videoHeight, v.textTracks[0].mode, v.textTracks[0].cues.length
    ]), [1280, 720, 'showing', 20])
    await video.evaluate(v => { v.textTracks[0].mode = 'disabled' })
    await p.locator('#shut').click()
    await trailer.click()
    await p.waitForFunction(() => document.querySelector('video').currentTime > 0.2)
    assert.equal(await video.evaluate(v => v.textTracks[0].mode), 'disabled')
    await p.locator('#shut').click()
    assert.deepEqual(errors, [])
    console.log(engine.name(), browser.version(), 'ride, letter, exit, purchase, text plan, reload, video, captions, CC choice')
  } finally {
    await browser.close()
  }
}
try {
  const engines = [chromium, firefox, webkit]
  const include = engines.filter(engine => process.argv.includes(engine.name()))
  for (const engine of include.length ? include : engines) await test(engine)
} finally {
  server.close()
}
