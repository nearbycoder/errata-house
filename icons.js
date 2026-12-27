// A small set of uniformly engraved symbols for the book and its jacket.
const pen = {
  launch: 'M10 6H4v14h14v-6M11 13 21 3M13 3h8v8',
  film: 'M3 4h18v16H3ZM3 8h18M3 16h18M7 4v4m5-4v4m5-4v4M7 16v4m5-4v4m5-4v4',
  zoom: 'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM7.5 10.5h6m-3-3v6',
  download: 'M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5',
  menu: 'M2 5h20M2 12h20M2 19h20',
  starburst: 'M12 2v20M3 7l18 10M3 17l18-10',
  pages: 'M2 5q5-2 10 2 5-4 10-2v14q-5-2-10 1-5-3-10-1ZM12 7v13M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  ink: 'M12 2c-2 5-7 9-7 13a7 7 0 0 0 14 0c0-4-5-8-7-13ZM8 15q0 3 3 3',
  gear: 'M9 5V2h6v3l2 1 3-1 2 4-3 2v2l3 2-2 4-3-1-2 1v3H9v-3l-2-1-3 1-2-4 3-2v-2L2 9l2-4 3 1ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  pause: 'M6 4h3v16H6ZM15 4h3v16h-3Z',
  sound: 'M3 9h4l6-5v16l-6-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M2 9h5l6-5v16l-6-5H2ZM16 9l6 6m0-6-6 6',
  guide: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8.5 9a3.5 3.5 0 1 1 5 3c-1 .5-1.5 1-1.5 2m0 3v.5',
  hint: 'M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 19h6m-5 3h4M9 9l3 3 3-3m-3 3v4',
  eye: 'M2 12Q12-3 22 12 12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  undo: 'M9 4 2.8 10 9 16M3 10h10a7 7 0 0 1 7 8v2',
  retry: 'M3 3v7h7M3 10a9 9 0 1 1 1 8',
  next: 'M2 12h19m-7-8 8 8-8 8',
  back: 'M22 12H3m7-8-8 8 8 8',
  play: 'M6 3l15 9-15 9Z',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M3 12l6 6L21 5',
  flower: 'M12 7C6-1 1 5 7 10c-8-2-7 6 0 5-6 6 1 10 5 2 4 8 11 4 5-2 7 1 8-7 0-5 6-5 1-11-5-3ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  lock: 'M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3',
  door: 'M3 21h18M6 21V10Q6 5 12 2q6 3 6 8v11M9 14h1',
  wait: 'M5 3h14M5 21h14M6 3c0 8 6 6 6 9s-6 1-6 9M18 3c0 8-6 6-6 9s6 1 6 9',
  dash: 'M2 12h19m-5-5 5 5-5 5M6 6h6M6 18h6',
  coffee: 'M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6ZM17 9a3 3 0 1 1 0 6M3 22h16M8 5C6 3 9 3 8 1m5 4c-2-2 1-2 0-4',
  key: 'M2 6h20v13H2Zm4 4h.3m3.7 0h.3m3.7 0h.3m3.7 0h.3M7 15h10',
  gamepad: 'M8 17l-3 3q-4 1-3-5l1-6q1-5 6-4l3 1 3-1q5-1 6 4l1 6q1 6-3 5l-3-3H8ZM6 11h5M8.5 8.5v5M15 12h.5m2-3h.5',
  hand: 'M8 14V4a2 2 0 0 1 4 0v7-3a2 2 0 0 1 4 0v4-2a2 2 0 0 1 4 0v5l-3 6H9L3 13q1-4 5 1',
  press: 'M2 3h20v3H2Zm3 4v14m14-14v14M2 21h20M12 6v7M8 9h8m-9 5h10M8 18h8',
  crown: 'M3 7l5 4 4-7 4 7 5-4-2 10H5Zm3 13h12',
  mail: 'M2 5h20v14H2Zm0 0 10 9L22 5M3 18l6-6m12 6-6-6',
  pencil: 'M4 15 16 3l5 5L9 20l-7 2ZM4 15l5 5M14 5l5 5M7 17l10-10',
  fold: 'M4 12V3h16v18H4v-5M12 3v2m0 4v2m0 4v2m0 3v1M2 11Q7 4 17 11l-1-4m1 4h-5',
  star: 'M12 2Q13 11 21 12 13 13 12 22 11 13 3 12 11 11 12 2Z',
  moon: 'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12ZM17 2v6m-3-3h6m-1 5h3'
}
export function icon (name, size = 21) {
  return `<svg width="${size}" height="${size}" fill="${['play', 'pause', 'star'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${pen[name]}"/></svg>`
}
export function typeset (root = document) {
  for (const node of root.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon, node.dataset.size || 21)
}
