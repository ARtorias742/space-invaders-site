class Bomb {
  static radius = 30
  constructor({ position, velocity }) {
    this.position = position
    this.velocity = velocity
    this.radius = 0
    this.color = 'red'
    this.opacity = 1
    this.active = false

    gsap.to(this, {
      radius: 30,
    })
  }

  draw() {
    c.save()
    c.globalAlpha = this.opacity
    c.beginPath()
    c.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2)
    c.closePath()
    c.fillStyle = this.color
    c.fill()
    c.restore()
  }

  update() {
    this.draw()
    this.position.x += this.velocity.x
    this.position.y += this.velocity.y

    if (
      this.position.x + this.radius + this.velocity.x >= canvas.width ||
      this.position.x - this.radius + this.velocity.x <= 0
    ) {
      this.velocity.x = -this.velocity.x
    } else if (
      this.position.y + this.radius + this.velocity.y >= canvas.height ||
      this.position.y - this.radius + this.velocity.y <= 0
    )
      this.velocity.y = -this.velocity.y
  }

  explode() {
    audio.bomb.play()
    this.active = true
    this.velocity.x = 0
    this.velocity.y = 0
    gsap.to(this, {
      radius: 200,
      color: 'white',
    })

    gsap.to(this, {
      delay: 0.1,
      opacity: 0,
      duration: 0.15,
    })
  }
}

class PowerUp {
  constructor({ position, velocity, kind = 'machinegun' }) {
    this.position = position
    this.velocity = velocity
    this.radius = 17
    this.kind = kind
    this.phase = Math.random() * Math.PI * 2
    const styles = {
      machinegun: { color: '#fbbf24', label: '⚡' },
      shield: { color: '#38bdf8', label: '🛡' },
      life: { color: '#fb7185', label: '♥' },
    }
    const style = styles[kind] || styles.machinegun
    this.color = style.color
    this.label = style.label
  }

  draw() {
    const pulse = 1 + 0.12 * Math.sin(Date.now() / 180 + this.phase)
    c.save()
    c.shadowColor = this.color
    c.shadowBlur = 18
    c.beginPath()
    c.arc(this.position.x, this.position.y, this.radius * pulse, 0, Math.PI * 2)
    c.fillStyle = 'rgba(4,10,26,.85)'
    c.fill()
    c.strokeStyle = this.color
    c.lineWidth = 2.5
    c.stroke()
    c.shadowBlur = 0
    c.fillStyle = this.color
    c.font = 'bold 16px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(this.label, this.position.x, this.position.y + 1)
    c.restore()
  }

  update() {
    this.draw()
    this.position.x += this.velocity.x
    this.position.y += this.velocity.y + Math.sin(Date.now() / 320 + this.phase) * 0.25
  }
}
