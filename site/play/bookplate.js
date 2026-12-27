// A local, reprintable ex libris. No names or device details leave the browser.
export const edition = s => s.goldCount === 32 ? 'The gilt edition' :
  s.proofCount === 16 ? 'The night edition' : s.bound === 16 ? 'The unabridged edition' : 'The family edition'

const ink = '#152c31', gold = '#ae6b21', red = '#ac2914'
let download
export function releasePlate () {
  if (download) URL.revokeObjectURL(download)
  download = null
}

function render (g, portrait, s) {
  const dark = s.proofCount === 16, gilt = s.goldCount === 32
  const accent = gilt ? gold : dark ? '#135974' : red
  const rule = (x, y, w, h, colour = ink) => {
    g.fillStyle = colour
    g.fillRect(x, y, w, h)
  }
  const label = (t, font, y, colour = ink, x = 750) => {
    g.font = font
    g.fillStyle = colour
    g.fillText(t, x, y)
  }
  const flower = (x, y, r) => {
    g.save()
    g.translate(x, y)
    g.scale(r / 50, r / 50)
    for (let i = 0; i < 8; i++) {
      g.beginPath()
      g.moveTo(-2, -6)
      g.bezierCurveTo(-26, -36, -5, -39, 0, -51)
      g.bezierCurveTo(5, -40, 21, -38, 2, -6)
      g.fillStyle = i % 2 ? accent : ink
      g.fill()
      g.rotate(Math.PI / 4)
    }
    g.beginPath()
    g.arc(0, 0, 12, 0, Math.PI * 2)
    g.fillStyle = '#fac062'
    g.fill()
    g.lineWidth = 3
    g.strokeStyle = ink
    g.stroke()
    g.restore()
  }
  g.textAlign = 'center'
  rule(0, 0, 1500, 2000, '#fff0cf')
  for (const [inset, width, colour] of [[27, 8, ink], [43, 3, red], [69, 5, ink], [77, 2, ink]]) {
    g.lineWidth = width
    g.strokeStyle = colour
    g.strokeRect(inset, inset, 1500 - 2 * inset, 2000 - 2 * inset)
  }
  for (const x of [69, 1431]) {
    for (const y of [69, 1931]) {
      rule(x - 43, y - 42, 86, 84, '#fff0cf')
      flower(x, y, 47)
    }
    for (let y = 170; y < 1900; y += 83) flower(x, y, 15)
  }
  for (const x of [167, 1333]) {
    flower(x, 184, 61)
    flower(x, 1833, 51)
  }
  for (const x of [255, 998]) {
    rule(x, 179, 247, 3)
    rule(x, 187, 247, 1)
  }
  label('E X   L I B R I S', '700 53px Body', 203, accent)
  label('Errata House', '163px Fell', 399)
  label('Mara, Ivo & Nell Vale', 'italic 66px Fell', 492, accent)
  g.save()
  g.globalCompositeOperation = 'multiply'
  g.drawImage(portrait, 157, 541, 1186, 790)
  g.restore()
  label('This copy belongs to', 'italic 57px Body', 1432)
  rule(252, 1580, 996, 3)
  flower(217, 1580, 22)
  flower(1283, 1580, 22)
  label(edition(s), '84px Fell', 1720, accent)
  const count = s.bound + s.proofCount
  const turns = s.bests.reduce((a, b) => a + b, 0)
  label(`${count} pages   ·   ${s.flowerCount} flowers   ·   ${s.goldCount} gilt marks`, '700 51px Body', 1807)
  label(`The Vale Press     •     Best turns combined   ${turns}`, 'italic 44px Body', 1871)
}

export async function printPlate (s) {
  const canvas = document.getElementById('impression')
  const note = document.getElementById('proofNote')
  const keep = document.getElementById('keep')
  if (!canvas) return
  try {
    const image = new Image()
    image.src = new URL('../media/home.webp', import.meta.url).href
    await Promise.all([image.decode(), ...['48px Fell', 'italic 48px Fell', '700 48px Body', 'italic 48px Body'].map(font => document.fonts.load(font))])
    if (!canvas.isConnected) return
    render(canvas.getContext('2d'), image, s)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!canvas.isConnected) return
    download = URL.createObjectURL(blob)
    keep.href = download
    keep.hidden = false
    note.textContent = 'Sign it by hand. Reprint it from the Book of evidence whenever you improve your record.'
  } catch {
    note.textContent = 'The plate couldn’t be printed. Return to the Book of evidence to try again.'
  }
}
