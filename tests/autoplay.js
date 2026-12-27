// Autoplay can stay locked throughout a controller session. Exercise that
// exact Chromium policy, including a real keyboard gesture to unlock it.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'

const { server, url } = await serve()
const browser = await chromium.launch({ args: ['--autoplay-policy=document-user-activation-required'] })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const events = [], errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (msg.text().startsWith('test:')) events.push(msg.text().slice(5))
  })
  // Evaluations can themselves count as user gestures. Feed the pad from
  // getGamepads up to the first hint, then use real browser input.
  await page.addInitScript(() => {
    let frame = 0
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }))
    const pad = { mapping: 'standard', connected: true, buttons, axes: [0, 0, 0, 0] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => {
      frame++
      buttons[9].pressed = frame === 4
      buttons[15].pressed = frame === 52
      buttons[0].pressed = frame === 72
      if (frame === 98) {
        const locked = !navigator.userActivation.hasBeenActive
        const caption = document.querySelector('#liveCaption')
        const stats = document.querySelector('#stats')
        console.log('test:played ' + locked + ' ' + caption.textContent + ' ' + stats.textContent)
      }
      return [pad]
    } })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      console.log('test:source ' + this.context.state + (this.loop ? ' music' : this.buffer.duration > 2.5 ? ' speech' : ' effect'))
      return start.apply(this, args)
    }
  })
  const next = prefix => page.waitForEvent('console', {
    predicate: msg => msg.text().startsWith('test:' + prefix), timeout: 10000
  })
  const played = next('played')
  await page.goto(url + 'play/')
  await played
  assert.equal(events.length, 1, 'No audio nodes may queue on the suspended clock')
  assert.match(events[0], /played true .*deleting you.*Turn 2/s)
  const score = next('source running music')
  await page.keyboard.press('h')
  await score
  assert.equal(events.length, 2)
  const line = next('source running speech')
  await page.locator('[data-do=repeat]').click()
  await line
  assert.deepEqual(events.slice(1), ['source running music', 'source running speech'])
  assert.deepEqual(errors, [])
  console.log('Locked controller start, captions, two turns, clean unlock and requested narration replay')
} finally {
  await browser.close()
  server.close()
}
