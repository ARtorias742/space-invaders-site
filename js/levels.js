/* Level definitions, formation patterns and difficulty scaling (pure, testable). */
;(function (global) {
  const LEVELS = [
    { level: 1, name: 'First Contact', rows: 3, cols: 6, speedX: 1.4, hp: 1, fireRate: 150, pattern: 'grid', boss: false, drop: 16, theme: ['#07102b', '#0c1f4a', '#1b3a78'], accent: '#38bdf8' },
    { level: 2, name: 'Checker Run', rows: 4, cols: 7, speedX: 1.7, hp: 1, fireRate: 135, pattern: 'checker', boss: false, drop: 18, theme: ['#140b2e', '#27125c', '#4c1d95'], accent: '#a78bfa' },
    { level: 3, name: 'Diamond Drift', rows: 4, cols: 7, speedX: 2.0, hp: 1, fireRate: 120, pattern: 'diamond', boss: false, drop: 20, theme: ['#041c22', '#063b43', '#0e7490'], accent: '#2dd4bf' },
    { level: 4, name: 'Swarm Season', rows: 5, cols: 8, speedX: 2.3, hp: 1, fireRate: 105, pattern: 'swarm', boss: false, drop: 22, theme: ['#260d1b', '#4a1234', '#831843'], accent: '#fb7185' },
    { level: 5, name: 'Mothership', rows: 3, cols: 6, speedX: 2.0, hp: 2, fireRate: 90, pattern: 'grid', boss: true, bossHp: 30, drop: 18, theme: ['#1a1204', '#3b2606', '#78350f'], accent: '#fbbf24' },
    { level: 6, name: 'Ion Storm', rows: 5, cols: 8, speedX: 2.6, hp: 2, fireRate: 85, pattern: 'checker', boss: false, drop: 24, theme: ['#0b1220', '#172554', '#1d4ed8'], accent: '#60a5fa' },
    { level: 7, name: 'Void Lattice', rows: 5, cols: 9, speedX: 2.9, hp: 2, fireRate: 75, pattern: 'diamond', boss: false, drop: 26, theme: ['#190b2b', '#3b0764', '#6b21a8'], accent: '#c084fc' },
    { level: 8, name: 'Red Giant', rows: 4, cols: 7, speedX: 3.0, hp: 3, fireRate: 65, pattern: 'swarm', boss: true, bossHp: 55, drop: 22, theme: ['#2a0808', '#5b1010', '#991b1b'], accent: '#f87171' },
  ]

  function getLevel(n) {
    const level = Math.max(1, Math.floor(Number(n) || 1))
    if (level <= LEVELS.length) return { ...LEVELS[level - 1] }
    const base = LEVELS[LEVELS.length - 1]
    const over = level - LEVELS.length
    return {
      ...base,
      level,
      name: `Endless ${over}`,
      speedX: base.speedX + over * 0.25,
      hp: base.hp + Math.floor(over / 2),
      fireRate: Math.max(35, base.fireRate - over * 4),
      boss: over % 4 === 0,
      bossHp: base.bossHp + over * 8,
      endless: true,
    }
  }

  function formationForLevel(n, spacing = 42) {
    const cfg = getLevel(n)
    const cells = []
    const midRow = (cfg.rows - 1) / 2
    const midCol = (cfg.cols - 1) / 2
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        let include = true
        if (cfg.pattern === 'checker') include = (r + c) % 2 === 0
        else if (cfg.pattern === 'diamond') {
          const dist = Math.abs(r - midRow) / Math.max(1, midRow) + Math.abs(c - midCol) / Math.max(1, midCol)
          include = dist <= 1.05
        } else if (cfg.pattern === 'swarm') {
          include = !((r === 1 || r === 3) && c % 4 === 3)
        }
        if (!include) continue
        cells.push({ row: r, col: c, x: 48 + c * spacing, y: 54 + r * spacing })
      }
    }
    if (cfg.boss) {
      cells.push({ row: -1, col: -1, x: 48 + (cfg.cols * spacing) / 2 - 44, y: 8, boss: true, hp: cfg.bossHp })
    }
    return cells
  }

  function totalEnemies(n) {
    return formationForLevel(n).length
  }

  const api = { LEVELS, getLevel, formationForLevel, totalEnemies }
  global.SpaceInvadersLevels = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
