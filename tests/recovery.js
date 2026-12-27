// Start on legitimately reached pages, then take unfamiliar paths. This
// covers failed moves, bad landings and undo chains the gold routes avoid.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { Book, SAVE_KEY } from '../site/play/core.js'
import { replay, bytes } from './checkpoints.js'

async function explore () {
  const [states, b, resumed] = await Promise.all([replay(), Book.load(bytes), Book.load(bytes)])
  let seed = 436601
  const pick = limit => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor(limit * seed / 4294967296)
  }
  let moved = 0, refused = 0, caught = 0, restored = 0, undone = 0
  for (let page = 0; page < 32; page++) {
    for (const pace of [0, 1, 2]) {
      b.pace = resumed.pace = pace
      assert.ok(b.restore(states[page]))
      b.clock(7200000)
      for (let step = 0; step < 390; step++) {
        if (step % 44 === 0) b.buy(pick(8))
        if (step % 27 === 0) b.clock(pick(5000))
        const previous = b.state, code = pick(14)
        const preview = b.act(code, true)
        assert.deepEqual(b.state, previous)
        const turn = b.act(code)
        assert.deepEqual(turn, preview)
        if (turn.ok !== 1) {
          assert.deepEqual(b.state, previous)
          refused++
          continue
        }
        moved++
        const after = b.read()
        assert.ok(after.floor[after.hero])
        assert.ok(after.red === -1 || after.floor[after.red])
        if (step % 13 === 0 || after.status) {
          const save = JSON.parse(JSON.stringify(b.encode()))
          assert.ok(resumed.restore(save), [page, pace, step, code].join(' '))
          assert.deepEqual(resumed.read(), after)
          assert.deepEqual(resumed.history, b.history)
          restored++
        }
        if (after.status === 1) { b.open(page); continue }
        if (after.status === 2) caught++
        if (after.status === 2 || pick(8) === 0) {
          assert.ok(b.undo())
          assert.deepEqual(b.state, previous)
          undone++
        }
      }
    }
  }
  assert.equal(moved + refused, 37440)
  assert.ok(restored > 0 && undone > 0 && caught > 0)
  console.log({ moved, refused, caught, restored, undone })
}

async function interrupted () {
  const { server, url } = await serve()
  const browser = await chromium.launch()
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    const errors = []
    p.setDefaultTimeout(8000)
    p.on('pageerror', e => errors.push(e.message))
    const state = () => p.evaluate(k => JSON.parse(localStorage.getItem(k))?.state, SAVE_KEY)
    await p.route('**/*.wasm', route => route.abort('failed'), { times: 1 })
    await p.goto(url + 'play/')
    await p.locator('#begin:enabled').waitFor()
    assert.match(await p.locator('#begin').textContent(), /Reload/)
    assert.equal(await state(), undefined)
    await p.route('**/*.mp3', route => route.abort('failed'))
    await p.locator('#begin').click()
    await p.getByRole('button', { name: 'Open the book' }).click()
    await p.locator('#liveCaption').waitFor()
    assert.match(await p.locator('#liveCaption').textContent(), /deleting you/)
    // Simulate losing the connection once the page has loaded.
    await p.context().setOffline(true)
    for (const key of ['ArrowRight', 'ArrowUp', '1', 'ArrowDown', 'ArrowRight', 'ArrowRight']) {
      await p.keyboard.press(key)
      await p.waitForTimeout(150)
    }
    await p.locator('#panel[data-page=bound]').waitFor()
    assert.equal((await state())[16], 1)
    await p.locator('[data-do=starter]').click()
    await p.locator('[data-do=next]').click()
    assert.equal((await state())[0], 1)
    await p.context().setOffline(false)
    await p.unroute('**/*.mp3')
    await p.reload()
    await p.locator('#begin:enabled').click()
    assert.equal((await state())[18], 1)
    await p.locator('#liveCaption').waitFor()
    assert.match(await p.locator('#liveCaption').textContent(), /furniture/)
    assert.deepEqual(errors, [])
    console.log('Wasm retry, blocked audio, captions, lost connection, first clear, purchase, reconnect and resume')
  } finally {
    await browser.close()
    server.close()
  }
}

await explore()
await interrupted()
