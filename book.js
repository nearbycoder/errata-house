import { icon, typeset } from './icons.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => Array.from(document.querySelectorAll(selector))
typeset()

const menu = $('.menu'), links = $('#links')
function toggleMenu (open) {
  menu.setAttribute('aria-expanded', String(open))
  links.classList.toggle('open', open)
  menu.innerHTML = icon(open ? 'close' : 'menu')
}
menu.addEventListener('click', () => toggleMenu(!links.classList.contains('open')))
// Opening replaces the SVG that may have received the tap. The original
// event path still includes its button after that icon leaves the tree.
document.addEventListener('click', e => {
  if (links.classList.contains('open') && !e.composedPath().includes(menu)) toggleMenu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})

const voice = $('#voice'), sound = $('#recording')
function hear (on) {
  voice.setAttribute('aria-pressed', String(on))
  $('#voiceAction').textContent = on ? 'Stop the recording' : 'Play the recording'
  $('.soundIcon').innerHTML = icon(on ? 'pause' : 'sound', 23)
}
function stop () {
  sound.pause()
  sound.currentTime = 0
  hear(false)
}
voice.addEventListener('click', async () => {
  if (!sound.paused) return stop()
  try { await sound.play() } catch { hear(false) }
})
sound.addEventListener('play', () => hear(true))
sound.addEventListener('ended', () => hear(false))
sound.addEventListener('pause', () => hear(false))

const tabs = $$('[role="tab"]')
function tab (node) {
  for (const item of tabs) {
    item.setAttribute('aria-selected', String(item === node))
    item.tabIndex = item === node ? 0 : -1
    $('#' + item.getAttribute('aria-controls')).hidden = item !== node
  }
}
for (const [i, node] of tabs.entries()) {
  node.addEventListener('click', () => tab(node))
  node.addEventListener('keydown', e => {
    const n = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (n === undefined) return
    e.preventDefault()
    const target = tabs[(n + tabs.length) % tabs.length]
    tab(target)
    target.focus()
  })
}
if (matchMedia('(pointer: coarse)').matches) tab(tabs[1])

const plates = [
  ['start-01', 'A Loose End', 'One crease, a letter, and quite a drop.', 'The orange flap on the first page faces a gap between two paper walks.'],
  ['result-04', 'A recovered page', 'At every door, another fragment of the family record.', 'An illustrated entry in the family record shows Mara measuring the river.'],
  ['start-08', 'The Ferryman', 'Hide in the margin. Turn the ink on your pursuer.', 'A jet of ink, two blue margins and a walking red pencil in a flooded conservatory.'],
  ['mid-10', 'House of Cards', 'Three creases and a pair of identical letters.', 'Upside-down and upright hallways above a shadowy press room.'],
  ['start-12', 'A House in Two Halves', 'One last fold to stitch the stories together.', 'Two mirrored strips of paper wait beneath contradictory headings.']
]
const still = $('#still'), large = $('#large'), video = $('#trailer'), theatre = $('#theatre')
let at = 0, firstScreening = true
function slide (delta) {
  at = (at + delta + plates.length) % plates.length
  const [file, name, caption, alt] = plates[at]
  const url = 'media/' + file + '.webp'
  $('#enlarge').href = url
  still.src = url
  still.alt = alt
  $('#figTitle').textContent = name
  $('#figDetail').textContent = caption
  if (!large.hidden) {
    large.src = url
    large.alt = alt
    $('#showTitle').textContent = name
  }
  for (const n of $$('.counter')) n.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(plates.length).padStart(2, '0')
}
function show (film) {
  stop()
  video.hidden = $('#filmLinks').hidden = !film
  large.hidden = $('#largePager').hidden = film
  if (film) $('#showTitle').textContent = 'Errata House · Trailer'
  else slide(0)
  theatre.showModal()
  if (film) {
    // Some native players ignore the default attribute until the reader
    // turns on captions. Respect later choices in the player's CC menu.
    if (firstScreening && video.textTracks[0]) {
      video.textTracks[0].mode = 'showing'
      firstScreening = false
    }
    video.play().catch(() => {})
  }
}
for (const btn of $$('[data-slide]')) btn.addEventListener('click', () => slide(Number(btn.dataset.slide)))
for (const a of [...$$('[data-film]'), $('#enlarge')]) {
  a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !theatre.showModal) return
    e.preventDefault()
    show(a.hasAttribute('data-film'))
  })
}
for (const el of [theatre, $('.gallery')]) el.addEventListener('keydown', e => {
  if (el === theatre && !video.hidden) return
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
  e.preventDefault()
  slide(e.key === 'ArrowRight' ? 1 : -1)
})
$('#shut').addEventListener('click', () => theatre.close())
theatre.addEventListener('close', () => { video.pause(); video.currentTime = 0 })
theatre.addEventListener('click', e => {
  if (e.target !== theatre) return
  const r = theatre.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) theatre.close()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { video.pause(); stop() }
})

// Loose slips from the Editor. Sliding, tapping and activating a note with
// a keyboard all expose the same handwritten evidence.
const places = $$('.secret')
const marks = $$('.monogram span')
const shelfKey = 'errata-house.bookmarks.v1'
let found = 0
try { found = Number(localStorage.getItem(shelfKey)) & 7 } catch {}
function count () {
  let total = 0
  marks.forEach((m, i) => {
    const unlocked = Boolean(found & (1 << i))
    m.classList.toggle('found', unlocked)
    if (unlocked) total++
  })
  $('#finds').textContent = total === 3 ? 'The key fits the stationery cupboard.' :
    total ? 'Footnotes found · ' + total + ' of 3' : 'Three movable footnotes'
  if (total === 3) {
    $('#tip').textContent = 'Three illustrated bookmarks from the Vale Press. Print them on card and cut along the edges.'
    $('#gift').hidden = false
  }
}
for (const [i, slip] of places.entries()) {
  const button = slip.querySelector('button')
  const hidden = slip.querySelector('.handNote')
  const instruction = document.createElement('span')
  instruction.className = 'visually-hidden'
  button.appendChild(instruction)
  hidden.id = 'evidence-' + i
  hidden.setAttribute('aria-live', 'polite')
  button.setAttribute('aria-controls', hidden.id)
  const open = yes => {
    instruction.textContent = yes ? 'Put this footnote back' : 'Move this footnote to read underneath'
    button.setAttribute('aria-expanded', String(yes))
    slip.classList.toggle('open', yes)
    hidden.setAttribute('aria-hidden', String(!yes))
    if (!yes) return
    found |= 1 << i
    try { localStorage.setItem(shelfKey, String(found)) } catch {}
    count()
  }
  let pointer = null, moved = false
  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
    button.setPointerCapture(e.pointerId)
    moved = false
  })
  button.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id) return
    const x = e.clientX - pointer.x, y = e.clientY - pointer.y
    if (!moved && Math.hypot(x, y) < 7) return
    moved = true
    const dx = Math.max(-0.26 * innerWidth, Math.min(0.26 * innerWidth, x))
    const dy = Math.max(-110, Math.min(110, y + (slip.classList.contains('open') ? 47 : 0)))
    slip.classList.add('drag')
    button.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * 0.11}deg)`
  })
  const release = () => {
    if (!pointer) return
    pointer = null
    button.style.transform = ''
    slip.classList.remove('drag')
    if (moved) open(true)
  }
  button.addEventListener('pointerup', release)
  button.addEventListener('pointercancel', release)
  button.addEventListener('click', e => {
    if (!moved || !e.detail) open(!slip.classList.contains('open'))
    moved = false
  })
  open(Boolean(found & (1 << i)))
}
count()

// The sample imports the actual book and renderer on demand, with its own
// isolated in-memory page. Viewing this plate never touches the player's save.
const area = $('.experiment')
let active = false, loaded = false, sample
async function openPlate () {
  if (loaded) return
  loaded = true
  try {
    const { mount } = await import('./sample.js')
    sample = await mount()
    sample(active && !document.hidden)
  } catch {
    $('.fallback').hidden = false
    $('#sample').hidden = $('#foldNote').hidden = true
    $('#turn').disabled = false
    $('#turn span').textContent = 'Open the book'
    $('#turn').addEventListener('click', () => { location.href = 'play/' })
  }
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting
    if (active) openPlate()
    sample?.(active && !document.hidden)
  }, { rootMargin: '160px' }).observe(area)
} else { active = true; openPlate() }
document.addEventListener('visibilitychange', () => sample?.(active && !document.hidden))
