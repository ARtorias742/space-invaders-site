class Player {
  constructor(options = {}) {
    const shipsApi = globalThis.SpaceInvadersShips
    const ship = options.ship || (shipsApi ? shipsApi.getShip('falcon') : null) || {
      id: 'falcon',
      speed: 7,
      fireRate: 240,
      hull: 3,
      bulletSpeed: 10,
      pattern: 'single',
      color: '#7dd3fc',
      accent: '#0ea5e9',
    }
    this.ship = ship
    this.velocity = { x: 0, y: 0 }
    this.rotation = 0
    this.opacity = 1
    this.particles = []
    this.frames = 0
    this.width = 46
    this.height = 40
    this.position = {
      x: (typeof canvas !== 'undefined' ? canvas.width : 1024) / 2 - this.width / 2,
      y: (typeof canvas !== 'undefined' ? canvas.height : 576) - this.height - 22,
    }
    this.speed = ship.speed
    this.fireRate = ship.fireRate
    this.hull = ship.hull
    this.maxHull = ship.hull
    this.bulletSpeed = ship.bulletSpeed
    this.pattern = ship.pattern
    this.invulnerableUntil = 0
    this.shieldUntil = 0
  }

  draw() {
    const ship = this.ship
    c.save()
    c.globalAlpha = this.opacity * (this.invulnerableUntil > Date.now() && Math.floor(Date.now() / 90) % 2 ? 0.35 : 1)
    const cx = this.position.x + this.width / 2
    const cy = this.position.y + this.height / 2
    c.translate(cx, cy)
    c.rotate(this.rotation)

    // engine flame (animated)
    const flick = 0.6 + 0.4 * Math.sin(this.frames * 0.55)
    const grad = c.createLinearGradient(0, this.height * 0.28, 0, this.height * 0.95)
    grad.addColorStop(0, ship.accent)
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    c.globalAlpha *= 0.85
    c.fillStyle = grad
    c.beginPath()
    c.moveTo(-7, this.height * 0.28)
    c.lineTo(7, this.height * 0.28)
    c.lineTo(0, this.height * (0.55 + 0.4 * flick))
    c.closePath()
    c.fill()
    c.globalAlpha = this.opacity

    // hull
    c.shadowColor = ship.accent
    c.shadowBlur = 16
    c.fillStyle = ship.color
    c.strokeStyle = 'rgba(255,255,255,.85)'
    c.lineWidth = 1.4
    c.beginPath()
    if (ship.id === 'striker') {
      c.moveTo(0, -22)
      c.lineTo(12, 10)
      c.lineTo(4, 6)
      c.lineTo(0, 16)
      c.lineTo(-4, 6)
      c.lineTo(-12, 10)
    } else if (ship.id === 'bulwark') {
      c.moveTo(-18, -8)
      c.lineTo(-8, -18)
      c.lineTo(8, -18)
      c.lineTo(18, -8)
      c.lineTo(16, 14)
      c.lineTo(0, 20)
      c.lineTo(-16, 14)
    } else if (ship.id === 'phantom') {
      c.moveTo(0, -24)
      c.lineTo(6, -6)
      c.lineTo(22, 8)
      c.lineTo(8, 6)
      c.lineTo(4, 16)
      c.lineTo(0, 10)
      c.lineTo(-4, 16)
      c.lineTo(-8, 6)
      c.lineTo(-22, 8)
      c.lineTo(-6, -6)
    } else {
      c.moveTo(0, -22)
      c.lineTo(9, -4)
      c.lineTo(22, 12)
      c.lineTo(6, 8)
      c.lineTo(0, 16)
      c.lineTo(-6, 8)
      c.lineTo(-22, 12)
      c.lineTo(-9, -4)
    }
    c.closePath()
    c.fill()
    c.stroke()

    // cockpit
    c.shadowBlur = 0
    c.fillStyle = 'rgba(8,15,35,.9)'
    c.beginPath()
    c.ellipse(0, -6, 5, 8, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = ship.accent
    c.beginPath()
    c.ellipse(0, -7, 2.2, 3.6, 0, 0, Math.PI * 2)
    c.fill()

    if (this.shieldUntil > Date.now()) {
      c.strokeStyle = 'rgba(125,211,252,.85)'
      c.lineWidth = 2
      c.shadowColor = '#38bdf8'
      c.shadowBlur = 18
      c.beginPath()
      c.arc(0, 0, 30 + 3 * Math.sin(this.frames * 0.18), 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
  }

  update() {
    this.draw()
    this.position.x += this.velocity.x

    if (this.opacity !== 1) return

    this.frames++
    if (this.frames % 2 === 0) {
      this.particles.push(
        new Particle({
          position: {
            x: this.position.x + this.width / 2 + (Math.random() - 0.5) * 8,
            y: this.position.y + this.height - 4,
          },
          velocity: { x: (Math.random() - 0.5) * 1.2, y: 1.8 + Math.random() },
          radius: Math.random() * 2.4 + 0.4,
          color: this.ship.color,
          fades: true,
        }),
      )
    }
  }
}
