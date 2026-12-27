import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { SAVE_KEY } from '../site/play/core.js'

const { url, server } = await serve()
const browser = await chromium.launch()
try {
  for (const method of ['keys', 'mouse', 'touch', 'pad']) {
    const phone = method === 'touch'
    const page = await browser.newPage({
      hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1,
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 }
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', r => { if (!r.ok()) errors.push([r.status(), r.url()]) })
    if (method === 'pad') {
      await page.addInitScript(() => {
        const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }))
        window.pad = { mapping: 'standard', connected: true, buttons, axes: [0, 0, 0, 0] }
        Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
      })
    }
    const tap = async n => {
      await page.evaluate(i => { window.pad.buttons[i].pressed = true }, n)
      await page.waitForTimeout(115)
      await page.evaluate(i => { window.pad.buttons[i].pressed = false }, n)
      await page.waitForTimeout(95)
    }
    await page.goto(url + 'play/')
    const book = page.locator('#begin:enabled')
    await book.waitFor()
    const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.state, SAVE_KEY)
    assert.equal(await state(), undefined)
    if (phone) await book.tap()
    if (method === 'keys') await page.keyboard.press('Enter')
    if (method === 'mouse') await book.click()
    if (method === 'pad') await tap(0)
    await page.locator('#hud').waitFor()
    await page.waitForTimeout(500)
    assert.deepEqual(errors, [])
    assert.deepEqual((await state()).slice(0, 4), [0, 34, 0, 0])
    await page.locator('#liveCaption').waitFor({ timeout: 4000 })
    assert.match(await page.locator('#liveCaption').innerText(), /deleting you/)
    if (phone) await page.locator('[data-do="fold-0"]').tap()
    if (method === 'keys') await page.keyboard.press('1')
    if (method === 'mouse') await page.locator('[data-do="fold-0"]').click()
    if (method === 'pad') await tap(0)
    await page.waitForTimeout(700)
    assert.deepEqual((await state()).slice(0, 4), [0, 34, 1, 0])
    if (method === 'touch') {
      await page.locator('#liveCaption.reply').waitFor({ timeout: 6500 })
      assert.match(await page.locator('#liveCaption.reply').textContent(), /You missed a bit/)
    }
    assert.deepEqual(errors, [])
    console.log(method, 'opened from empty save, caption, first fold, persisted')
    await page.close()
  }
} finally { await browser.close(); server.close() }
