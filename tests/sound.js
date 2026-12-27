// Tap only the game's Web Audio output, without reading a microphone.
// The analysers are test fixtures. There is no recording code in the game.
import assert from 'node:assert/strict'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from '../tools/serve.js'
import { pages } from '../site/play/story.js'
import { routes } from './checkpoints.js'

const capture = process.argv.includes('--capture')
const { server, url } = await serve()
const browser = await chromium.launch()
const files = ['media/voice.mp3', ...(await readdir('site/audio')).filter(f => f.endsWith('.mp3')).map(f => 'audio/' + f)]
const errors = []

try {
  const p = await browser.newPage()
  p.setDefaultTimeout(9500)
  p.on('pageerror', e => errors.push(e.message))
  await p.addInitScript(record => {
    // Preserve the game's own connections and gains. Also route a copy of
    // each final bus to a meter that outputs silence and an optional capture.
    const connect = AudioNode.prototype.connect
    const taps = window.taps = { samples: [], tracks: [] }
    AudioNode.prototype.connect = function (to, ...args) {
      if (to instanceof AudioDestinationNode) {
        const c = this.context
        if (!taps.bus) {
          const bus = taps.bus = c.createGain()
          taps.sampleRate = c.sampleRate
          const delay = c.createScriptProcessor(1024, 2, 2)
          delay.onaudioprocess = e => {
            let peak = 0, total = 0
            for (let channel = 0; channel < 2; channel++) {
              const samples = e.inputBuffer.getChannelData(channel)
              for (const v of samples) {
                peak = Math.max(peak, Math.abs(v))
                total += v * v
              }
            }
            taps.samples.push({ peak, rms: Math.sqrt(total / 2048) })
          }
          connect.call(bus, delay)
          connect.call(delay, c.destination)
          if (record) {
            const out = c.createMediaStreamDestination()
            connect.call(bus, out)
            const data = []
            const recorder = new MediaRecorder(out.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 })
            recorder.ondataavailable = e => data.push(e.data)
            taps.stop = () => new Promise(resolve => {
              recorder.onstop = async () => {
                const reader = new FileReader()
                reader.onload = () => resolve(reader.result.split(',')[1])
                reader.readAsDataURL(new Blob(data))
              }
              recorder.stop()
            })
            recorder.start()
          }
        }
        connect.call(this, taps.bus)
      }
      return connect.call(this, to, ...args)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      taps.tracks.push([this.buffer.duration, this.loop])
      return start.apply(this, args)
    }
  }, capture)
  await p.goto(url + 'play/')
  await p.locator('#begin:enabled').click()
  const caption = p.locator('#liveCaption')
  await caption.waitFor()
  assert.ok((await caption.textContent()).includes(pages[0].said))
  const keys = { r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', A: '1' }
  for (const [i, step] of [...routes[0]].entries()) {
    await p.waitForTimeout(i === 0 ? 1020 : i === 2 ? 1420 : i === 3 ? 1110 : 545)
    await p.keyboard.press(keys[step])
    if (i === 3) {
      await p.locator('#liveCaption.reply').waitFor()
      assert.ok((await caption.textContent()).includes(pages[0].reply))
    }
  }
  await p.locator('[data-do=starter]').click()
  await p.locator('[data-do=next]').click()
  await caption.waitFor()
  assert.ok((await caption.textContent()).includes(pages[1].said))
  await p.waitForTimeout(4400)
  const stats = await p.evaluate(() => {
    const { samples, tracks } = window.taps
    return {
      peak: Math.max(...samples.map(e => e.peak)),
      heard: samples.filter(s => s.rms > 0.0005).length / samples.length,
      music: tracks.filter(a => a[1]).length, speech: tracks.filter(a => !a[1] && a[0] > 2.5).length,
      sfx: tracks.filter(a => a[0] < 2.5).length
    }
  })
  console.log('Opening mix', stats)
  assert.ok(stats.peak > 0.07 && stats.peak < 1)
  assert.ok(stats.heard > 0.75)
  assert.ok(stats.sfx >= 14 && stats.music >= 1 && stats.speech === 2)
  if (capture) {
    await mkdir('.studio/captures', { recursive: true })
    await writeFile('.studio/captures/opening.webm', Buffer.from(await p.evaluate(() => window.taps.stop()), 'base64'))
  }
  await p.keyboard.press('m')
  await p.waitForTimeout(445)
  const muted = await p.evaluate(() => window.taps.samples.slice(-10).every(n => n.peak === 0))
  assert.ok(muted)
  await p.keyboard.press('m')
  await p.waitForTimeout(900)
  assert.ok(await p.evaluate(() => window.taps.samples.slice(-10).some(n => n.peak > 0.001)))
  const results = await p.evaluate(async paths => {
    const c = window.taps.bus.context
    const rows = []
    for (const file of paths) {
      const r = await fetch('../' + file)
      if (!r.ok) throw Error(file)
      const b = await c.decodeAudioData(await r.arrayBuffer())
      let peak = 0
      const samples = b.getChannelData(0)
      for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]))
      rows.push({ file, peak, duration: b.duration, channels: b.numberOfChannels })
    }
    return rows
  }, files)
  assert.equal(results.length, 35)
  for (const row of results) {
    assert.ok(row.peak > 0.01 && row.peak < 1, JSON.stringify(row))
    assert.ok(row.duration > 0.14)
    if (row.duration > 60) assert.equal(row.channels, 2)
  }
  assert.deepEqual(errors, [])
  console.log('All 35 game recordings decoded. Captions, written response, mute and unmute passed.')
} finally {
  await browser.close()
  server.close()
}
