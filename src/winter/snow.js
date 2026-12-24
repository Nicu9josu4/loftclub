import { ledges } from './useWinter'

// Falling snow on one full-window canvas. Returns { stop() }.
const COLORS = { dark: '#f4f6f8', light: '#64798f' } // white would vanish on the light theme
const FADE = 0.03 // how fast the snow fades while a form is being filled in

export function startSnow(canvas) {
  const ctx = canvas.getContext('2d')
  const rnd = (min, max) => min + Math.random() * (max - min)
  let W = 0, H = 0, count = 0, frame = 0, last = 0, time = 0, scrollY = window.scrollY
  let wind = 0, mouseX = null, typing = false, alpha = 0
  let flakes = [], sparks = []

  const spawn = (y) => ({ x: rnd(0, W), y, r: rnd(1, 3.2), v: rnd(0.5, 1.5), phase: rnd(0, 6.28) })

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    W = window.innerWidth; H = window.innerHeight
    canvas.width = W * dpr; canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // Sparse on purpose, and lighter still on phones
    count = W < 720 ? 26 : Math.min(90, Math.round((W * H) / 15000))
    flakes = flakes.slice(0, count)
    while (flakes.length < count) flakes.push(spawn(rnd(0, H)))
  }

  function move(step) {
    time += step
    wind *= Math.pow(0.97, step)
    // Flakes drift a little with the page when it scrolls, which gives depth
    const scrolled = (window.scrollY - scrollY) * 0.35
    scrollY = window.scrollY
    const targets = [...ledges].map((l) => ({ l, box: l.el.getBoundingClientRect() }))
      .filter(({ box }) => box.top > 0 && box.top < H)

    for (const f of flakes) {
      const before = f.y
      f.y += f.v * step - scrolled * (f.r / 3.2)
      f.x += (Math.sin(time / 60 + f.phase) * 0.35 + wind * f.r * 0.5) * step
      if (f.x < -6) f.x = W + 5
      else if (f.x > W + 6) f.x = -5

      const hit = targets.find(({ box }) =>
        f.x > box.left + 10 && f.x < box.right - 10 && before <= box.top && f.y >= box.top - 2 && f.y - before < 40)
      if (hit) {
        hit.l.land(f.x - hit.box.left, f.r)
        for (let i = 0; i < 4; i++) sparks.push({ x: f.x, y: hit.box.top - 4, vx: rnd(-0.9, 0.9), vy: rnd(-1.5, -0.3), life: 24 })
        Object.assign(f, spawn(-8))
      } else if (f.y > H + 8 || f.y < -8) {
        // Wrap around instead of restarting at the top, so a long scroll jump keeps the snow even
        const span = H + 16
        f.y = ((((f.y + 8) % span) + span) % span) - 8
        f.x = rnd(0, W)
      }
    }
    for (const s of sparks) { s.x += s.vx * step; s.y += s.vy * step; s.vy += 0.08 * step; s.life -= step }
    sparks = sparks.filter((s) => s.life > 0)
  }

  function draw() {
    ctx.clearRect(0, 0, W, H)
    if (!alpha) return
    // The hero photo is dark in both themes, so snow over it is always white
    const light = document.documentElement.dataset.theme === 'light'
    const heroEnd = light ? document.querySelector('.hero')?.getBoundingClientRect().bottom ?? 0 : H + 99
    const paint = (y) => { ctx.fillStyle = y < heroEnd ? COLORS.dark : COLORS.light }
    for (const f of flakes) {
      paint(f.y)
      ctx.globalAlpha = alpha * (0.25 + f.r * 0.17)
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill()
    }
    for (const s of sparks) {
      paint(s.y)
      ctx.globalAlpha = alpha * Math.min(1, s.life / 14)
      ctx.fillRect(s.x, s.y, 1.6, 1.6)
    }
    ctx.globalAlpha = 1
  }

  function tick(now) {
    // Same speed on 60 and 120 Hz screens; no jump after the tab was in the background
    const step = last ? Math.min((now - last) / 16.7, 3) : 1
    last = now
    alpha = Math.max(0, Math.min(1, alpha + (typing ? -FADE : FADE) * step))
    move(step)
    draw()
    // Fully faded while typing: sleep until the form is left
    frame = typing && !alpha ? 0 : requestAnimationFrame(tick)
  }
  function run() { if (!frame) { last = 0; scrollY = window.scrollY; frame = requestAnimationFrame(tick) } }

  // Calm down while the visitor fills in a form
  const isField = (el) => el?.matches?.('input, textarea, select')
  const onFocus = () => { typing = isField(document.activeElement); if (!typing) run() }
  const onBlur = () => setTimeout(onFocus, 900)
  // The wind follows the mouse
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return
    if (mouseX !== null) wind = Math.max(-2, Math.min(2, wind + (e.clientX - mouseX) * 0.008))
    mouseX = e.clientX
  }

  resize()
  onFocus()
  run()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('focusin', onFocus)
  document.addEventListener('focusout', onBlur)

  return {
    stop() {
      cancelAnimationFrame(frame)
      frame = -1 // a late blur timer must not restart it
      ctx.clearRect(0, 0, W, H)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
    }
  }
}
