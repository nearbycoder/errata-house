// The same commands are dispatched by keyboard shortcuts, the page controls
// and a standard controller. No controller data or button state is persisted.
const directions = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']
const movement = { w: 0, d: 1, s: 2, a: 3 }
const keys = { '1': 'fold-0', '2': 'fold-1', '3': 'fold-2', q: 'cycle', ' ': 'fold',
  v: 'preview', z: 'undo', r: 'retry', x: 'dash', c: 'comma', e: 'slip', '.': 'wait',
  p: 'press', b: 'pages', g: 'guide', h: 'hint', l: 'room', Escape: 'pause' }
const selects = 'button:enabled, a[href], input:enabled'
const focusable = el => el?.matches?.(selects)
const hotspots = root => [...root.querySelectorAll(selects)].filter(n => n.getClientRects().length)
const focused = () => document.activeElement
const selected = () => document.querySelector('.padfocus')
function mark (node, pad) {
  selected()?.classList.remove('padfocus')
  if (!node) return
  node.focus({ preventScroll: true })
  if (pad) node.classList.add('padfocus')
  node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function focusMenu (root, pad, command) {
  const buttons = hotspots(root)
  const pick = (command && buttons.find(b => b.dataset.do === command)) ||
    buttons.find(b => b.classList.contains('mainAction')) ||
    buttons.find(b => b.getAttribute('aria-pressed') === 'true') ||
    buttons.find(b => !b.classList.contains('close')) || buttons[0]
  if (pick) mark(pick, pad)
}

// Favour buttons directly above/below before crossing to a different column.
// A scrollable chapter can contain more prose than controls. Let a controller
// scroll through that text before advancing to an offscreen button.
function navigate (root, dir, pad) {
  const list = hotspots(root)
  const here = focused(), i = list.indexOf(here)
  if (i === -1) return focusMenu(root, pad)
  const horizontal = dir % 2
  const sign = dir === 1 || dir === 2 ? 1 : -1
  if (here.type === 'range' && horizontal) {
    here.value = Number(here.value) + Number(here.step) * sign
    here.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const box = el => {
    const r = el.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }
  const [x, y] = box(here)
  let best, cost = Infinity
  for (const el of list) {
    if (el === here) continue
    const [a, b] = box(el)
    const ahead = sign * (horizontal ? a - x : b - y)
    const miss = Math.abs(horizontal ? b - y : a - x)
    if (ahead < 6 || (horizontal && miss > 58)) continue
    const test = ahead + miss * 1.45 + miss * miss / Math.max(1, ahead) * 0.2
    if (test < cost) { cost = test; best = el }
  }
  if (!horizontal && root.scrollHeight > root.clientHeight + 1) {
    const end = root.scrollHeight - root.clientHeight
    const r = root.getBoundingClientRect()
    const offscreen = !best || (sign > 0 ? box(best)[1] > r.bottom : box(best)[1] < r.top)
    if (offscreen && (sign > 0 ? end - root.scrollTop > 1 : root.scrollTop > 1)) {
      root.scrollTop += sign * root.clientHeight * 0.63
      return
    }
  }
  if (!best) best = list[(i + sign + list.length) % list.length]
  mark(best, pad)
}

export function input ({ dispatch, method, wake, menu, screen, setOption }) {
  const reset = () => {
    selected()?.classList.remove('padfocus')
    held.clear()
  }
  document.addEventListener('pointerdown', e => {
    reset()
    method(e.pointerType === 'touch' || e.pointerType === 'pen' ? 'touch' : 'mouse')
    wake()
  }, true)
  // Some mobile browsers suppress the compatibility click immediately
  // after a swipe. Handle a short single-finger release on the same button
  // directly. Cancelling just that touchend avoids firing it a second time.
  // A drag in a long menu still belongs to the browser's scroll handling.
  let tap
  document.addEventListener('touchstart', e => {
    const button = e.target.closest?.('button[data-do]:enabled')
    const point = e.touches[0]
    tap = button && e.touches.length === 1 ? {
      button, x: point.clientX, y: point.clientY, id: point.identifier
    } : null
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!tap) return
    const point = e.touches[0]
    if (!point || Math.hypot(point.clientX - tap.x, point.clientY - tap.y) > 12) tap = null
  }, { passive: true })
  document.addEventListener('touchcancel', () => { tap = null }, { passive: true })
  document.addEventListener('touchend', e => {
    const hit = tap
    tap = null
    if (!hit || e.touches.length || !e.cancelable || !hit.button.isConnected || hit.button.disabled) return
    const point = e.changedTouches[0]
    if (point.identifier !== hit.id || Math.hypot(point.clientX - hit.x, point.clientY - hit.y) > 12) return
    const target = document.elementFromPoint(point.clientX, point.clientY)
    if (!hit.button.contains(target)) return
    e.preventDefault()
    wake()
    dispatch(hit.button.dataset.do)
  }, { passive: false })
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-do]')
    if (!b || b.disabled) return
    wake()
    dispatch(b.dataset.do)
  })
  document.addEventListener('input', e => {
    if (e.target.dataset.opt) setOption(e.target.dataset.opt, Number(e.target.value), e.target)
  })
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    method('keyboard')
    selected()?.classList.remove('padfocus')
    wake()
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const dir = movement[key] ?? directions.indexOf(key)
    const root = menu()
    if (key === 'Tab') return
    if (key === 'm') {
      e.preventDefault()
      if (!e.repeat) dispatch('mute')
      return
    }
    if (root) {
      const state = screen()
      if (key === 'Escape' || (key === 'l' && state === 'room')) {
        e.preventDefault()
        if (!e.repeat && state) dispatch('back')
      } else if (dir >= 0) {
        e.preventDefault()
        navigate(root, dir, false)
      } else if (key === 'z' && state === 'caught') {
        e.preventDefault()
        if (!e.repeat) dispatch('undo')
      } else if (key === 'r' && ['caught', 'pause', 'bound'].includes(state)) {
        e.preventDefault()
        if (!e.repeat) dispatch('retry')
      } else if ((key === 'Enter' || key === ' ') && !focusable(focused())) {
        e.preventDefault()
        if (!e.repeat) {
          focusMenu(root, false)
          if (focusable(focused())) focused().click()
        }
      } else if (e.repeat && (key === 'Enter' || key === ' ')) e.preventDefault()
      return
    }
    if ((key === ' ' || key === 'Enter') && focusable(focused()) && focused().matches(':focus-visible')) return
    if (dir >= 0) {
      e.preventDefault()
      focused()?.blur()
      dispatch('move-' + dir, e.repeat)
    } else if (keys[key]) {
      e.preventDefault()
      focused()?.blur()
      if (!e.repeat) dispatch(keys[key])
    }
  })

  const held = new Map()
  const mapped = ['fold', 'undo', 'dash', 'comma', 'prev', 'cycle', 'preview', 'context', 'press', 'pause']
  const dpad = [12, 15, 13, 14]
  const poll = now => {
    if (!navigator.getGamepads || document.hidden || !document.hasFocus()) return
    let controllers
    try { controllers = navigator.getGamepads() } catch { return }
    const down = new Set()
    for (const pad of controllers) {
      if (!pad || pad.connected === false) continue
      const [x, y] = pad.axes
      if (Math.max(Math.abs(x), Math.abs(y)) > 0.6) {
        down.add(Math.abs(x) > Math.abs(y) ? (x > 0 ? 15 : 14) : (y > 0 ? 13 : 12))
      }
      for (let i = 0; i < 16; i++) if (pad.buttons[i]?.pressed || pad.buttons[i]?.value > 0.6) down.add(i)
    }
    for (const b of held.keys()) if (!down.has(b)) held.delete(b)
    for (const b of down) {
      const repeat = held.has(b)
      const dir = dpad.indexOf(b)
      if (repeat && (dir < 0 || now < held.get(b))) continue
      held.set(b, now + (repeat ? 175 : 330))
      method('pad')
      wake()
      const root = menu()
      if (root) {
        if (dir >= 0) navigate(root, dir, true)
        else if (b === 0) {
          if (!root.contains(focused()) || !focusable(focused())) focusMenu(root, true)
          if (focusable(focused())) focused().click()
        } else if (b === 1 && screen()) dispatch('back')
        else if (b === 9) dispatch(screen() ? 'back' : 'start')
        else if (b === 4 || b === 5) {
          const options = hotspots(root), i = options.indexOf(focused())
          mark(options[(i + (b === 4 ? -1 : 1) + options.length) % options.length], true)
        }
      } else if (dir >= 0) dispatch('move-' + dir, repeat)
      else if (mapped[b]) dispatch(mapped[b])
    }
  }
  return { reset, poll }
}


// Only the round seal starts a drag. The paper itself remains a walking
// target so a press on a narrow strip is never mistaken for a fold.
export function pointer (theatre, control, { idle, playable, peek, hit, walk, step, state, dismiss, settle }) {
  const canvas = theatre.canvas
  let down
  const locate = e => theatre.pointer(e.clientX, e.clientY)
  const clear = () => {
    canvas.classList.remove('can-walk', 'can-fold', 'folding')
    if (down && canvas.hasPointerCapture(down.id)) canvas.releasePointerCapture(down.id)
    down = null
    control.scrubbing = null
    control.cursor = -1
    control.route = []
    if (!control.sticky) peek(-1)
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !playable()) return
    const pt = locate(e)
    const p = theatre.print.leaves[pt.hit]
    const d = p && (p.landed[0] - p.cells[0])
    down = { ...pt, id: e.pointerId, sx: e.clientX, sy: e.clientY,
      along: p?.hinge > 0 ? 'x' : 'y', dir: Math.sign(d) * (state().folds & (1 << pt.hit) ? -1 : 1) }
    canvas.setPointerCapture(e.pointerId)
    if (pt.hit !== -1) peek(pt.hit)
  })
  canvas.addEventListener('pointermove', e => {
    if (!idle() || !e.isPrimary) return
    const pt = locate(e)
    if (down) {
      const d = down
      if (d.id !== e.pointerId || d.hit < 0 || !control.preview?.state) return
      const travel = (pt[d.along] - d[d.along]) * d.dir
      if (Math.abs(travel) > 10 || d.drag) {
        d.drag = true
        canvas.classList.add('folding')
        control.scrubbing = { k: d.hit, frac: Math.min(1, Math.max(0, travel / 184)) }
      }
      return
    }
    if (e.pointerType === 'touch') return
    canvas.classList.toggle('can-fold', pt.hit >= 0)
    const q = pt.hit < 0 ? pt.q : -1
    canvas.classList.toggle('can-walk', !!state().floor[q])
    if (control.cursor !== q) { control.cursor = q; walk(q, true) }
    if (!control.sticky) peek(pt.hit)
  })
  canvas.addEventListener('pointerup', e => {
    if (!down || down.id !== e.pointerId) return
    const d = down
    const x = e.clientX - d.sx, y = e.clientY - d.sy
    const frac = control.scrubbing?.frac || 0
    clear()
    if (!playable()) return
    if (d.hit >= 0) {
      if (d.drag) {
        if (frac >= 0.33) hit(d.hit, frac)
        else settle(d.hit, frac)
      } else hit(d.hit)
    } else if (Math.hypot(x, y) > (e.pointerType === 'touch' ? 20 : 32)) {
      step(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0))
    } else if (d.q >= 0) walk(d.q)
    else dismiss()
  })
  canvas.addEventListener('pointerleave', () => { if (!down) clear() })
  canvas.addEventListener('pointercancel', clear)
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  return clear
}
