// Browser integration checks. The only simulated devices are a standard
// controller, a touch screen and a storage-denied origin. All gameplay goes
// through player-facing inputs, including jumps and the crease drag.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { SAVE_KEY } from '../site/play/core.js'
import { serve } from '../tools/serve.js'

const { server, url } = await serve()
const browser = await chromium.launch()
const errors = []
const act = (p, command) => p.locator('button[data-do="' + command + '"]:visible')
const save = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), SAVE_KEY)
const state = async p => (await save(p)).state
const waitFor = async (p, word, value, timeout = 2500) => {
  try {
    await p.waitForFunction(([key, i, n]) => JSON.parse(localStorage.getItem(key))?.state[i] === n,
      [SAVE_KEY, word, value], { timeout })
  } catch (e) {
    const a = await state(p)
    assert.fail('Expected word ' + word + ' to be ' + value + '. Found ' + JSON.stringify(a.slice(0, 20)) + ' ' + e)
  }
}
const menu = (p, screen) => p.locator('#panel[data-page="' + screen + '"][open]').waitFor()
const click = async (p, command) => {
  const target = act(p, command)
  if (await target.count() > 1) await p.locator('#panel button[data-do="' + command + '"]').last().click()
  else await target.click()
}
async function open (width, height, options, init) {
  const p = await browser.newPage({ viewport: { width, height }, ...options })
  p.on('pageerror', e => errors.push(e.message))
  p.on('response', r => { if (!r.ok()) errors.push(r.status() + ' ' + r.url()) })
  p.setDefaultTimeout(4000)
  if (init) await p.addInitScript(init)
  await p.goto(url + 'play/')
  await p.locator('#begin:enabled').waitFor()
  return p
}

// Compute a screen-space location from the first page's nine-by-five extent.
// This works from the rendered size of the well, without a test-only game API.
async function square (p, x, y) {
  return p.locator('#well').evaluate((el, [x, y]) => {
    const r = el.getBoundingClientRect()
    const sy = innerWidth < 640 && innerHeight > innerWidth ? 0.96 : innerHeight < 480 ? 0.77 : 0.84
    const scale = Math.min(innerWidth / 9.84, r.height / (5 * sy + 1.55), Math.max(123, innerWidth * 0.103))
    return { x: Math.round(innerWidth / 2 + (x - 5.5) * scale),
      y: Math.round(r.y + r.height / 2 + ((y - 3.5) * sy + 0.125) * scale) }
  }, [x, y])
}

async function touchOrMouse (phone) {
  const p = await open(...(phone ? [390, 844] : [1280, 720]), { isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 })
  const cdp = await p.context().newCDPSession(p)
  const drag = async (a, b) => {
    if (!phone) {
      await p.mouse.move(a.x, a.y)
      await p.mouse.down()
      await p.mouse.move(b.x, b.y, { steps: 8 })
      await p.mouse.up()
      return
    }
    const t = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await t('touchStart', [a])
    for (let j = 1; j <= 5; j++) await t('touchMove', [{
      x: a.x + (b.x - a.x) * j / 5, y: a.y + (b.y - a.y) * j / 5
    }])
    await t('touchEnd', [])
  }
  const target = async (x, y) => {
    const pt = await square(p, x, y)
    if (phone) await p.touchscreen.tap(pt.x, pt.y)
    else await p.mouse.click(pt.x, pt.y)
  }
  const press = async (command, root = '') => {
    const b = p.locator(root + ' [data-do="' + command + '"]:visible').last()
    if (phone) await b.tap()
    else await b.click()
  }
  await press('start')
  await p.waitForTimeout(620)
  await press('preview')
  assert.equal((await state(p))[5], 0)
  assert.equal(await act(p, 'preview').getAttribute('aria-pressed'), 'true')
  await press('preview')
  await drag(await square(p, 1.5, 3.5), await square(p, 3, 3.5))
  await waitFor(p, 1, 35)
  await p.waitForTimeout(240)
  await target(2.5, 2.5)
  await waitFor(p, 1, 24)
  await p.waitForTimeout(230)
  await drag(await square(p, 5, 1.89), await square(p, 5.43, 1.89))
  await p.waitForTimeout(280)
  assert.deepEqual((await state(p)).slice(0, 6), [0, 24, 0, 0, -1, 2])
  await drag(await square(p, 5, 1.89), await square(p, 6.36, 1.89))
  await waitFor(p, 1, 29)
  assert.equal((await state(p))[2], 1)
  await p.waitForTimeout(350)
  await press('undo')
  await waitFor(p, 1, 24)
  await p.waitForTimeout(480)
  await target(5, 1.89)
  await waitFor(p, 1, 29)
  await p.waitForTimeout(725)
  await target(7.5, 3.5)
  await waitFor(p, 3, 1)
  await p.waitForTimeout(245)
  await target(9.5, 3.5)
  await menu(p, 'bound')
  await press('starter', '#panel')
  assert.ok((await state(p))[18] & 1)
  await press('next', '#panel')
  await waitFor(p, 0, 1)
  await press('dash')
  await targetSecond()
  await waitFor(p, 7, 1)
  await p.waitForTimeout(400)
  await press('pause')
  await menu(p, 'pause')
  await press('options', '#panel')
  await press('opt-reduce', '#panel')
  assert.equal((await save(p)).options.reduce, true)
  await press('back', '#panel')
  await press('retry', '#panel')
  await waitFor(p, 5, 0)
  await press('press', '#hud')
  await menu(p, 'press')
  await press('silk', '#panel')
  await press('back', '#panel')
  assert.equal(await p.locator('#panel').isVisible(), false)
  assert.deepEqual(errors, [])
  await p.close()
  console.log(phone ? 'Touch emulation' : 'Mouse', 'swipe, drag, undo, seal, tap-to-walk, Dash, menus, retry')

  async function targetSecond () {
    // Page two is nine by seven with the door at its northern edge.
    const pt = await p.locator('#well').evaluate(el => {
      const r = el.getBoundingClientRect(), sy = innerWidth < 640 ? 0.96 : 0.84
      const scale = Math.min(innerWidth / 9.84, r.height / (7 * sy + 1.77), Math.max(123, innerWidth * 0.103))
      return { x: innerWidth / 2 - 2 * scale, y: r.y + r.height / 2 + (3 * sy + 0.235) * scale }
    })
    if (phone) await p.touchscreen.tap(pt.x, pt.y)
    else await p.mouse.click(pt.x, pt.y)
  }
}


async function controller () {
  const p = await open(960, 540, {}, () => {
    window.controller = {
      mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }))
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.controller] })
  })
  const press = async (n, extra = 0) => {
    await p.evaluate(a => { window.controller.buttons[a].pressed = true }, n)
    await p.waitForTimeout(96)
    await p.evaluate(a => { window.controller.buttons[a].pressed = false }, n)
    await p.waitForTimeout(108 + extra)
  }
  const select = async command => {
    for (let i = 0; i < 30; i++) {
      const here = await p.evaluate(() => document.activeElement?.dataset.do)
      if (here === command) return press(0)
      await press(5)
    }
    assert.fail('Unable to focus ' + command)
  }
  await press(9)
  await waitFor(p, 0, 0)
  await press(6)
  assert.equal((await state(p))[5], 0)
  await press(1)
  await press(15, 55)
  await press(12, 55)
  await press(0, 540)
  await waitFor(p, 1, 29)
  await press(1, 320)
  await waitFor(p, 1, 24)
  await press(0, 550)
  await press(13, 42)
  await press(15, 45)
  await press(15, 40)
  await menu(p, 'bound')
  await press(0)
  assert.ok((await state(p))[18] & 1)
  await press(0)
  await waitFor(p, 0, 1)
  await press(2)
  await p.evaluate(() => { window.controller.axes[0] = 1 })
  await p.waitForTimeout(147)
  await p.evaluate(() => { window.controller.axes[0] = 0 })
  await waitFor(p, 7, 1)
  await p.waitForTimeout(265)
  await press(8)
  await menu(p, 'press')
  await press(15)
  assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'orders')
  await press(0)
  await menu(p, 'orders')
  await press(1)
  await press(9)
  await menu(p, 'pause')
  await press(15)
  assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'retry')
  await press(0)
  await waitFor(p, 5, 0)
  await press(9)
  await select('options')
  await menu(p, 'options')
  const old = (await save(p)).options.master
  await press(5) // From Done to the close control
  await press(5)
  await press(14)
  assert.equal((await save(p)).options.master, old - 5)
  await press(1)
  await menu(p, 'pause')
  await press(9)
  assert.equal(await p.locator('#panel').isVisible(), false)
  assert.deepEqual(errors, [])
  await p.close()
  console.log('Standard controller buttons, stick, preview, undo, first upgrade, menu tabs, sliders, resume and retry')
}

async function keyboard () {
  const p = await open(1366, 768)
  const key = async (k, delay = 0) => { await p.keyboard.press(k); if (delay) await p.waitForTimeout(delay) }
  await key('Enter')
  await key('g')
  await menu(p, 'guide')
  await key('ArrowRight')
  await key('Enter')
  await menu(p, 'threats')
  await key('Escape')
  await key('h')
  await menu(p, 'hint')
  await click(p, 'petal')
  await p.waitForFunction(() => document.querySelector('#advice')?.textContent.includes('Walk right'))
  await key('Escape')
  await key('a')
  assert.equal((await state(p))[5], 0)
  await key('d', 255)
  await key('w', 255)
  await key('v')
  assert.equal((await state(p))[5], 2)
  await key('Space', 715)
  const saved = (await state(p)).slice(0, 16)
  assert.equal(saved[1], 29)
  await p.reload()
  await p.locator('#begin:enabled').waitFor()
  await key('Enter')
  assert.deepEqual((await state(p)).slice(0, 16), saved)
  await key('z', 438)
  await waitFor(p, 2, 0)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await menu(p, 'pause')
  await key('Enter')
  await key('b')
  await menu(p, 'pages')
  await key('Escape')
  await key('p')
  await menu(p, 'press')
  await key('Escape')
  await key('m')
  assert.equal((await save(p)).options.mute, true)
  await key('r')
  assert.equal((await state(p))[5], 0)
  assert.deepEqual(errors, [])
  await p.close()
  console.log('Keyboard navigation, live hint, invalid move, preview, resume after reload, undo, blur pause, mute and retry')
}
async function noStorage () {
  const p = await open(768, 1024, { reducedMotion: 'reduce' }, () => {
    Object.defineProperty(window, 'localStorage', { get () { throw new DOMException('test', 'SecurityError') } })
  })
  assert.match(await p.locator('#resumeNote').innerText(), /unavailable/)
  await p.keyboard.press('Enter')
  await p.keyboard.press('ArrowRight')
  await p.waitForTimeout(160)
  assert.equal(await p.locator('.turn').textContent(), 'Turn 1')
  await p.keyboard.press('Escape')
  await menu(p, 'pause')
  assert.match(await p.locator('#inner').textContent(), /Storage is blocked/)
  await click(p, 'options')
  assert.equal(await p.locator('[data-do="opt-reduce"]').getAttribute('aria-pressed'), 'true')
  await click(p, 'opt-eco')
  await click(p, 'opt-contrast')
  await click(p, 'pace-1')
  await click(p, 'back')
  await click(p, 'resume')
  assert.deepEqual(errors, [])
  await p.close()
  console.log('Blocked storage, reduced motion preference, low power, contrast and chase pace')
}

async function multipleTabs () {
  const context = await browser.newContext({ viewport: { width: 1152, height: 760 }, reducedMotion: 'reduce' })
  context.setDefaultTimeout(5500)
  const one = await context.newPage()
  one.on('pageerror', e => errors.push(e.message))
  await one.goto(url + 'play/')
  await one.locator('#begin:enabled').waitFor()
  await click(one, 'start')
  await one.keyboard.press('ArrowRight')
  await waitFor(one, 5, 1)
  await one.waitForTimeout(185)
  const two = await one.context().newPage()
  two.setDefaultTimeout(5500)
  two.on('pageerror', e => errors.push(e.message))
  await two.goto(url + 'play/')
  await two.locator('#begin:enabled').waitFor()
  await click(two, 'start')
  await two.keyboard.press('ArrowUp')
  await waitFor(two, 5, 2)
  await menu(one, 'elsewhere')
  await click(one, 'back')
  if (await one.locator('#panel[data-page=pause][open]').count()) await click(one, 'resume')
  await one.keyboard.press('ArrowLeft')
  await one.waitForTimeout(250)
  // The detached copy moved back to B4. C3 is still the saved square.
  assert.match(await one.locator('#description').textContent(), /Square B4/)
  assert.equal((await state(two))[1], 24)
  await one.close()
  assert.equal((await state(two))[1], 24)
  const three = await two.context().newPage()
  await three.goto(url + 'play/')
  await three.locator('#begin:enabled').click()
  await three.keyboard.press('1')
  await waitFor(three, 1, 29)
  await menu(two, 'elsewhere')
  await click(two, 'reload')
  await two.locator('#begin:enabled').click()
  await two.locator('#hud:visible').waitFor()
  assert.match(await two.locator('#description').textContent(), /Square H3/)
  assert.equal((await state(two))[5], 3)
  assert.deepEqual(errors, [])
  await context.close()
  console.log('Three shared tabs, temporary play, close protection and reloading the latest save')
}

try {
  const tests = { keyboard, touch: () => touchOrMouse(true), mouse: () => touchOrMouse(false), controller, noStorage, multipleTabs }
  for (const [name, run] of Object.entries(tests)) {
    if (!process.argv[2] || process.argv[2] === name) await run()
  }
} catch (e) {
  console.error(errors)
  throw e
} finally { await browser.close(); server.close() }
