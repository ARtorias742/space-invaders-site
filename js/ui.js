/* Shared UI: animated starfield, navigation, sound toggle and sub-page renderers. */
;(function (global) {
  const store = () => global.SpaceInvadersStore
  const ships = () => global.SpaceInvadersShips

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.round(Number(seconds) || 0))
    const m = Math.floor(s / 60)
    const r = s % 60
    return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`
  }

  function shipSvg(ship) {
    const color = ship.color
    const accent = ship.accent
    let path
    if (ship.id === 'striker') {
      path = 'M50 6 L64 70 L50 60 L36 70 Z M50 60 L42 82 L58 82 Z'
    } else if (ship.id === 'bulwark') {
      path = 'M20 34 L36 18 L64 18 L80 34 L74 76 L50 88 L26 76 Z'
    } else if (ship.id === 'phantom') {
      path = 'M50 4 L60 34 L94 62 L64 58 L58 82 L50 68 L42 82 L36 58 L6 62 L40 34 Z'
    } else {
      path = 'M50 6 L62 38 L92 68 L62 60 L50 78 L38 60 L8 68 L38 38 Z'
    }
    return `<svg viewBox="0 0 100 96" role="img" aria-label="${esc(ship.name)} ship" style="color:${color}"><defs><linearGradient id="g-${ship.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs><path d="${path}" fill="url(#g-${ship.id})" stroke="rgba(255,255,255,.85)" stroke-width="2"/><ellipse cx="50" cy="40" rx="7" ry="11" fill="#081023"/><ellipse cx="50" cy="38" rx="3" ry="5" fill="${accent}"/></svg>`
  }

  function initBackground() {
    const canvas = document.getElementById('bgCanvas')
    if (!canvas || !global.createStarfield) return
    const resize = () => {
      canvas.width = global.innerWidth
      canvas.height = global.innerHeight
    }
    resize()
    global.addEventListener('resize', resize)
    const field = global.createStarfield(canvas, { count: 130, speed: 0.18 })
    field.start()
  }

  function initNav() {
    const path = (global.location.pathname.split('/').pop() || 'index.html').toLowerCase()
    document.querySelectorAll('.nav-links a').forEach((a) => {
      const href = (a.getAttribute('href') || '').split('/').pop().toLowerCase()
      const isHome = (path === '' || path === 'index.html') && (href === '' || href === 'index.html' || href === './')
      if (isHome || (href && href === path)) a.classList.add('active')
    })
    const soundBtn = document.getElementById('soundToggle')
    const apply = () => {
      const on = store() ? store().getSoundEnabled() : true
      if (soundBtn) {
        soundBtn.textContent = on ? '🔊' : '🔇'
        soundBtn.setAttribute('aria-label', on ? 'Mute sound' : 'Enable sound')
      }
      if (global.Howler) global.Howler.volume(on ? 0.5 : 0)
    }
    apply()
    soundBtn?.addEventListener('click', () => {
      const on = !store().getSoundEnabled()
      store().setSoundEnabled(on)
      apply()
    })
  }

  function renderHangar() {
    const grid = document.getElementById('hangarGrid')
    if (!grid || !ships() || !store()) return
    const stats = store().loadStats()
    const selected = store().getSelectedShip()
    grid.innerHTML = ships().SHIPS.map((ship) => {
      const unlocked = ships().isUnlocked(ship.id, stats.bestLevel)
      const active = selected === ship.id
      const statsList = [shipStatsRow('Speed', ship.speed, 10, `${ship.speed}`), shipStatsRow('Fire rate', 340 - ship.fireRate, 340, `${ship.fireRate}ms`), shipStatsRow('Hull', ship.hull, 5, `${ship.hull}`)]
      return `<article class="card ship-card ${active ? 'selected' : ''}" data-ship="${ship.id}" style="animation-delay:${ship.unlockLevel * 40}ms">
        <div class="corner"></div>
        <div class="art">${shipSvg(ship)}</div>
        <div><div class="role">${esc(ship.role)}</div><h3>${esc(ship.name)}</h3></div>
        <p class="desc">${esc(ship.desc)}</p>
        <div>${statsList.join('')}</div>
        <div class="pill">${esc(ship.special)}</div>
        ${unlocked ? `<button class="btn ${active ? 'primary' : ''} select-btn" type="button" data-select="${ship.id}" ${active ? 'disabled' : ''}>${active ? '✓ Selected' : 'Select ship'}</button>` : `<div class="lock">🔒 Unlocks at level ${ship.unlockLevel}</div>`}
      </article>`
    }).join('')
    grid.querySelectorAll('[data-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store().setSelectedShip(btn.dataset.select)
        renderHangar()
        const msg = document.getElementById('hangarMsg')
        if (msg) msg.textContent = `${ships().getShip(btn.dataset.select).name} is ready for launch.`
      })
    })
  }

  function shipStatsRow(label, value, max, text) {
    const pct = Math.max(4, Math.min(100, (value / max) * 100))
    return `<div class="stat-row"><span>${label}</span><span class="track"><i style="width:${pct}%"></i></span><span style="text-align:right">${text}</span></div>`
  }

  function renderDashboard() {
    const wrap = document.getElementById('dashRoot')
    if (!wrap || !store()) return
    const stats = store().loadStats()
    const acc = store().accuracy(stats)
    const shipNames = {}
    ;(ships() ? ships().SHIPS : []).forEach((s) => (shipNames[s.id] = s.name))
    const cards = [
      ['High score', stats.highScore.toLocaleString()],
      ['Best level', stats.bestLevel],
      ['Missions', stats.games],
      ['Total score', stats.totalScore.toLocaleString()],
      ['Invaders destroyed', stats.totalKills.toLocaleString()],
      ['Accuracy', `${Math.round(acc * 100)}%`],
      ['Time in space', formatTime(stats.playTime)],
      ['Avg score / run', stats.games ? Math.round(stats.totalScore / stats.games).toLocaleString() : '0'],
    ]
    const cardsEl = document.getElementById('dashStats')
    if (cardsEl) cardsEl.innerHTML = cards.map(([lbl, num]) => `<div class="card stat-card"><div class="num">${esc(num)}</div><div class="lbl">${esc(lbl)}</div></div>`).join('')

    const chart = document.getElementById('dashChart')
    if (chart) {
      const runs = stats.runs.slice(0, 12).reverse()
      if (!runs.length) chart.innerHTML = '<div class="empty" style="width:100%"><div class="big">🛸</div>Play a mission to see your score trend.</div>'
      else {
        const max = Math.max(...runs.map((r) => r.score), 1)
        chart.innerHTML = runs.map((r, i) => `<div class="bar" style="height:${Math.max(5, (r.score / max) * 100)}%" title="Run ${i + 1}: ${r.score} points, level ${r.level}"><span>${r.score}</span></div>`).join('')
      }
    }

    const shipsEl = document.getElementById('dashShips')
    if (shipsEl) {
      const total = Object.values(stats.ships).reduce((a, b) => a + b, 0)
      const rows = Object.entries(stats.ships)
        .sort((a, b) => b[1] - a[1])
        .map(([id, n]) => {
          const pct = total ? Math.round((n / total) * 100) : 0
          return `<div class="stat-row" style="grid-template-columns:90px 1fr 50px"><span>${esc(shipNames[id] || id)}</span><span class="track"><i style="width:${pct}%"></i></span><span style="text-align:right">${pct}%</span></div>`
        })
      shipsEl.innerHTML = rows.length ? rows.join('') : '<p class="empty">No missions flown yet.</p>'
    }

    const achEl = document.getElementById('dashAch')
    if (achEl) {
      const list = store().earnedAchievements(stats)
      achEl.innerHTML = list.map((a) => `<div class="badge ${a.earned ? 'earned' : 'locked'}" title="${esc(a.desc)}"><span class="dot"></span><span><b>${esc(a.name)}</b> — ${esc(a.desc)}</span></div>`).join('')
    }

    const runsEl = document.getElementById('dashRuns')
    if (runsEl) {
      if (!stats.runs.length) runsEl.innerHTML = '<tr><td colspan="6" class="empty">No runs recorded yet. <a href="./">Launch a mission →</a></td></tr>'
      else runsEl.innerHTML = stats.runs.slice(0, 8).map((r) => `<tr><td>${new Date(r.date).toLocaleDateString()}</td><td><b>${r.score.toLocaleString()}</b></td><td>${r.level}</td><td>${r.kills}</td><td>${r.shots ? Math.round((r.hits / r.shots) * 100) : 0}%</td><td>${esc(shipNames[r.ship] || r.ship)}</td></tr>`).join('')
    }
  }

  function initDashboard() {
    renderDashboard()
    document.getElementById('resetStats')?.addEventListener('click', () => {
      if (global.confirm && !global.confirm('Reset all local stats, runs and achievements?')) return
      store().resetStats()
      renderDashboard()
    })
  }

  function renderLeaderboard() {
    const stats = store() ? store().loadStats() : { runs: [] }
    const board = store().leaderboard(stats, 10)
    const shipNames = {}
    ;(ships() ? ships().SHIPS : []).forEach((s) => (shipNames[s.id] = s.name))
    const podium = document.getElementById('podium')
    const table = document.getElementById('leaderTable')
    if (!board.length) {
      if (podium) podium.innerHTML = ''
      if (table) table.innerHTML = '<tr><td colspan="5" class="empty">No scores yet. <a href="./">Be the first pilot →</a></td></tr>'
      return
    }
    if (podium) {
      const places = [board[1], board[0], board[2]]
      podium.innerHTML = places
        .map((r, idx) => {
          if (!r) return '<div class="place"></div>'
          const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3
          const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'
          const cls = rank === 1 ? 'first' : rank === 2 ? 'second' : 'third'
          return `<div class="place ${cls}"><div class="medal">${medal}</div><div class="name">${esc(shipNames[r.ship] || r.ship)}</div><div class="score">${r.score.toLocaleString()}</div><div class="pill" style="margin-top:8px">Level ${r.level} · ${r.kills} kills</div></div>`
        })
        .join('')
    }
    if (table) {
      table.innerHTML = board
        .map((r, i) => `<tr><td class="rank">#${i + 1}</td><td><b>${r.score.toLocaleString()}</b></td><td>${r.level}</td><td>${r.kills}</td><td>${esc(shipNames[r.ship] || r.ship)}</td></tr>`)
        .join('')
    }
  }

  function initMotion() {
    const M = global.Motion
    if (!M) return
    try {
      M.animate('main', { opacity: [0, 1], y: [12, 0] }, { duration: 0.45, easing: [0.2, 0.8, 0.2, 1] })
      const cards = document.querySelectorAll('.card, .pcard, .ship-card, .pr')
      if (cards.length) {
        M.animate(cards, { opacity: [0, 1], y: [16, 0] }, { delay: M.stagger(0.045), duration: 0.42, easing: [0.2, 0.8, 0.2, 1] })
      }
      document.querySelectorAll('.ship-card .art, .ship-preview').forEach((el) => {
        M.animate(el, { y: [0, -7, 0] }, { duration: 3.4, repeat: Infinity, ease: 'easeInOut' })
      })
      document.querySelectorAll('.podium .place').forEach((el, i) => {
        M.animate(el, { opacity: [0, 1], y: [20, 0], scale: [0.94, 1] }, { delay: 0.08 * i, duration: 0.5, easing: [0.2, 0.8, 0.2, 1] })
      })
      document.querySelectorAll('.chart .bar').forEach((el, i) => {
        const h = el.style.height
        el.style.height = '4px'
        M.animate(el, { height: h || '4px' }, { delay: 0.04 * i, duration: 0.55, easing: [0.2, 0.8, 0.2, 1] })
      })
      document.querySelectorAll('.stat-card .num').forEach((el) => {
        const raw = el.textContent.trim()
        const m = raw.match(/^([\d,]+)(.*)$/)
        if (!m) return
        const target = Number(m[1].replace(/,/g, ''))
        if (!Number.isFinite(target) || target <= 0) return
        const suffix = m[2] || ''
        M.animate(0, target, {
          duration: 0.8,
          easing: [0.2, 0.8, 0.2, 1],
          onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString() + suffix },
        })
      })
    } catch { /* animations are progressive enhancement */ }
  }

  function initSounds() {
    const page = (document.body?.dataset?.page || '').toLowerCase()
    if (page !== 'play') {
      const startMusic = () => {
        const on = store() ? store().getSoundEnabled() : true
        const audioApi = typeof audio !== 'undefined' ? audio : null
        if (on && audioApi && audioApi.menuTheme && typeof playMusic === 'function') playMusic('menuTheme')
      }
      document.addEventListener('pointerdown', startMusic, { once: true })
      document.addEventListener('keydown', startMusic, { once: true })
    }
    document.addEventListener('click', (e) => {
      const el = e.target.closest && e.target.closest('a.btn, button.btn, .nav-links a, .icon-btn')
      if (!el || el.id === 'soundToggle') return
      const audioApi = typeof audio !== 'undefined' ? audio : null
      if (audioApi && audioApi.click) {
        const on = store() ? store().getSoundEnabled() : true
        if (on) audioApi.click.play()
      }
    })
  }

  function init() {
    initBackground()
    initNav()
    initSounds()
    const page = (document.body?.dataset?.page || '').toLowerCase()
    if (page === 'hangar') renderHangar()
    if (page === 'dashboard') initDashboard()
    if (page === 'leaderboard') renderLeaderboard()
    requestAnimationFrame(() => initMotion())
  }

  global.SpaceInvadersUI = { init, shipSvg, formatTime, renderHangar, renderDashboard, renderLeaderboard, esc }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})(typeof window !== 'undefined' ? window : globalThis)
