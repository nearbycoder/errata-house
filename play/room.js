// A text plan, recomputed from the same collision surface as the drawing.
// Ask the engine about each landing so the report knows about the next
// pencil step, rotating nozzle and safety tool, even on a night proof.
import { adjacent, pressed, WIDTH, HEIGHT } from './core.js'
import { lettersOf } from './story.js'

export const cell = q => String.fromCharCode(65 + q % WIDTH) + (Math.floor(q / WIDTH) + 1)
const directions = ['up', 'right', 'down', 'left']
const hinges = 'ABC'
const carriers = s => s.floor[s.hero] >= 2 && s.floor[s.hero] <= 4
  ? ' On fold ' + hinges[s.floor[s.hero] - 2] + '.' : ''
const line = (item, detail) => `<div><dt>${item}</dt><dd>${detail}</dd></div>`
const list = (heading, rows) => `<section><h3>${heading}</h3><dl>${rows.join('')}</dl></section>`

export function sayWhere (s) {
  const here = [`Square ${cell(s.hero)}.${carriers(s)}`]
  const exits = directions.filter((_, i) => s.floor[adjacent(s.hero, i)])
  here.push(exits.length ? 'Walk ' + exits.join(', ') + '.' : 'No walkable neighbours.')
  if (s.slip >= 0) here.push('Hidden. Slip to ' + cell(s.slip) + '.')
  if (s.red >= 0) here.push('Pencil ' + cell(s.red) + (s.willMove && s.pursuit !== s.red ? ', moves next.' : '.'))
  if (!s.flower) here.push('Flower ' + cell(s.paper.indexOf('*')) + '.')
  for (let i = 0; i < lettersOf(s.page).length; i++) {
    if (!pressed(s.letters, i)) here.push(lettersOf(s.page)[i] + ' at ' + cell(s.paper.indexOf(String(i + 1))) + '.')
  }
  here.push(`Door ${cell(s.door)}, ${s.ready ? 'open' : 'closed'}.`)
  return here.join(' ')
}

// Describe contiguous pieces of paper from left to right, then top to bottom.
function spans (s, test, row) {
  const matches = []
  for (let i = row * WIDTH; i < (row + 1) * WIDTH; i++) {
    if (!test(s.floor[i])) continue
    const begin = i
    while (i % WIDTH < WIDTH - 1 && test(s.floor[i + 1])) i++
    matches.push(begin === i ? cell(i) : cell(begin) + ' to ' + cell(i))
  }
  return matches.join(', ')
}
function surface (s, id) {
  return Array.from({ length: HEIGHT }, (_, i) => spans(s, q => q === id, i)).filter(Boolean).join(', ')
}
function stream (s) {
  const wet = s.jet.filter(q => s.floor[q] && q !== s.firstMargin && q !== s.lastMargin).map(cell)
  return `From ${cell(s.origin)} going ${directions[s.aim]}. ${wet.length ? 'Wet paper at ' + wet.join(', ') + '.' : 'Clear of paper.'}`
}
function danger (s, p) {
  if (p.status === 2) return p.cause === 2 ? 'Ink would catch you.' : 'The pencil would catch you.'
  if (p.shield > s.shield) return 'Uses your Exclamation.'
  if (p.status === 1) return 'Binds the page.'
  if (p.red < 0 && s.red >= 0) return 'Blots the pencil.'
  if (p.red !== s.red) return 'Pencil to ' + cell(p.red) + '.'
  return ''
}
export function room (s, book) {
  const here = [line('Position', cell(s.hero) + '.' + carriers(s) + ' Turn ' + s.turn + '.')]
  const needs = [...hinges].filter((_, i) => pressed(s.join, i) && !pressed(s.folds, i))
  const letters = [...lettersOf(s.page)].map((ch, i) =>
    pressed(s.letters, i) ? ch + ' taken' : ch + ' at ' + cell(s.paper.indexOf(String(i + 1))))
  here.push(line('Letters', letters.join(', ') + '.'))
  here.push(line('Flower', (s.flower ? 'Taken' : cell(s.paper.indexOf('*'))) + '. Gilt in ' + s.par + ' turns.'))
  here.push(line('Door', cell(s.door) + (s.ready ? ', open.' : ', closed.') +
    (s.sealed && s.red >= 0 ? ' Blot the pencil.' : '') + (needs.length ? ' Leave ' + needs.join(', ') + ' folded.' : '')))
  if (s.firstMargin >= 0) here.push(line('Margins', cell(s.firstMargin) + ' and ' + cell(s.lastMargin) + '. Safe from ink and pencil.'))
  if (s.red >= 0) {
    const pace = s.stun ? 'Still for ' + s.stun + ' turns.' : book.pace === 2 ? 'Moves on Wait only.' :
      s.willMove ? 'Can move next turn.' : 'Still next turn.'
    here.push(line('Pencil', cell(s.red) + '. ' + pace))
  }
  if (s.origin >= 0) here.push(line('Jet', stream(s)))
  const steps = []
  for (let n = 0; n < 8; n++) {
    const p = book.act(n, true).state
    if (p) steps.push(line((n < 4 ? 'Walk ' : 'Dash ') + directions[n % 4], cell(p.hero) + '. ' + danger(s, p)))
  }
  if (s.slip >= 0) steps.push(line('Slip', cell(s.slip) + '.'))
  if (s.red >= 0) steps.push(line('Wait', danger(s, book.act(13, true).state) || 'No movement.'))
  const folds = []
  for (let i = 0; i < 3; i++) {
    if (!s.hinges[i]) continue
    const p = book.act(8 + i, true).state
    const strip = surface(s, i + 2)
    const change = p ? `Lands on ${surface(p, i + 2)}. ${p.hero !== s.hero ? 'Carries you to ' + cell(p.hero) + '. ' : ''}${danger(s, p)}` +
      (s.origin !== p.origin || s.aim !== p.aim ? ' New jet. ' + stream(p) : '') : 'Blocked by another strip.'
    folds.push(line((pressed(s.folds, i) ? 'Unfold ' : 'Fold ') + hinges[i], `Now on ${strip}. ${change}`))
  }
  const paths = []
  for (let row = 0; row < HEIGHT; row++) {
    const squares = spans(s, Boolean, row)
    if (squares) paths.push(line('Row ' + (row + 1), squares))
  }
  return `<div id="report"><p>Columns A to K run left to right. Rows 1 to 7 run from top to bottom. Only printed squares support your feet.</p>
    ${list('On the page', here)}${list('Creases', folds)}${list('Walkways', paths)}
    ${steps.length ? list('Travel from this square', steps) : ''}</div>`
}
