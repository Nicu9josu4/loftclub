// Draws an ice pattern (ferns growing from the corners) once and shares it with
// the styles as the CSS variable --frost. Nothing to download.
export function paintFrost() {
  const c = document.createElement('canvas')
  c.width = 480; c.height = 640
  const ctx = c.getContext('2d')
  if (!ctx) return
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  ctx.lineCap = 'round'

  function fern(x, y, angle, length, width) {
    if (length < 5) return
    let a = angle
    const joints = 9
    for (let i = 0; i < joints; i++) {
      const s = length / joints
      const nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s
      ctx.lineWidth = width * (1 - i / joints) + 0.4
      ctx.strokeStyle = `rgb(236 245 252 / ${0.6 - (i / joints) * 0.4})`
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke()
      const twig = length * 0.36 * (1 - i / joints)
      fern(nx, ny, a + 0.85, twig, width * 0.5)
      fern(nx, ny, a - 0.85, twig, width * 0.5)
      x = nx; y = ny; a += (rnd() - 0.5) * 0.22
    }
  }

  // Corner x, y, direction to the middle, size
  const corners = [[0, 0, 0.9, 1], [480, 0, 2.2, 0.75], [0, 640, -0.85, 0.7], [480, 640, -2.3, 1.05]]
  for (const [x, y, dir, size] of corners) {
    const haze = ctx.createRadialGradient(x, y, 0, x, y, 170 * size)
    haze.addColorStop(0, 'rgb(232 242 250 / .45)')
    haze.addColorStop(1, 'rgb(232 242 250 / 0)')
    ctx.fillStyle = haze
    ctx.fillRect(0, 0, 480, 640)
    for (let i = -2; i <= 2; i++) fern(x, y, dir + i * 0.36 + (rnd() - 0.5) * 0.15, (90 + rnd() * 75) * size, 1.6)
  }
  c.toBlob((blob) => {
    if (blob) document.documentElement.style.setProperty('--frost', `url(${URL.createObjectURL(blob)})`)
  })
}
