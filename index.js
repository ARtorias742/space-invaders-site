const scoreEl = document.querySelector('#scoreEl')
const canvas = document.querySelector('#gameCanvas')
const c = canvas.getContext('2d')

canvas.width = 1024
canvas.height = 576

const store = window.SpaceInvadersStore
const shipsApi = window.SpaceInvadersShips
const levelsApi = window.SpaceInvadersLevels
const ship = shipsApi.getShip(store.getSelectedShip())

const starfield = window.createStarfield(canvas, { count: 120, speed: 0.45 })

let player = new Player({ ship })
let projectiles = []
let grids = []
let invaderProjectiles = []
let particles = []
let bombs = []
let powerUps = []

let keys = { a: { pressed: false }, d: { pressed: false }, space: { pressed: false } }

let frames = 0
let score = 0
let level = 1
let levelConfig = levelsApi.getLevel(1)
let lives = ship.hull
let maxHull = ship.hull
let kills = 0
let shots = 0
let hits = 0
let combo = 1
let bestCombo = 1
let comboExpiresAt = 0
let lastShotAt = 0
let invulnerableUntil = 0
let shieldUntil = 0
let machineGunUntil = 0
let levelDamageTaken = false
let runStart = Date.now()
let runRecorded = false
let game = { over: false, active: false, paused: false, levelComplete: false }
let fps = 60
let fpsInterval = 1000 / fps
let msPrev = performance.now()
let currentLevel = 1
let levelTotal = 1
function difficulty() {
  const el = document.querySelector('#difficultySelect')
  return el ? el.value : 'normal'
}
function settings() {
  return window.SpaceInvadersStore ? window.SpaceInvadersStore.getSettings() : { music: 0.5, sfx: 0.6, shake: true }
}

const parentDiv = document.querySelector('#parentDiv')
const levelBanner = document.querySelector('#levelBanner')
const overlays = {
  start: document.querySelector('#startScreen'),
  level: document.querySelector('#levelCompleteScreen'),
  pause: document.querySelector('#pauseScreen'),
  over: document.querySelector('#restartScreen'),
}

function showOverlay(name) {
  Object.entries(overlays).forEach(([key, el]) => {
    if (el) el.classList.toggle('hidden', key !== name)
  })
}
function hideOverlays() {
  Object.values(overlays).forEach((el) => el && el.classList.add('hidden'))
}

function currentHull() {
  return Math.max(0, lives)
}
function updateHud() {
  if (scoreEl) scoreEl.textContent = String(score)
  const levelEl = document.querySelector('#levelEl')
  if (levelEl) levelEl.textContent = `${level} · ${levelConfig.name}`
  const livesEl = document.querySelector('#livesEl')
  if (livesEl) livesEl.textContent = '♥'.repeat(currentHull()) + '♡'.repeat(Math.max(0, maxHull - currentHull()))
  const comboEl = document.querySelector('#comboEl')
  if (comboEl) comboEl.textContent = `×${combo}`
  const shipNameEl = document.querySelector('#shipNameEl')
  if (shipNameEl) shipNameEl.textContent = ship.name
  const badge = document.querySelector('#shipBadge')
  if (badge) badge.textContent = `${ship.name} · ${ship.role}`
  const remaining = grids.reduce((n, g) => n + g.invaders.length, 0)
  const progress = document.querySelector('#levelProgress')
  if (progress) progress.style.width = `${Math.round((1 - remaining / Math.max(1, levelTotal)) * 100)}%`
  const leftEl = document.querySelector('#invadersLeft')
  if (leftEl) leftEl.textContent = `Invaders left: ${remaining}`
  const chips = document.querySelector('#powerupChips')
  if (chips) {
    const now = Date.now()
    const list = []
    if (machineGunUntil > now) list.push(`<span class="pu-chip machinegun">⚡ ${Math.ceil((machineGunUntil - now) / 1000)}s</span>`)
    if (shieldUntil > now) list.push(`<span class="pu-chip shield">🛡 ${Math.ceil((shieldUntil - now) / 1000)}s</span>`)
    chips.innerHTML = list.join('')
  }
  const bossBar = document.querySelector('#bossBar')
  const bossFill = document.querySelector('#bossFill')
  let boss = null
  grids.forEach((g) => g.invaders.forEach((inv) => { if (inv.boss) boss = inv }))
  if (bossBar) bossBar.classList.toggle('hidden', !boss)
  if (boss && bossFill) bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`
}

function resetRun() {
  player = new Player({ ship })
  projectiles = []
  grids = []
  invaderProjectiles = []
  particles = []
  bombs = []
  powerUps = []
  frames = 0
  score = 0
  lives = ship.hull
  maxHull = ship.hull
  if (difficulty() === 'cadet') { lives += 1; maxHull += 1 }
  else if (difficulty() === 'veteran') { lives = Math.max(1, lives - 1); maxHull = Math.max(1, maxHull) }
  kills = 0
  shots = 0
  hits = 0
  combo = 1
  bestCombo = 1
  comboExpiresAt = 0
  lastShotAt = 0
  invulnerableUntil = 0
  shieldUntil = 0
  machineGunUntil = 0
  levelDamageTaken = false
  runRecorded = false
  runStart = Date.now()
  game = { over: false, active: false, paused: false, levelComplete: false }
  levelTotal = 1
  for (let i = 0; i < 90; i++) {
    particles.push(
      new Particle({
        position: { x: Math.random() * canvas.width, y: Math.random() * canvas.height },
        velocity: { x: 0, y: 0.25 + Math.random() * 0.4 },
        radius: Math.random() * 1.8 + 0.4,
        color: i % 5 === 0 ? '#38bdf8' : '#ffffff',
        fades: false,
      }),
    )
  }
}

function loadLevel(n) {
  currentLevel = Math.max(1, Math.floor(n))
  level = currentLevel
  levelConfig = levelsApi.getLevel(level)
  const formation = levelsApi.formationForLevel(level)
  levelTotal = levelsApi.totalEnemies(level)
  const speedMul = difficulty() === 'cadet' ? 0.8 : difficulty() === 'veteran' ? 1.25 : 1
  if (typeof playMusic === 'function') playMusic(levelConfig.boss ? 'bossTheme' : 'battleTheme')
  grids = [
    new Grid({
      formation,
      speedX: levelConfig.speedX * speedMul,
      hp: levelConfig.hp,
      boss: levelConfig.boss,
      drop: levelConfig.drop,
      columns: levelConfig.cols,
      rows: levelConfig.rows,
    }),
  ]
  invaderProjectiles = []
  levelDamageTaken = false
  lastShotAt = 0
  updateHud()
  if (levelBanner) {
    document.querySelector('#bannerKicker').textContent = `Level ${level}${levelConfig.boss ? ' · Boss' : ''}`
    document.querySelector('#bannerTitle').textContent = levelConfig.name
    levelBanner.classList.remove('show')
    void levelBanner.offsetWidth
    levelBanner.classList.add('show')
  }
}

function recordRun() {
  if (runRecorded) return
  runRecorded = true
  store.recordRun({
    score,
    level,
    kills,
    shots,
    hits,
    duration: Math.round((Date.now() - runStart) / 1000),
    ship: ship.id,
  })
}

function endGame() {
  if (game.over) return
  game.over = true
  game.active = false
  if (typeof playMusic === 'function') playMusic('menuTheme')
  audio.gameOver.play()
  player.opacity = 0
  recordRun()
  createParticles({ object: player, color: ship.color, fades: true })
  document.querySelector('#finalScore').textContent = score.toLocaleString()
  document.querySelector('#finalLevel').textContent = String(level)
  document.querySelector('#finalKills').textContent = String(kills)
  document.querySelector('#finalAccuracy').textContent = `Accuracy ${shots ? Math.round((hits / shots) * 100) : 0}% · Best combo ×${bestCombo}`
  document.querySelector('#gameOverSub').textContent =
    level >= 5 ? `You reached ${levelConfig.name}. The fleet will remember that.` : 'The fleet overwhelmed your ship. Try a different ship or hold the centre.'
  showOverlay('over')
}

function damagePlayer() {
  if (game.over || Date.now() < invulnerableUntil) return
  if (shieldUntil > Date.now()) {
    shieldUntil = 0
    invulnerableUntil = Date.now() + 700
    if (audio.shieldFx) audio.shieldFx.play()
    else if (audio.bonus) audio.bonus.play()
    createParticles({ object: player, color: '#38bdf8', fades: true })
    updateHud()
    return
  }
  lives -= 1
  levelDamageTaken = true
  combo = 1
  invulnerableUntil = Date.now() + 1400
  if (settings().shake !== false) {
    parentDiv.classList.remove('shake')
    void parentDiv.offsetWidth
    parentDiv.classList.add('shake')
  }
  const flash = document.querySelector('#screenFlash')
  if (flash) {
    flash.classList.remove('flash')
    void flash.offsetWidth
    flash.classList.add('flash')
  }
  if (audio.hit) audio.hit.play()
  createParticles({ object: player, color: '#fb7185', fades: true })
  updateHud()
  if (lives <= 0) endGame()
}

function shoot() {
  const now = Date.now()
  const rapid = machineGunUntil > now
  const cooldown = ship.fireRate * (rapid ? 0.4 : 1)
  if (now - lastShotAt < cooldown || !game.active || game.paused) return
  lastShotAt = now
  const originX = player.position.x + player.width / 2
  const originY = player.position.y + 2
  const speed = ship.bulletSpeed

  if (ship.pattern === 'twin') {
    for (const dx of [-12, 12]) {
      const p = new Projectile({ position: { x: originX + dx, y: originY }, velocity: { x: 0, y: -speed }, color: '#c4b5fd' })
      p.radius = 4
      projectiles.push(p)
      shots += 1
    }
  } else if (ship.pattern === 'heavy') {
    const p = new Projectile({ position: { x: originX, y: originY }, velocity: { x: 0, y: -speed }, color: '#86efac' })
    p.radius = 6
    p.damage = 2
    projectiles.push(p)
    shots += 1
  } else {
    const p = new Projectile({ position: { x: originX, y: originY }, velocity: { x: 0, y: -speed }, color: ship.color })
    p.radius = rapid ? 3 : 4
    projectiles.push(p)
    shots += 1
  }
  if (audio.laser) audio.laser.play()
  else if (audio.shoot) audio.shoot.play()
}

function spawnPowerUp() {
  const kinds = ['machinegun', 'shield', 'life']
  const kind = kinds[Math.floor(Math.random() * kinds.length)]
  powerUps.push(
    new PowerUp({
      position: { x: -20, y: Math.random() * 280 + 80 },
      velocity: { x: 2.4 + level * 0.08, y: 0 },
      kind,
    }),
  )
}

function applyPowerUp(kind) {
  if (kind === 'machinegun') machineGunUntil = Date.now() + 6000
  else if (kind === 'shield') shieldUntil = Date.now() + 8000
  else if (kind === 'life') {
    lives = Math.min(maxHull, lives + 1)
    updateHud()
  }
  if (audio.powerupFx) audio.powerupFx.play()
  else if (audio.bonus) audio.bonus.play()
}

function addScore(points) {
  score += points
  updateHud()
  if (window.Motion && scoreEl) {
    try { window.Motion.animate(scoreEl, { scale: [1.22, 1] }, { duration: 0.22, easing: [0.2, 0.8, 0.2, 1] }) } catch { /* optional */ }
  }
}

function invaderDestroyed(grid, gridIndex, invader, invIndex) {
  const base = invader.boss ? 750 : 100
  const gained = Math.round(base * combo)
  addScore(gained)
  kills += 1
  createScoreLabel({ object: invader, score: gained })
  createParticles({ object: invader, color: invader.boss ? '#fbbf24' : '#c084fc', fades: true })
  if (invader.boss && audio.explosion2) audio.explosion2.play()
  else if (audio.explode) audio.explode.play()
  if (audio.hit) audio.hit.play()
  if (grid.invaders[invIndex] === invader) grid.invaders.splice(invIndex, 1)
  if (grid.invaders.length === 0) grids.splice(gridIndex, 1)
  if (grid.invaders.length > 0) {
    const first = grid.invaders[0]
    const last = grid.invaders[grid.invaders.length - 1]
    grid.width = last.position.x - first.position.x + last.width
    grid.position.x = first.position.x
  }
}

function completeLevel() {
  if (game.levelComplete || game.over) return
  game.levelComplete = true
  game.active = false
  const bonus = levelDamageTaken ? 200 : 500
  addScore(bonus)
  bestCombo = Math.max(bestCombo, combo)
  document.querySelector('#levelCompleteTitle').textContent = `${levelConfig.name} cleared!`
  document.querySelector('#levelCompleteSub').textContent =
    level >= 8 ? 'Campaign complete — endless waves await.' : 'Bonus awarded. The next wave is inbound.'
  document.querySelector('#lcScore').textContent = score.toLocaleString()
  document.querySelector('#lcBonus').textContent = `+${bonus}`
  document.querySelector('#lcCombo').textContent = `×${bestCombo}`
  const stars = 1 + (levelDamageTaken ? 0 : 1) + (bestCombo >= 3 ? 1 : 0)
  document.querySelectorAll('#levelStars span').forEach((el, i) => el.classList.toggle('on', i < stars))
  showOverlay('level')
  if (typeof playMusic === 'function') playMusic('victory')
  if (audio.victory) audio.victory.play()
  if (audio.levelup) audio.levelup.play()
}

function togglePause(force) {
  if (game.over || game.levelComplete || !game.active) return
  const next = typeof force === 'boolean' ? force : !game.paused
  game.paused = next
  if (next) {
    showOverlay('pause')
  } else {
    hideOverlays()
    msPrev = performance.now()
    animate()
  }
}

function quitToMenu() {
  if (score > 0 || kills > 0) recordRun()
  game.active = false
  game.over = false
  game.paused = false
  game.levelComplete = false
  resetRun()
  levelConfig = levelsApi.getLevel(1)
  level = 1
  currentLevel = 1
  updateHud()
  hideOverlays()
  showOverlay('start')
  updateStartShip()
  if (typeof playMusic === 'function') playMusic('menuTheme')
}

function updateStartShip() {
  const preview = document.querySelector('#startShipPreview')
  const label = document.querySelector('#startShipLabel')
  if (preview) preview.innerHTML = window.SpaceInvadersUI ? window.SpaceInvadersUI.shipSvg(ship) : ''
  if (label) label.textContent = `${ship.name} · ${ship.role}`
}

function animate() {
  if (!game.active || game.paused) return
  requestAnimationFrame(animate)
  const msNow = performance.now()
  const elapsed = msNow - msPrev
  if (elapsed < fpsInterval) return
  msPrev = msNow - (elapsed % fpsInterval)

  const now = Date.now()
  // Background: animated themed gradient + twinkling starfield
  starfield.draw(now, levelConfig.theme)
  const nebula = c.createRadialGradient(canvas.width / 2, canvas.height * 0.18, 10, canvas.width / 2, canvas.height * 0.18, 480)
  nebula.addColorStop(0, `${levelConfig.accent}33`)
  nebula.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = nebula
  c.fillRect(0, 0, canvas.width, canvas.height)

  if (combo > 1 && now > comboExpiresAt) {
    combo = 1
    updateHud()
  }
  if (machineGunUntil > 0 && now > machineGunUntil) machineGunUntil = 0

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const powerUp = powerUps[i]
    if (powerUp.position.x - powerUp.radius >= canvas.width) {
      powerUps.splice(i, 1)
      continue
    }
    powerUp.update()
    if (
      rectangularCollision({ rectangle1: player, rectangle2: { position: powerUp.position, width: powerUp.radius * 2, height: powerUp.radius * 2 } })
    ) {
      applyPowerUp(powerUp.kind)
      powerUps.splice(i, 1)
    }
  }
  if (frames % Math.max(260, 560 - level * 25) === 0 && powerUps.length < 2) spawnPowerUp()

  if (frames % Math.max(140, 260 - level * 10) === 0 && bombs.length < Math.min(4, 1 + Math.floor(level / 2))) {
    const bomb = new Bomb({
      position: { x: randomBetween(Bomb.radius, canvas.width - Bomb.radius), y: randomBetween(Bomb.radius, canvas.height * 0.55) },
      velocity: { x: (Math.random() - 0.5) * (4 + level * 0.3), y: (Math.random() - 0.5) * (4 + level * 0.3) },
    })
    bomb.active = true
    bombs.push(bomb)
  }
  for (let i = bombs.length - 1; i >= 0; i--) {
    const bomb = bombs[i]
    if (bomb.opacity <= 0) bombs.splice(i, 1)
    else {
      bomb.update()
      if (rectangularCollision({ rectangle1: bomb, rectangle2: player })) {
        bombs.splice(i, 1)
        damagePlayer()
      }
    }
  }

  player.update()
  for (let i = player.particles.length - 1; i >= 0; i--) {
    const particle = player.particles[i]
    particle.update()
    if (particle.opacity <= 0) player.particles.splice(i, 1)
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i]
    if (particle.opacity <= 0) {
      particles.splice(i, 1)
      continue
    }
    particle.update()
    if (particle.position.y - particle.radius >= canvas.height) {
      particle.position.x = Math.random() * canvas.width
      particle.position.y = -particle.radius
    }
  }

  for (let i = invaderProjectiles.length - 1; i >= 0; i--) {
    const ip = invaderProjectiles[i]
    if (ip.position.y + ip.height >= canvas.height) {
      invaderProjectiles.splice(i, 1)
      continue
    }
    ip.update()
    if (rectangularCollision({ rectangle1: ip, rectangle2: player })) {
      invaderProjectiles.splice(i, 1)
      damagePlayer()
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const projectile = projectiles[i]
    let removed = false
    for (let j = bombs.length - 1; j >= 0; j--) {
      const bomb = bombs[j]
      if (Math.hypot(projectile.position.x - bomb.position.x, projectile.position.y - bomb.position.y) < projectile.radius + bomb.radius) {
        projectiles.splice(i, 1)
        removed = true
        if (bomb.active) {
          bombs.splice(j, 1)
          createParticles({ object: { position: bomb.position, width: 20, height: 20 }, color: '#f97316', fades: true })
          addScore(50)
          if (audio.bomb) audio.bomb.play()
        }
        break
      }
    }
    if (removed) continue
    if (projectile.position.y + projectile.radius <= 0) {
      projectiles.splice(i, 1)
      continue
    }
    projectile.update()

    let hitSomething = false
    for (let gi = grids.length - 1; gi >= 0 && !hitSomething; gi--) {
      const grid = grids[gi]
      for (let ii = grid.invaders.length - 1; ii >= 0 && !hitSomething; ii--) {
        const invader = grid.invaders[ii]
        if (invader.boss) {
          const bx = invader.position.x + invader.width * 0.18
          const by = invader.position.y + invader.height * 0.15
          const bw = invader.width * 0.64
          const bh = invader.height * 0.7
          if (
            projectile.position.x >= bx && projectile.position.x <= bx + bw &&
            projectile.position.y >= by && projectile.position.y <= by + bh
          ) {
            hits += 1
            projectiles.splice(i, 1)
            hitSomething = true
            const dead = invader.hit(projectile.damage || 1)
            addScore(25)
            if (dead) invaderDestroyed(grid, gi, invader, ii)
          }
        } else if (rectangularCollision({ rectangle1: invader, rectangle2: { position: { x: projectile.position.x - projectile.radius, y: projectile.position.y - projectile.radius }, width: projectile.radius * 2, height: projectile.radius * 2 } })) {
          hits += 1
          projectiles.splice(i, 1)
          hitSomething = true
          const dead = invader.hit(projectile.damage || 1)
          if (dead) invaderDestroyed(grid, gi, invader, ii)
          else createParticles({ object: invader, color: '#fde68a', fades: true })
        }
      }
    }
  }

  for (let gi = grids.length - 1; gi >= 0; gi--) {
    const grid = grids[gi]
    grid.update()
    const fm = difficulty() === 'cadet' ? 1.3 : difficulty() === 'veteran' ? 0.7 : 1
    const fireEvery = Math.max(20, Math.round((levelConfig.fireRate * fm) / 6))
    if (frames % fireEvery === 0 && grid.invaders.length > 0) {
      const shooters = grid.invaders.filter((inv) => inv.boss || inv.position.y > 60)
      const pool = shooters.length ? shooters : grid.invaders
      const inv = pool[Math.floor(Math.random() * pool.length)]
      inv.shoot(invaderProjectiles, 4.2 + level * 0.25)
      if (inv.boss) {
        inv.shoot(invaderProjectiles, 4.8 + level * 0.25)
        if (invaderProjectiles.length) invaderProjectiles[invaderProjectiles.length - 1].position.x += 18
      }
    }
    for (let ii = grid.invaders.length - 1; ii >= 0; ii--) {
      const invader = grid.invaders[ii]
      invader.update({ velocity: grid.velocity })
      if (rectangularCollision({ rectangle1: invader, rectangle2: player })) {
        invaderDestroyed(grid, gi, invader, ii)
        damagePlayer()
        break
      }
      if (invader.position.y + invader.height >= player.position.y - 30) {
        endGame()
        return
      }
    }
    if (!grids.includes(grid)) continue
  }

  const nowKeys = keys
  if (nowKeys.a.pressed && player.position.x >= 6) {
    player.velocity.x = -player.speed
    player.rotation = -0.14
  } else if (nowKeys.d.pressed && player.position.x + player.width <= canvas.width - 6) {
    player.velocity.x = player.speed
    player.rotation = 0.14
  } else {
    player.velocity.x = 0
    player.rotation = 0
  }
  if (nowKeys.space.pressed) shoot()

  if (grids.length === 0 && !game.levelComplete) completeLevel()
  frames++
}

function startRun() {
  resetRun()
  loadLevel(1)
  hideOverlays()
  updateStartShip()
  if (audio.start) audio.start.play()
  game.active = true
  msPrev = performance.now()
  updateHud()
  animate()
}

// --- UI wiring ---
updateStartShip()
updateHud()

document.querySelector('#startButton').addEventListener('click', startRun)
document.querySelector('#restartButton').addEventListener('click', () => {
  if (audio.select) audio.select.play()
  startRun()
})
document.querySelector('#nextLevelButton').addEventListener('click', () => {
  hideOverlays()
  game.levelComplete = false
  loadLevel(level + 1)
  game.active = true
  msPrev = performance.now()
  animate()
})
document.querySelector('#quitToMenuButton').addEventListener('click', quitToMenu)
document.querySelector('#pauseButton').addEventListener('click', () => togglePause())
document.querySelector('#resumeButton').addEventListener('click', () => togglePause(false))
document.querySelector('#pauseQuitButton').addEventListener('click', quitToMenu)

addEventListener('keydown', (event) => {
  const key = event.key
  if (key === 'p' || key === 'P' || key === 'Escape') {
    if (game.active && !game.over && !game.levelComplete) togglePause()
    return
  }
  if (key === 'h' || key === 'H') {
    document.querySelector('#hintButton')?.click()
    return
  }
  if (game.over || game.levelComplete || !game.active) return
  if (key === 'a' || key === 'A' || key === 'ArrowLeft') keys.a.pressed = true
  if (key === 'd' || key === 'D' || key === 'ArrowRight') keys.d.pressed = true
  if (key === ' ') {
    event.preventDefault()
    keys.space.pressed = true
    shoot()
  }
})
addEventListener('keyup', (event) => {
  const key = event.key
  if (key === 'a' || key === 'A' || key === 'ArrowLeft') keys.a.pressed = false
  if (key === 'd' || key === 'D' || key === 'ArrowRight') keys.d.pressed = false
  if (key === ' ') keys.space.pressed = false
})

document.querySelector('#hintButton')?.addEventListener('click', async () => {
  const hintText = document.querySelector('#hintText')
  hintText.textContent = 'Thinking…'
  const invadersRemaining = grids.reduce((n, g) => n + g.invaders.length, 0)
  try {
    const res = await fetch('/api/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score, lives: currentHull(), wave: level, invadersRemaining }),
    })
    if (!res.ok) throw new Error('tip unavailable')
    const data = await res.json().catch(() => null)
    hintText.textContent = data?.tip ? `${data.tip} (${data.source === 'ai' ? 'AI' : 'rules'})` : 'No tip available right now.'
  } catch {
    const fallback = currentHull() <= 1
      ? 'One hull left: stay near the centre, take short bursts, and prioritise the lowest invader.'
      : levelConfig.boss
        ? 'Boss active: keep moving sideways and focus fire on the mothership.'
        : 'Keep strafing in short bursts and aim for the lowest invaders first.'
    hintText.textContent = `${fallback} (offline tip)`
  }
})


// Unlock audio on first user gesture and play menu theme on landing
let audioUnlocked = false
function unlockAudio() {
  if (audioUnlocked) return
  audioUnlocked = true
  if (!game.active && typeof playMusic === 'function') playMusic('menuTheme')
}
addEventListener('pointerdown', unlockAudio, { once: true })
addEventListener('keydown', unlockAudio, { once: true })
if (audio.backgroundMusic) audio.backgroundMusic.volume(0.3)


// Touch controls for mobile
document.querySelectorAll('[data-akey]').forEach((btn) => {
  const key = btn.dataset.akey
  const down = (e) => { e.preventDefault(); if (key === 'fire') keys.space.pressed = true; else keys[key].pressed = true }
  const up = (e) => { e.preventDefault(); if (key === 'fire') keys.space.pressed = false; else keys[key].pressed = false }
  btn.addEventListener('pointerdown', down)
  btn.addEventListener('pointerup', up)
  btn.addEventListener('pointerleave', up)
  btn.addEventListener('pointercancel', up)
})
if (window.RFSettings) window.RFSettings.apply()
