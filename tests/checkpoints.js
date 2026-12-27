// Earn reusable test fixtures through public commands. This lets a layout
// or menu test start on a late page without hand-writing a valid save.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Book } from '../site/play/core.js'

export const routes = JSON.parse(await readFile(new URL('routes.json', import.meta.url)))
export const bytes = await readFile(new URL('../site/play/game.wasm', import.meta.url))

export async function replay () {
  const checkpoints = []
  const b = await Book.load(bytes)
  for (const [i, route] of routes.entries()) {
    if (i >= 16) {
      b.clock(30000)
      assert.ok(b.plate(i - 16))
    }
    assert.ok(b.open(i))
    checkpoints.push(b.encode())
    for (const k of route) assert.equal(b.act('urdlURDLABC@,.'.indexOf(k)).ok, 1)
    assert.equal(b.read().status, 1)
  }
  assert.ok(b.open(0))
  checkpoints.push(b.encode())
  return checkpoints
}
