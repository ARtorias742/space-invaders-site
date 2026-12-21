/* Persistent stats, leaderboard, achievements and ship selection (localStorage w/ safe fallback). */
;(function (global) {
  const STATS_KEY = 'spaceInvaders.stats.v2'
  const SHIP_KEY = 'spaceInvaders.ship.v2'
  const SOUND_KEY = 'spaceInvaders.sound.v2'
  const SETTINGS_KEY = 'spaceInvaders.settings.v1'
  const memory = {}

  function pickStorage(storage) {
    if (storage) return storage
    try {
      if (typeof localStorage !== 'undefined') return localStorage
    } catch {
      /* blocked storage */
    }
    return {
      getItem: (k) => (k in memory ? memory[k] : null),
      setItem: (k, v) => {
        memory[k] = String(v)
      },
      removeItem: (k) => {
        delete memory[k]
      },
    }
  }

  function read(key, fallback, storage) {
    try {
      const raw = pickStorage(storage).getItem(key)
      return raw ? JSON.parse(raw) : fallback
    } catch {
      return fallback
    }
  }

  function write(key, value, storage) {
    try {
      pickStorage(storage).setItem(key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  }

  function defaultStats() {
    return {
      games: 0,
      totalScore: 0,
      highScore: 0,
      bestCombo: 1,
      bestLevel: 1,
      totalKills: 0,
      shots: 0,
      hits: 0,
      playTime: 0,
      ships: {},
      runs: [],
      achievements: [],
    }
  }

  function loadStats(storage) {
    const saved = read(STATS_KEY, {}, storage)
    const base = defaultStats()
    const stats = { ...base, ...(saved && typeof saved === 'object' ? saved : {}) }
    if (!Array.isArray(stats.runs)) stats.runs = []
    if (typeof stats.ships !== 'object' || stats.ships === null) stats.ships = {}
    return stats
  }

  function saveStats(stats, storage) {
    write(STATS_KEY, stats, storage)
    return stats
  }

  function earnedAchievements(stats) {
    const accuracy = stats.shots > 0 ? stats.hits / stats.shots : 0
    return [
      { id: 'first-flight', name: 'First Flight', desc: 'Complete your first mission', earned: stats.games >= 1 },
      { id: 'centurion', name: 'Centurion', desc: 'Score 1,000 in a single run', earned: stats.highScore >= 1000 },
      { id: 'wave-rider', name: 'Wave Rider', desc: 'Reach level 3', earned: stats.bestLevel >= 3 },
      { id: 'sharpshooter', name: 'Sharpshooter', desc: '50%+ accuracy over 50+ shots', earned: stats.shots >= 50 && accuracy >= 0.5 },
      { id: 'fleet-admiral', name: 'Fleet Admiral', desc: 'Reach level 5', earned: stats.bestLevel >= 5 },
      { id: 'veteran', name: 'Veteran', desc: 'Play 10 missions', earned: stats.games >= 10 },
    ]
  }

  function recordRun(run, storage) {
    const stats = loadStats(storage)
    const score = Math.max(0, Math.floor(Number(run.score) || 0))
    const level = Math.max(1, Math.floor(Number(run.level) || 1))
    const entry = {
      score,
      level,
      kills: Math.max(0, Math.floor(Number(run.kills) || 0)),
      shots: Math.max(0, Math.floor(Number(run.shots) || 0)),
      hits: Math.max(0, Math.floor(Number(run.hits) || 0)),
      duration: Math.max(0, Math.round(Number(run.duration) || 0)),
      ship: String(run.ship || 'falcon'),
      bestCombo: Math.max(1, Math.floor(Number(run.bestCombo) || 1)),
      date: run.date || new Date().toISOString(),
    }
    stats.games += 1
    stats.totalScore += entry.score
    stats.highScore = Math.max(stats.highScore, entry.score)
    stats.bestCombo = Math.max(stats.bestCombo || 1, Math.max(1, Math.floor(Number(run.bestCombo) || 1)))
    stats.bestLevel = Math.max(stats.bestLevel, entry.level)
    stats.totalKills += entry.kills
    stats.shots += entry.shots
    stats.hits += entry.hits
    stats.playTime += entry.duration
    stats.ships[entry.ship] = (stats.ships[entry.ship] || 0) + 1
    stats.runs.unshift(entry)
    stats.runs = stats.runs.slice(0, 30)
    stats.achievements = earnedAchievements(stats)
      .filter((a) => a.earned)
      .map((a) => a.id)
    saveStats(stats, storage)
    return stats
  }

  function leaderboard(stats, limit = 10) {
    return (stats.runs || [])
      .slice()
      .sort((a, b) => b.score - a.score || String(a.date).localeCompare(String(b.date)))
      .slice(0, limit)
  }

  function accuracy(stats) {
    return stats.shots > 0 ? Math.min(1, stats.hits / stats.shots) : 0
  }

  function resetStats(storage) {
    const fresh = defaultStats()
    saveStats(fresh, storage)
    return fresh
  }

  function getSelectedShip(storage) {
    const id = read(SHIP_KEY, 'falcon', storage)
    return typeof id === 'string' ? id : 'falcon'
  }

  function setSelectedShip(id, storage) {
    write(SHIP_KEY, String(id), storage)
    return String(id)
  }

  function defaultSettings() { return { music: 0.5, sfx: 0.6, shake: true } }
  function getSettings(storage) {
    const saved = read(SETTINGS_KEY, {}, storage)
    return { ...defaultSettings(), ...(saved && typeof saved === 'object' ? saved : {}) }
  }
  function setSettings(next, storage) {
    const merged = { ...getSettings(storage), ...(next || {}) }
    merged.music = Math.max(0, Math.min(1, Number(merged.music)))
    merged.sfx = Math.max(0, Math.min(1, Number(merged.sfx)))
    merged.shake = Boolean(merged.shake)
    write(SETTINGS_KEY, merged, storage)
    return merged
  }

  function getSoundEnabled(storage) {
    return read(SOUND_KEY, true, storage) !== false
  }

  function setSoundEnabled(on, storage) {
    write(SOUND_KEY, Boolean(on), storage)
    return Boolean(on)
  }

  const api = {
    STATS_KEY,
    SHIP_KEY,
    SOUND_KEY,
    SETTINGS_KEY,
    getSettings,
    setSettings,
    loadStats,
    saveStats,
    recordRun,
    leaderboard,
    accuracy,
    earnedAchievements,
    resetStats,
    getSelectedShip,
    setSelectedShip,
    getSoundEnabled,
    setSoundEnabled,
  }
  global.SpaceInvadersStore = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
