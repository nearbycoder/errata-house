// A hundred print units to a tile. All silhouettes and furniture are paths,
// so a phone and a large display use the same cut without scaled-up sprites.
export const ink = '#10232b', cream = '#fff0c6', vermilion = '#db3b20', gold = '#ffba42'
export const PI = Math.PI, TAU = 2 * PI
export const clamp = x => Math.max(0, Math.min(1, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
export function rng (seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function at (c, x, y, scale = 1, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
}
const engravings = new Map()
export function path (c, d, fill, stroke, width = 1) {
  let p = d
  if (typeof d === 'string') {
    p = engravings.get(d)
    if (!p) {
      p = new Path2D(d)
      if (engravings.size < 300) engravings.set(d, p)
    }
  }
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p) }
}
export function line (c, col, w, ...coords) {
  c.beginPath()
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
export function oval (c, x, y, rx, ry, col, outline, w = 1, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, TAU)
  if (col) { c.fillStyle = col; c.fill() }
  if (outline) { c.strokeStyle = outline; c.lineWidth = w; c.stroke() }
}
export function diamond (c, x, y, size, col) {
  at(c, x, y, size)
  path(c, 'M0 -1 Q.1 -.1 .66 0 Q.1 .1 0 1 Q-.1 .1 -.66 0 Q-.1 -.1 0 -1', col)
  c.restore()
}
export function label (c, txt, x, y, font, col, outline, w = 1) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = font
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = w
    c.strokeText(txt, x, y)
  }
  c.fillStyle = col
  c.fillText(txt, x, y)
}
export function halo (c, x, y, r, colour) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, colour)
  g.addColorStop(1, colour.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function shadow (c, x, y, size = 1) {
  oval(c, x + 6, y + 5, 33 * size, 10 * size, '#3c1d1248')
  oval(c, x + 3, y + 3, 23 * size, 6 * size, '#2a181370')
  line(c, '#2d1a1744', 1.8, x - 22 * size, y + 2, x + 40 * size, y + 4)
  line(c, '#2d1a1760', 1.4, x - 17 * size, y + 9, x + 30 * size, y + 10)
}
export const scarfInks = ['#ed3820', '#007c88', '#883d9a', '#ffac18']

// Two-ply scarf. Constraint projection gives the ribbon a fixed arc length,
// even when the runner reverses direction or rides a crease.
export class Ribbon {
  constructor () { this.chain = [] }
  update (x, y, face, t, still) {
    const a = this.chain
    const dt = Math.min(0.05, Math.max(0, (t - (this.then ?? t))))
    this.then = t
    if (still || !a.length || Math.hypot(x - a[0].x, y - a[0].y) > 180) {
      for (let i = 0; i < 13; i++) {
        const px = x - face * i * 7, py = y + Math.sin(i * 0.65) * 4 - i * 0.8
        a[i] = { x: px, y: py, px, py }
      }
    }
    if (dt === 0 || still) return
    const steps = Math.max(1, Math.ceil(dt * 90))
    for (let step = 0; step < steps; step++) {
      const f = dt / steps * 90
      a[0].x = x; a[0].y = y
      for (let i = 1; i < a.length; i++) {
        const p = a[i]
        const vx = (p.x - p.px) * (0.83 ** f)
        const vy = (p.y - p.py) * (0.84 ** f)
        p.px = p.x; p.py = p.y
        p.x += vx + f * f * (-face * 0.38 + (x - i * face * 6 - p.x) * 0.018)
        p.y += vy + f * f * ((y - p.y - 0.85 * i) * 0.054 + 0.8 * Math.sin(t * 5.6 - i * 0.67))
      }
      for (let n = 0; n < 4; n++) {
        for (let i = 1; i < a.length; i++) {
          const p = a[i - 1], q = a[i], dx = q.x - p.x, dy = q.y - p.y
          const adjust = 1 - 7.4 / (Math.hypot(dx, dy) || 1)
          const push = i === 1 ? 0 : 0.42
          p.x += dx * push * adjust; p.y += dy * push * adjust
          q.x -= dx * (1 - push) * adjust; q.y -= dy * (1 - push) * adjust
        }
      }
    }
  }
  draw (c, dye) {
    const points = this.chain
    for (const [size, colour, offset] of [[14, '#811c15', 1], [12, scarfInks[dye], 0], [2, '#fff1b897', -3]]) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i]
        const taper = i > 9 ? 1 - (i - 9) * 0.22 : 1
        line(c, colour, size * taper, a.x, a.y + offset, b.x, b.y + offset)
      }
    }
  }
}

const black = '#101a20'
const head = 'M-8 26 C-27 25 -40 15 -39 -4 C-39 -24 -23 -34 -12 -40 C5 -51 -5 -68 -20 -59 C-26 -55 -20 -49 -16 -55 C-13 -42 -35 -45 -29 -59 C-23 -72 3 -73 12 -54 C19 -39 36 -33 39 -12 C44 9 31 25 9 27 Q0 29 -8 26Z'
export function footnote (c, x, y, t, pose, ribbon) {
  const { face, stride, run, jump, upset, joy, hiding, dye, still } = pose
  const step = Math.sin(stride)
  const breath = still ? 0 : Math.sin(t * 3.4)
  const crouch = hiding ? 0.62 : 1
  const squish = 1 + 0.024 * breath - 0.06 * run * Math.cos(stride * 2) + 0.08 * jump - 0.12 * upset
  if (ribbon && !hiding) {
    ribbon.update(x - face * 12, y - 43 * squish, face, t, still)
    ribbon.draw(c, dye)
  }
  at(c, x, y)
  c.scale(face / Math.sqrt(squish), crouch * squish)
  c.lineJoin = c.lineCap = 'round'

  for (const side of [-1, 1]) {
    const phase = step * side * run
    const lifted = Math.max(0, Math.cos(stride) * side) * run
    const fx = side * 11 + phase * 23 + side * 10 * jump
    const fy = -2 - 16 * lifted - (side === 1 ? 9 : -5) * jump
    const kx = side * 10 + phase * 10 + 9 * run + 12 * jump
    line(c, black, 5.8, side * 6, -23, kx, -15 - lifted * 8, fx, fy)
    oval(c, fx + 4, fy, 9, 3.5, black, null, 0, phase * -0.46)
  }
  c.rotate(0.11 * run - 0.15 * upset + joy * 0.1)
  path(c, 'M-13 -41 Q-30 -9 6 -18 Q19 -21 15 -45Z', black)
  for (const side of [-1, 1]) {
    const swing = -step * side * run
    const ax = side * (25 + 7 * run + joy * 8) + swing * 13
    const ay = -21 - (swing + run) * 10 - 37 * joy - 18 * jump - 23 * upset + side * breath * 2
    line(c, black, 5.6, side * 11, -38, side * 24 + swing * 6, mix(-30, -45, joy), ax, ay)
    oval(c, ax, ay, 5.8, 6.2, black)
    oval(c, ax - 3, ay - 4, 3.6, 3.2, black)
  }
  at(c, 1 + run * 4, -65 + breath - Math.abs(step) * run * 4 - joy * 4, 1, -0.08 + run * 0.06 + upset * -0.09)
  path(c, head, black, '#f8dba7', 1.65)
  path(c, 'M-36 3 Q-37 -20 -14 -32 M-32 8 Q-35 -11 -17 -26 M-27 16 L-31 4 M-7 -60 Q7 -52 5 -43', null, '#42535a', 1.4)
  const blink = !upset && !joy && !still && (t % 4.2 < 0.105 || t % 9.7 < 0.092)
  for (const side of [-1, 1]) {
    const ex = side === -1 ? -8 : 20, ey = side === -1 ? -3 : -7
    if (blink || joy > 0.66) {
      line(c, cream, 3.3, ex - 9, ey, ex, ey - joy * 6, ex + 9, ey)
    } else {
      const r = side === -1 ? 14.6 : 11.2
      oval(c, ex, ey, r + upset, 18.7 + upset, '#fff4cd', null, 0, -0.1)
      const px = ex + (pose.lookX ?? 0.52) * r * 0.6
      const py = ey + (pose.lookY ?? -0.12) * 8
      oval(c, px, py, 4.3 - upset, 7.1 - upset * 2, black)
      oval(c, px + 1, py - 3, 1.15, 1.55, cream)
    }
  }
  if (upset) oval(c, 9, 17, 3, 4, cream)
  if (joy) path(c, 'M3 16 Q10 24 18 14', null, cream, 2)
  c.restore()
  path(c, 'M-21 -47 Q-8 -35 19 -45 L18 -35 Q-6 -26 -23 -40Z', scarfInks[dye], '#761e19', 1.5)
  path(c, 'M-18 -44 Q-7 -36 14 -42', null, '#fff2a273', 2)
  oval(c, -18, -40, 6, 6.7, scarfInks[dye])
  c.restore()
}

export function redactor (c, x, y, t, awake, stunned, moving) {
  shadow(c, x, y, 1.2)
  at(c, x, y)
  const step = t * (moving ? 20 : 4.6)
  const bob = Math.sin(step) * (moving ? 6 : 2.5)
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      const beat = Math.cos(step + i * 2.8) * s * (moving ? 10 : 2)
      const tip = s * (26 + i * 11) + beat
      const drop = -i * 4 - 1 + Math.min(0, beat)
      line(c, '#721f20', 6.5 - i, 1, -29 + bob, (22 + i * 7) * s, -42 + beat + 6 * i, tip, drop, tip + 4 * s, drop - 5)
      line(c, '#ff4b28', 2.3, 2, -30 + bob, (22 + i * 7) * s, -43 + beat + 6 * i, tip, drop)
    }
  }
  at(c, -12, -1 + bob, 1, (stunned ? 0.91 : awake ? 0.30 : 0.42) + Math.sin(t * 4) * 0.044)
  path(c, 'M0 0 L-19 -40 V-140 Q-13 -151 19 -142 L19 -40Z', '#db251d', '#620f19', 4)
  path(c, 'M-17 -41 L-9 -48 V-138 L-17 -140Z', '#fd6740')
  path(c, 'M6 -44 L18 -40 V-137 H6Z', '#941422')
  path(c, 'M-19 -40 L-7 -46 L6 -41 L19 -44 L0 0Z', '#ffd395', '#681718', 2)
  path(c, 'M-7 -46 L2 -19 L6 -41 L19 -44 L3 -8Z', '#d59363')
  path(c, 'M-8 -18 L-3 -20 L8 -17 L0 0Z', '#b91d18')
  path(c, 'M-19 -127 H19 V-113 H-19Z', '#d09454', '#651c14', 2)
  line(c, '#fff1ac', 2, -18, -124, 15, -124)
  line(c, '#691626', 2, -17, -118, 18, -118)
  line(c, '#ffe6a1', 1.8, -12, -109, -13, -73)
  for (let j = 0; j < 5; j++) line(c, '#ff985b', 1, 8, -105 + j * 5, 15, -109 + j * 5)
  path(c, 'M-21 -65 Q-5 -92 23 -67 Q5 -40 -21 -65Z', '#fbd696', '#680f18', 3)
  oval(c, -2, -65, 8.5, 11, '#701726')
  oval(c, -3, -61, 4, 6, '#140e16')
  oval(c, 1, -65, 2.5, 2.5, '#fff3cd')
  if (!awake || stunned) path(c, 'M-23 -70 Q0 -91 23 -68 Q1 -67 -19 -57Z', '#871222')
  if (stunned) path(c, 'M-24 -62 L23 -69 L20 -60 L-25 -53Z', '#6f1c22')
  c.restore()
  if (stunned) {
    for (let i = 0; i < 3; i++) diamond(c, Math.cos(t * 4 + i * TAU / 3) * 25, -93 + Math.sin(t * 4 + i * TAU / 3) * 8, 9, cream)
  } else if (awake) {
    for (let i = -1; i <= 1; i++) line(c, '#ffe3a1', 3.5, -12 + 8 * i, -92 - bob, -22 + 16 * i, -112 - bob - 6 * (1 - Math.abs(i)))
  }
  c.restore()
}

export function door (c, x, y, t, open, sealed) {
  at(c, x, y, 0.98)
  shadow(c, 0, 6, 1.42)
  if (open) halo(c, 0, -35, 108, '#ffbb347d')
  // A pair of uneven stacks, a steep gable and a tiny keystone clock.
  for (const s of [-1, 1]) {
    at(c, s * 37, 0)
    c.scale(s, 1)
    path(c, 'M-9 0 L-7 -85 L-11 -89 L-10 -102 L9 -104 L10 -92 L6 -88 L10 0Z', '#2f5260', ink, 3)
    path(c, 'M7 -91 L1 -91 L-2 -2 L7 -4Z', ink)
    for (let i = 0; i < 6; i++) line(c, '#b9b28c', 1.5, -7, -89 + i * 13, 0, -89 + i * 13)
    c.restore()
  }
  path(c, 'M-41 4 L-40 -67 Q-32 -80 -28 -99 L0 -130 L35 -83 L40 -67 L42 5Z', '#17323b', '#10222c', 3)
  path(c, 'M-50 -62 Q-25 -88 -2 -138 Q27 -87 51 -63 L43 -62 L1 -107 L-45 -61Z', '#d14b2c', '#17232a', 3)
  path(c, 'M-49 -64 L-1 -114 L45 -65 M-35 -58 Q1 -116 35 -55', null, '#ffdb95', 2)
  line(c, ink, 3, -2, -130, -2, -148)
  diamond(c, -2, -146, 10, '#f9c458')
  oval(c, 0, -92, 8, 8, '#141e29', '#ffd77e', 2)
  diamond(c, 0, -92, 6, open ? '#fff7b6' : '#df603d')
  const arch = 'M-25 0 L-25 -52 Q-25 -66 0 -78 Q25 -66 25 -52 L25 0Z'
  const g = c.createLinearGradient(0, -70, 0, 4)
  g.addColorStop(0, open ? '#ffb529' : '#18272b')
  g.addColorStop(1, open ? '#fff7ba' : '#59372b')
  path(c, arch, g, open ? '#fff0ae' : '#d29b5c', 3.5)
  for (let i = 0; i < 4; i++) {
    const s = i % 2 === 0 ? 1 : -1
    const j = Math.floor(i / 2)
    path(c, new Path2D(`M${s * (29 + j * 4)} 0 v-50 q0 -16 ${-s * (19 + j * 2)} -24`), null, '#aa9569', 1.4)
  }
  if (!open) {
    for (let i = -2; i <= 2; i++) line(c, '#b1865d', 1, i * 9, -70 + Math.abs(i) * 6, i * 9, -5)
    path(c, 'M-25 -51 L25 -46 V-38 L-25 -43Z M-25 -14 L25 -19 V-12 L-25 -7Z', '#16303a', '#997048', 1)
    oval(c, 0, -32, 15, 15, sealed ? '#be271f' : '#dd9d43', '#2b2121', 3)
    if (sealed) {
      line(c, cream, 4, -6, -39, 6, -25)
      line(c, cream, 4, 6, -39, -6, -25)
    } else {
      oval(c, 0, -35, 4.5, 4.5, ink)
      path(c, 'M-1 -34 L-5 -24 L5 -24 L1 -34Z', ink)
    }
  } else {
    halo(c, 0, -33, 53, '#ffeb7fc7')
    path(c, 'M-22 -65 L-39 -53 L-36 10 L-22 1Z', '#275160', '#09232a', 2)
    line(c, '#d3924d', 2, -26, -56, -34, -49, -32, 1, -25, -3, -26, -56)
    path(c, 'M-24 1 L-55 33 L57 33 L24 1Z', '#ffcc5866')
    for (let i = 0; i < 5; i++) diamond(c, Math.sin(i * 24) * 16, -7 - ((t * 20 + i * 19) % 52), 3.7, '#ffffdf')
  }
  path(c, 'M-42 -4 L42 -4 L47 5 L-45 6Z M-49 6 L51 5 L55 11 L-52 12Z', open ? '#f8cc7b' : '#738681', ink, 2)
  c.restore()
}

export function sort (c, x, y, t, glyph, night, large) {
  shadow(c, x, y, 0.83)
  const bob = Math.sin(3 * t + 0.12 * x)
  at(c, x, y - 36 + bob * 5, large ? 1.08 : 0.92, -0.078 + bob * 0.04)
  halo(c, 0, 0, 75, night ? '#e1fbffcf' : '#ffcb4fb3')
  // The rescued sorts are nervous little stamped pieces of type.
  for (const s of [-1, 1]) {
    at(c, s * 24, 3, 1, s * 0.19 * Math.sin(10 * t))
    c.scale(s, 1)
    path(c, 'M0 -5 Q9 -24 25 -16 Q24 -9 17 -7 Q24 -1 12 2 Q14 10 2 13Z', '#fff4cc', ink, 2.7)
    path(c, 'M2 -4 L19 -14 M5 0 L15 -4 M4 4 L11 3', null, '#836a51', 1.7)
    c.restore()
  }
  path(c, 'M-27 -31 L29 -33 L33 32 L26 38 L-29 36Z', '#b77726', ink, 4)
  path(c, 'M-29 -34 L28 -33 L28 30 L-30 30Z', night ? '#b8e7dd' : '#ffcf53', '#14202a', 3.5)
  path(c, 'M-25 -29 L23 -28 V25 H-25Z', null, '#fff8ca', 2.5)
  label(c, glyph, -1, 3, '51px Fell, Georgia, serif', ink, ink, 1.7)
  diamond(c, 33, -39, 9 + bob * 3, '#fff6bf')
  diamond(c, -36, 23, 6 - bob * 2.5, '#fff8d1')
  c.restore()
}

export function floret (c, x, y, t) {
  shadow(c, x, y, 0.59)
  at(c, x, y - 20 + Math.sin(t * 3.5) * 4, 1, t * 0.36)
  for (let i = 0; i < 8; i++) {
    c.rotate(TAU / 8)
    path(c, 'M-3 -4 Q-19 -25 0 -29 Q19 -25 3 -4Z', '#ee6a2c', ink, 2.7)
    line(c, '#fff2ad', 1.8, 0, -22, 1, -13)
  }
  oval(c, 0, 0, 12.5, 12.5, '#ffcd56', ink, 3)
  diamond(c, 0, 0, 8, ink)
  c.restore()
}

export function margin (c, x, y, t, on) {
  at(c, x, y)
  const s = 2.6 * Math.sin(t * 3)
  oval(c, 0, 0, 42, 42, '#1c3440', '#a05c37', 2)
  oval(c, 0, 0, 37, 37, '#173943', '#86d6be', 2.5)
  for (let i = 0; i < 2; i++) {
    at(c, 0, 0, 1, PI * i)
    path(c, 'M-35 -6 Q-20 -38 16 -29 Q-9 -29 -17 -21 Q-2 -31 13 -23 Q-8 -25 -21 -13Z', '#529a91')
    diamond(c, -28, 2 + s, 7, '#b8ffda')
    c.restore()
  }
  label(c, '§', 0, 5 + s, '66px Fell, Georgia, serif', on ? '#6d9d93' : '#c0ffdc')
  c.restore()
}

export function nozzle (c, x, y, aim, t) {
  at(c, x, y, 1, (aim - 1) * PI / 2)
  oval(c, 0, 0, 31, 31, '#983624', ink, 3)
  path(c, 'M-29 -20 Q-17 -37 13 -22 L34 -13 L35 13 L6 24 Q-20 31 -30 20 L-16 2Z', '#295665', '#0a1e2b', 4)
  path(c, 'M-17 -21 L-37 -32 L-29 -7 L-39 -2 L-26 18 L-32 33 L-11 22', '#d09953', ink, 2)
  for (const s of [-1, 1]) {
    line(c, '#efa442', 4, 4, s * 21, 29, s * 14)
    oval(c, 2, s * 14, 7, 7, '#ffe8a3', ink, 1.5)
    oval(c, 4, s * 13, 3, 4, ink)
  }
  oval(c, 33, 0, 7, 15 + Math.sin(t * 14), '#002a3c', '#ffbd59', 3)
  c.restore()
}
