// Breadth-first search over legal WebAssembly moves. The DOM never receives
// the path, just a single hint. Yield between batches on slower devices.
export function * search (book, { flower = false, limit = 160000, allowed, start = book.state } = {}) {
  const pace = book.pace
  const cycle = [2, 3, 1][pace]
  const key = a => {
    let k = a[1] * 8 + a[2]
    k = (k * 4 + a[3]) * 78 + a[4] + 1
    k = (k * cycle + a[5] % cycle) * 7 + a[6]
    k = ((k * 3 + a[7]) * 2 + a[8]) * 2 + a[9]
    return flower ? k * 2 + a[10] : k
  }
  const seen = new Set([key(start)])
  const queue = [{ a: start, prev: -1, code: -1 }]
  const actions = allowed || [0, 1, 2, 3, 8, 9, 10, 11, 13, 4, 5, 6, 7, 12]
  for (let i = 0; i < queue.length && i < limit; i++) {
    if (i && i % 384 === 0) yield i
    const { a } = queue[i]
    for (const code of actions) {
      if (code === 12 && (!(a[18] & 2) || a[8])) continue
      if (code >= 4 && code <= 7 && !(a[18] & 1)) continue
      const next = book.tryStep(a, code)
      if (!next || next[11] === 2) continue
      if (next[11] === 1) {
        if (flower && !next[10]) continue
        const path = [code]
        for (let j = i; j > 0; j = queue[j].prev) path.push(queue[j].code)
        return path.reverse()
      }
      const k = key(next)
      if (seen.has(k)) continue
      seen.add(k)
      queue.push({ a: next, prev: i, code })
    }
  }
  return null
}
