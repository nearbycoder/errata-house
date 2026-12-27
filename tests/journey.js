// Replay a fixed sequence of solver-found routes using ordinary browser input.
// Storage is read to compare successful moves, never written to skip a page.
// Optional local captures are used for responsive QA and the launch trailer.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { SAVE_KEY } from '../site/play/core.js'
import { serve } from '../tools/serve.js'

const routes = JSON.parse(await readFile(new URL('routes.json', import.meta.url)))
const scheduled = process.argv.includes('--paced')
const capture = process.argv.includes('--capture')
const folder = '.studio/captures/journey'
if (capture) await mkdir(folder, { recursive: true })
const { server, url } = await serve()
const browser = await chromium.launch()
const start = Date.now()
const seconds = () => ((Date.now() - start) / 1000).toFixed(1)
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', error => errors.push(String(error)))
page.on('response', r => { if (!r.ok()) errors.push([r.status(), r.url()]) })
page.setDefaultTimeout(6000)
const key = k => page.keyboard.press(k)
const wait = ms => page.waitForTimeout(ms)
async function choose (act) {
  const target = page.locator('#panel button[data-do="' + act + '"]:enabled').first()
  await target.waitFor()
  for (let i = 0; i < 32; i++) {
    if (await target.evaluate(el => el === document.activeElement)) return key('Enter')
    await key('Tab')
  }
  assert.fail('Could not focus ' + act)
}
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), SAVE_KEY)
const shot = async name => {
  if (!capture) return
  await page.screenshot({ path: folder + '/' + name + '.png' })
}
const directions = { r: 'ArrowRight', d: 'ArrowDown', l: 'ArrowLeft', u: 'ArrowUp', A: '1', B: '2', C: '3', '@': 'e', '.': '.' }
try {
  await page.goto(url + 'play/')
  await page.locator('#begin:enabled').waitFor()
  assert.equal(await save(), null)
  await key('Enter')
  for (let n = 0; n < routes.length; n++) {
    const id = String(n + 1).padStart(2, '0')
    const name = await page.locator('#pageTitle').innerText()
    const saved = await save()
    assert.equal(saved.state[0], n, name)
    assert.equal(saved.state[5], 0)
    assert.equal(saved.state[11], 0)
    if (capture) await writeFile(folder + '/start-' + id + '.json', JSON.stringify(saved))
    if (n < 16) {
      await page.locator('#liveCaption').waitFor()
      assert.ok((await page.locator('#liveCaption').innerText()).length > 10)
    }
    await wait(scheduled ? (n < 16 ? 5100 : 2900) : 140)
    if (scheduled && capture && n < 16) await page.locator('#liveCaption').waitFor({ state: 'hidden', timeout: 7500 })
    await shot('start-' + id)
    const route = routes[n]
    for (let i = 0; i < route.length; i++) {
      const ch = route[i], fold = 'ABC'.includes(ch)
      if (fold && scheduled) {
        if (n === 0 || i >= 1 && !'ABC'.includes(route[i - 1])) {
          await key('v')
          await wait(860)
        }
        // The first press may change the preview to a different crease.
        if (await page.locator('[data-do="preview"][aria-pressed="true"]').count() &&
            !await page.locator('[data-seal="' + 'ABC'.indexOf(ch) + '"].chosen').count()) {
          await key(directions[ch])
          await wait(530)
        }
      }
      await key(directions[ch])
      await wait((fold ? 705 : ch === '@' ? 370 : ch === '.' ? 295 : 224) +
        (scheduled ? (fold ? 660 : 84 + (i * 47 + n * 91) % 116) : 0))
      if (scheduled && route[i + 1] && !fold && route[i + 1] !== ch) await wait(230)
      const current = (await save()).state
      assert.equal(current[5], i + 1, name + ' ' + route.slice(0, i + 1))
      assert.notEqual(current[11], 2, name + ' ' + route.slice(0, i + 1))
      if (n === 4 && i === 6) {
        await page.reload()
        await page.locator('#begin:enabled').waitFor()
        await key('Enter')
        assert.deepEqual((await save()).state.slice(0, 16), current.slice(0, 16))
        await wait(760)
      }
      if (i === Math.floor(route.length / 2)) await shot('mid-' + id)
      assert.deepEqual(errors, [])
    }
    await page.locator('#panel[open][data-page="bound"]').waitFor()
    const bound = (await save()).state
    assert.equal(bound[10], 1, name)
    assert.equal(bound[11], 1, name)
    const bit = 1 << (n % 16)
    assert.ok(bound[n < 16 ? 26 : 27] & bit, 'Gilt on ' + name)
    await wait(n === 11 ? 1450 : 380)
    await shot('result-' + id)
    if (n === 0) {
      await key('Enter')
      assert.ok((await save()).state[18] & 1)
      assert.equal((await page.locator(':focus').getAttribute('data-do')), 'next')
    }
    if (n === 11) {
      assert.equal(bound[16], 4095)
      assert.equal(bound[2], 7)
      assert.match(await page.locator('#dialogTitle').innerText(), /Mara, Ivo & Nell Vale/)
      await page.locator('#endCaption').waitFor()
      assert.equal(await page.locator('.restored').textContent(), 'MARAIVONELLVALE')
      console.log('Chronicle complete at ' + seconds() + ' seconds')
      await wait(scheduled ? 10000 : 700)
    }
    console.log(`${id}  ${name}  ${route.length} turns  ${bound[19]} ink  ${seconds()}s`)
    if (scheduled) await wait(n < 12 ? 8300 : 3900)
    if (n === 11) {
      await choose('bookplate')
      await page.locator('#keep[download]').waitFor()
      assert.equal(await page.locator('#dialogTitle').innerText(), 'The family edition')
      await shot('ex-libris')
      await key('Escape')
      await choose('bonus')
      await choose('open-12')
    } else if (n < 15) await key('Enter')
    else if (n < 31) {
      if (n === 15) await choose('pages')
      await choose('proofs')
      await choose('plate-' + (n + 1))
    }
  }
  const final = (await save()).state
  for (const word of [16, 17, 23, 24, 25, 26, 27]) assert.equal(final[word], 65535)
  assert.deepEqual(errors, [])
  console.log('32 pages, 32 flowers, 32 gilt marks, zero browser errors.')
} catch (e) {
  await shot('failure')
  console.error(await save(), errors)
  throw e
} finally {
  await browser.close()
  server.close()
}
