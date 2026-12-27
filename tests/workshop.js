// Exercise mistakes and late-game menus without a special build of the site.
// Checkpoints are earned with the regular Wasm actions and the gilded routes.
// tests/journey.js covers progression from a completely empty browser.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { Book, SAVE_KEY } from '../site/play/core.js'

import { bytes, routes, replay } from './checkpoints.js'

const checkpoints = await replay()
const browser = await chromium.launch()
const { url, server } = await serve()
const errors = []
const buttons = { u: 'ArrowUp', d: 'ArrowDown', r: 'ArrowRight', l: 'ArrowLeft', A: '1', B: '2', C: '3', '@': 'e' }
const press = (p, command) => p.locator('#panel [data-do="' + command + '"]:visible').last().click()
const screen = (p, name) => p.locator('#panel[open][data-page="' + name + '"]').waitFor()
const key = (p, k) => p.keyboard.press(k)
const saved = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), SAVE_KEY)
const state = async p => (await saved(p)).state
const capture = async (p, name) => {
  if (process.argv.includes('--capture')) await p.screenshot({ path: '.studio/captures/' + name + '.png' })
}
async function open (index, old = null, elapsed = 0, phone = false) {
  const p = await browser.newPage({
    reducedMotion: 'reduce', viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    hasTouch: phone, isMobile: phone
  })
  p.setDefaultTimeout(4500)
  p.on('pageerror', e => errors.push(e.message))
  p.on('response', r => { if (!r.ok()) errors.push(r.status() + ' ' + r.url()) })
  const data = { ...(old || checkpoints[index]), played: true }
  await p.addInitScript(({ k, data }) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(data))
  }, { k: SAVE_KEY, data })
  await p.clock.install({ time: new Date(data.at + elapsed) })
  await p.goto(url + 'play/')
  await p.locator('#begin:enabled').waitFor()
  assert.equal(await p.locator('#begin').innerText(), 'Continue')
  await key(p, 'Enter')
  await p.locator('#hud').waitFor()
  assert.equal((await state(p))[0], index % 32)
  return p
}

async function walk (p, path) {
  let turn = (await state(p))[5]
  for (const k of path) {
    await key(p, buttons[k] || k)
    await p.waitForTimeout(100)
    assert.equal((await state(p))[5], ++turn, 'Move ' + k + ' in ' + path)
  }
}

async function caught (n, path, cause) {
  const p = await open(n)
  await walk(p, path.slice(0, -1))
  const before = await state(p)
  await walk(p, path.slice(-1))
  await screen(p, 'caught')
  const loss = await state(p)
  assert.deepEqual(loss.slice(11, 13), [2, cause])
  await capture(p, 'caught-' + cause)
  await p.reload()
  await p.locator('#begin:enabled').click()
  await screen(p, 'caught')
  await press(p, 'undo')
  assert.deepEqual((await state(p)).slice(0, 16), before.slice(0, 16))
  await p.waitForTimeout(145)
  await walk(p, path.slice(-1))
  await screen(p, 'caught')
  await press(p, 'retry')
  assert.equal((await state(p))[5], 0)
  await p.close()
  console.log(cause === 2 ? 'Jet' : 'Pencil', 'loss persisted, undo restored the prior turn, retry worked')
}

async function defend () {
  const p = await open(7)
  await walk(p, 'rruuuuldd')
  await key(p, 'v')
  assert.match(await p.locator('#objective').innerText(), /blot the pencil/i)
  const pencil = (await state(p))[4]
  assert.ok(pencil >= 0)
  await walk(p, 'A')
  assert.equal((await state(p))[4], -1)
  await key(p, 'z')
  assert.equal((await state(p))[4], pencil)
  await key(p, 'r')
  await key(p, 'p')
  await press(p, 'buy-1')
  await press(p, 'buy-5')
  await key(p, 'Escape')
  await walk(p, 'c')
  assert.equal((await state(p))[6], 5)
  await key(p, 'z')
  await p.waitForTimeout(125)
  await walk(p, 'ru')
  assert.equal((await state(p))[9], 1)
  assert.equal((await state(p))[11], 0)
  await key(p, 'z')
  const s = await state(p)
  assert.equal(s[9], 0)
  assert.equal(s[18], 34)
  await p.close()
  console.log('Jet preview, enemy removal, undo, Comma and Exclamation')
}

async function workshop () {
  const p = await open(32)
  await key(p, 'p')
  await p.clock.fastForward(1200000)
  await p.waitForFunction(() => document.querySelector('[data-ink]').textContent === '999')
  await capture(p, 'shop-before')
  for (let i = 0; i < 8; i++) await press(p, 'buy-' + i)
  assert.equal((await state(p))[18], 255)
  assert.match(await p.locator('#panel .pressIntro').innerText(), /124 ink a minute/)
  await press(p, 'atlas')
  for (let i = 0; i < 16; i++) {
    await press(p, 'district-' + i)
    await press(p, 'sign-' + i)
    if (i === 6) await capture(p, 'survey-progress')
  }
  assert.equal((await state(p))[21], 65535)
  assert.equal(await p.locator('.streetPlan .signed').count(), 16)
  assert.match(await p.locator('.atlasIndex').innerText(), /84 maps per run/)
  const gift = p.waitForEvent('download')
  await p.locator('#panel a[download]').click()
  const art = await gift
  assert.equal(art.suggestedFilename(), 'Vale-survey.webp')
  assert.equal(await art.failure(), null)
  await p.locator('#panel').evaluate(el => { el.scrollTop = 0 })
  await capture(p, 'survey-complete')
  await press(p, 'orders')
  await press(p, 'batch')
  assert.equal((await state(p))[28], 84)
  await press(p, 'auto')
  assert.equal((await state(p))[29], 1)
  await p.clock.fastForward(32000)
  await p.waitForFunction(() => document.querySelector('#panel').textContent.includes('far shore'))
  await capture(p, 'postbag')
  await press(p, 'silk')
  await press(p, 'dye-3')
  const auto = await state(p)
  assert.equal(auto[22], 3)
  assert.ok(auto[19] >= 60 && auto[19] < 70)
  assert.ok(auto[28] > 500 && auto[28] % 84 === 0)
  await press(p, 'orders')
  await press(p, 'auto')
  assert.equal((await state(p))[29], 2)
  const snapshot = await saved(p)
  await p.close()
  const q = await open(32, snapshot, 3 * 60 * 60 * 1000)
  const anchor = await Book.load(bytes)
  assert.ok(anchor.restore(snapshot))
  anchor.clock(7200000)
  assert.equal((await state(q))[28], anchor.read().copies, 'Two-hour catch-up cap')
  await key(q, 'p')
  await press(q, 'orders')
  await press(q, 'auto')
  assert.equal((await state(q))[29], 0)
  await press(q, 'atlas')
  assert.equal(await q.locator('.streetPlan .signed').count(), 16)
  await press(q, 'district-0')
  await press(q, 'address-0')
  assert.equal((await state(q))[31], 17)
  await press(q, 'open-16')
  const before = await state(q)
  await walk(q, routes[16])
  await screen(q, 'bound')
  const after = await state(q)
  assert.equal(after[30], 1)
  assert.equal(after[28] - before[28], 252)
  assert.notEqual(after[31], 17)
  await press(q, 'proofs')
  await press(q, 'archive')
  assert.equal(await q.locator('.excerpt .scribble').count(), 17)
  assert.match(await q.locator('.archive').innerText(), /thirty-third flower/i)
  assert.match(await q.locator('.archive').innerText(), /Mind the furniture/)
  await capture(q, 'evidence')
  await press(q, 'bookplate')
  await screen(q, 'bookplate')
  assert.equal(await q.locator('#dialogTitle').innerText(), 'The gilt edition')
  await q.locator('a#keep:visible').waitFor()
  await capture(q, 'gilt-plate')
  const png = q.waitForEvent('download')
  await q.locator('a#keep').click()
  const print = await png
  assert.equal(print.suggestedFilename(), 'Errata-House-32-pages.png')
  assert.equal(await print.failure(), null)
  const data = await readFile(await print.path())
  assert.equal(data.toString('ascii', 1, 4), 'PNG')
  assert.equal(data.readUInt32BE(16), 1500)
  assert.equal(data.readUInt32BE(20), 2000)
  if (process.argv.includes('--capture')) await print.saveAs('.studio/captures/gilt-bookplate.png')
  await key(q, 'Escape')
  await screen(q, 'archive')
  await q.close()
  console.log('Eight purchases, 16 signed streets, engraving, 84-map batch, both reserves, offline cap, gold scarf, delivery, complete archive, gilt bookplate download')
}

try {
  await caught(3, 'uururrd', 1)
  await caught(4, 'urruull', 2)
  await defend()
  await workshop()
  assert.deepEqual(errors, [])
} catch (err) {
  if (errors.length) console.error(errors)
  throw err
} finally {
  await browser.close()
  server.close()
}
