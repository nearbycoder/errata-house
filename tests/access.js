// Automatic checks complement keyboard, pointer, controller and layout tests.
// They cannot determine how usable the puzzles are with a screen reader.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { Book, SAVE_KEY } from '../site/play/core.js'
import { bytes, replay, routes } from './checkpoints.js'

const { server, url } = await serve()
const browser = await chromium.launch()
const failures = []
const checkpoints = await replay()
let count = 0

async function check (phone) {
  const p = await browser.newPage({
    ...(phone && { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }),
    reducedMotion: 'reduce'
  })
  p.setDefaultTimeout(6500)
  p.on('pageerror', e => failures.push(e.message))
  const visit = async path => {
    await p.goto(url + path)
    await p.evaluate(() => document.fonts.ready)
    await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  }
  const audit = async label => {
    await p.waitForTimeout(175)
    const issues = await p.evaluate(async () => {
      const checks = await window.axe.run({ runOnly: { type: 'tag', values: [
        'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice', 'experimental'
      ] } })
      return checks.violations.map(x => [x.id, x.impact, x.nodes.map(n => n.target).slice(0, 4), x.nodes[0].failureSummary])
    })
    if (issues.length) failures.push([label, phone ? 'phone' : 'desktop', issues])
    count++
  }
  const click = name => p.locator('#panel [data-do="' + name + '"]').first().click()
  const key = k => p.keyboard.press(k)
  const open = async data => {
    // Leave the active page before installing a fixture. pagehide saves the book.
    await p.goto(url)
    await p.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify({ ...d, played: true })), [SAVE_KEY, data])
    await visit('play/')
    await p.locator('#begin:enabled').click()
    assert.equal(await p.evaluate(k => JSON.parse(localStorage.getItem(k)).state[0], SAVE_KEY), data.state[0])
  }
  await visit('')
  await audit('Website')
  await p.locator('#voice').click()
  await audit('Voice recording')
  await p.locator('#voice').click()
  for (const note of await p.locator('.correction').all()) await note.click()
  await audit('Marginal notes')
  await p.locator('#enlarge').click()
  await audit('Gallery')
  await key('Escape')
  await p.locator('[data-film]').first().click()
  await audit('Trailer')
  await key('Escape')
  await visit('play/')
  await p.locator('#begin:enabled').waitFor()
  await audit('Jacket')
  await key('Enter')
  await p.locator('#liveCaption').waitFor()
  await audit('First page')
  await key('Escape')
  await audit('Pause')
  await click('options')
  await audit('Settings')
  await key('Escape')
  await click('guide')
  await audit('Guide')
  await click('keys')
  await audit('Controls')
  await open(checkpoints[7])
  await audit('Jet and Redactor')
  await key('h')
  await audit('Hint')
  await click('room')
  await audit('Text plan')
  await key('l')
  assert.equal(await p.locator('#panel').getAttribute('data-page'), 'hint')
  const b = await Book.load(bytes)
  assert.ok(b.restore(checkpoints[11]))
  for (const k of routes[11]) assert.equal(b.act('urdlURDLABC@,.'.indexOf(k)).ok, 1)
  await open(b.encode())
  await p.locator('#endCaption').waitFor()
  await audit('Ending')
  await click('bookplate')
  await p.locator('#keep:visible').waitFor()
  await audit('Bookplate')
  await open(checkpoints[32])
  await key('b')
  for (const screen of ['pages', 'bonus', 'proofs', 'archive']) {
    if (screen !== 'pages') await click(screen)
    await audit(screen)
  }
  await key('Escape')
  await key('Escape')
  await key('p')
  for (const screen of ['press', 'orders', 'atlas', 'silk']) {
    if (screen !== 'press') await click(screen)
    await audit(screen)
  }
  await p.close()
}

try {
  await check(false)
  await check(true)
  console.log('Checked', count, 'views with axe-core')
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
  server.close()
}
