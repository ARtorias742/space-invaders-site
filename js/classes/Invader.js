class Invader {
  constructor({ position, hp = 1, boss = false, variant = 0 }) {
    this.velocity = { x: 3, y: 0 }
    this.hp = hp
    this.maxHp = hp
    this.boss = Boolean(boss)
    this.variant = variant
    this.width = this.boss ? 84 : 34
    this.height = this.boss ? 64 : 30
    const image = new Image()
    image.src = './img/invader.png'
    image.onload = () => {
      const base = this.boss ? 2.6 : 1
      const scale = Math.min(base, 34 / Math.max(1, image.width), 30 / Math.max(1, image.height)) || 1
      const w = image.width * scale
      const h = image.height * scale
      this.image = image
      if (this.boss) {
        this.width = Math.max(this.width, w)
        this.height = Math.max(this.height, h)
      } else {
        this.width = w
        this.height = h
      }
      this.position = { x: position.x, y: position.y }
    }
    this.position = { x: position.x, y: position.y }
    this.baseX = position.x
    this.wobble = Math.random() * Math.PI * 2
    this.hitFlash = 0
  }

  draw() {
    if (!this.image) return
    const pulse = 1 + 0.04 * Math.sin(Date.now() / 240 + this.wobble)
    const w = this.width * pulse
    const h = this.height * pulse
    const dx = (w - this.width) / 2
    const dy = (h - this.height) / 2
    c.save()
    if (this.boss) {
      c.shadowColor = '#fbbf24'
      c.shadowBlur = 24
    } else if (this.variant % 3 === 1) {
      c.shadowColor = '#c084fc'
      c.shadowBlur = 10
    } else if (this.variant % 3 === 2) {
      c.shadowColor = '#fb7185'
      c.shadowBlur = 10
    }
    if (this.hitFlash > 0) {
      c.globalAlpha = 0.55
      this.hitFlash--
    }
    c.drawImage(this.image, this.position.x - dx, this.position.y - dy, w, h)
    c.restore()
    if (this.boss || this.hp < this.maxHp) {
      const barW = this.width
      const ratio = Math.max(0, this.hp / this.maxHp)
      c.fillStyle = 'rgba(2,6,23,.75)'
      c.fillRect(this.position.x, this.position.y - 8, barW, 4)
      c.fillStyle = this.boss ? '#fbbf24' : '#34d399'
      c.fillRect(this.position.x, this.position.y - 8, barW * ratio, 4)
    }
  }

  update({ velocity }) {
    if (this.image) {
      this.draw()
      this.position.x += velocity.x
      this.position.y += velocity.y
    } else if (this.position) {
      this.position.x += velocity.x
      this.position.y += velocity.y
    }
  }

  hit(damage = 1) {
    this.hp -= damage
    this.hitFlash = 4
    return this.hp <= 0
  }

  shoot(invaderProjectiles, speed = 5) {
    if (typeof audio !== 'undefined' && audio.enemyShoot) audio.enemyShoot.play()
    invaderProjectiles.push(
      new InvaderProjectile({
        position: {
          x: this.position.x + this.width / 2,
          y: this.position.y + this.height,
        },
        velocity: { x: 0, y: speed },
      }),
    )
  }
}
