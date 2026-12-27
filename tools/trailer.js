// The film is cut at 30 frames per second. Apart from its two woodcuts and
// the title, every shot comes from tools/capture.js. Camera instructions
// below use the game's 1280 × 720 viewport, recorded with 1.5× supersampling.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { rng } from '../site/play/woodcut.js'

const width = 1280, height = 720, fps = 30
const scratch = '.studio/captures/film/'
const frame = createCanvas(width, height)
const g = frame.getContext('2d')
const paper = '#f7dfb0', ink = '#122733', pencil = '#b93217'
const load = name => loadImage('site/media/' + name + '.webp')
const [river, home, cover] = await Promise.all(['river', 'home', 'cover'].map(load))
const fonts = {
  Fell: 'im-fell-english-400-normal', Italic: 'im-fell-english-400-italic',
  Body: 'alegreya-700-normal', Hand: 'caveat-600-normal'
}
for (const [name, file] of Object.entries(fonts)) {
  if (!GlobalFonts.registerFromPath('site/fonts/' + file + '.woff2', name)) throw Error('Missing font ' + name)
}
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
const go = (t, a, b) => ease((t - a) / (b - a))
const mix = (a, b, f) => a + (b - a) * f

function line (x, y, u, v, size, colour = ink) {
  g.strokeStyle = colour; g.lineWidth = size
  g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke()
}
function print (text, face, size, x, y, colour = ink, stroke = 0) {
  g.textBaseline = 'alphabetic'
  g.textAlign = 'center'
  g.font = size + 'px ' + face
  if (stroke) { g.strokeStyle = colour; g.lineWidth = stroke; g.strokeText(text, x, y) }
  g.fillStyle = colour
  g.fillText(text, x, y)
}
function star (x, y, size, colour = pencil) {
  g.save()
  g.translate(x, y)
  for (let j = 0; j < 4; j++) {
    g.rotate(Math.PI / 4)
    line(-size, 0, size, 0, size * 0.22, colour)
  }
  g.restore()
}
function ornament (x, y, w) {
  for (const dir of [-1, 1]) {
    line(x + dir * 30, y - 2, x + dir * w, y - 2, 1.3)
    line(x + dir * 30, y + 3, x + dir * w, y + 3, 0.9)
  }
  star(x, y, 11)
}

function stock () {
  const c = createCanvas(width, height), ctx = c.getContext('2d')
  const random = rng(1471), sheet = ctx.createImageData(width, height)
  for (let i = 0; i < width * height; i++) {
    const x = i % width, y = Math.floor(i / width)
    const fade = Math.pow(Math.hypot((x - 640) / 740, (y - 360) / 440), 2)
    const k = (random() + random() + random() - 1.5) * 12 - 11 * fade
    sheet.data.set([255 + k, 235 + k, 197 + k, 255], i * 4)
  }
  ctx.putImageData(sheet, 0, 0)
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = i % 2 ? '#aa65352c' : '#ffeecea6'
    ctx.fillRect(random() * width, random() * height, 0.5 + 3.5 * random(), random() * 1.1)
  }
  return c
}
const vellum = stock()

function stroke (x, y, u, v, progress, size = 16) {
  const random = rng(53)
  for (let j = 0; j < 40; j++) {
    const r = (random() - 0.5) * size, start = random() * 0.027
    const end = progress - random() * 0.017
    if (end <= start) continue
    let a = x + start * (u - x), b = y + start * (v - y) + r
    const tone = ['#cc2d14b3', '#9120158c', '#ee32165c'][j % 3]
    for (let i = 1; i <= 16; i++) {
      const f = mix(start, end, i / 16)
      const dx = mix(x, u, f)
      const dy = mix(y, v, f) + r + Math.sin(f * 5) * 6 + random() * 2
      line(a, b, dx, dy, 0.7 + random() * 1.22, tone)
      a = dx; b = dy
    }
  }
}

function opening (t) {
  g.save()
  const z = 1 + 0.048 * go(t, -0.8, 4.9)
  g.translate(473, 345); g.scale(z, z); g.translate(-473, -345)
  g.drawImage(vellum, 0, 0)
  g.save()
  g.globalCompositeOperation = 'multiply'
  g.drawImage(river, 616, 145, 570, 380)
  g.restore()
  g.strokeStyle = '#482719ac'; g.lineWidth = 1.2
  g.strokeRect(609, 138, 584, 394)
  g.strokeRect(605, 134, 592, 402)
  print('Mara Vale, surveyor', 'Italic', 27, 901, 582, '#63361e')
  g.strokeStyle = '#482719ac'
  g.lineWidth = 1.8; g.strokeRect(44, 41, 1192, 638)
  g.lineWidth = 0.9; g.strokeRect(49, 46, 1182, 628)
  for (const j of [1, -1]) for (const k of [1, -1]) star(640 + j * 580, 360 + k * 303, 9)
  const x = 347
  ornament(x, 157, 139)
  print('T H E', 'Body', 28, x, 210, pencil)
  print('True History', 'Fell', 83, x, 300)
  print('of the', 'Italic', 40, x, 366, '#63361e')
  print('Vale Family', 'Fell', 91, x, 454)
  ornament(x, 534, 152)
  print('First edition', 'Italic', 29, x, 591)
  stroke(101, 443, 594, 409, go(t, 3.02, 3.32))
  stroke(595, 434, 99, 419, go(t, 3.34, 3.67), 10)
  g.restore()
}

function denial (t) {
  g.drawImage(vellum, 0, 0)
  g.save()
  g.globalCompositeOperation = 'multiply'
  const z = 0.985 + 0.052 * go(t, 34.74, 36.61)
  g.translate(640, 360); g.scale(z, z)
  g.drawImage(home, -559, -354, 1118, 746)
  g.restore()
  stroke(181, 127, 1093, 435, go(t, 35.29, 35.53), 25)
  stroke(1092, 60, 155, 464, go(t, 35.54, 35.77), 27)
}

function title (t) {
  g.save()
  const z = 1 + 0.042 * go(t, 49.6, 55.85)
  g.translate(454, 287); g.scale(z, z); g.translate(-454, -287)
  g.drawImage(cover, 0, 0, width, height)
  g.save()
  g.translate(292, 179); g.rotate(-0.032)
  const stamp = (name, at, size, y) => {
    const a = go(t, at, at + 0.133)
    if (!a) return
    g.save()
    g.globalAlpha = a
    g.translate(0, y + 3 * Math.sin((t - at) * 40) * (1 - go(t, at + 0.09, at + 0.25)))
    g.scale(1.17 - 0.17 * a, 1.17 - 0.17 * a)
    print(name, 'Fell', size, 2.2, 2.2, '#d67546', 1.5)
    print(name, 'Fell', size, 0, 0, ink, 1.5)
    g.restore()
  }
  g.globalAlpha = go(t, 50.29, 50.73)
  print('A   F O L D A B L E   F A M I L Y   H I S T O R Y', 'Body', 18, 0, -114, '#842812')
  g.globalAlpha = 1
  stamp('ERRATA', 50.12, 106, -12)
  stamp('HOUSE', 50.34, 117, 83)
  g.globalAlpha = go(t, 50.75, 51.23)
  print('Play free in your browser', 'Italic', 35, 0, 136)
  g.globalAlpha = go(t, 51.15, 51.64)
  print('nearbycoder.github.io/errata-house/', 'Body', 24.5, 0, 178, '#892919')
  g.restore()
  stroke(86, 380, 487, 377, go(t, 51.96, 52.48), 3.3)
  g.restore()
}


// A new page curls in from the right. The narrow exposed back is lit
// from above and casts a moving penumbra onto the outgoing shot.
function turn (p, draw) {
  const f = ease(p), x = mix(1510, -240, f)
  const curl = Math.sin(f * Math.PI)
  const edge = y => x + (y - 360) * 0.13 - Math.sin(y / 720 * Math.PI) * 42 * curl
  const gradient = g.createLinearGradient(x - 114, 360, x + 135, 360)
  gradient.addColorStop(0, '#120a0a00'); gradient.addColorStop(0.55, '#120a0ad6'); gradient.addColorStop(1, '#120a0a00')
  g.fillStyle = gradient; g.fillRect(x - 115, 0, 255, 720)
  g.save()
  g.beginPath()
  g.moveTo(1281, -1)
  for (let y = -1; y < 731; y += 9) g.lineTo(edge(y), y)
  g.lineTo(1281, 721); g.closePath(); g.clip()
  draw()
  for (let y = -1; y < 721; y += 2) {
    const a = edge(y), b = a + curl * (146 - y * 0.105) + 1
    const shade = g.createLinearGradient(a, 0, b, 0)
    shade.addColorStop(0, '#a26532'); shade.addColorStop(0.18, '#fff4d7')
    shade.addColorStop(0.79, paper); shade.addColorStop(1, '#a56330')
    g.fillStyle = shade; g.fillRect(a - 1, y, b - a + 1.25, 2.2)
  }
  g.restore()
}

// Each row is [time, zoom, aim x, aim y]. Movement holds at either
// endpoint. The camera never reveals a region beyond the browser capture.
const cameras = [
  [4.4, [[4.4, 2.36, 376, 303], [6.5, 2.22, 438, 288], [8.43, 1.58, 625, 334], [9.7, 1.58, 640, 334],
    [10.57, 1, 640, 360], [11.41, 1, 640, 360], [12.11, 1.93, 807, 286], [15.47, 2.17, 859, 296]]],
  [15.5, [[15.5, 1.68, 640, 238], [17.61, 1.48, 640, 271], [19.59, 1.41, 640, 278]]],
  [19.6, [[19.6, 1.94, 587, 404], [20.4, 1.94, 624, 404], [21.19, 1.94, 768, 397], [22.8, 1.86, 845, 305]]],
  [22.8, [[22.8, 1.95, 512, 285], [24.46, 1.83, 521, 305], [25.05, 1.63, 642, 324],
    [25.83, 1.61, 654, 324], [26.48, 1.75, 693, 310], [27.6, 1.8, 633, 307]]],
  [27.6, [[27.6, 2.06, 710, 303], [28.29, 2.12, 695, 317], [28.95, 2.08, 665, 389], [30.2, 1.97, 714, 395]]],
  [30.2, [[30.2, 1.66, 582, 321], [31.77, 1.58, 632, 328], [33.04, 1.58, 634, 328],
    [33.78, 1.69, 665, 307.5], [34.9, 1.77, 702, 298]]],
  [36.3, [[36.3, 2.1, 630, 270], [37.56, 2.03, 632, 278], [39.6, 1.8, 640, 300]]],
  [39.6, [[39.6, 1.65, 593, 362], [40.83, 1.75, 665, 348], [42.4, 2.02, 805, 390]]],
  [42.4, [[42.4, 1, 640, 360], [44.72, 1, 640, 360], [45.42, 1.66, 673, 324],
    [46.89, 1.92, 748, 285], [48.55, 1.87, 672, 293], [49.98, 2.04, 642, 275]]]
]
function shot (img, t) {
  const stops = cameras.findLast(([start]) => t >= start)[1]
  const j = stops.findLastIndex(a => t >= a[0])
  const a = stops[j], b = stops[j + 1] || a
  const f = a === b ? 0 : go(t, a[0], b[0])
  const z = mix(a[1], b[1], f)
  const w = width / z, h = height / z
  const x = clamp(mix(a[2], b[2], f) - w / 2, 0, width - w)
  const y = clamp(mix(a[3], b[3], f) - h / 2, 0, height - h)
  const ratio = img.width / width
  g.drawImage(img, x * ratio, y * ratio, w * ratio, h * ratio, 0, 0, width, height)
}

const indices = process.argv.slice(2).map(Number).filter(Number.isInteger)
const render = !indices.length
const output = process.argv.includes('--proof') ? '.studio/print.mp4' : 'site/media/trailer-720.mp4'
const firstShot = await loadImage(scratch + '132.jpg')
const finalShot = await loadImage(scratch + '1499.jpg')
async function draw (n) {
  const t = n / fps
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  if (n < 132) {
    opening(t)
    if (t >= 4.03) turn((t - 4.03) / 0.37, () => shot(firstShot, 4.4))
  } else if (n >= 1047 && n < 1089) denial(t)
  else if (n >= 1500) {
    if (t < 50.19) {
      shot(finalShot, 49.98)
      turn((t - 49.8) / 0.39, () => title(t))
    } else title(t)
    if (t > 55.12) {
      g.save()
      g.globalAlpha = go(t, 55.12, 55.86)
      g.fillStyle = '#07141b'; g.fillRect(0, 0, width, height)
      g.restore()
    }
  } else {
    const img = await loadImage(scratch + n + '.jpg')
    shot(img, t)
    if (t > 49.8) turn((t - 49.8) / 0.39, () => title(t))
  }
}

if (render) {
  const process = spawn('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', '1280x720', '-r', '30', '-i', 'pipe:0', '-i', '.studio/film.wav',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-color_primaries', 'bt709',
    '-colorspace', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-threads', '5',
    '-crf', '21', '-profile:v', 'high', '-level', '3.1', '-preset', 'slow', '-g', '60',
    '-maxrate', '3850k', '-bufsize', '6M', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
    '-movflags', '+faststart', '-map_metadata', '-1', '-metadata', 'title=Errata House', output
  ], { stdio: ['pipe', 'ignore', 'inherit'] })
  const done = once(process, 'close')
  for (let i = 0; i < fps * 56; i++) {
    await draw(i)
    if (!process.stdin.write(frame.data())) await once(process.stdin, 'drain')
    if (i % 90 === 0) console.log('Composing second', i / fps)
  }
  process.stdin.end()
  const [code] = await done
  if (code) throw Error('The encoder exited with ' + code)
} else {
  await mkdir('.studio/stills', { recursive: true })
  for (const i of indices) {
    await draw(i)
    await writeFile('.studio/stills/' + i + '.jpg', await frame.encode('jpeg', 95))
  }
}
