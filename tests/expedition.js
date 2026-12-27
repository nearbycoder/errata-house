// Play every page on a single device. Reduced motion shortens the test and
// exercises the alternative presentation. Alter only the emulated input.
// The normal-animation keyboard run is in journey.js.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { SAVE_KEY } from '../site/play/core.js'
import { serve } from '../tools/serve.js'

const routes = JSON.parse(await readFile(new URL('routes.json', import.meta.url)))
const { url, server } = await serve()
const browser = await chromium.launch()
const sizes = [[390, 844], [844, 390], [320, 568], [640, 360], [412, 915], [768, 1024]]
const pressable = name => 'button:visible:enabled[data-do="' + name + '"]'

async function exercise (device) {
  const phone = device === 'touch', pad = device === 'pad'
  const p = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 720 },
    reducedMotion: 'reduce', isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1
  })
  p.setDefaultTimeout(9000)
  const cdp = phone ? await p.context().newCDPSession(p) : null
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('response', r => { if (!r.ok()) errors.push(r.status() + ' ' + r.url()) })
  const state = () => p.evaluate(k => JSON.parse(localStorage.getItem(k))?.state, SAVE_KEY)
  if (pad) {
    await p.addInitScript(() => {
      window.device = {
        mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }))
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.device] })
    })
  }
  const push = async i => p.evaluate(async n => {
    const button = window.device.buttons[n]
    const next = () => new Promise(resolve => requestAnimationFrame(resolve))
    button.pressed = true
    await next()
    button.pressed = false
    await next()
  }, i)
  const select = async (name, scope = '#panel') => {
    const target = p.locator(scope + ' ' + pressable(name)).first()
    await target.waitFor()
    if (pad) {
      for (let i = 0; i < 30; i++) {
        if (await target.evaluate(el => document.activeElement === el)) return push(0)
        await push(5)
      }
      assert.fail('Gamepad could not select ' + name)
    } else if (phone) await target.tap()
    else await target.click()
  }
  async function move (k) {
    const dir = 'urdl'.indexOf(k)
    const crease = 'ABC'.indexOf(k)
    if (dir !== -1) {
      if (pad) return push([12, 15, 13, 14][dir])
      // Start just below the printed walkways, in the game's swipe zone.
      const r = await p.locator('#well').boundingBox()
      const a = { x: Math.round(r.width * 0.5), y: Math.round(r.y + r.height - 3) }
      const b = { x: a.x + [0, 52, 0, -52][dir], y: a.y + [-52, 0, 52, 0][dir] }
      if (phone) {
        for (const [type, touchPoints] of [['touchStart', [a]], ['touchMove', [b]], ['touchEnd', []]]) {
          await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
        }
      } else {
        await p.mouse.move(a.x, a.y)
        await p.mouse.down()
        await p.mouse.move(b.x, b.y, { steps: 2 })
        await p.mouse.up()
      }
    } else if (pad) {
      if (crease < 0) return push(7)
      const seal = p.locator('.chosen[data-seal="' + crease + '"]')
      for (let j = 0; j < 3 && !await seal.count(); j++) await push(5)
      assert.equal(await seal.count(), 1)
      await push(0)
    } else await select(crease >= 0 ? 'fold-' + crease : k === '@' ? 'slip' : 'wait', '#actions')
  }

  const started = Date.now()
  let n = 0, turns = 0
  try {
    await p.goto(url + 'play/')
    await p.locator('#begin:enabled').waitFor()
    assert.equal(await state(), undefined)
    if (pad) await push(9)
    else await select('start', '#jacket')
    for (n = 0; n < routes.length; n++) {
      if (phone) {
        const [width, height] = sizes[n % sizes.length]
        await p.setViewportSize({ width, height })
        await p.waitForTimeout(140)
      }
      const name = await p.locator('#pageTitle').innerText()
      const start = await state()
      assert.equal(start[0], n)
      assert.equal(start[5], 0)
      for (const [i, k] of [...routes[n]].entries()) {
        await move(k)
        await p.waitForFunction(([key, turn]) => JSON.parse(localStorage.getItem(key))?.state[5] >= turn,
          [SAVE_KEY, i + 1], { timeout: 2100 })
        await p.waitForTimeout(125)
        const current = await state()
        assert.equal(current[5], i + 1, device + ' ' + name + ' ' + routes[n].slice(0, i + 1))
        assert.notEqual(current[11], 2)
        assert.deepEqual(errors, [])
        turns++
      }
      await p.locator('#panel[open][data-page=bound]').waitFor()
      assert.ok((await state())[n < 16 ? 26 : 27] & (1 << (n % 16)))
      if (n === 11) assert.match(await p.locator('#dialogTitle').innerText(), /Mara, Ivo & Nell Vale/)
      console.log(device, 'bound', n + 1, name, 'at', ((Date.now() - started) / 1000).toFixed(1) + 's')
      if (n === 0) {
        await select('starter')
        assert.ok((await state())[18] & 1)
      }
      if (n === 11) { await select('bonus'); await select('open-12') }
      else if (n < 15) await select('next')
      else if (n < 31) {
        if (n === 15) await select('pages')
        await select('proofs')
        await select('plate-' + (n + 1))
      }
    }
    const current = await state()
    for (const bitset of [16, 17, 23, 24, 25, 26, 27]) assert.equal(current[bitset], 65535)
    assert.deepEqual(errors, [])
    console.log(device, turns, 'moves, all gilt marks and flowers, no browser errors')
  } catch (e) {
    console.error(device, n + 1, await state(), errors)
    if (process.argv.includes('--capture')) await p.screenshot({ path: '.studio/captures/failed-' + device + '.png' })
    throw e
  } finally { await p.close() }
}

try {
  const devices = ['touch', 'pad', 'mouse']
  const selection = devices.filter(name => process.argv.includes(name))
  for (const device of selection.length ? selection : devices) await exercise(device)
} finally {
  await browser.close()
  server.close()
}
