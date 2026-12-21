/* Lightweight animated starfield + nebula background for canvas / page backgrounds. */
;(function (global) {
  function createStarfield(canvas, options = {}) {
    const ctx = canvas.getContext ? canvas.getContext('2d') : null
    if (!ctx) return { draw() {}, stop() {} }
    const count = options.count || 110
    const speed = options.speed || 0.35
    const palette = options.palette || ['#ffffff', '#bae6fd', '#c4b5fd', '#fbcfe8']
    let w = canvas.width || 1024
    let h = canvas.height || 576
    const stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() * 0.8 + 0.2,
      r: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    }))
    let raf = null
    let running = true
    function draw(time = 0, bg = null) {
      if (bg) {
        const grad = ctx.createLinearGradient(0, 0, 0, h)
        grad.addColorStop(0, bg[0] || '#040614')
        grad.addColorStop(0.55, bg[1] || '#0a1230')
        grad.addColorStop(1, bg[2] || '#111b45')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      }
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(time / 700 + s.phase)
        ctx.globalAlpha = Math.min(1, twinkle * s.z)
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
        s.y += speed * s.z
        if (s.y > h + 2) {
          s.y = -2
          s.x = Math.random() * w
        }
      }
      ctx.globalAlpha = 1
    }
    function loop(time) {
      if (!running) return
      draw(time)
      raf = requestAnimationFrame(loop)
    }
    function start() {
      if (raf === null && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop)
    }
    function stop() {
      running = false
      if (raf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
      raf = null
    }
    return { draw, start, stop, stars }
  }
  global.createStarfield = createStarfield
  if (typeof module !== 'undefined' && module.exports) module.exports = { createStarfield }
})(typeof window !== 'undefined' ? window : globalThis)
