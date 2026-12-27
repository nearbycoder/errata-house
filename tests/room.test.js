import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Book } from '../site/play/core.js'
import { room, sayWhere, cell } from '../site/play/room.js'
import { bytes, replay, routes } from './checkpoints.js'

test('Text plans use the real floor and preview every legal landing without advancing the game', async () => {
  const book = await Book.load(bytes)
  const checkpoints = await replay()
  let turns = 0
  for (const [i, path] of routes.entries()) {
    assert.ok(book.restore(checkpoints[i]))
    for (const step of path) {
      const before = book.state
      const s = book.read()
      const details = room(s, book)
      const description = sayWhere(s)
      assert.ok(description.includes('Square ' + cell(s.hero)))
      assert.ok(details.includes('Door</dt><dd>' + cell(s.door)))
      if (s.origin >= 0) assert.ok(details.includes('From ' + cell(s.origin)))
      for (let k = 0; k < 3; k++) {
        if (!s.hinges[k]) continue
        const next = book.act(k + 8, true).state
        if (!next) assert.match(details, /Blocked by another strip/)
        else if (next.hero !== s.hero) assert.ok(details.includes('Carries you to ' + cell(next.hero)))
      }
      assert.doesNotMatch(description + details, /undefined|NaN|[A-K]0\b|@0/)
      assert.deepEqual(book.state, before)
      assert.equal(book.act('urdlURDLABC@,.'.indexOf(step)).ok, 1)
      turns++
    }
  }
  assert.equal(turns, 880)
})
