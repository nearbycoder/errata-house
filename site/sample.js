import { Book } from './play/core.js'
import { Theatre } from './play/scene.js'
import { Orchestra } from './play/audio.js'

export async function mount () {
  const book = await Book.load()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const opts = { eco: false, reduce: reduced.matches, effects: 74, master: 70, music: 0, voice: 0, traces: true }
  const controls = { selected: 0, letters: 'M', cursor: -1 }
  const canvas = document.querySelector('#sample')
  const box = document.querySelector('#liveWell')
  const note = document.querySelector('#foldNote')
  const button = document.querySelector('#turn')
  const theatre = new Theatre(canvas, box)
  const sounds = new Orchestra(opts, () => {})
  book.act(1)
  let s = book.act(0).state
  let visible = false, raf, last = 0
  const draw = t => {
    if (!visible) return
    if (!opts.reduce || controls.anim) raf = requestAnimationFrame(draw)
    if (t - last < 31 && !opts.reduce) return
    last = t
    const a = controls.anim
    if (a && t / 1000 >= a.at + a.d) {
      controls.anim = null
      if (!opts.reduce) theatre.burst(s, s.hero, t / 1000, 'paper', 10)
      sounds.sound('slap', 0.6)
    }
    theatre.draw(s, opts, t / 1000, controls)
  }
  const play = on => {
    cancelAnimationFrame(raf)
    visible = on
    if (on) {
      last = 0
      raf = requestAnimationFrame(draw)
    }
  }
  const size = () => {
    theatre.resize(s, opts)
    theatre.draw(s, opts, performance.now() / 1000, controls)
    play(visible)
  }
  const flip = () => {
    if (controls.anim) return
    sounds.unlock()
    sounds.sound('fold', 0.76)
    const prev = s
    s = book.act(8).state
    controls.anim = { code: 8, prev, at: performance.now() / 1000, d: opts.reduce ? 0.035 : 0.76 }
    note.textContent = s.folds ? 'I’m on the other side!' : 'And back again, without a single step.'
    button.querySelector('span').textContent = s.folds ? 'Unfold' : 'Fold again'
    canvas.setAttribute('aria-label', s.folds ? 'The footnote rode the folded paper to the right bank.' : 'The footnote is on the left bank.')
    play(true)
  }
  canvas.addEventListener('click', flip)
  button.addEventListener('click', flip)
  button.disabled = false
  reduced.addEventListener?.('change', e => { opts.reduce = e.matches; play(visible) })
  new ResizeObserver(size).observe(canvas)
  size()
  return play
}
