import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Book, pressed } from '../site/play/core.js'
import { search } from '../site/play/reader.js'
import { blotSquare } from '../site/play/scene.js'

const routes = JSON.parse(readFileSync(new URL('routes.json', import.meta.url)))
const bytes = readFileSync(new URL('../site/play/game.wasm', import.meta.url))
const load = () => Book.load(bytes)
const codes = 'urdlURDLABC@,.'
const walk = (book, str) => {
  for (const char of str) {
    const code = codes.indexOf(char)
    const prev = book.state
    const source = book.read()
    const hint = book.act(code, true)
    assert.deepEqual(book.state, prev)
    const result = book.act(code)
    assert.equal(result.ok, 1, char + ' was illegal on ' + prev[0])
    assert.deepEqual(hint, result)
    if (source.red >= 0 && result.state.red === -1) {
      assert.ok(result.state.jet.includes(blotSquare(source, result.state, code)))
    }
    assert.notEqual(result.state.status, 2)
    assert.equal(book.e.eh_valid(book.ptr, 64), 1)
  }
}

test('self-contained Wasm, two opening routes and a free undo', async () => {
  assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(bytes)), [])
  const b = await load()
  assert.equal(b.open(1), false)
  walk(b, 'ru')
  assert.equal(b.read().hero, 24)
  walk(b, 'A')
  assert.equal(b.read().floor[24], 0)
  assert.equal(b.read().hero, 29)
  b.undo()
  assert.equal(b.read().hero, 24)
  assert.equal(b.read().floor[24], 2)
  walk(b, 'Adrr')
  assert.equal(b.read().ink, 5)
  b.open(0)
  walk(b, 'Arrrrurrdrr')
  assert.equal(b.read().status, 1)
  assert.equal(b.read().reward, 0)
  assert.equal(b.undo(), null)
})

test('proofread all 32 gilt routes in sequence, without a debug unlock', async () => {
  const b = await load()
  for (const [page, path] of routes.entries()) {
    if (page >= 16) {
      b.clock(30000)
      assert.ok(b.plate(page - 16))
      assert.ok(!b.plate(page - 16))
    }
    assert.ok(b.open(page))
    const half = Math.floor(path.length / 2)
    walk(b, path.slice(0, half))
    const fresh = await load()
    assert.ok(fresh.restore(JSON.parse(JSON.stringify(b.encode()))))
    assert.deepEqual(fresh.read(), b.read())
    assert.deepEqual(fresh.history, b.history)
    walk(b, path.slice(half))
    const s = b.read()
    assert.equal(s.status, 1)
    assert.equal(s.flower, 1)
    assert.equal(s.best, path.length)
    assert.ok(s.turn <= s.par)
    assert.ok(pressed(page < 16 ? s.gold : s.nightGold, page % 16))
  }
  const end = b.read()
  assert.equal(end.workers, 15)
  assert.equal(end.goldCount, 32)
  assert.equal(end.flowerCount, 32)
  assert.equal(end.proofCount, 16)
  assert.equal(end.rate, 31)
})

test('a purchase outlives undo, and an illegal move costs no ink or turns', async () => {
  const b = await load()
  walk(b, routes[0])
  b.open(1)
  walk(b, 'r')
  assert.ok(b.buy(0))
  b.undo()
  const s = b.read()
  assert.equal(s.tools, 1)
  assert.equal(s.turn, 0)
  assert.equal(s.ink, 4)
  assert.equal(b.act(6).ok, -1)
  assert.deepEqual(b.read(), s)
  walk(b, 'R')
  assert.equal(b.read().dashLeft, 0)
  b.undo()
  assert.equal(b.read().dashLeft, 1)
})

test('a damaged or incompatible save cannot corrupt the live record', async () => {
  const b = await load()
  const original = b.state
  for (const x of [null, { state: [1] }, { state: original.map(() => 88) },
    { state: [19, ...original.slice(1)] }, { state: original.with(1, -3) },
    { state: original.with(3, 2) }, { state: original.with(22, 3) },
    { state: original.with(31, 27) }, { state: original.with(4, 34) },
    { state: original.with(0, 89000000000) }]) {
    assert.equal(b.restore(x), false)
    assert.deepEqual(b.state, original)
  }
  walk(b, 'ruA')
  const saved = b.encode()
  saved.undo[1] = saved.undo[1].with(16, 10)
  assert.ok(b.restore(saved))
  assert.equal(b.history.length, 1)
  assert.equal(b.undo().state.hero, 24)
  assert.equal(b.undo(), null)
})

test('the reader can solve the current fold instead of replaying a fixed script', async () => {
  const b = await load()
  walk(b, 'Arrrru')
  const g = search(b)
  let step
  do { step = g.next() } while (!step.done)
  assert.equal(b.read().status, 0)
  walk(b, step.value.map(n => codes[n]).join(''))
  assert.equal(b.read().status, 1)
})

test('night addresses become permanent on the map and increase the paid and automated batches', async () => {
  const b = await load()
  for (let i = 0; i < 4; i++) { assert.ok(b.open(i)); walk(b, routes[i]) }
  assert.ok(!b.sign(0))
  assert.ok(!b.address(0))
  assert.ok(b.plate(0))
  assert.ok(!b.sign(0))
  assert.ok(b.open(16))
  walk(b, routes[16])
  const first = b.read()
  assert.ok(b.sign(0))
  assert.equal(b.read().batch, first.batch + 2)
  assert.equal(b.read().ink, first.ink - b.streetCost(0))
  assert.ok(!b.sign(0))
  assert.ok(!b.address(1))
  assert.ok(b.address(0))
  assert.equal(b.read().request, 17)
  const copy = await load()
  assert.ok(copy.restore(b.encode()))
  assert.ok(copy.open(16))
  walk(copy, routes[16])
  assert.equal(copy.read().streets, 1)
  assert.equal(copy.read().copies, 3 * (first.batch + 2))
  assert.equal(copy.read().orders, 1)
  assert.notEqual(copy.read().request, 17)
  const old = b.encode()
  delete old.edition
  old.state[21] = 912
  assert.ok(copy.restore(old))
  assert.equal(copy.read().streets, 0)
  assert.equal(copy.read().proofs, 1)
})

// Alternate routes played from the text plan with the full set of tools.
// These deliberately differ from the solver's bare-handed routes.
test('overprints and punctuation open new routes through the chronicle', async () => {
  const improved = [
    'ruAurddlrr', 'ruAurrDRddrrruuuuu', 'UruurddArr@rrduuuBRBuu',
    'rUuuuddAddDruuBuBuur', 'RUuuuddlAuurdABdBd',
    'ruuruduBAddrrurlBUUr', 'RrrruurrruuullLllludl', 'rUuuddArABdddurCuuUur',
    'rAuAudAdRRrdruCur', 'rrr.Blluu,BCCddADrrrddruulUuur',
    'rdA@RL@rruulAudAB.Bru.dBdrr', 'LlUuuuurddACBrrBuurddlBluu'
  ]
  const b = await load()
  for (const [page, path] of improved.entries()) {
    assert.ok(b.open(page))
    walk(b, path)
    const s = b.read()
    assert.equal(s.status, 1)
    assert.ok(s.flower && s.turn <= s.par)
    if (page === 0) {
      b.clock(7200000)
      for (let i = 0; i < 6; i++) assert.ok(b.buy(i))
    }
    if (page === 6) {
      assert.equal(s.turn, 21)
      assert.equal(s.flips, 0)
    }
    if (page === 9) {
      assert.equal(s.turn, 30)
      assert.equal(s.shield, 1)
      assert.equal(s.comma, 1)
    }
  }
})
