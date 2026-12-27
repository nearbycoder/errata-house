// Record a deterministic sequence of real browser frames for the launch film.
// Run "node tests/journey.js --paced --capture" first. These are snapshots
// written in a normal playthrough. No test-only controls ship in the game.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from './serve.js'
import { SAVE_KEY } from '../site/play/core.js'

const base = '.studio/captures'
const frames = base + '/film'
const rate = 30
const buttons = { u: 'ArrowUp', r: 'ArrowRight', d: 'ArrowDown', l: 'ArrowLeft', A: '1', B: '2', C: '3', '@': 'e' }
const cuts = [
  // [first second, exclusive last second, page, setup, timed keys]
  [4.4, 15.5, 1, [], [
    [5.77, 'r'], [6.67, 'u'], [8.61, 'v'], [10.63, 'A'], [11.66, 'u'],
    [12.04, 'r'], [12.57, 'd'], [12.95, 'd'], [13.67, 'l'], [14.51, 'r'], [14.87, 'r']
  ]],
  [15.5, 19.6, 8, ['~press'], [[16.83, ':buy-2'], [18.05, ':buy-3']]],
  [19.6, 22.8, 8, ['p', ':buy-2', 'Escape', 'b', ':open-0', 'rrdd'], [
    [19.83, 'x'], [20.2, 'r'], [20.63, 'r'], [20.96, 'r'], [21.3, 'u'], [21.77, 'u'], [22.22, 'r']
  ]],
  [22.8, 27.6, 4, ['uuru'], [
    [23.05, 'u'], [23.47, 'u'], [24.08, 'd'], [24.52, 'd'], [25.13, 'A'],
    [26.08, 'r'], [26.58, 'A']
  ]],
  [27.6, 30.2, 3, ['uuruurddlA'], [
    [27.77, 'r'], [28.4, '@'], [28.98, 'r'], [29.3, 'r'], [29.68, 'd']
  ]],
  [30.2, 34.9, 8, ['rruu'], [
    [30.34, 'u'], [30.63, 'u'], [30.91, 'l'], [31.38, 'd'], [31.73, 'd'],
    [32.08, 'v'], [33.13, 'A'], [34.26, 'r']
  ]],
  [36.3, 39.6, 25, ['p', ':atlas', ':district-0'], [
    [36.83, ':sign-0'], [37.63, ':district-3'], [38.18, ':sign-3']
  ]],
  [39.6, 42.4, 11, ['rdA@rrll@rruulAudABCBruC'], [
    [39.76, 'd'], [40.08, 'B'], [40.89, 'd'], [41.22, 'r'], [41.52, 'r']
  ]],
  [42.4, 50.0, 12, ['llluuuuuurdd'], [
    [42.64, 'A'], [43.38, 'B'], [44.14, 'C'], [44.93, 'r'], [45.19, 'r'], [45.51, 'B'],
    [46.29, 'u'], [46.53, 'u'], [46.78, 'r'], [47.15, 'd'], [47.39, 'd'], [47.63, 'l'],
    [47.92, 'B'], [48.63, 'l'], [48.93, 'u'], [49.24, 'u']
  ]]
]
const selectors = process.argv.slice(2).map(Number).filter(Number.isFinite)
const draft = process.argv.includes('--draft')
const { server, url } = await serve()
const browser = await chromium.launch()
try {
  await mkdir(frames, { recursive: true })
  for (const [shot, [start, end, n, prep, actions]] of cuts.entries()) {
    if (selectors.length && !selectors.includes(shot)) continue
    const saved = JSON.parse(await readFile(base + '/journey/start-' + String(n).padStart(2, '0') + '.json'))
    const p = await browser.newPage({
      viewport: { width: 1280, height: 720 }, deviceScaleFactor: draft ? 1 : 1.5
    })
    const errors = []
    p.on('pageerror', e => errors.push(String(e)))
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    p.setDefaultTimeout(5000)
    await p.addInitScript(([k, snapshot]) => { localStorage.setItem(k, JSON.stringify(snapshot)) }, [SAVE_KEY, saved])
    await p.clock.install({ time: new Date(saved.at - 3000) })
    await p.clock.pauseAt(new Date(saved.at))
    await p.goto(url + 'play/', { waitUntil: 'networkidle' })
    await p.evaluate(() => document.fonts.ready)
    const readState = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).state, SAVE_KEY)
    const press = async key => {
      const before = await readState()
      if (key.startsWith(':') || key.startsWith('~')) {
        const root = key.startsWith('~') ? '#hud' : '#panel'
        await p.locator(root + ' [data-do="' + key.slice(1) + '"]').last().click()
        await p.mouse.move(1, 1)
      } else await p.keyboard.press(buttons[key] || key)
      if (buttons[key]) {
        const s = await readState()
        if (s[5] !== before[5] + 1 || s[11] === 2) throw Error(`Shot ${shot} blocked on ${key} at turn ${s[5]}`)
      }
    }
    await press('Enter')
    await p.clock.runFor(7800)
    for (const action of prep) {
      if (/^[urd lABC@]+$/.test(action)) {
        for (const key of action) {
          await press(key)
          await p.clock.runFor('ABC'.includes(key) ? 720 : 370)
        }
      } else {
        await press(action)
        await p.clock.runFor(action === ':open-0' ? 5200 : 480)
      }
    }
    await p.clock.runFor(900)
    await p.evaluate(() => Promise.all(Array.from(document.images, el => el.decode().catch(() => {}))))
    const from = Math.round(start * rate), to = Math.round(end * rate)
    const log = []
    let t = 0
    for (let frame = from; frame < to; frame++) {
      const ms = Math.round((frame - from) * 1000 / rate)
      await p.clock.runFor(ms - t)
      t = ms
      for (const [time, action] of actions) {
        if (Math.round(time * rate) === frame) {
          await press(action)
          const state = await readState()
          log.push({ frame, action, page: state[0], hero: state[1], red: state[4], turn: state[5], won: state[11] === 1 })
        }
      }
      // CSS animates the press independently of canvas. Sync its moving
      // parts to the captured clock. No sprites, stage or HUD are replaced.
      if (shot === 1 || shot === 6) await p.evaluate(ms => {
        for (const a of document.getAnimations()) {
          if (a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = ms }
          else a.finish()
        }
      }, ms)
      if (!draft || frame % 5 === 0) {
        const jpeg = await p.screenshot({ type: 'jpeg', quality: draft ? 85 : 96, timeout: 8000 })
        await writeFile(frames + '/' + (draft ? 'draft-' : '') + frame + '.jpg', jpeg)
      }
      if (errors.length) throw Error(errors.join(', '))
    }
    if (log.length !== actions.length) throw Error('Missing action')
    console.log('Shot', shot, 'frames', from, 'to', to - 1, 'last move', JSON.stringify(log.at(-1)))
    await writeFile(frames + '/shot-' + shot + '.json', JSON.stringify(log, null, 2))
    await p.close()
  }
} finally { await browser.close(); server.close() }
