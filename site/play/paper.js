import { xy, adjacent, mirror } from './core.js'
import { at, path, line, oval, label, diamond, rng, ink, PI, smooth } from './woodcut.js'

export const tones = ['#c34a2b', '#176b72', '#7d4161']
export const lightTones = ['#ff936a', '#74ddcf', '#ffabd0']
const vellum = [
  ['#ffedbf', '#ffe4ac', '#edbd79'],
  ['#ffcf8c', '#ffb876', '#d9754d'],
  ['#c8e6d0', '#9ed4c7', '#56a79c'],
  ['#f8dbcd', '#efb9c1', '#b97a92'],
  ['#ffe88c', '#ffd15d', '#cc8334']
]
const nightPaper = [
  ['#d5e2de', '#adc9c5', '#779fa6'],
  ['#ffc49b', '#ed9c7d', '#c97868'],
  ['#c3f8e2', '#7bdbc7', '#438e8c'],
  ['#f8d9e9', '#ceafb7', '#a980a9'],
  ['#fff4ae', '#edbe66', '#c8813e']
]

// Fixed plate, drawn from fresh fibres once on entry. Retain alpha outside
// the cut edge so the library can be seen through every real gap.
function sheet (bounds, res) {
  const canvas = document.createElement('canvas')
  const [x, y, w, h] = bounds
  canvas.width = Math.ceil(w * res)
  canvas.height = Math.ceil(h * res)
  const c = canvas.getContext('2d')
  c.scale(res, res)
  c.translate(-x, -y)
  c.lineCap = c.lineJoin = 'round'
  return { canvas, c, x, y, w, h }
}

function deckle (c, x, y, d, shade, contrast) {
  at(c, x + 50, y + 50, 1, d * PI / 2)
  line(c, '#402b22', 3.8, -50, -50, 50, -50)
  line(c, '#fff5d5bd', 2.5, -48, -47, 47, -47)
  line(c, shade, contrast ? 3 : 1.6, -48, -42, 49, -42)
  line(c, shade, 0.85, -46, -39, 46, -39)
  for (let i = -48; i < 47; i += 5) {
    const h = 1.4 + (i % 4)
    line(c, '#442b2161', 0.84, i, -47, i + 1.4, -47 + h)
  }
  path(c, 'M-14 -42 L-4 -43 L0 -46 L4 -43 L14 -42 L0 -40Z', shade)
  c.restore()
}

let grain
function grainPattern () {
  if (grain) return grain
  const tile = document.createElement('canvas')
  tile.width = tile.height = 384
  const ctx = tile.getContext('2d')
  const r = rng(1972)
  const pixels = ctx.createImageData(384, 384)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = r() > 0.49 ? 255 : 28
    pixels.data[i] = v; pixels.data[i + 1] = v; pixels.data[i + 2] = v
    pixels.data[i + 3] = r() ** 2 * 39
  }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 1300; i++) {
    const x = r() * 384, y = r() * 384
    line(ctx, r() < 0.5 ? '#65412226' : '#fff7e551', 0.72, x, y, x + r() * 6 - 2, y + r() * 4 - 2)
  }
  grain = ctx.createPattern(tile, 'repeat')
  return grain
}

const lines = [
  'the flood · ninth day', 'thence by the river', 'at their own expense',
  'given under my hand', 'M. & I.    Vale   •', 'a house of good repute',
  'found in the margin', 'three names removed', 'here we struck a line',
  'the lower stair', 'and all who lived', 'again, and again', 'witness the bearer'
]
function ornament (c, x, y, which, accent, r, contrast) {
  at(c, x + 50, y + 50)
  c.rotate((r() - 0.5) * 0.049)
  c.globalAlpha = contrast ? 0.05 : 0.145
  const col = '#66452f'
  if (which === 4) {
    path(c, 'M-40 -40 L40 40 M-40 40 L40 -40 M-40 -34 L34 40 M-34 -40 L40 34 M-34 40 L40 -34 M-40 34 L34 -40', null, col, 1.5)
  } else {
    const start = Math.floor(r() * lines.length)
    for (let i = 0; i < 5; i++) label(c, lines[(start + i) % lines.length], 0, -25 + 13 * i, 'italic 8.7px Fell, Georgia, serif', col)
    if (r() < 0.31) {
      line(c, '#aa2718', 2.6, -38, -7, 36, -13)
      line(c, '#aa2718', 1.4, -30, -11, 38, -8)
    }
  }
  c.globalAlpha = contrast ? 0.72 : 0.45
  oval(c, 0, 0, 4.6, 4.6, accent)
  if (which && which !== 4) {
    oval(c, 0, 0, 11, 11, null, accent, 1.75)
    for (let i = 0; i < 4; i++) {
      c.rotate(PI / 2)
      diamond(c, 0, -17, 5.2, accent)
    }
  }
  c.restore()
}

export function makePlate (s, cells, which, res, contrast) {
  const corners = cells.map(xy)
  const xs = corners.map(p => p[0] * 100), ys = corners.map(p => p[1] * 100)
  const x0 = Math.min(...xs), y0 = Math.min(...ys)
  const w = Math.max(...xs) - x0 + 100, h = Math.max(...ys) - y0 + 100
  const bounds = [x0, y0, w, h]
  const p = sheet(bounds, res), { c } = p
  const cut = new Path2D()
  for (let i = 0; i < cells.length; i++) cut.rect(xs[i] - 0.25, ys[i] - 0.25, 100.5, 100.5)
  const rand = rng(1801 + s.page * 111 + which * 57)
  const colours = (s.page < 16 ? vellum : nightPaper)[which]
  const outline = which > 0 && which < 4 ? tones[which - 1] : which === 4 ? '#945626' : '#795338'
  const g = c.createLinearGradient(x0, y0, x0 + w * 0.22, y0 + h)
  g.addColorStop(0, colours[0])
  g.addColorStop(0.54, colours[1])
  g.addColorStop(1, colours[2])
  c.fillStyle = g
  c.fill(cut)
  c.clip(cut)
  const seams = []
  for (let j = 0; j < cells.length; j++) {
    const x = xs[j], y = ys[j], cell = cells[j]
    if (rand() > 0.5) {
      c.fillStyle = '#fff8db26'; c.fillRect(x, y, 100, 100)
    }
    ornament(c, x, y, which, outline, rand, contrast)
    for (let d = 0; d < 4; d++) {
      if (!cells.includes(adjacent(cell, d))) {
        seams.push([x, y, d])
        const facing = d === 0 || d === 3
        at(c, x + 50, y + 50, 1, d * PI / 2)
        const burn = c.createLinearGradient(0, -50, 0, -22)
        burn.addColorStop(0, facing ? '#fff6def2' : '#99430e5c')
        burn.addColorStop(1, '#d09f5c00')
        c.fillStyle = burn; c.fillRect(-50, -50, 100, 28)
        c.restore()
      } else if (d < 2) {
        at(c, x + 50, y + 50, 1, d * PI / 2)
        c.setLineDash([4, 5])
        line(c, contrast ? '#40372add' : '#743b2178', contrast ? 2.8 : 1.5, -46, -50, 46, -50)
        c.restore()
      }
    }
    const corner = !cells.includes(adjacent(cell, 0)) && !cells.includes(adjacent(cell, 3))
    if (corner && !which && rand() < 0.85) {
      // Dog ear. Catch a little light on the reverse side.
      path(c, new Path2D(`M${x} ${y + 22} l22 -22 l2 24Z`), '#ad5d2e79')
      path(c, new Path2D(`M${x} ${y + 22} l22 -22 v22Z`), '#fff3d1', '#a26d46', 1.1)
    }
  }
  for (const [x, y, d] of seams) deckle(c, x, y, d, outline, contrast)
  c.fillStyle = grainPattern()
  c.fillRect(x0, y0, w, h)
  p.cut = cut; p.seams = seams; p.cells = cells
  return p
}

function drawBinding (c, p, rand, night) {
  // A stack of engraved leaves beneath every exposed lower edge.
  for (const [x, y, d] of p.seams) {
    if (d !== 2 && d !== 1) continue
    const nn = d === 2
    const bx = x + (nn ? 0 : 100), by = y + (nn ? 100 : 0)
    at(c, bx, by)
    const face = nn ? 'M0 0H100L105 23H5Z' : 'M0 0V100L5 123V23Z'
    path(c, face, nn ? '#a4724b' : '#5e493c', '#0b1723', 3)
    if (nn) {
      for (let j = 0; j < 13; j++) {
        const v = j * 1.5
        line(c, j % 3 === 1 ? '#e6c180' : '#603918', rand() * 1.2 + 0.5, v / 4, v, 100 + v / 4, v + rand() * 0.8)
      }
      line(c, '#573123', 6, 6, 21, 104, 21)
      line(c, night ? '#22939c' : '#bb4626', 2.3, 6, 20, 104, 20)
      for (let i = 0; i < 12; i++) {
        const k = rand() * 97
        line(c, '#66382373', 1.4, 4 + k, 18, k + 1, 8)
      }
      if (rand() < 0.15) {
        path(c, 'M58 10 L82 10 L88 55 L73 46 L65 56Z', night ? '#477c84' : '#b72d19', ink, 1.7)
        line(c, '#f4ac59', 1, 61, 12, 68, 47)
      }
    }
    c.restore()
  }
}

export function bind (s, res, contrast) {
  const cells = [], bridges = []
  s.floor.forEach((v, i) => {
    if (v === 1) cells.push(i)
    if (v === 5) bridges.push(i)
  })
  const plates = [makePlate(s, cells, 0, res, contrast)]
  if (bridges.length) plates.push(makePlate(s, bridges, 4, res, contrast))
  const paper = sheet([-70, -70, 1240, 895], res), { c } = paper
  for (const p of plates) {
    c.save()
    c.translate(6, 29)
    c.shadowColor = '#000813eb'; c.shadowBlur = 28 * res
    c.shadowOffsetY = 13 * res
    path(c, p.cut, '#07131dd9', '#090e16', 7)
    c.restore()
    drawBinding(c, p, rng(655 + s.page), s.page >= 16)
    c.drawImage(p.canvas, p.x, p.y, p.w, p.h)
  }
  const leaves = []
  s.hinges.forEach((hinge, k) => {
    if (!hinge) return
    const cells = s.paper.flatMap((ch, i) => ch === 'abc'[k] ? [i] : [])
    const plate = makePlate(s, cells, k + 1, res, contrast)
    plate.hinge = hinge
    plate.axis = Math.abs(hinge) * 100
    plate.k = k
    plate.sign = (hinge > 0 ? plate.x : plate.y) >= plate.axis ? 1 : -1
    plate.extent = hinge > 0 ? plate.w : plate.h
    plate.landed = cells.map(q => mirror(q, hinge))
    leaves.push(plate)
  })
  return { paper, leaves }
}

// Integrate a flexing hinge along its arc length. The free edge trails
// the spine. Local panel angles converge to 0 or pi at either endpoint.
// This same function places each rider, the nozzle and its projected shadow.
export function bend (p, fraction, pitch = 0.65) {
  const a = PI * fraction
  const curl = Math.sin(a) * 0.58
  return (x, y) => {
    const horizontal = p.hinge > 0
    const r = (horizontal ? x : y) - p.axis
    const k = curl * Math.abs(r) / p.extent
    const flat = k < 1e-5 ? Math.cos(a) : (Math.sin(a) - Math.sin(a - k)) / k
    const high = k < 1e-5 ? Math.sin(a) : (Math.cos(a - k) - Math.cos(a)) / k
    const h = Math.abs(r) * high
    return {
      x: horizontal ? p.axis + r * flat : x,
      y: horizontal ? y : p.axis + r * flat,
      z: h, pitch, facing: Math.cos(a - k)
    }
  }
}

export const project = p => ({ x: p.x + p.z * 0.11, y: p.y - p.z * p.pitch })
function moveShadow (c, p, bent, u) {
  const shade = new Path2D()
  for (const q of p.cells) {
    const [x, y] = xy(q)
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const pt = bent((x + i) * 100, (y + j) * 100)
      const sx = pt.x + 5 + pt.z * 0.39, sy = pt.y + 10 + pt.z * 0.28
      if (!i && !j) shade.moveTo(sx, sy)
      else shade.lineTo(sx, sy)
    }
    shade.closePath()
  }
  c.save()
  c.globalAlpha *= 0.75 - Math.sin(u * PI) * 0.42
  c.shadowColor = '#06121fe0'
  c.shadowBlur = c.getTransform().a * (9 + 22 * Math.sin(u * PI))
  path(c, shade, '#09141bc4', '#1d1814', 4)
  c.restore()
}

export function lift (c, p, amount, reduced, pitch) {
  const u = reduced ? Math.round(amount) : smooth(amount)
  const bent = bend(p, u, pitch)
  const horizontal = p.hinge > 0
  moveShadow(c, p, bent, u)
  if (u === 0 || u === 1) {
    c.save()
    if (u) {
      if (horizontal) { c.translate(p.axis * 2, 0); c.scale(-1, 1) }
      else { c.translate(0, p.axis * 2); c.scale(1, -1) }
    }
    c.translate(0, u && !horizontal ? 3 : -3)
    path(c, p.cut, '#f2daae', '#573323', 3.5)
    c.drawImage(p.canvas, p.x, p.y, p.w, p.h)
    c.restore()
    return bent
  }

  const across = horizontal ? p.h : p.w
  const n = Math.max(8, Math.round(p.extent / 4))
  const step = p.extent / n
  const toScreen = i => project(bent(p.x + (horizontal ? i * step : 0), p.y + (horizontal ? 0 : i * step)))
  // Narrow texture strips are affine in their local tangent. Paint from the
  // hinge to the free edge, including the thin card stock seen edge-on.
  for (let i = 0; i < n; i++) {
    const j = p.sign > 0 ? i : n - i - 1
    const f = toScreen(j), g = toScreen(j + 1)
    const xx = (g.x - f.x) / step, yy = (g.y - f.y) / step
    const side = horizontal ? xx : yy
    if (Math.abs(side) < 0.012) continue
    c.save()
    if (horizontal) c.transform(xx, yy, 0, 1, f.x, f.y - 3)
    else c.transform(1, 0, xx, yy, f.x, f.y - 3)
    const sw = horizontal ? p.canvas.width / n : p.canvas.width
    const sh = horizontal ? p.canvas.height : p.canvas.height / n
    const extra = Math.min(5, 1.2 / Math.abs(side))
    const dw = horizontal ? step + extra : across, dh = horizontal ? across : step + extra
    c.drawImage(p.canvas, horizontal ? j * sw : 0, horizontal ? 0 : j * sh, sw, sh, 0, 0, dw, dh)
    c.globalAlpha = Math.sin(u * PI) * (0.18 + 0.24 * (i / n))
    c.fillStyle = side > 0 ? '#ffffe9' : '#552918'
    c.fillRect(0, 0, dw, dh)
    c.globalAlpha = 0.6
    c.fillStyle = '#502a19'
    c.fillRect(horizontal ? 0 : dw - 2.2, horizontal ? dh - 2.2 : 0, horizontal ? dw : 2.2, horizontal ? 2.2 : dh)
    c.restore()
  }
  return bent
}
