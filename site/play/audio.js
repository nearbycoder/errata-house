const soundURL = name => new URL(name === 'voice-01' ? '../media/voice.mp3' : '../audio/' + name + '.mp3', import.meta.url)
const beds = ['stitches', 'undertow', 'imprint']
const effects = ['tap', 'tap2', 'tap3', 'stamp', 'book', 'press', 'bell', 'thump', 'fold', 'scrape', 'scratch', 'cut', 'drop', 'slap', 'jet']
const set = (ctx, group, level, decay = 0.025) => {
  if (!group) return
  group.gain.cancelScheduledValues(ctx.currentTime)
  group.gain.setTargetAtTime(level, ctx.currentTime, decay)
}

// Muting must reach digital silence promptly, even while the music is
// ducked. Keep the gentler time constants for normal volume changes.
function setBus (ctx, group, level, decay) {
  if (level > 0) return set(ctx, group, level, decay)
  const at = ctx.currentTime, fader = group.gain
  const current = fader.value
  fader.cancelScheduledValues(at)
  fader.setValueAtTime(current, at)
  fader.linearRampToValueAtTime(0, at + 0.012)
}

// No audio work before a gesture. Browser autoplay policies vary, especially
// for gamepad-only sessions. The text remains usable even without audio.
export class Orchestra {
  constructor (options, caption) {
    this.options = options
    this.caption = caption
    this.buffers = new Map()
    this.sequence = 0
    this.stepIndex = 0
  }

  unlock () {
    try {
      if (!this.ctx) {
        const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)()
        for (const name of ['bed', 'effects', 'dialogue']) {
          this[name] = ctx.createGain()
          this[name].connect(ctx.destination)
        }
        // A controller can open the book without unlocking Web Audio.
        // Start only the current room's score when the browser grants audio.
        ctx.addEventListener('statechange', () => {
          if (ctx.state === 'running' && !this.inactive && this.page !== undefined) this.tune(this.page)
        })
        this.levels()
        if (!this.options.mute) effects.forEach(name => this.load(name))
      }
      if (!document.hidden && this.ctx.state !== 'running' &&
          (!this.tried || navigator.userActivation?.hasBeenActive !== false)) {
        this.tried = true
        this.ctx.resume().catch(() => {})
      }
    } catch { /* Captions and visual cues are independent of Web Audio. */ }
  }

  levels () {
    if (!this.ctx) return
    const p = this.options, gain = p.mute || this.inactive ? 0 : p.master / 100
    setBus(this.ctx, this.effects, gain * p.effects / 100 * 0.79)
    setBus(this.ctx, this.dialogue, gain * p.voice / 100)
    const duck = this.speaker && p.voice ? 0.33 : this.menu ? 0.54 : 1
    setBus(this.ctx, this.bed, gain * p.music / 100 * duck, 0.12)
  }

  async load (name) {
    if (!this.ctx) return null
    if (!this.buffers.has(name)) {
      const task = fetch(soundURL(name))
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject())
        .then(bytes => this.ctx.decodeAudioData(bytes))
        .catch(() => { this.buffers.delete(name); return null })
      this.buffers.set(name, task)
    }
    return this.buffers.get(name)
  }

  source (buffer, route, level, speed, loop) {
    const c = this.ctx
    const src = c.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = speed
    src.loop = loop
    const gain = c.createGain()
    gain.gain.value = level
    src.connect(gain).connect(route)
    src.start()
    return { src, gain }
  }

  async tune (page) {
    this.page = page
    if (this.ctx?.state !== 'running' || this.options.mute || !this.options.music) return
    const next = page >= 16 ? (page - 15) % 3 : Math.min(2, Math.floor(page / 4)) % 3
    const name = beds[next]
    if (this.track === name) return
    this.track = name
    const b = await this.load(name)
    if (!b) { this.track = null; return }
    if (this.track !== name) return
    if (this.playing) {
      set(this.ctx, this.playing.gain, 0, 0.32)
      this.playing.src.stop(this.ctx.currentTime + 1.65)
    }
    this.playing = this.source(b, this.bed, 0.01, 1, true)
    set(this.ctx, this.playing.gain, 1, 0.32)
    for (const key of beds) if (key !== name) this.buffers.delete(key)
  }

  async sound (name, volume = 0.75, speed = 1) {
    // A suspended context freezes its clock. Scheduling footsteps on it
    // would play every missed step at once on the first click.
    if (this.ctx?.state !== 'running' || this.options.mute || !this.options.effects || this.inactive) return
    if (name === 'walk') name = ['tap', 'tap2', 'tap3'][this.stepIndex++ % 3]
    const b = await this.load(name)
    if (b && !this.inactive && this.ctx.state === 'running' && !this.options.mute) this.source(b, this.effects, volume, speed, false)
  }

  silence () {
    ++this.sequence
    clearTimeout(this.timeout)
    if (this.speaker) {
      set(this.ctx, this.speaker.gain, 0)
      this.speaker.src.stop(this.ctx.currentTime + 0.15)
    }
    this.speaker = null
    this.caption('')
    this.levels()
  }

  async annotate (id, line, reply) {
    this.silence()
    const token = this.sequence
    const speak = !this.options.mute && this.options.voice && this.ctx?.state === 'running' && !this.inactive
    const minTime = Math.max(2800, line.length * 67)
    const b = speak ? await Promise.race([this.load('voice-' + id), new Promise(resolve => setTimeout(resolve, 2500))]) : null
    if (token !== this.sequence) return
    if (this.options.captions) this.caption(line)
    if (b && !this.inactive && this.ctx.state === 'running' && !this.options.mute && this.options.voice) {
      const active = this.speaker = this.source(b, this.dialogue, 1, 1, false)
      this.levels()
      active.src.onended = () => {
        if (this.speaker === active) { this.speaker = null; this.levels() }
      }
    }
    this.timeout = setTimeout(() => {
      if (token !== this.sequence) return
      if (!reply || !this.options.captions) return this.caption('')
      this.caption(reply, true)
      this.timeout = setTimeout(() => {
        if (token === this.sequence) this.caption('')
      }, Math.max(2340, reply.length * 92))
    }, Math.max(minTime, ((b?.duration || 0) + 0.1) * 1000))
  }

  suspend () {
    this.inactive = true
    this.silence()
    this.ctx?.suspend().catch(() => {})
  }

  resume () {
    this.inactive = false
    this.unlock()
    this.levels()
    if (this.page !== undefined) this.tune(this.page)
  }
}
