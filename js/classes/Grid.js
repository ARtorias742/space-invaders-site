class Grid {
  constructor(options = {}) {
    this.position = { x: 0, y: 0 }
    this.velocity = { x: options.speedX ?? 3, y: 0 }
    this.drop = options.drop ?? 30
    this.invaders = []
    this.boss = Boolean(options.boss)
    const formation = options.formation

    if (Array.isArray(formation) && formation.length) {
      formation.forEach((cell, idx) => {
        const inv = new Invader({
          position: { x: cell.x, y: cell.y },
          hp: cell.hp ?? options.hp ?? 1,
          boss: Boolean(cell.boss),
          variant: (cell.row + cell.col + idx) % 3,
        })
        this.invaders.push(inv)
      })
      const xs = this.invaders.map((i) => i.position.x)
      this.position.x = Math.min(...xs)
      this.width = Math.max(...this.invaders.map((i) => i.position.x + i.width)) - this.position.x
      return
    }

    const columns = options.columns ?? Math.floor(Math.random() * 10 + 5)
    const rows = options.rows ?? Math.floor(Math.random() * 5 + 2)
    this.width = columns * 30
    for (let x = 0; x < columns; x++) {
      for (let y = 0; y < rows; y++) {
        this.invaders.push(
          new Invader({
            position: { x: x * 30, y: y * 30 },
            hp: options.hp ?? 1,
            variant: (x + y) % 3,
          }),
        )
      }
    }
  }

  update() {
    if (!this.invaders.length) return
    const xs = this.invaders.map((i) => i.position.x)
    const rights = this.invaders.map((i) => i.position.x + (i.width || 30))
    const left = Math.min(...xs)
    const right = Math.max(...rights)
    const w = typeof canvas !== 'undefined' ? canvas.width : 1024
    if (right >= w - 10 || left <= 10) {
      this.velocity.x = -this.velocity.x * 1.06
      this.invaders.forEach((inv) => {
        inv.position.y += this.drop
      })
    }
    this.position.x = left
    this.position.y = Math.min(...this.invaders.map((i) => i.position.y))
    this.width = right - left
    this.velocity.y = 0
  }
}
