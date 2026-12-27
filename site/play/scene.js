import { adjacent, mirror, pos, pressed, xy } from './core.js'
import { bind, lift, project, tones, lightTones } from './paper.js'
import {
  at, clamp, cream, diamond, door, floret, footnote, halo, ink, label, line,
  margin, mix, nozzle, oval, path, PI, redactor, Ribbon, rng, shadow,
  smooth, sort, TAU, vermilion
} from './woodcut.js'

const middle = q => {
  const [x, y] = xy(q)
  return { x: 100 * x + 50, y: 100 * y + 50 }
}
const place = q => {
  const p = middle(q)
  p.y += 18
  return p
}
const half = t => Math.sin(clamp(t) * PI)
const tag = p => p.hinge > 0 ? { x: p.axis, y: p.y - 11 } : { x: p.x - 9, y: p.axis }

// Blood has already resolved the hit and removed the pencil. For the
// splash, find the jet square it rode to or stepped onto in its one move.
export function blotSquare (before, after, code) {
  const k = code - 8
  const carried = k >= 0 && k < 3 && before.floor[before.red] === k + 2
  const q = carried ? mirror(before.red, before.hinges[k]) : before.red
  if (after.jet.includes(q)) return q
  return after.jet.find(i => [0, 1, 2, 3].some(d => adjacent(q, d) === i)) ?? q
}

function crease (c, p, t, active, folded, emphasis) {
  const col = tones[p.k], light = lightTones[p.k], { x, y } = tag(p)
  const big = Math.max(1, emphasis)
  at(c, x, y, 1, p.hinge > 0 ? 0 : -PI / 2)
  const n = (p.hinge > 0 ? p.h : p.w) + 17
  line(c, '#44302086', 11, 2, 18, 2, n)
  line(c, '#ffeabb', 7, 0, 17, 0, n)
  c.setLineDash([10, 6])
  line(c, col, 5, 0, 17, 0, n)
  c.setLineDash([])
  oval(c, 0, n, 4, 4, cream, col, 2)
  c.restore()
  at(c, x, y, big)
  const r = 24 + (active ? 1.8 * Math.sin(t * 4) + 1.8 : 0)
  if (active) {
    halo(c, 0, 0, r * 2.05, '#fff0c586')
    oval(c, 0, 0, r + 6, r + 6, null, '#fff2c1c4', 1.8)
  }
  oval(c, 1, 4, r + 2, r + 2, '#2b1816a6')
  oval(c, 0, 0, r, r, col, ink, 4)
  oval(c, 0, 0, r - 2, r - 2, null, '#fff2c9', 2.7)
  label(c, 'ABC'[p.k], 0, 2, 'bold 32px Body, Georgia, serif', cream)
  if (folded) {
    oval(c, 17, 16, 8, 8, light, ink, 2)
    line(c, ink, 2.5, 13, 16, 16, 19, 21, 13)
  }
  c.restore()
}

function landing (c, p, folded, preview, t) {
  const light = lightTones[p.k]
  const src = folded ? p.landed : p.cells, dst = folded ? p.cells : p.landed
  c.save()
  const serious = preview?.status === 2
  const tone = serious ? '#fc7354' : light
  for (const q of dst) {
    const { x, y } = middle(q)
    if (preview) {
      c.fillStyle = tone + '88'; c.fillRect(x - 49, y - 49, 98, 98)
      for (let i = -3; i <= 3; i++) line(c, '#fff4da41', 3,
        x + Math.max(-48, i * 24 - 48), y + Math.max(-48, -48 - i * 24),
        x + Math.min(48, i * 24 + 48), y + Math.min(48, 48 - i * 24))
    }
    for (let d = 0; d < 4; d++) {
      if (dst.includes(adjacent(q, d))) continue
      at(c, x, y, 1, d * PI / 2)
      c.setLineDash(preview ? [13, 7] : [4, 9])
      c.lineDashOffset = -t * 16
      line(c, preview ? '#fff6d6' : tone + 'a1', preview ? 4.4 : 2.6, -49, -48, 49, -48)
      c.restore()
    }
  }
  if (preview) {
    for (const q of src) {
      const { x, y } = middle(q)
      c.fillStyle = '#1a152032'
      c.fillRect(x - 49, y - 51, 98, 98)
    }
    const a = middle(src[0]), b = middle(dst[0])
    const delta = Math.abs(b.x - a.x) + Math.abs(b.y - a.y)
    const f = (t * 0.8) % 1
    for (let i = 0; i < 3; i++) {
      const u = (i + f) / 3
      at(c, mix(a.x, b.x, u), mix(a.y, b.y, u) - half(u) * delta * 0.3, 1, Math.atan2(b.y - a.y, b.x - a.x))
      line(c, ink, 8, -6, -9, 4, 0, -6, 9)
      line(c, cream, 4, -6, -9, 4, 0, -6, 9)
      c.restore()
    }
  }
  c.restore()
}

function drawJet (c, s, t, ghost = false) {
  if (s.origin < 0) return
  const { x, y } = middle(s.origin)
  at(c, x, y, 1, (s.aim - 1) * PI / 2)
  const end = s.jet.length * 100 + 44
  c.globalAlpha *= ghost ? 0.62 : 1
  const colour = ghost ? '#d45620' : '#032339'
  const f = new Path2D()
  f.moveTo(21, 0)
  for (let i = 24; i <= end; i += 5) f.lineTo(i, Math.sin(i / 16 - t * 11) * 3)
  if (ghost) c.setLineDash([12, 7])
  path(c, f, null, ghost ? '#fff195' : '#86e1d6', 19)
  path(c, f, null, colour, 14.2)
  c.setLineDash([10, 70, 33, 51])
  c.lineDashOffset = -t * 250
  path(c, f, null, ghost ? '#ffe1a9' : '#5fd3c6', 3.5)
  c.setLineDash([])
  if (end > 60) {
    for (let i = 0; i < 17; i++) {
      const phase = (i * 0.38 + t * 235 / end) % 1
      const l = 38 + (end - 38) * phase
      const dy = Math.cos(i * 20) * half(phase) * 29
      oval(c, l, dy, 3 + (i % 5), 2 + (i % 4), colour, '#8bdacc', 1)
    }
  }
  c.restore()
}

function target (c, q, t, danger, ghost = false) {
  const { x, y } = middle(q)
  const col = danger ? '#c72720' : '#207562'
  at(c, x, y, 1 + 0.035 * Math.sin(t * 7))
  if (ghost) {
    path(c, 'M-23 0 Q0 -23 23 0 Q0 21 -23 0Z', cream, col, 3)
    oval(c, 0, 0, 7, 9, col)
  }
  for (let j = 0; j < 4; j++) {
    c.rotate(PI / 2)
    line(c, cream, 8, -37, -17, -37, -37, -17, -37)
    line(c, col, 5, -37, -17, -37, -37, -17, -37)
  }
  c.restore()
}

function scatter (s, list, pos, t, amount, palette, mode) {
  const rand = rng(Math.floor(t * 1361 + s.turn * 116))
  for (let i = 0; i < amount; i++) {
    const a = rand() * TAU, speed = 30 + rand() * 190
    list.push({
      x: pos.x, y: pos.y, vx: Math.cos(a) * speed, vy: -70 - rand() * 150,
      d: 0.38 + rand() * 0.53, t: t + rand() * 0.04, colour: palette[i % palette.length],
      a, mode, radius: 2.5 + rand() * 6
    })
  }
}

function paperMotes (c, w, h, motes, t, page, still) {
  for (const p of motes) {
    const f = (p.y + t * p.speed) % 1
    const x = p.x * w + 22 * Math.sin(p.a + t * 0.35)
    const y = f * h
    const a = p.a + t * 0.21
    if (p.glyph) {
      at(c, x, y, 1, Math.sin(a) * 0.55)
      c.globalAlpha = (0.067 + Math.cos(a) * 0.02) * half(f)
      label(c, p.glyph, 0, 0, `${p.size * 16 + 16}px Fell, Georgia, serif`, cream)
      c.restore()
    } else if (!still) {
      c.globalAlpha = clamp(0.38 + 0.48 * Math.sin(p.a + t * 1.7)) * half(f)
      oval(c, x, y, p.size, p.size * 0.73, page < 16 ? '#ffd478' : '#dcf8fc')
    }
  }
  c.globalAlpha = 1
}

export class Theatre {
  constructor (canvas, well) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.well = well
    this.particles = []
    this.ribbon = new Ribbon()
    this.face = 1
    const rand = rng(1846)
    this.motes = Array.from({ length: 73 }, (_, i) => ({
      x: rand(), y: rand(), size: rand() * 2.1 + 0.7, speed: 0.008 + rand() * 0.02,
      glyph: i < 13 ? 'V¶M†‡N§T?&★R*'[i] : null, a: rand() * TAU
    }))
  }

  resize (s, settings) {
    const box = this.canvas.getBoundingClientRect(), well = this.well.getBoundingClientRect()
    const w = this.w = box.width, h = this.h = box.height
    const dpr = this.dpr = Math.min(settings.eco ? 1 : 2, window.devicePixelRatio || 1)
    this.canvas.width = Math.ceil(w * dpr)
    this.canvas.height = Math.ceil(h * dpr)
    // Include both faces in the framing so a fold never moves the camera.
    const all = []
    s.paper.forEach((ch, i) => {
      if (ch !== ' ') all.push(i)
      const k = 'abc'.indexOf(ch)
      if (k >= 0) all.push(mirror(i, s.hinges[k]))
    })
    const xs = all.map(i => i % 11), ys = all.map(i => Math.floor(i / 11))
    const left = Math.min(...xs), top = Math.min(...ys)
    const across = Math.max(...xs) - left + 1, down = Math.max(...ys) - top + 1
    const sy = this.sy = w < 640 && h > w ? 0.96 : h < 480 ? 0.77 : 0.84
    this.wellTop = well.top - box.top
    const high = Math.max(this.wellTop < 2 ? 1.82 : 0.90, 1.12 + top - Math.floor(s.door / 11))
    const scale = Math.min(w / (across + 0.84), well.height / (down * sy + high + 0.65), Math.max(123, w * 0.103)) / 100
    this.scale = scale
    this.ox = w / 2 - (left + across / 2) * scale * 100
    this.oy = this.wellTop + well.height / 2 - (top * sy + (down * sy - high + 0.65) / 2) * scale * 100
    this.setup(s, settings)
  }

  setup (s, settings) {
    if (!this.dpr || !this.scale || this.scale < 0) return
    const res = settings.eco ? 0.85 : Math.max(1, Math.min(2, Math.ceil(this.scale * this.dpr * 4) / 4))
    const key = [s.page, s.tools & 12, settings.contrast, res].join(',')
    if (key === this.key) return
    this.print = bind(s, res, settings.contrast)
    this.key = key
    this.particles = []
    this.ribbon.chain = []
    this.face = s.hero % 11 > 6 ? -1 : 1
  }

  pointer (x, y) {
    const fx = (x - this.ox) / this.scale, fy = (y - this.oy) / (this.scale * this.sy)
    const q = pos(Math.floor(fx / 100), Math.floor(fy / 100))
    let hit = -1, distance = Math.max(34 * this.scale, 21)
    for (const p of this.print.leaves) {
      const pt = tag(p)
      const d = Math.hypot(fx - pt.x, (fy - pt.y) * this.sy) * this.scale
      if (d < distance) { distance = d; hit = p.k }
    }
    return { q, hit, x: fx, y: fy }
  }

  burst (s, q, t, mode, n = 16) {
    const colours = mode === 'ink' ? ['#013146', '#14303c', '#43caba']
      : mode === 'gold' ? ['#fff7ae', '#ffbd2d', '#fa692b']
        : mode === 'red' ? ['#d83826', '#ff7043'] : [cream, '#e6964b', '#bc703a']
    scatter(s, this.particles, middle(q), t, n, colours, mode)
    this.particles = this.particles.slice(-90)
  }

  draw (s, opts, now, control = {}) {
    const { w, h, ctx: c, dpr, scale, sy, print } = this
    if (!print || !scale) return
    const { paper, leaves } = print
    const { anim, scrubbing, preview, route, selected, cursor, dash, title } = control
    const still = opts.reduce, t = still ? 1.57 : now
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, w, h)
    c.lineJoin = 'round'; c.lineCap = 'round'
    if (!opts.eco && !opts.contrast) paperMotes(c, w, h, this.motes, t, s.page, still)
    if (title) return
    const u = anim ? clamp((now - anim.at) / anim.d) : 1
    const from = anim?.prev || s, code = anim?.code
    const move = anim && code <= 7, travel = move || code === 11
    const k = scrubbing ? scrubbing.k : anim && code >= 8 && code <= 10 ? code - 8 : -1
    const f = scrubbing ? scrubbing.frac : anim?.returnFrom ? anim.returnFrom * (1 - smooth(u)) : u
    const flip = k >= 0 ? (pressed(from.folds, k) ? 1 - f : f) : 0
    const walking = still ? 1 : smooth(u)
    const danger = (s.status === 2 && u > 0.54) || s.red >= 0 && s.pursuit === s.hero && s.willMove
    const impact = still || k === -1 ? 0 : Math.sin(f * PI * 7) * half(f) * 4
    const kick = !still && anim && s.status === 2 && u > 0.45 ? Math.sin(u * 41) * (1 - u) * 13 : 0
    c.translate(this.ox + kick, this.oy + impact)
    c.scale(scale, scale * sy)
    if (s.page === 11 && !opts.contrast) this.histories(c, s, t)
    c.drawImage(paper.canvas, paper.x, paper.y, paper.w, paper.h)
    const transforms = []
    const stack = k < 0 ? leaves : [...leaves.filter(p => p.k !== k), leaves[k]]
    for (const p of stack) {
      // The long edge can carry a rider right up through the running head.
      // Keep the curl in frame even on the small, borderless sample page.
      const ceiling = w < 640 && h > w ? Math.min(56, this.wellTop * 0.46) : 10
      const room = (this.oy - ceiling) / scale + (p.y + 68) * sy - 145
      const pitch = p.hinge > 0 ? Math.max(0.1, Math.min(0.65, room / ((p.extent - 50) * sy))) : 0.65
      transforms[p.k] = lift(c, p, k === p.k ? flip : Number(pressed(s.folds, p.k)), still, pitch)
    }
    const inFlight = k >= 0 && f > 0.045 && f < 0.95 && !still
    const rider = q => {
      if (k < 0 || from.floor[q] !== k + 2) return null
      const base = pressed(from.folds, k) ? mirror(q, leaves[k].hinge) : q
      const a = middle(base)
      return project(transforms[k](a.x, a.y))
    }
    const show = f < 0.5 ? from : scrubbing && preview?.state ? preview.state : s
    const spout = rider(from.origin)
    if (!inFlight || !spout) drawJet(c, show, t)
    if (show.origin >= 0) {
      const { x, y } = spout || middle(show.origin)
      nozzle(c, x, y, show.aim, t)
    }

    if (k === -1 && !anim) {
      for (const p of leaves) {
        if (preview?.k === p.k && preview.ok === 1) landing(c, p, pressed(s.folds, p.k), preview.state, t)
        else if (!preview && opts.traces) landing(c, p, pressed(s.folds, p.k), null, t)
      }
      if (preview?.state && (s.origin !== preview.state.origin || s.aim !== preview.state.aim)) drawJet(c, preview.state, t, true)
    }

    const things = []
    for (const [q, ch] of s.paper.entries()) {
      if (!'D@12*'.includes(ch)) continue
      const { x, y } = place(q)
      if (ch === 'D') things.push({ y, paint: () => door(c, x, y + 9, t, s.ready, s.sealed && s.red >= 0) })
      if (ch === '@') margin(c, x, y - 18, t, s.hero === q)
      if (ch === '*' && !(u < 0.6 ? from.flower : s.flower)) things.push({ y, paint: () => floret(c, x, y, t) })
      if ((ch === '1' || ch === '2') && !((u < 0.6 ? from.letters : s.letters) & +ch)) {
        const glyph = control.letters?.[Number(ch) - 1] || (ch === '1' ? 'A' : 'B')
        things.push({ y, paint: () => sort(c, x, y + 7, t, glyph, s.page >= 16, scale < 0.56) })
      }
    }

    if (!anim && !scrubbing) {
      if (s.red >= 0 && !s.stun && s.willMove && s.pursuit !== s.red) target(c, s.pursuit, t, true, true)
      if (preview?.state) {
        const pr = preview.state
        if (pr.hero !== s.hero) target(c, pr.hero, t, pr.status === 2)
        if (pr.red >= 0 && pr.red !== s.red) target(c, pr.red, t, true, true)
      }
      if (dash) {
        for (let d = 0; d < 4; d++) {
          const q = adjacent(s.hero, d, 2)
          if (s.floor[q]) target(c, q, t, s.jet.includes(q))
        }
      }
      if (route?.length) {
        let q = s.hero
        for (let j = 0; j < route.length; j++) {
          const a = middle(q)
          q = adjacent(q, route[j] % 4, route[j] > 3 ? 2 : 1)
          const b = middle(q)
          for (let i = 1; i < 5; i++) oval(c, mix(a.x, b.x, i / 4), mix(a.y, b.y, i / 4), 4, 4, '#4a9380', '#fffacd', 1.5)
        }
        target(c, cursor, t, cursor === s.red || s.jet.includes(cursor))
      }
    }

    const old = place(from.hero), dest = place(s.hero)
    const riding = rider(from.hero)
    const hx = riding ? riding.x : mix(old.x, dest.x, walking)
    const hy = riding ? riding.y + 18 : mix(old.y, dest.y, walking)
    const stride = travel && !still ? (from.turn + u) * PI : 0
    const jump = move && code > 3 && !still ? half(u) : 0
    const bounce = move && !still ? 10 * half(u) : 0
    const clearance = (x, y) => {
      const top = this.oy + impact + (y * sy - 142) * scale
      const side = Math.abs(this.ox + x * scale - w / 2)
      return smooth(Math.max((top - this.wellTop + 8) / 27, (side - Math.min(292, w * 0.32)) / 52))
    }
    this.folioOpacity = riding || jump ? clearance(hx, hy - bounce - jump * 58) : 1
    const morph = code === 11 && !still ? Math.abs(2 * u - 1) : 1
    const grab = from.letters !== s.letters || from.flower !== s.flower
    const nextFace = travel && old.x !== dest.x ? (dest.x > old.x ? 1 : -1) : null
    if (nextFace) this.face = nextFace
    const face = this.face
    const onMargin = s.paper[s.hero] === '@'
    const pointerLook = cursor >= 0 ? middle(cursor) : s.red >= 0 && danger ? middle(s.red) : null
    things.push({
      y: riding ? 9999 : hy + 0.1,
      paint: () => {
        if (morph < 0.07) return
        at(c, hx, hy, morph)
        shadow(c, 0, 0, 1 - jump * 0.53)
        c.restore()
        const fy = hy - bounce - jump * 58
        at(c, hx, fy, morph)
        c.scale(1, 1 / sy)
        c.translate(-hx, -fy)
        const xLook = pointerLook ? clamp((pointerLook.x - hx) * face / 240 + 0.5) * 2 - 1 : 0.55
        const yLook = pointerLook ? clamp((pointerLook.y - fy) / 260 + 0.5) * 2 - 1 : -0.1
        footnote(c, hx, fy, t, {
          face, stride, run: travel && !still ? half(u) : 0,
          jump: riding && !still ? half(f) * 0.78 : jump, hiding: onMargin && !anim && !scrubbing, still,
          upset: danger ? 1 : 0, joy: s.status === 1 ? 1 : grab ? half(u) : 0,
          lookX: xLook, lookY: yLook, dye: s.dye
        }, this.ribbon)
        c.restore()
      }
    })
    if (s.red >= 0 || (from.red >= 0 && !still)) {
      const a = place(from.red < 0 ? s.red : from.red)
      const b = place(s.red >= 0 ? s.red : blotSquare(from, s, code))
      const redRide = rider(from.red)
      const phase = still ? 1 : smooth((u - 0.36) / 0.64)
      let x = mix(a.x, b.x, phase), y = mix(a.y, b.y, phase)
      if (redRide) {
        const travel = scrubbing || anim?.returnFrom ? 0 : smooth((f - 0.81) / 0.19)
        x = mix(redRide.x, b.x, travel); y = mix(redRide.y + 18, b.y, travel)
        this.folioOpacity = Math.min(this.folioOpacity, clearance(x, y))
      }
      things.push({ y, paint: () => {
        at(c, x, y)
        redactor(c, 0, 0, t, s.willMove, s.stun, !!anim && from.red !== s.red)
        c.restore()
      } })
    }
    things.sort((a, b) => a.y - b.y)
    for (const item of things) item.paint()
    if (this.blot && !still && s.red < 0) this.drawBlot(c, now)
    for (const p of leaves) crease(c, p, t, p.k === selected, pressed(s.folds, p.k), Math.min(1.39, 0.54 / scale))
    if (!still && !opts.eco) this.drawParticles(c, now)
    if (s.status === 2 && u > 0.5) {
      at(c, dest.x, dest.y - 36, 1, -0.18)
      for (let i = 0; i < 5; i++) {
        const d = i % 2 ? -1 : 1
        line(c, '#d32c20', 6 - i * 0.36, -d * 49, -33 + 14 * i, d * 52, -19 + 14 * i)
      }
      c.restore()
    }
  }

  drawBlot (c, t) {
    const { q, at: start, aim } = this.blot
    const u = clamp((t - start) / 0.39)
    if (u === 1) { this.blot = null; return }
    const { x, y } = place(q)
    const a = (aim - 1) * PI / 2
    const f = smooth(u), side = Math.cos(a) >= 0 ? 1 : -1
    at(c, x + Math.cos(a) * f * 61, y + Math.sin(a) * f * 61 - half(u) * 27,
      1 - f, side * f * 3.6)
    redactor(c, 0, 0, t, true, false, false)
    c.restore()
    at(c, x, y - 17, 1, a)
    c.globalAlpha = 1 - f
    for (let j = 1; j <= 2; j++) {
      const r = (12 + 81 * u) * j * 0.63
      oval(c, 16 * u, 0, r * 1.32, r, null, j === 1 ? '#09475e' : '#a0f5e8', (1 - u) * 5)
    }
    c.restore()
  }

  drawParticles (c, now) {
    this.particles = this.particles.filter(p => now < p.t + p.d)
    for (const p of this.particles) {
      const u = (now - p.t) / p.d
      if (u < 0) continue
      const x = p.x + p.vx * u, y = p.y + p.vy * u + 218 * u * u
      const size = p.radius * (1 - u * u)
      if (p.mode === 'ink') oval(c, x, y, size * 1.2, size, p.colour)
      else if (p.mode === 'gold') diamond(c, x, y, size * 1.5, p.colour)
      else {
        at(c, x, y, size, p.a + u * TAU)
        c.fillStyle = p.colour; c.fillRect(-1, -0.4, 2, 0.8)
        c.restore()
      }
    }
  }

  histories (c, s, t) {
    for (let i = 0; i < 2; i++) {
      c.save()
      const x = i ? 850 : 250
      halo(c, x, 330, 390, i ? '#e7802945' : '#369eb957')
      c.translate(x, -31 + Math.sin(t + i) * 3)
      c.rotate(i ? 0.03 : -0.03)
      label(c, i ? 'II.   No flood.' : 'I.   No survivors.', 0, 0, 'italic 36px Fell, Georgia, serif', '#ffdfa4')
      if (s.letters & (i + 1)) line(c, vermilion, 5, -125, 4, 125, -6)
      c.restore()
    }
  }
}
