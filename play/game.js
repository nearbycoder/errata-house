import { typeset, icon } from '../icons.js'
import { Book, SAVE_KEY, route } from './core.js'
import { Orchestra } from './audio.js'
import { input, pointer, focusMenu } from './controls.js'
import { $, $$, status, advice, text, money, volumeIcon, prompt } from './interface.js'
import { artPanel } from './panels.js'
import { printPlate, releasePlate } from './bookplate.js'
import { search } from './reader.js'
import { Theatre, blotSquare } from './scene.js'
import { artOf, pageOf, endingLine, endingReply, lettersOf, titleOf, stamp, turns } from './story.js'

const settings = {
  master: 85, effects: 80, music: 55, voice: 100, pace: 0,
  mute: false, captions: true, contrast: false, traces: true,
  eco: false, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches
}
const control = {
  selected: 0, sticky: false, preview: null, anim: null, scrubbing: null, letters: '',
  title: true, cursor: -1, dash: false, route: []
}
const game = $('#game'), jacket = $('#jacket'), panel = $('#panel'), hud = $('#hud')
const theatre = new Theatre($('#scene'), $('#well'))
const folio = $('#folio')
const music = new Orchestra(settings, caption)
const now = () => performance.now() / 1000
const tabs = [['guide', 'threats', 'keys'], ['press', 'silk', 'orders', 'atlas'], ['pages', 'proofs', 'bonus']]
const panels = [...tabs.flat(), 'pause', 'options', 'hint', 'room', 'archive', 'bookplate', 'caught', 'bound', 'elsewhere']
const trail = []
let book, s, bindings, release, screen = '', method = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'
let previousRecord = null, memory = true, played = false, spoiled = false, pressedAt = Date.now(), earned = 0, deliveries = 0
let lastDraw = -1, dirty = true, toastTimer, voiceTimer, ticket = 0
let queue = [], auto = [], finishAt = 0, halt = false, focusBack, district = 0
const root = () => screen ? panel : control.title ? jacket : null
const playable = () => !root() && !s.status && !halt
const idle = () => playable() && !control.anim

// Save a versioned snapshot after every move. Page changes and undo are
// durable even if the browser kills a background tab without an unload event.
function load () {
  let raw
  try {
    previousRecord = raw = localStorage.getItem(SAVE_KEY)
  } catch { memory = false }
  if (!raw) return
  try {
    const old = JSON.parse(raw)
    for (const [k, v] of Object.entries(settings)) {
      const value = old.options?.[k]
      if (typeof v === 'boolean' && typeof value === 'boolean') settings[k] = value
      if (typeof v === 'number' && Number.isInteger(value)) settings[k] = Math.max(0, Math.min(k === 'pace' ? 2 : 100, value))
    }
    if (!book.restore(old)) { spoiled = true; return }
    played = old.played === true
    if (Number.isFinite(old.at) && played) {
      const before = book.read()
      const elapsed = Math.max(0, Date.now() - old.at)
      book.clock(elapsed)
      const after = book.read()
      if (elapsed > 5000) { earned = after.ink - before.ink; deliveries = after.copies - before.copies }
    }
  } catch { spoiled = true }
}

function tick () {
  const at = Date.now()
  if (!played || !book || !s || !s.rate) { pressedAt = at; return }
  const ms = at - pressedAt
  if (ms <= 0) { if (ms < 0) pressedAt = at; return }
  pressedAt = at
  book.clock(ms)
  const prev = s
  s = book.read()
  money(s)
  if (screen === 'orders' || screen === 'silk') {
    if ([120, 500].some(n => prev.copies < n && s.copies >= n)) renderPanel({ retain: true })
  }
}

// Two tabs can read the book. If one writes, the other must not push an
// older snapshot back on focus, pagehide or its next press tick. Compare
// again just before writing in case a storage event is still in the queue.
function checkCopy () {
  if (!memory) return false
  try {
    if (localStorage.getItem(SAVE_KEY) === previousRecord) return true
  } catch { memory = false; return false }
  memory = null
  queueMicrotask(() => {
    text('#resumeNote', 'This tab holds a temporary copy.')
    show('elsewhere')
  })
  return false
}

function save () {
  if (!book || (spoiled && !played) || !checkCopy()) return
  const data = JSON.stringify({ ...book.encode(), options: settings, played, at: pressedAt })
  try {
    localStorage.setItem(SAVE_KEY, data)
    previousRecord = data
  } catch { memory = false }
}

function caption (line, reply = false) {
  for (const el of $$('.caption')) {
    const show = (screen === 'bound' && s.page === 11 ? el.id === 'endCaption' : el.id === 'liveCaption')
    el.hidden = !(show && line && settings.captions)
    el.classList.toggle('reply', reply)
    el.innerHTML = el.hidden ? '' : `<b>${reply ? 'Footnote' : 'Editor'}</b>${line}`
  }
}
function hush () { clearTimeout(voiceTimer); music.silence() }
function read (delay = 0, end = false) {
  hush()
  if (s.page >= 16 && !end) return
  voiceTimer = setTimeout(() => {
    if ((!screen && !control.title) || (end && screen === 'bound')) {
      const p = pageOf(s.page)
      music.annotate(end ? 'end' : String(s.page + 1).padStart(2, '0'), end ? endingLine : p.said, end ? endingReply : p.reply)
    }
  }, delay)
}

function note (line = '', ms = 2300) {
  const el = $('#toast')
  clearTimeout(toastTimer)
  el.textContent = line
  el.hidden = !line
  if (line) toastTimer = setTimeout(() => { el.hidden = true }, ms)
}

function resize () {
  if (!s || control.title) return
  const top = $('#bar').getBoundingClientRect().bottom
  const bottom = game.clientHeight - $('#console').getBoundingClientRect().top
  const reserve = innerHeight < 500 ? 6 : innerWidth < 670 ? 37 : 36
  game.style.setProperty('--above', Math.ceil(top) + 'px')
  game.style.setProperty('--below', (Math.ceil(bottom) + reserve) + 'px')
  theatre.resize(s, settings)
  dirty = true
}
function refresh () {
  dirty = true
  if (control.title) return
  status(s, book, control, method)
  theatre.setup(s, settings)
}
function apply () {
  book.pace = settings.pace
  s = book.read()
  document.body.classList.toggle('strong', settings.contrast)
  document.body.classList.toggle('economy', settings.eco)
  document.body.classList.toggle('reduce', settings.reduce)
  volumeIcon(settings.mute)
  if (!settings.captions) caption('')
  music.levels()
  if (!control.title && !settings.mute) music.tune(s.page)
  refresh()
  resize()
}
function setOption (key, value, slider) {
  settings[key] = value
  if (slider) {
    slider.nextElementSibling.textContent = value + '%'
    music.levels()
    if (key === 'music' && value && !control.title) music.tune(s.page)
  } else {
    apply()
    if (screen === 'options') renderPanel({ retain: true, select: key === 'pace' ? 'pace-' + value : 'opt-' + key })
  }
  save()
}

function front () {
  control.title = true
  hud.hidden = true
  jacket.hidden = false
  $('#begin').innerHTML = icon(played ? 'pages' : 'play', 24) + (played ? 'Continue' : 'Open the book')
  $('#begin').disabled = false
  text('#resumeNote', memory === null ? 'This tab holds a temporary copy.' :
    !memory ? 'Saving is unavailable in this browser.' :
    spoiled ? 'Unreadable save. Open to start a fresh book.' :
      played ? stamp(s.page) + ' · ' + titleOf(s.page) : '')
  if (method === 'pad' || method === 'keyboard') focusMenu(jacket, method === 'pad', 'start')
  music.menu = true
  music.levels()
}
function leave () {
  hush()
  close()
  tick()
  save()
  theatre.ctx.clearRect(0, 0, theatre.canvas.width, theatre.canvas.height)
  front()
}

function begin (p, retry = false) {
  tick()
  if (p !== undefined && !book.open(p)) return
  played = true
  spoiled = false
  s = book.read()
  hush()
  close()
  document.activeElement?.blur()
  Object.assign(control, { title: false, selected: 0, anim: null, letters: lettersOf(s.page) })
  finishAt = 0
  note()
  jacket.hidden = true
  hud.hidden = false
  const art = $('#backdrop')
  art.dataset.art = artOf(s.page)
  art.classList.toggle('night', s.page >= 16)
  if (!settings.reduce) {
    document.body.classList.remove('turning')
    void art.offsetHeight
    document.body.classList.add('turning')
  }
  theatre.particles = []
  theatre.blot = null
  theatre.ribbon.chain = []
  // Size the visible controls first. The paper cache needs a measured stage
  // and a pixel ratio before it can allocate its first printed surface.
  status(s, book, control, method)
  resize()
  save()
  music.menu = false
  music.levels()
  music.tune(s.page)
  music.sound('book', 0.74, retry ? 1.21 : 1)
  if (s.status) result()
  else if (!retry && !s.turn) read(450)
  if (deliveries > 0 || earned > 0) {
    note('While you were away · ' + [earned > 0 && earned + ' ink bottled', deliveries > 0 && deliveries.toLocaleString('en') + ' maps sent'].filter(Boolean).join(' · '), 3900)
    earned = deliveries = 0
  } else if (p === undefined && method === 'pad' && !settings.mute && music.ctx?.state === 'suspended') {
    note('Tap or press a key to enable sound in this browser.', 3600)
  }
}


function clean () {
  queue = []
  auto = []
  control.sticky = control.dash = false
  control.preview = null
  release?.()
  note()
}

function renderPanel ({ select, retain = false, at } = {}) {
  ticket++
  releasePlate()
  const y = retain ? panel.scrollTop : at || 0
  const focus = select || (retain && document.activeElement?.dataset.do)
  panel.dataset.page = screen
  panel.classList.toggle('end', s.page === 11 && screen === 'bound')
  $('#inner').innerHTML = artPanel(screen, s, settings, book, memory, district)
  if (screen === 'bookplate') printPlate(s)
  if (screen === 'room') panel.setAttribute('aria-describedby', 'report')
  else panel.removeAttribute('aria-describedby')
  if (!panel.open) panel.showModal()
  focusMenu(panel, method === 'pad', focus)
  if (at !== undefined || retain || method !== 'pad') panel.scrollTop = y
  // Start long chapters at the top. The close button sits before the text.
  if (!retain && (screen === 'archive' || screen === 'room')) {
    focusMenu(panel, method === 'pad', 'back')
    panel.scrollTop = 0
  }
}
function show (name) {
  if (!book || !panels.includes(name)) return
  if (screen === name) return
  if (!screen) {
    focusBack = document.activeElement
    clean()
    // A turn is atomic. Opening a menu lands an in-flight fold immediately.
    control.anim = null
    if (!control.title) refresh()
    finishAt = 0
    music.menu = true
    music.levels()
  } else if (!tabs.some(g => g.includes(screen) && g.includes(name))) {
    trail.push({ name: screen, select: document.activeElement?.dataset.do, at: panel.scrollTop })
  }
  hush()
  screen = name
  renderPanel({ select: tabs.some(g => g.includes(name)) ? name : undefined })
  if (screen === 'bound' && s.page === 11) read(250, true)
}
function close () {
  clean()
  screen = ''
  ticket++
  trail.length = 0
  if (panel.open) {
    releasePlate()
    panel.removeAttribute('aria-describedby')
    panel.close()
    $('#inner').replaceChildren()
  }
  if (!control.title) {
    if (method === 'keyboard' && focusBack?.isConnected && focusBack.matches(':focus-visible')) focusBack.focus()
    else document.activeElement?.blur()
    refresh()
  } else if (method === 'pad') focusMenu(jacket, true, 'start')
  music.menu = control.title
  music.levels()
}
function back () {
  if (trail.length) {
    const previous = trail.pop()
    hush()
    screen = previous.name
    renderPanel(previous)
  } else if (screen === 'caught') undo()
  else if (screen === 'bound') {
    // The final spread stays in the record. Back opens the table of contents.
    show(s.page >= 16 ? 'proofs' : s.page >= 11 ? 'bonus' : 'pages')
  } else {
    hush()
    close()
    if (!control.title && s.status) result()
  }
}
function result () {
  finishAt = 0
  show(s.status === 1 ? 'bound' : 'caught')
  if (s.status === 1) music.sound('stamp', 0.85)
}
function visit (op, code) {
  tick()
  if (!op()) return
  s = book.read()
  save()
  refresh()
  music.sound('press', 0.84)
  renderPanel({ select: code, retain: true })
}
function suggest (flower) {
  const id = ++ticket
  text('#advice', 'Reading the paper…')
  let withTools = false
  let solver = search(book, { flower, allowed: [0, 1, 2, 3, 8, 9, 10, 11, 13] })
  const run = () => {
    if (ticket !== id) return
    const step = solver.next()
    if (step.done) {
      if (!step.value && !withTools && (s.dashLeft || s.commaLeft)) {
        withTools = true
        solver = search(book, { flower, limit: 50000 })
      } else {
        text('#advice', step.value ? turns[step.value[0]] + '. ' + (step.value.length === 1 ? 'That will do it.' : 'Ask again after your move.') :
          'No safe route found from here. Undo a turn, or try a fresh page.')
        return
      }
    }
    requestAnimationFrame(run)
  }
  requestAnimationFrame(run)
}

const reasons = {
  0: 'There is no such fold here.',
  '-1': 'Nothing but air. Fold some paper into place.',
  '-2': 'No Dash left. Try the press, or undo a turn.',
  '-3': 'The papers overlap. Clear the landing first.',
  '-4': 'Stand on a blue § to Slip.',
  '-5': 'No Comma left. Try the press, or undo a turn.'
}
function refuse (code, line) {
  music.sound('thump', 0.45)
  note(line || reasons[code], 1850)
}
function peek (k) {
  if ((control.preview?.k ?? -1) === k) return
  if (k !== -1 && (!idle() || !s.hinges[k])) return
  control.preview = k === -1 ? null : { k, ...book.act(8 + k, true) }
  if (!control.title) advice(s, control)
  dirty = true
}
function select (k) {
  if (!s.hinges[k]) return
  control.selected = k
  control.dash = false
  control.route = []
  if (control.sticky) peek(k)
  refresh()
}
function choose (k, frac = 0) {
  if (!s.hinges[k]) return refuse(0)
  const other = control.selected !== k
  select(k)
  if (control.sticky && other && !frac) return
  perform(8 + k, frac)
}
function cancel () {
  clean()
  refresh()
}
function settle (k, frac) {
  cancel()
  if (!frac || settings.reduce) return
  control.anim = { code: 8 + k, at: now(), d: 0.11 + frac * 0.34, prev: s, returnFrom: frac }
  music.sound('scrape', 0.24, 1.12)
}
function arm () {
  if (!s.dashLeft) return refuse(-2)
  control.dash = !control.dash
  control.sticky = false
  control.route = []
  peek(-1)
  music.sound('scrape', 0.5, control.dash ? 1.15 : 0.91)
  refresh()
}

function walk (q, hover = false) {
  const path = route(s, q, control.dash)
  if (hover) {
    control.route = path
    dirty = true
    return
  }
  if (q === s.hero && s.slip >= 0) return perform(11)
  if (!path.length) {
    if (q === s.hero) return cancel()
    return refuse(-1, control.dash ? 'Tap a marked square two steps away.' :
      s.floor[q] ? 'No walking route yet. Try a fold.' : undefined)
  }
  const start = path.shift()
  perform(start)
  if (s.status === 0) auto = path
}
function undo () {
  tick()
  if (screen && screen !== 'caught') return
  const prev = s, result = book.undo()
  if (!result) {
    if (screen === 'caught') begin(s.page, true)
    else refuse(0, 'You’re back at the first square.')
    return
  }
  if (screen) close()
  finishAt = 0
  clean()
  s = result.state
  const code = result.code
  const time = now()
  const active = control.anim
  const d = settings.reduce ? 0.045 : code >= 8 && code < 11 ? 0.39 : 0.16
  // When the player reverses a move before it lands, pick up the same
  // point on the arc with the opposite face towards the camera.
  const progress = active && !active.undo && !active.returnFrom && active.code === code
    ? Math.max(0, Math.min(1, (time - active.at) / active.d)) : 1
  control.anim = { prev, code, at: time - (1 - progress) * d, d, undo: true }
  theatre.blot = null
  music.sound(code >= 8 && code < 11 ? 'fold' : 'scrape', 0.65, 1.19)
  refresh()
  save()
}


function perform (code, frac = 0) {
  if (!idle()) return
  tick()
  const prev = s
  const outcome = book.act(code)
  if (outcome.ok !== 1) {
    auto = []
    return refuse(outcome.ok, control.dash && code >= 4 && code < 8 && outcome.ok === -1 ? 'No landing there. Try a different direction.' : undefined)
  }
  s = outcome.state
  note()
  control.preview = null
  control.scrubbing = null
  control.sticky = control.dash = false
  control.cursor = -1
  control.route = []
  const fold = code >= 8 && code <= 10
  const d = settings.reduce ? 0.06 : fold ? 0.64 : code < 4 ? 0.175 : code < 8 ? 0.29 : code === 11 ? 0.31 : 0.23
  control.anim = { prev, code, d, at: now() - d * Math.min(0.96, frac) }
  if (fold) music.sound('fold', 0.91, 0.96 + (s.flips % 4) * 0.035)
  else if (code < 4) music.sound('walk', 0.68, 0.88 + ((s.turn * 7) % 13) / 52)
  else if (code <= 7) music.sound('cut', 0.83)
  else if (code === 11) music.sound('drop', 0.9, 0.86)
  else if (code === 12) music.sound('stamp', 0.81, 1.3)
  else music.sound('tap2', 0.75, 0.77)
  if (s.status) { auto = []; queue = [] }
  refresh()
  save()
}
function land (a, time) {
  if (a.returnFrom) return
  const { prev, code } = a
  const fold = code >= 8 && code <= 10
  const scatter = (q, colour, count) => { if (!settings.reduce && !settings.eco) theatre.burst(s, q, time, colour, count) }
  if (fold) {
    music.sound('slap', 0.67, a.undo ? 1.25 : 1)
    const strip = theatre.print.leaves[code - 8]
    const face = (s.folds & (1 << (code - 8))) ? strip.landed : strip.cells
    for (const q of face) scatter(q, 'paper', 4)
    if (prev.origin !== s.origin) music.sound('jet', 0.46, 0.99)
  }
  if (a.undo) return
  if (s.red < 0 && prev.red >= 0) {
    const q = blotSquare(prev, s, code)
    if (!settings.reduce) theatre.blot = { q, at: time, aim: s.aim }
    scatter(q, 'ink', 33)
    music.sound('jet', 0.85, 0.86)
    if (!s.status) note('Blotted!', 1550)
  } else if (prev.red !== s.red) {
    scatter(s.red, 'red', 4)
    music.sound('scrape', 0.58, 1.09)
  }
  if (s.status === 2) {
    scatter(s.hero, s.cause === 2 ? 'ink' : 'red', 28)
    music.sound(s.cause === 2 ? 'jet' : 'scratch', 1)
  } else {
    if (s.letters > prev.letters || s.flower > prev.flower) {
      scatter(s.hero, 'gold', 24)
      music.sound('bell', 0.85, s.flower > prev.flower ? 1.22 : 1)
    }
    if (code === 11) { scatter(s.hero, 'ink', 13); music.sound('drop', 0.87, 1.24) }
    if (code === 12) scatter(s.red, 'gold', 11)
    if (s.shield > prev.shield) {
      note('The exclamation took the blow.')
      music.sound('thump', 0.84)
    }
    if (s.status === 1) {
      scatter(s.door, 'gold', 42)
      music.sound('bell', 0.91, 0.77)
    }
  }
  if (s.status) finishAt = time + (settings.reduce ? 0.18 : 0.67)
}
function nextAction () {
  if (!idle()) return
  if (queue.length) dispatch(queue.shift(), false, true)
  else if (auto.length) {
    const next = auto.shift()
    const check = book.act(next, true)
    if (!check.state || check.state.status === 2) {
      note('Stopped short of danger. Choose your next step.')
      auto = []
    } else perform(next)
  }
}

function dispatch (command, repeat = false, buffered = false) {
  if (!book) return
  const [key, value] = command.split('-'), n = Number(value)
  if (key === 'reload') return location.reload()
  if (key === 'mute') return setOption('mute', !settings.mute)
  if (key === 'start') return begin()
  if (key === 'back') return back()
  if (panels.includes(key)) {
    if (s.status && !control.title && !screen) return result()
    if (key === 'pause' && !screen && (control.dash || control.sticky)) return cancel()
    return show(key)
  }
  if (key === 'opt') return setOption(value, !settings[value])
  if (key === 'pace') return setOption('pace', n)
  if (control.title) return
  if (key === 'resume') { hush(); close(); return }
  if (key === 'jacket') return leave()
  if (key === 'retry') return begin(s.page, true)
  if (key === 'next') return begin(s.page + 1)
  if (key === 'open') return begin(n)
  if (key === 'starter') return visit(() => book.buy(0), 'next')
  if (key === 'buy') return visit(() => book.buy(n), 'buy-' + (n + 1))
  if (key === 'dye') return visit(() => book.dye(n), command)
  if (key === 'map') { district = n; return show('atlas') }
  if (key === 'district') {
    district = n
    renderPanel({ retain: true, select: command })
    return
  }
  if (key === 'sign') return visit(() => book.sign(n), 'address-' + n)
  if (key === 'address') return visit(() => book.address(n), 'open-' + (n + 16))
  if (key === 'batch' || key === 'auto' || key === 'reroll') return visit(() => book.run(['batch', 'auto', 'reroll'].indexOf(key)), command)
  if (key === 'plate') {
    tick()
    if (book.plate(n - 16)) {
      music.sound('press')
      begin(n)
    }
    return
  }
  if (key === 'petal' || key === 'nudge') return suggest(key === 'petal')
  if (key === 'repeat') { close(); read(); return }
  if (key === 'hearEnd') return read(0, true)
  if (key === 'undo' && s.status !== 1) {
    if (control.sticky || control.dash) return cancel()
    return undo()
  }
  if (screen || s.status || halt) return
  if (!buffered) auto = []
  if (control.anim) {
    if (!repeat && queue.length < 3) queue.push(command)
    return
  }
  if (key === 'move') return perform(n + (control.dash ? 4 : 0))
  if (key === 'walk') return walk(n)
  if (key === 'dash') return arm()
  if (key === 'comma') return s.red >= 0 ? perform(12) : refuse(0, 'There is no pencil to pause.')
  if (key === 'wait') return perform(13)
  if (key === 'slip') return perform(11)
  if (key === 'context') return perform(s.slip >= 0 ? 11 : 13)
  if (key === 'cycle' || key === 'prev') {
    const length = s.hinges.filter(Boolean).length
    select((control.selected + (key === 'cycle' ? 1 : -1) + length) % length)
    return
  }
  if (key === 'preview') {
    if (control.sticky) return cancel()
    control.dash = false
    control.sticky = true
    peek(control.selected)
    advice(s, control)
    refresh()
    music.sound('scrape', 0.43)
    return
  }
  if (key === 'fold') return choose(value === undefined ? control.selected : n)
}


function wake () {
  if (document.hidden) return
  if (halt || music.inactive) {
    halt = false
    music.resume()
    tick()
  } else if (!music.ctx || music.ctx.state !== 'running') music.unlock()
}

function pause () {
  if (!book || halt) return
  halt = true
  bindings.reset()
  hush()
  music.suspend()
  tick()
  if (!control.title) save()
  if (control.title || screen) return
  if (s.status) result()
  else show('pause')
}

function changeMethod (name) {
  if (method === name && document.body.classList.contains(name)) return
  method = name
  document.body.classList.remove('pad', 'keyboard', 'mouse', 'touch')
  document.body.classList.add(name)
  if (!control.title) prompt(s, method)
}
function frame (ms) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  bindings.poll(ms)
  const time = ms / 1000
  if (control.title) return
  if (screen && !dirty) return
  if (!screen) {
    const a = control.anim
    if (a && time >= a.at + a.d) {
      land(a, time)
      control.anim = null
      dirty = true
    }
    if (finishAt && time >= finishAt) result()
    if (!screen && !halt) nextAction()
  }
  if (!dirty && (settings.reduce && !control.anim && !control.scrubbing || time - lastDraw < (settings.eco ? 0.032 : 0.012))) return
  theatre.draw(s, settings, time, control)
  const opacity = String(theatre.folioOpacity ?? 1)
  if (folio.style.opacity !== opacity) folio.style.opacity = opacity
  dirty = false
  lastDraw = time
}

async function boot () {
  typeset()
  book = await Book.load()
  load()
  changeMethod(method)
  book.pace = settings.pace
  s = book.read()
  pressedAt = Date.now()
  apply()
  front()
  bindings = input({ dispatch, method: changeMethod, wake, menu: root, screen: () => screen, setOption })
  release = pointer(theatre, control, {
    idle, playable, peek, state: () => s,
    walk (q, hover) { if (hover) walk(q, true); else dispatch('walk-' + q) },
    hit (k, frac) {
      if (control.anim) return dispatch('fold-' + k)
      queue = []; auto = []; choose(k, frac)
    },
    step (d) { dispatch('move-' + d) },
    dismiss: cancel, settle
  })
  panel.addEventListener('cancel', e => { e.preventDefault(); back() })
  panel.addEventListener('click', e => {
    if (e.target !== panel || ['bound', 'caught'].includes(screen)) return
    const rect = panel.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) back()
  })
  for (const event of ['pointerover', 'focusin']) $('#actions').addEventListener(event, e => {
    if (method === 'touch' || control.sticky) return
    const b = e.target.closest('[data-seal]')
    if (b && idle()) peek(Number(b.dataset.seal))
  })
  for (const event of ['pointerout', 'focusout']) $('#actions').addEventListener(event, e => {
    if (!control.sticky && !e.relatedTarget?.closest?.('[data-seal]')) peek(-1)
  })
  window.addEventListener('storage', e => {
    if (e.key === SAVE_KEY || e.key === null) checkCopy()
  })
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else { tick(); if (!control.title) save(); resize() }
  })
  window.addEventListener('pagehide', () => { tick(); if (!control.title) save() })
  window.addEventListener('resize', resize)
  const observer = new ResizeObserver(resize)
  for (const selector of ['#bar', '#console', '#game']) observer.observe($(selector))
  document.fonts.ready.then(() => { theatre.key = null; resize() })
  setInterval(() => {
    if (!document.hidden && played && !halt) tick()
  }, 400)
  setInterval(() => {
    if (!document.hidden && played && !halt && !control.title) save()
  }, 12000)
  requestAnimationFrame(frame)
}

boot().catch(err => {
  console.error(err)
  text('#resumeNote', 'This page failed to load. Connect to the internet and try again.')
  text('#begin', 'Reload')
  $('#begin').disabled = false
  $('#begin').onclick = () => location.reload()
})
