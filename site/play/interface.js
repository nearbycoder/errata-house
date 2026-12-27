import { icon } from '../icons.js'
import { adjacent, pressed } from './core.js'
import { pageOf, lettersOf, seriesOf, stamp, titleOf } from './story.js'

export const $ = q => document.querySelector(q)
export const $$ = q => Array.from(document.querySelectorAll(q))
export const active = () => document.activeElement?.dataset.do
export const text = (q, t) => {
  const n = $(q)
  if (n && n.textContent !== String(t)) n.textContent = t
}
const modes = ['#ad341c', '#136363', '#7e3359']
const letters = 'ABC'
const step = ['up', 'right', 'down', 'left']
const button = (act, caption, key, symbol, off = false, toggle, extra = '') =>
  `<button data-do="${act}" title="${caption} (${key})" aria-label="${caption}" ${off ? 'disabled' : ''}
    ${toggle === undefined ? '' : `aria-pressed="${toggle}"`}
    class="tool ${toggle ? 'active' : ''}">${symbol.length === 1 ? `<span class="toolmark">${symbol}</span>` : icon(symbol, 19)}<span class="word">${caption}</span>${extra}<kbd>${key}</kbd></button>`
const symbol = q => String.fromCharCode(65 + q % 11) + (Math.floor(q / 11) + 1)

export function sayWhere (s) {
  const here = [`Square ${symbol(s.hero)}.`]
  const exits = step.filter((_, i) => s.floor[adjacent(s.hero, i)])
  here.push(exits.length ? 'Walk ' + exits.join(', ') + '.' : 'No walkable neighbours.')
  if (s.floor[s.hero] >= 2 && s.floor[s.hero] <= 4) here.push('Riding fold ' + letters[s.floor[s.hero] - 2] + '.')
  if (s.slip >= 0) here.push('Hidden. Slip to ' + symbol(s.slip) + '.')
  if (s.red >= 0) here.push('Pencil ' + symbol(s.red) + (s.willMove ? ', moves next.' : '.'))
  if (!s.flower) here.push('Flower ' + symbol(s.paper.indexOf('*')) + '.')
  for (let i = 0; i < lettersOf(s.page).length; i++) {
    if (!pressed(s.letters, i)) here.push(lettersOf(s.page)[i] + ' at ' + symbol(s.paper.indexOf(String(i + 1))) + '.')
  }
  here.push(`Door ${symbol(s.door)}, ${s.ready ? 'open' : 'closed'}.`)
  return here.join(' ')
}

export function money (s) {
  text('#ink', s.ink)
  $('#working').style.transform = `scaleX(${s.fraction / 30000})`
  text('[data-ink]', s.ink)
  text('[data-copies]', s.copies.toLocaleString('en'))
  if ($('[data-fraction]')) $('[data-fraction]').style.width = s.fraction / 300 + '%'
  for (const el of $$('[data-price]')) el.disabled = s.ink < Number(el.dataset.price)
}

export function volumeIcon (silent) {
  for (const node of $$('button[data-do=mute]')) {
    node.innerHTML = icon(silent ? 'mute' : 'sound')
    node.setAttribute('aria-label', silent ? 'Unmute' : 'Mute')
    node.title = (silent ? 'Unmute' : 'Mute') + ' (M)'
  }
}

export function advice (s, control) {
  const { sticky, preview, dash } = control
  const goal = $('#objective')
  goal.classList.toggle('alert', !!(preview && (!preview.state || preview.state.status === 2)))
  const need = Array.from('ABC').filter((v, k) => pressed(s.join, k) && !pressed(s.folds, k))
  const left = Array.from(lettersOf(s.page)).filter((v, i) => !pressed(s.letters, i))
  let tip = pageOf(s.page).clue
  if (s.page >= 16) {
    tip = `Take ${left.join(' and ')}. ${s.sealed && s.red >= 0 ? 'Blot the pencil. ' : ''}${need.length ? 'Bind ' + need.join(', ') + '.' : 'Find the door.'}`
  }
  if (s.page === 0 && s.folds) tip = 'Walk across the orange paper to M, then the door.'
  if (s.page === 0 && s.floor[s.hero] === 2 && !s.folds) tip = 'Hold on to your scarf. Fold A to ride across!'
  if (s.page === 1 && s.folds) tip = 'Take A upstairs. Ride back down to reach the door.'
  if (s.page === 2 && s.slip >= 0) tip = 'You’re hidden. Slip to the other §.'
  if (s.page === 5 && s.red < 0) tip = 'Seal broken. Reach V, then the arch.'
  if (!left.length) {
    tip = s.sealed && s.red >= 0 ? 'Blot the pencil in the jet to break the red seal.' :
      need.length ? 'Leave ' + need.join(', ') + ' folded at the door.' :
        s.slip >= 0 ? 'You’re hidden. Slip or walk to the open door.' :
          s.flower ? 'Door open. Bring the flower home.' : 'Door open. Take the flower for a bonus, or leave now.'
  }
  if (s.status === 1) tip = 'The ink has set.'
  else if (s.status === 2) tip = 'This is what undo is for.'
  else if (dash) tip = 'Dash ready. Pick a direction to leap two squares.'
  else if (preview) {
    const p = preview.state
    const will = !p ? 'Blocked. Clear the other strip first.' : p.status === 2 ? 'This fold will catch you.' :
      p.status === 1 ? 'This will bind the page.' :
        p.red === -1 && s.red !== -1 ? 'This will blot the pencil.' :
          p.hero !== s.hero ? 'You’ll ride the strip.' : 'The striped area is the landing.'
    tip = `${letters[preview.k]} · ${will}${sticky && p ? ' Press again to fold.' : ''}`
  }
  if (goal.textContent !== tip) goal.textContent = tip
}

export function prompt (s, method) {
  const message = method === 'pad' ? '<b>Stick</b> walk &nbsp; · &nbsp; <b>LB / RB</b> choose &nbsp; · &nbsp; <b>A</b> fold &nbsp; · &nbsp; <b>B</b> undo &nbsp; · &nbsp; <b>Start</b> menu' :
    method === 'touch' ? 'Tap paper to walk &nbsp; · &nbsp; Tap or drag a seal to fold' :
      '<b>Arrows</b> or <b>WASD</b> to walk &nbsp; · &nbsp; Tap paper to move &nbsp; · &nbsp; Press or drag a seal to fold'
  if ($('#prompt').innerHTML !== message) $('#prompt').innerHTML = message
}

export function status (s, book, control, method) {
  const { selected, sticky, dash } = control
  const goal = lettersOf(s.page)
  text('#series', seriesOf(s.page) + '  ·  ' + stamp(s.page))
  text('#pageTitle', titleOf(s.page))
  text('#description', sayWhere(s))
  const sorts = Array.from(goal, (v, i) => `<b class="letter ${pressed(s.letters, i) ? 'found' : ''}">${v}</b>`).join('')
  const red = s.red >= 0 ? s.stun ? 'Still · ' + s.stun :
    s.slip >= 0 ? 'Hidden' : book.pace === 2 ? 'Wait only' : s.willMove ? 'Moves next' : 'In ' + (book.pace + 2 - s.turn % (book.pace + 2)) :
    s.sealed ? 'Blotted' : ''
  $('#stats').innerHTML = `<span>${sorts}${icon(s.ready ? 'door' : 'lock', 16)}</span>
    <span class="turn">Turn ${s.turn}</span>
    <span class="${s.flower ? 'gold' : ''}" title="Bring the flower to the door within ${s.par} turns for gilt">${icon('flower', 17)}${s.flower ? '✓' : ''}<em>Gilt ≤ ${s.par}</em></span>
    ${red ? `<span class="${s.red >= 0 && !s.stun && s.slip < 0 ? 'threat' : 'safe'}">${icon('pencil', 16)}${red}</span>` : ''}
    ${s.protected ? `<span title="Exclamation ready" class="gold">!</span>` : ''}`
  const folds = s.hinges.map((h, i) => {
    if (!h) return ''
    const back = pressed(s.folds, i)
    const locked = book.act(8 + i, true).ok < 1
    const name = (back ? 'Unfold ' : 'Fold ') + letters[i]
    return `<button data-do="fold-${i}" data-seal="${i}" style="--colour:${modes[i]}" title="${name} (${i + 1})${locked ? ' · Clear the landing first' : ''}" aria-label="${name}" aria-pressed="${back}"
      class="crease ${i === selected ? 'chosen' : ''} ${locked ? 'locked' : ''}">
      <span class="word">${back ? 'Unfold' : 'Fold'}</span><span class="seal">${letters[i]}</span>
      ${locked ? icon('lock', 15) : back ? icon('check', 15) : ''}<kbd>${i + 1}</kbd></button>`
  }).join('')
  const tools = (s.tools & 1 ? button('dash', 'Dash', 'X', 'dash', !s.dashLeft, dash, `<b class="number">${s.dashLeft}</b>`) : '') +
    (s.slip >= 0 ? button('slip', 'Slip', 'E', '§') : '') +
    (s.red >= 0 && s.tools & 2 ? button('comma', 'Comma', 'C', ',', !s.commaLeft) : '') +
    (s.red >= 0 ? button('wait', 'Wait', '.', 'wait') : '')
  const actions = $('#actions')
  const html = `<div class="folds">${button('preview', sticky ? 'Cancel' : 'Preview', 'V', 'eye', false, sticky)}${folds}</div>` +
    (tools ? `<div class="tools">${tools}</div>` : '') +
    `<div class="utils">${button('undo', 'Undo', 'Z', 'undo', !book.history.length)}${button('retry', 'Retry', 'R', 'retry')}</div>`
  if (html !== actions.last) {
    const focused = actions.contains(document.activeElement) && active()
    actions.innerHTML = actions.last = html
    if (focused && document.body.classList.contains('keyboard')) actions.querySelector(`button[data-do="${focused}"]`)?.focus({ preventScroll: true })
  }
  const count = actions.querySelectorAll('button').length
  actions.classList.toggle('many', count >= 7)
  actions.classList.toggle('full', count >= 9)
  money(s)
  advice(s, control)
  prompt(s, method)
}
