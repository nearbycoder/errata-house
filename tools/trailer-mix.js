// Rebuild the film mix from the two trailer performances and the actual
// game sounds. In a float buffer, gain and pan are relative to centre.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const sr = 48000, length = 56 * sr
const stereo = new Float32Array(2 * length)
const cache = new Map()
function decode (file, channels = 1) {
  if (!cache.has(file)) {
    const data = execFileSync('ffmpeg', ['-v', 'error', '-i', resolve(file), '-ar', sr, '-ac', channels, '-f', 'f32le', '-'], { maxBuffer: 40 * 2 ** 20 })
    cache.set(file, new Float32Array(data.buffer, data.byteOffset, data.length / 4))
  }
  return cache.get(file)
}
const dB = gain => Math.pow(10, gain / 20)
function mix (name, sec, gain, pan = 0, speed = 1) {
  const input = decode(name.includes('/') ? name : `site/audio/${name}.mp3`)
  const a = dB(gain) * Math.sqrt(1 - pan)
  const b = dB(gain) * Math.sqrt(1 + pan)
  for (let i = Math.round(sec * sr), t = 0; i < length && t < input.length - 1; i++, t += speed) {
    const k = Math.floor(t), f = t - k
    const sample = input[k] * (1 - f) + input[k + 1] * f
    stereo[2 * i] += a * sample
    stereo[2 * i + 1] += b * sample
  }
}

// Keep the musical rests and let the quartet take over each time the
// Editor runs out of objections. Piecewise gain rides, in dB.
const rides = [
  [0, -4], [4, -4], [4.3, -1], [5.1, -4], [7.7, -4], [8, -2], [8.9, -4],
  [9.3, -6], [12.6, -6], [12.95, -4], [13.63, -7], [15.3, -7], [15.74, -4],
  [16.57, -7], [18.6, -7], [19, -2], [22.75, -2], [23, -7], [26, -7], [26.5, -3],
  [29.3, -3], [29.59, -7], [33.2, -7], [33.52, -2], [34.55, -3.5], [35, -5],
  [36.17, -3], [36.84, -10.7], [41.88, -10.7], [42.3, -5], [42.86, -10.8], [45.87, -10.8],
  [46.56, -1], [49.2, -1], [50, -0.6], [54, 0], [56, 0]
]
const score = decode('production/both-editions.mp3', 2)
for (let i = 0, j = 0; i < length; i++) {
  const t = i / sr
  while (t > rides[j + 1][0]) j++
  const [t0, g0] = rides[j], [t1, g1] = rides[j + 1]
  const gain = dB(g0 + (g1 - g0) * (t - t0) / (t1 - t0))
  stereo[2 * i] = (score[2 * i] || 0) * gain
  stereo[2 * i + 1] = (score[2 * i + 1] || 0) * gain
}

mix('production/annotation.mp3', 0, 5.25)
mix('voice-04', 22.97, 1.1)
mix('voice-06', 29.62, 1.1)
mix('voice-09', 34.54, 0.4)
mix('voice-11', 36.85, 1)
mix('voice-12', 42.92, 1)

const cues = [
  [0, 'book', -9, -0.13, 1.23], [3.03, 'scratch', -1, -0.19],
  [4.15, 'cut', -3], [8.6, 'scrape', -6], [10.6, 'fold', -5, -0.12],
  [11.24, 'slap', -3, 0.29], [12.11, 'bell', 0, 0.38, 1.16],
  [13.79, 'drop', -2, 0.15], [13.81, 'bell', 0, 0.14, 1.37],
  [14.98, 'stamp', -5], [15.44, 'press', 0, -0.24], [16.79, 'press', -3, -0.24],
  [16.85, 'stamp', -6, 0.18], [18.06, 'stamp', -6, 0.17, 0.91],
  [18.66, 'press', -2, -0.2], [19.76, 'scrape', -6, -0.14],
  [20.17, 'cut', -4, -0.19, 1.5], [20.4, 'thump', -4],
  [21.86, 'drop', -2, 0.34], [21.94, 'bell', -1, 0.24, 1.19],
  [22.75, 'scrape', -1], [23.5, 'scratch', -4, 0.22],
  [24.67, 'scrape', -3, -0.08], [25.12, 'fold', -10, -0.09], [25.75, 'slap', -1, 0.19],
  [26.16, 'scrape', -1], [26.54, 'fold', -1], [27.03, 'thump', -3, -0.19, 1.2],
  [27.22, 'slap', -4, -0.17], [27.84, 'drop', -2, 0.18], [28.3, 'cut', -3, 0.16, 0.84],
  [28.63, 'drop', -1, -0.11, 1.26], [29.7, 'bell', -6, 0.27, 1.31],
  [30.28, 'jet', -6, -0.4], [32.09, 'scrape', -6], [33.12, 'fold', -3, -0.21],
  [33.61, 'jet', 1.9, 0.18, 1.28], [33.76, 'slap', 0, 0.32], [33.84, 'thump', -3, 0.31],
  [35.29, 'scratch', -9, 0.12, 1.18],
  [36.84, 'stamp', -6, -0.18], [37.64, 'scrape', -7], [38.2, 'stamp', -7, -0.03, 1.11],
  [39.35, 'book', -12, 0.24, 1.27], [40.09, 'fold', -9], [40.7, 'slap', -4, 0.15],
  [41.68, 'bell', -3, 0.35], [42.43, 'book', -11, 0, 1.2],
  [46.83, 'bell', -2, 0.28, 1.38], [46.91, 'drop', 0, 0.25],
  [49.34, 'stamp', -4], [49.46, 'bell', 0, 0, 0.87],
  [50.22, 'thump', -2, -0.34], [50.46, 'thump', -2, -0.32, 1.17],
  [51.91, 'scratch', -1, -0.27, 1.05], [54.64, 'book', -3, 0, 1.08]
]
for (const t of [42.63, 43.36, 44.13, 45.49, 47.93]) {
  const pan = t < 43 ? -0.24 : t < 44 || t > 45 ? 0.23 : 0
  cues.push([t, 'fold', t < 46 ? -9 : -3, pan, 1.08], [t + 0.61, 'slap', -4, pan, 0.96])
}
for (const [seconds, name, ...args] of cues) mix(name, seconds, ...args)

function steps (pan, times) {
  for (const [i, t] of times.entries()) {
    mix(['tap2', 'tap3', 'tap'][i % 3], t + 0.064, -7 + i % 3, pan, 1.06 - i % 4 * 0.04)
  }
}
steps(-0.22, [5.77, 6.67])
steps(0.24, [11.66, 12.04, 12.57, 12.95, 13.67, 14.51, 14.87])
steps(0.13, [20.63, 20.96, 21.3, 21.77, 22.22])
steps(-0.31, [23.05, 23.47, 24.08, 24.52])
steps(0.18, [26.08, 27.77, 28.98, 29.3, 29.68])
steps(-0.28, [30.34, 30.63, 30.91, 31.38, 31.73])
steps(0, [34.26, 39.76, 40.89, 41.22, 41.52, 44.93, 45.19])
steps(0.16, [46.29, 46.53, 46.78, 47.15, 47.39, 47.63, 48.63, 48.93, 49.24])

mkdirSync('.studio', { recursive: true })
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', sr, '-ac', 2,
  '-i', 'pipe:0', '-af', 'alimiter=limit=0.79:level=0:attack=5:release=90:latency=1,afade=t=out:st=55.87:d=0.13',
  '-t', '56', '-c:a', 'pcm_s24le', '.studio/film.wav'], { input: Buffer.from(stereo.buffer) })
