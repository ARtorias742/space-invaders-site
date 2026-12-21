/* Ship roster + stat helpers (pure, testable). */
;(function (global) {
  const SHIPS = [
    {
      id: 'falcon',
      name: 'Falcon',
      role: 'Balanced',
      desc: 'The reliable all-rounder. Steady single cannon and a forgiving hull.',
      speed: 7,
      fireRate: 240,
      hull: 3,
      bulletSpeed: 10,
      pattern: 'single',
      color: '#7dd3fc',
      accent: '#0ea5e9',
      unlockLevel: 1,
      special: 'Steady fire',
    },
    {
      id: 'striker',
      name: 'Striker',
      role: 'Speedster',
      desc: 'Fast thrusters and quick shots — trade armour for agility.',
      speed: 10,
      fireRate: 190,
      hull: 2,
      bulletSpeed: 12,
      pattern: 'single',
      color: '#fda4af',
      accent: '#f43f5e',
      unlockLevel: 1,
      special: 'Slipstream thrusters',
    },
    {
      id: 'bulwark',
      name: 'Bulwark',
      role: 'Fortress',
      desc: 'Slow but armoured with a reinforced hull and heavier shot.',
      speed: 5.2,
      fireRate: 330,
      hull: 5,
      bulletSpeed: 9,
      pattern: 'heavy',
      color: '#86efac',
      accent: '#22c55e',
      unlockLevel: 2,
      special: 'Reinforced hull',
    },
    {
      id: 'phantom',
      name: 'Phantom',
      role: 'Glass cannon',
      desc: 'Rapid twin cannons that shred formations. One mistake hurts.',
      speed: 7.8,
      fireRate: 150,
      hull: 2,
      bulletSpeed: 13,
      pattern: 'twin',
      color: '#c4b5fd',
      accent: '#8b5cf6',
      unlockLevel: 3,
      special: 'Rapid twin cannons',
    },
  ]

  function getShip(id) {
    return SHIPS.find((s) => s.id === id) || SHIPS[0]
  }

  function isUnlocked(id, bestLevel) {
    return getShip(id).unlockLevel <= Math.max(1, Number(bestLevel) || 1)
  }

  function shipStats(ship) {
    return {
      speed: ship.speed,
      fireRate: ship.fireRate,
      hull: ship.hull,
      bulletSpeed: ship.bulletSpeed,
      dps: Math.round((1000 / ship.fireRate) * (ship.pattern === 'twin' ? 2 : 1) * 10) / 10,
    }
  }

  const api = { SHIPS, getShip, isUnlocked, shipStats }
  global.SpaceInvadersShips = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
