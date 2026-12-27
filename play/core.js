// The browser owns the allocated records, but only Blood advances the game.
// Commit, hover previews, the hint search and the tests use the same eh_act.
export const SAVE_KEY = 'errata-house.book.v1'
export const WIDTH = 11, HEIGHT = 7, CELLS = WIDTH * HEIGHT
export const words = ['page', 'hero', 'folds', 'letters', 'red', 'turn', 'stun', 'dashes',
  'comma', 'shield', 'flower', 'status', 'cause', 'flips', 'reward', 'awards',
  'done', 'flowers', 'tools', 'ink', 'fraction', 'streets', 'dye', 'plates', 'proofs', 'nightFlowers', 'gold',
  'nightGold', 'copies', 'auto', 'orders', 'request']
const info = ['door', 'needed', 'origin', 'aim', 'sealed', 'join', 'ready', 'pursuit', 'slip',
  'workers', 'rate', 'dashLeft', 'commaLeft', 'willMove', 'florets', 'bound', 'firstMargin',
  'lastMargin', 'protected', 'par', 'best', 'batch', 'proofCount', 'goldCount', 'flowerCount']
export const dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0]
export const xy = i => [i % WIDTH, Math.floor(i / WIDTH)]
export const pos = (x, y) => x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT ? y * WIDTH + x : -1
export function adjacent (q, d, steps = 1) {
  const [x, y] = xy(q)
  return pos(x + dx[d] * steps, y + dy[d] * steps)
}
export function mirror (q, hinge) {
  const [x, y] = xy(q)
  return hinge > 0 ? pos(2 * hinge - 1 - x, y) : pos(x, -2 * hinge - 1 - y)
}
export const pressed = (mask, bit) => (mask & (1 << bit)) !== 0
export const unlocked = (done, n) => n === 0 || pressed(done, Math.min(n, 12) - 1)

const N = 64, T = 182, LIMIT = 180
const record = a => Array.isArray(a) && a.length === N && a.every(v => Number.isInteger(v) && v === (v | 0))

export class Book {
  static async load (bytes) {
    const { instance } = await WebAssembly.instantiate(bytes || await (await fetch(new URL('game.wasm', import.meta.url))).arrayBuffer())
    return new Book(instance.exports)
  }

  constructor (e) {
    this.e = e
    e.__wasm_call_ctors?.()
    this.ptr = e.blood_alloc((2 * N + T) * 4, 16)
    this.tmp = this.ptr + N * 4
    this.view = this.tmp + N * 4
    this.pace = 0
    this.prices = Array.from({ length: 8 }, (_, i) => e.eh_price(i))
    this.arr().fill(0)
    this.open(0)
  }

  arr (ptr = this.ptr, n = N) { return new Int32Array(this.e.memory.buffer, ptr, n) }
  get state () { return Array.from(this.arr()) }
  open (page) {
    if (!this.e.eh_open(this.ptr, N, page)) return false
    this.history = []
    return true
  }

  read (ptr = this.ptr) {
    this.e.eh_view(ptr, N, this.view, T, this.pace)
    const raw = this.arr(ptr), data = this.arr(this.view, T)
    const s = {
      bests: Array.from(raw.subarray(32, 64)),
      paper: Array.from(data.subarray(0, CELLS), n => String.fromCharCode(n)),
      floor: Array.from(data.subarray(CELLS, CELLS * 2)),
      hinges: Array.from(data.subarray(154, 157)),
      jet: []
    }
    words.forEach((name, i) => { s[name] = raw[i] })
    info.forEach((name, i) => { s[name] = data[i + 157] })
    if (s.origin >= 0) {
      for (let q = adjacent(s.origin, s.aim); q >= 0; q = adjacent(q, s.aim)) s.jet.push(q)
    }
    return s
  }

  act (code, preview = false) {
    const ptr = preview ? this.tmp : this.ptr
    const before = this.state
    if (preview) this.arr(ptr).set(before)
    const ok = this.e.eh_act(ptr, N, code, this.pace)
    if (ok !== 1) return { ok }
    if (!preview) {
      this.history.push([...before.slice(0, 16), code])
      if (this.history.length > LIMIT) this.history.shift()
    }
    return { ok, state: this.read(ptr) }
  }

  undo () {
    if (!this.history.length || this.arr()[11] === 1) return null
    const item = this.history.pop()
    this.arr().set(item.slice(0, 16))
    return { code: item[16], state: this.read() }
  }

  clock (ms) { return this.e.eh_clock(this.ptr, N, Math.max(0, Math.min(ms, 7200000))) }
  buy (n) { return this.e.eh_buy(this.ptr, N, n) === 1 }
  dye (n) { return !!this.e.eh_dye(this.ptr, N, n) }
  run (n) { return !!this.e.eh_run(this.ptr, N, n) }
  plate (n) { return !!this.e.eh_plate(this.ptr, N, n) }
  plateCost (n) { return this.e.eh_plate_cost(n) }
  streetCost (n) { return this.e.eh_street_cost(n) }
  sign (n) { return !!this.e.eh_sign(this.ptr, N, n) }
  address (n) { return !!this.e.eh_address(this.ptr, N, n) }
  par (n) { return this.e.eh_par(n, this.pace) }
  encode () { return { edition: 1, state: this.state, undo: this.history.slice(), at: Date.now() } }

  restore (saved) {
    if (!record(saved?.state) || (saved.edition !== undefined && saved.edition !== 1)) return false
    // Preview builds used word 21 for a running tally. Preserve their
    // rooms, names and tools without granting any free map purchases.
    if (saved.edition === undefined) {
      const state = saved.state.slice()
      state[21] = 0
      saved = { ...saved, state }
    }
    const valid = a => {
      this.arr(this.tmp).set(a)
      return this.e.eh_valid(this.tmp, N) === 1
    }
    if (!valid(saved.state)) return false
    this.arr().set(saved.state)
    this.history = []
    if (Array.isArray(saved.undo)) {
      // Keep the contiguous, trustworthy tail. A stray command from
      // another page must never try to animate a crease that isn't here.
      let next = saved.state
      for (const h of saved.undo.slice(-LIMIT).reverse()) {
        if (!Array.isArray(h) || h.length !== 17 || h[0] !== saved.state[0] || h[11] !== 0 ||
          !Number.isInteger(h[16]) || h[16] < 0 || h[16] > 13 || h[5] + 1 !== next[5]) break
        const folded = h[16] >= 8 && h[16] <= 10 ? 1 << (h[16] - 8) : 0
        if ((h[2] ^ folded) !== next[2]) break
        const test = [...h.slice(0, 16), ...saved.state.slice(16)]
        if (!record(test) || !valid(test)) break
        this.history.push(h.slice())
        next = h
      }
      this.history.reverse()
    }
    return true
  }

  // Single move, without a render allocation. Used by the optional hint reader.
  tryStep (a, code) {
    this.arr(this.tmp).set(a)
    if (this.e.eh_act(this.tmp, N, code, this.pace) !== 1) return null
    return this.arr(this.tmp).slice()
  }
}

// Only plan a walk on currently printed paper. Stop before an actual threat.
// A tap cannot spend a charge, activate a hinge or take a margin by surprise.
export function route (s, target, dash = false) {
  if (!(target >= 0 && s.floor[target]) || s.hero === target) return []
  if (dash) {
    for (let i = 0; i < 4; i++) if (adjacent(s.hero, i, 2) === target) return [4 + i]
    return []
  }
  const seen = new Set([s.hero])
  const queue = [[s.hero, []]]
  for (const [q, path] of queue) {
    for (let d = 0; d < 4; d++) {
      const t = adjacent(q, d)
      if (!s.floor[t] || seen.has(t)) continue
      if (t === target) return [...path, d]
      if (t === s.red || (s.jet.includes(t) && s.paper[t] !== '@')) continue
      seen.add(t)
      queue.push([t, [...path, d]])
    }
  }
  return []
}
