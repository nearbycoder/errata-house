// Full reachability sweep. The explicitly constructed fixtures isolate all
// pace and terrain combinations. book.test.js covers ordinary progression.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Book } from '../site/play/core.js'
import { search } from '../site/play/reader.js'
const book = await Book.load(readFileSync(new URL('../site/play/game.wasm', import.meta.url)))
let runs = 0
for (let page = 0; page < 32; page++) {
  const lengths = []
  for (const pace of [0, 1, 2]) {
    for (const terrain of [0, 4, 8, 12]) {
      book.arr()[16] = 65535
      book.arr()[23] = 65535
      book.arr()[18] = terrain
      book.pace = pace
      assert.ok(book.open(page))
      const target = book.par(page)
      assert.equal(book.read().par, target)
      const solver = search(book, { flower: true })
      let step
      do { step = solver.next() } while (!step.done)
      assert.ok(step.value, `Page ${page}, pace ${pace}, tools ${terrain} failed`)
      assert.ok(step.value.length <= target, `Gilt on page ${page + 1} at pace ${pace}, tools ${terrain} needs ${step.value.length} turns`)
      for (const code of step.value) assert.equal(book.act(code).ok, 1)
      assert.equal(book.read().status, 1)
      assert.ok(book.read().flower)
      lengths.push(step.value.length)
      runs++
    }
  }
  console.log(page + 1, lengths.join(' '))
}
console.log(runs, 'gilt routes verified without Dash, Comma or Exclamation')
