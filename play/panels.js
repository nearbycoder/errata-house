import { icon } from '../icons.js'
import { pressed, unlocked } from './core.js'
import { atlas, pressArt } from './press.js'
import { edition } from './bookplate.js'
import { room } from './room.js'
import {
  endingLine, endingReply, network, numberOf, pageOf, pages,
  stamp, streets, titleOf
} from './story.js'

const coffee = 'https://buymeacoffee.com/nearbycoder'
const money = n => `<span class="cost">${icon('ink', 16)}${n}</span>`
const key = txt => `<kbd>${txt}</kbd>`
const action = (code, label, symbol, primary = false, extra = '') => `<button data-do="${code}" class="${primary ? 'mainAction' : 'secondary'}" ${extra}>${symbol ? icon(symbol) : ''}${label}</button>`
const close = `<button data-do="back" class="close" title="Back" aria-label="Back">${icon('close')}</button>`
const head = (sub, title, closable = true) => `${closable ? close : ''}<div class="eyebrow">${sub}</div><h2 id="dialogTitle">${title}</h2>`
const foot = (...items) => `<div class="foot">${items.join('')}</div>`
const buttons = list => `<div class="commands">${list.join('')}</div>`
const exchange = (line, reply) => `<figure><blockquote>“${line}” <cite>— The Editor</cite></blockquote>
  <figcaption class="scribble"><span class="visually-hidden">The Footnote replies </span>${reply}</figcaption></figure>`
const tabs = (items, selected) => `<nav class="tabs" aria-label="Section">${items.map(([id, name, symbol]) =>
  `<button data-do="${id}" aria-pressed="${id === selected}">${symbol ? icon(symbol, 17) : ''}${name}</button>`).join('')}</nav>`
function ribbon (s, cls = '') {
  let index = 0
  const names = [0, 4, 7, 10].map((start, i) => {
    const sorts = pages.slice(start, [4, 7, 10, 12][i]).map((p, j) =>
      Array.from(p.letters, ch => {
        const mark = pressed(s.done, start + j) ? ch : '·'
        return `<b style="--nth:${index++}" class="${s.page === start + j ? 'fresh' : ''}">${mark}</b>`
      }).join('')).join('')
    return `<span>${sorts}</span>`
  })
  return `<div class="names ${cls}" role="group" aria-label="Recovered names">${names.join('')}</div>`
}

const exLibris = `<button class="textLink" data-do="bookplate">${icon('press', 17)} Print a bookplate</button>`

function bookplate (s) {
  const count = s.bound + s.proofCount
  const marks = `${count} pages, ${s.flowerCount} flowers, ${s.goldCount} gilt marks.`
  return head('Ex libris · The Vale Press', edition(s)) +
    `<figure class="impression"><canvas id="impression" width="1500" height="2000" role="img" aria-label="The Vale family at their table. A bookplate for your copy of Errata House. ${marks}"></canvas></figure>
    <p class="sub" id="proofNote" role="status">Setting the type…</p>` +
    foot(`<a id="keep" download="Errata-House-${count}-pages.png" class="mainAction" hidden>${icon('download')} Save PNG</a>`, action('back', 'Return', 'back'))
}

const guides = {
  'guide': [
    ['pages', 'Make a path', 'Move one square at a time, or tap any reachable paper to walk there. Take the winged letters and leave by the arched door. Every action, including folding, uses one turn.'],
    ['fold', 'Ride a crease', 'The dotted outline shows where each coloured strip lands. Stand on it to travel with it. Press its seal, drag across the seam, or use a Fold button. A second fold puts it back. Clear overlapping landings first.'],
    ['eye', 'Plan without moving', 'Hover over a seal or choose Preview, then choose a fold. Arrows mark the landing. A red target warns of danger. Press the same fold to commit, or cancel Preview. Undo also works after a catch.'],
    ['flower', 'Leave a mark', 'Flowers are optional. Finish with one for four extra ink on the first visit. Earn a gilt mark by taking the flower and reaching the door within the page’s turn target. Tools are welcome.']
  ],
  'threats': [
    ['pencil', 'Mind the eye', 'The Redactor follows the shortest paper route. It moves every second turn, just after you. An open eye means it will move next. The red bracket shows its next step if you wait. A fold can carry it too.'],
    ['moon', 'Disappear into the margin', 'The blue § hides you from both ink and pencil. While standing there, use Slip to appear at the other §. Fold behind you to break the chase.'],
    ['ink', 'Reverse the stream', 'The dark stream crosses the air. You may stand on its spout, but walking into the stream blots you. Flip the spout to soak the pencil. A red seal on the door requires this.'],
    ['wait', 'Set your pace', 'There is no timer. Change the chase in Settings. In Wait only mode, use Wait to lead the pencil into a jet. You can change pace at any time.']
  ],
  'keys': [
    ['key', 'Keyboard', `${key('WASD')} or arrows walk. ${key('1')} ${key('2')} ${key('3')} fold A, B, C. ${key('Q')} cycles and ${key('Space')} folds. ${key('V')} preview, ${key('Z')} undo, ${key('R')} retry, ${key('X')} Dash then move, ${key('C')} Comma, ${key('E')} Slip, ${key('.')} Wait.`],
    ['key', 'Around the book', `${key('Esc')} pause or back, ${key('M')} mute, ${key('H')} hint, ${key('L')} room in words, ${key('G')} guide, ${key('B')} pages, ${key('P')} press. Use Tab or arrows in menus, Enter to choose.`],
    ['hand', 'Mouse & touch', 'Tap a destination or swipe to walk. Drag a seal or tap it to fold. Use Preview to inspect it first. For a Dash, choose the tool and tap a marked landing. Tap a blue § while on it to Slip.'],
    ['gamepad', 'Standard controller', 'Stick or D-pad to walk. LB / RB select, A folds, B undoes. X arms Dash, Y uses Comma. LT previews, RT slips or waits. View opens the press. Start pauses and opens all other commands. In menus, move to choose, A confirms, B goes back.']
  ]
}

export function guide (mode) {
  return head('Errata House', 'How to play') +
    tabs([['guide', 'Folding'], ['threats', 'Pursuit'], ['keys', 'Controls']], mode) +
    `<div class="rules">${guides[mode].map(([sym, title, text]) => `<section>${icon(sym, 26)}<div><h3>${title}</h3><p>${text}</p></div></section>`).join('')}</div>` +
    foot(action('back', 'Return', 'back', true))
}

export function pause (s, memory) {
  return head(stamp(s.page) + ' &nbsp; · &nbsp; Paused', titleOf(s.page)) +
    ribbon(s) + buttons([
      action('resume', 'Resume', 'play', true),
      action('retry', 'Retry page', 'retry'),
      action('pages', 'Pages', 'pages'),
      action('press', 'Press', 'press'),
      action('guide', 'How to play', 'guide'),
      action('hint', 'Hint', 'hint'),
      action('options', 'Settings', 'gear'),
      action('jacket', 'Title screen', 'back')
    ]) +
    `<p class="sub">${memory ? 'Saved on this device.' : memory === null ? 'This tab holds a temporary copy. Reload for the latest save.' : 'Storage is blocked. Progress lasts until you close or reload this page.'}</p>
    <div class="links"><a href="${coffee}" target="_blank" rel="noopener">${icon('coffee', 17)} Buy me a coffee</a> <a href="../">Website</a></div>`
}

export function hint (s) {
  const needed = 'ABC'.split('').filter((_, i) => pressed(s.join, i)).join(', ')
  const tip = s.page >= 16 ? 'The press has reversed the paper and moved the addresses. Recover both pieces of type. ' +
    (s.join ? 'Leave these folds ticked at the door — ' + needed + '. ' : '') + (s.sealed ? 'The pencil must be blotted.' : '') : pageOf(s.page).tip
  return head(stamp(s.page), 'A note in the margin') + `<p class="reading">${tip}</p>
    <section class="nudge"><h3>From this square</h3>
    <p id="advice" aria-live="polite">I can look for one safe step towards the door.</p>
    ${foot(action('nudge', 'One step', 'hint'), action('petal', 'Include flower', 'flower'), action('room', 'Room in words', 'pages'))}</section>
    ${s.page < 16 ? exchange(pageOf(s.page).said, pageOf(s.page).reply) : ''}
    ${foot(action('resume', 'Back to the page', 'back', true), ...(s.page < 16 ? [action('repeat', 'Hear again', 'sound')] : []))}`
}

export function options (o) {
  const range = (id, title) => `<label class="volume">${title}<input aria-label="${title}" data-opt="${id}" type="range" min="0" max="100" step="5" value="${o[id]}"><output>${o[id]}%</output></label>`
  const toggle = (id, name) => `<button data-do="opt-${id}" class="switch" aria-pressed="${!!o[id]}">${name}<b>${o[id] ? 'On' : 'Off'}</b></button>`
  return head('Reading room', 'Settings') +
    `<div class="settings">
    ${range('master', 'Volume')}${range('music', 'Music')}${range('effects', 'Effects')}${range('voice', 'Voice')}
    <div class="toggles">${toggle('mute', 'Mute')}${toggle('captions', 'Captions')}${toggle('reduce', 'Reduce motion')}${toggle('eco', 'Low power')}${toggle('contrast', 'High contrast')}${toggle('traces', 'Fold outlines')}</div>
    <h3>Redactor pace</h3>${tabs([['pace-0','Every 2 turns'],['pace-1','Every 3 turns'],['pace-2','Wait only']], 'pace-' + o.pace)}
    <p class="sub">${o.pace === 2 ? 'Only Wait moves the pencil. Lure it into ink for red seals.' : 'You can undo a catch. No clock is running.'}${o.pace ? ' Gilt allows extra turns for longer chases.' : ''}</p>
    </div>` + foot(action('back', 'Done', 'check', true))
}

export function contents (s, group, book) {
  const lo = group === 'pages' ? 0 : group === 'bonus' ? 12 : 16
  const hi = [12, 16, 32][lo === 0 ? 0 : lo === 12 ? 1 : 2]
  const proof = lo === 16
  const intro = proof
    ? 'Buy a reversed plate once. Two new letters, a different route and free retries. Each finished proof adds one ink worker.'
    : group === 'bonus'
      ? (s.done & 2048 ? 'Four notes the Editor thought nobody would read.' : 'Bind both histories on page 12 to open these leaves.')
      : 'Choose a page to start it again. Ink and tools stay with you.'
  let rows = ''
  for (let i = lo; i < hi; i++) {
    const has = proof ? pressed(s.plates, i - 16) : unlocked(s.done, i)
    const canPrint = proof && (s.done & 8) && pressed(s.done, i - 16)
    const done = pressed(proof ? s.proofs : s.done, i % 16)
    const cost = proof ? book.plateCost(i - 16) : 0
    const flower = pressed(proof ? s.nightFlowers : s.flowers, i % 16)
    const gilt = pressed(proof ? s.nightGold : s.gold, i % 16)
    const flag = !has ? (canPrint ? money(cost) : icon('lock', 16)) :
      (gilt ? icon('crown', 18) : flower ? icon('flower', 17) : done ? icon('check', 18) : icon('next', 16))
    rows += `<button class="leaf ${gilt ? 'gilt' : ''} ${i === s.page ? 'here' : ''}" data-do="${has ? 'open' : 'plate'}-${i}" ${!has && (!canPrint || s.ink < cost) ? 'disabled' : ''} ${canPrint && !has ? 'data-price="' + cost + '"' : ''}>
      <b>${numberOf(i)}</b><span>${has || canPrint ? titleOf(i) : 'Sealed'}<small>${has ? (done ? 'Best ' + s.bests[i] + ' · ' : '') + 'Gilt ' + book.par(i) : canPrint ? 'Print plate' : proof ? 'Bind page ' + (i - 15) : 'Locked'}${s.request === i + 1 ? ' · Requested' : ''}</small></span>
      <span class="leafmark">${flag}<span class="visually-hidden">${gilt ? 'Gilt mark' : flower ? 'Flower taken' : done ? 'Bound' : ''}</span></span></button>`
  }
  return head(`${s.bound + s.proofCount} / 32 bound &nbsp; · &nbsp; ${s.goldCount} gilt`, 'The contents') +
    tabs([['pages', 'Chronicle'], ['bonus', 'Marginalia'], ['proofs', 'Night proofs']], group) +
    `<p class="sub">${intro}</p>${proof ? `<div class="available">${icon('ink', 17)} <b data-ink>${s.ink}</b> ink available</div>` : ''}
    <div class="indexGrid">${rows}</div>` + foot(action('back', 'Return', 'back'), action('archive', 'Read the record', 'pages'))
}

export function archive (s) {
  const entries = pages.map((p, i) => !pressed(s.done, i) ? '' :
    `<article class="excerpt">${p.plate ? `<img src="../media/${p.plate}.webp" alt="">` : ''}<h3>${numberOf(i)} · ${p.heading}</h3><p>${p.note}</p>
      ${exchange(p.said, p.reply)}${p.after ? `<p>${p.after}</p>${exchange(endingLine, endingReply)}` : ''}</article>`).join('')
  const notes = streets.map(([title, , note], i) => pressed(s.proofs, i) ? `<article class="excerpt"><h3>${title}</h3><p>${note}</p></article>` : '').join('')
  return head('The restored entries', 'Book of evidence') + ribbon(s) + (s.done & 2048 ? exLibris : '') +
    `<div class="archive">${entries || '<p>Reach the first door to recover a piece of the family record.</p>'}
    ${notes ? '<h2>Letters from town</h2>' + notes : ''}
    ${s.flowerCount === 32 ? '<article class="excerpt"><h3>The thirty-third flower</h3><p>We put all thirty-two in a heavy book and waited. In spring a new flower grew out of the spine. A bookworm arrived to claim it.</p></article>' : ''}</div>` +
    foot(action('back', 'Contents', 'back', true))
}

export function press (s, part, book, district) {
  let content = ''
  if (part === 'press') {
    content = `<div class="pressIntro">${pressArt(s)}<div><h3>${s.workers + s.proofCount} at the press</h3>
      <p>${s.workers ? `They print ${s.rate * 2} ink a minute, even while you’re away for up to two hours.` : 'Take a letter to the door. It will print ink here while you play.'}</p>
      <div class="meter"><i data-fraction style="width:${s.fraction / 300}%"></i></div></div></div>
      <div class="shop">${network.map(([mark, name, text], i) => {
        const has = pressed(s.tools, i), price = book.prices[i], needs = i === 4 && !(s.tools & 1)
        return `<button class="purchase ${has ? 'purchased' : ''}" data-do="buy-${i}" ${has || needs || s.ink < price ? 'disabled' : ''} ${!has && !needs ? `data-price="${price}"` : ''}>
        <b>${mark}</b><span>${name}<small>${text}</small></span>
        ${has ? icon('check', 19) : needs ? '<small>Dash first</small>' : money(price)}</button>`
      }).join('')}</div>`
  } else if (part === 'atlas') {
    content = atlas(s, book, district)
  } else if (part === 'orders') {
    content = s.done & 8 ? `<div class="delivery"><h3><span data-copies>${s.copies.toLocaleString('en')}</span> maps sent</h3>
      <p>Every 10 ink sends ${s.batch} maps. Letters, proofs, gilt marks and restored streets make each run larger. Auto prints in batches of ten ink, keeping your chosen reserve.</p>
      ${foot(action('batch', 'Print · 10 ink', 'press', true, 'data-price="10"' + (s.ink < 10 ? ' disabled' : '')), action('auto', ['Auto off', 'Auto · keep 60', 'Auto · keep 150'][s.auto], 'ink'))}
      <hr><h3>${icon('mail', 22)} Postbag · ${s.orders} filled</h3>
      <p>Bring the flower through the door on <b>${stamp(s.request - 1)} · ${titleOf(s.request - 1)}</b>. The town will sponsor three free print runs.</p>
      ${foot(action('open-' + (s.request - 1), 'Take request', 'next'), action('reroll', 'Next letter', 'mail'))}
      <hr><p>${s.copies >= 120 ? 'The golden scarf is yours. Find it in Silks.' : 'Send 120 maps for a golden scarf.'}
      ${s.copies >= 500 ? ' A reader wrote back from the far shore.' : ' A final letter arrives at 500.'}</p>
      ${s.copies >= 500 ? '<blockquote>“Ours went to the next town, then the next. The old printer’s little footnote points past the end of your map, all the way to my door.”</blockquote>' : ''}</div>`
      : '<p class="reading">Bind page 4 to open the postbag and print free maps for the town.</p>'
  } else {
    content = `<p class="sub">The river left the wool in surprisingly good condition.</p><div class="swatches">${['Vermilion','River','Damson','Gold'].map((name, i) => {
      const ok = i === 0 || (i < 3 ? pressed(s.tools, i + 5) : s.copies >= 120)
      return `<button data-do="dye-${i}" aria-pressed="${s.dye === i}" ${ok ? '' : 'disabled'}><i class="silk s${i}"></i>${name} ${ok ? s.dye === i ? icon('check') : '' : icon('lock', 17)}</button>`
    }).join('')}</div><p class="sub">Buy river and damson silk under Tools. Send 120 maps for gold.</p>`
  }
  return head(`${icon('ink', 16)} <span data-ink>${s.ink}</span> ink &nbsp; · &nbsp; ${s.rate * 2} / min`, 'The Vale Press') +
    tabs([['press', 'Tools'], ['orders', 'Print runs'], ['atlas', 'Map'], ['silk', 'Silks']], part) + content +
    foot(action('back', 'Return', 'back'), action('proofs', 'Night proofs', 'moon'))
}


export function caught (s) {
  const inked = s.cause === 2
  return head(stamp(s.page), inked ? 'A little too inky.' : 'Struck from the record.', false) +
    `<div class="cancelled">${icon(inked ? 'ink' : 'pencil', 45)} OMITTED</div>
     <p class="reading">${inked ? 'The spout itself is safe. The line of wet ink is not.' : 'When the eye opens, the pencil moves after you. A gap or a blue § will stop it.'}</p>` +
    foot(action('undo', 'Undo last turn', 'undo', true), action('retry', 'Retry', 'retry')) +
    foot(action('options', 'Settings', 'gear'), action('pages', 'Pages', 'pages'))
}

export function bound (s) {
  const n = s.page, p = pageOf(n), proof = n >= 16, story = n < 12, last = n === 11
  const heading = proof ? 'A letter from ' + titleOf(n) : p.heading
  const body = proof ? streets[n - 16][2] : p.note
  const illus = !proof && (p.plate || (n === 0 && 'staff'))
  const first = n === 0 && !(s.tools & 1) && s.ink >= 5
  const next = n < 11 ? action('next', 'Turn the page', 'next', !first)
    : last ? action('bonus', 'Open marginalia', 'pages', true)
      : n < 15 ? action('next', 'Next note', 'next', true)
        : proof ? action('proofs', 'Night proofs', 'moon', true) : action('pages', 'The contents', 'pages', true)
  const gilt = s.flower && s.turn <= s.par
  const end = last ? `<p>${p.after}</p><div class="caption" id="endCaption" role="status" hidden></div>` : ''
  return head(`${stamp(n)} &nbsp; · &nbsp; ${last ? 'The names restored' : 'Bound'}`, heading, false) +
    `<div class="story ${illus ? 'illustrated' : ''}">${illus ? `<img alt="" src="../media/${illus}.webp">` : ''}
    <div><p>${body}</p>${end}${proof && !pressed(s.streets, n - 16) ? '<p class="inkNote">The night shift can print this street on the town map.</p>' : ''}
    ${n === 3 ? '<p class="inkNote">Night proofs and print runs are now open at the press.</p>' : ''}
    ${last ? '<p class="inkNote">The end · Four puzzles have appeared in the margins.</p>' : ''}</div></div>` +
    (story ? ribbon(s, last ? 'restored' : '') : '') +
    `<div class="takings"><span>${s.turn} turns</span><span>Best ${s.best}</span><span>${icon(gilt ? 'crown' : 'flower', 17)} ${gilt ? 'Gilt' : s.flower ? 'Flower' : 'Gilt in ' + s.par}</span>${s.reward ? `<span>+${s.reward} ink</span>` : ''}${s.awards & 4 ? '<span>Request filled</span>' : ''}</div>
    ${s.flowerCount === 32 ? '<p class="sub">A new entry awaits in the Book of evidence.</p>' : ''}
    ${first ? '<p class="sub">Five drops print a permanent Dash. Leap two squares once per page.</p>'
      : n === 0 && s.tools & 1 ? '<p class="sub">Dash printed. Choose Dash, then a direction to leap two squares.</p>' : ''}` +
    foot(...(first ? [action('starter', 'Print Dash · 5 ink', 'dash', true)] : []), next,
      ...(first ? [] : [proof ? action('map-' + (n - 16), 'Town map', 'pages') : action('press', 'Press', 'press')]), action('retry', 'Replay', 'retry')) +
    (last ? `<div class="colophon">${exLibris}<button class="textLink" data-do="hearEnd">${icon('sound', 16)} Hear the Editor</button></div>` : '')
}

export function artPanel (screen, s, optionsData, book, memory, district) {
  if (['guide','keys','threats'].includes(screen)) return guide(screen)
  if (['pages','bonus','proofs'].includes(screen)) return contents(s, screen, book)
  if (['press','silk','orders','atlas'].includes(screen)) return press(s, screen, book, district)
  if (screen === 'options') return options(optionsData)
  if (screen === 'hint') return hint(s)
  if (screen === 'room') return head(stamp(s.page), 'Room in words') + room(s, book) + foot(action('back', 'Return', 'back', true))
  if (screen === 'archive') return archive(s)
  if (screen === 'bookplate' && s.done & 2048) return bookplate(s)
  if (screen === 'elsewhere') return head('Another reader', 'The book has moved', false) +
    '<p class="reading">Another tab changed your save. To protect its progress, this copy will last only until you close or reload it.</p>' +
    foot(action('reload', 'Load latest save', 'pages', true), action('back', 'Keep playing here without saving', 'back'))
  if (screen === 'caught') return caught(s)
  if (screen === 'bound') return bound(s)
  return pause(s, memory)
}
