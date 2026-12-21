if (typeof Howler !== 'undefined') Howler.volume(0.6)
const audio = {
  backgroundMusic: new Howl({ src: './audio/backgroundMusic.mp3', loop: true, volume: 0.35 }),
  menuTheme: new Howl({ src: './audio/menuTheme.wav', loop: true, volume: 0.5 }),
  battleTheme: new Howl({ src: './audio/battleTheme.wav', loop: true, volume: 0.5 }),
  bossTheme: new Howl({ src: './audio/bossTheme.wav', loop: true, volume: 0.55 }),
  victory: new Howl({ src: './audio/victory.wav', volume: 0.7 }),
  bomb: new Howl({ src: './audio/bomb.mp3' }),
  bonus: new Howl({ src: './audio/bonus.mp3', volume: 0.8 }),
  enemyShoot: new Howl({ src: './audio/enemyShoot.wav' }),
  explode: new Howl({ src: './audio/explode.wav' }),
  explosion2: new Howl({ src: './audio/explosion2.wav', volume: 0.65 }),
  gameOver: new Howl({ src: './audio/gameOver.mp3' }),
  select: new Howl({ src: './audio/select.mp3' }),
  shoot: new Howl({ src: './audio/shoot.wav' }),
  laser: new Howl({ src: './audio/laser.wav', volume: 0.6 }),
  hit: new Howl({ src: './audio/hit.wav', volume: 0.7 }),
  shieldFx: new Howl({ src: './audio/shield.wav', volume: 0.7 }),
  powerupFx: new Howl({ src: './audio/powerup.wav', volume: 0.7 }),
  levelup: new Howl({ src: './audio/levelup.wav', volume: 0.75 }),
  click: new Howl({ src: './audio/click.wav', volume: 0.4 }),
  start: new Howl({ src: './audio/start.mp3' }),
}
const TRACKS = ['menuTheme', 'battleTheme', 'bossTheme', 'backgroundMusic']
let currentTrack = null
function playMusic(name) {
  if (currentTrack === name) return
  TRACKS.forEach((track) => {
    const h = audio[track]
    if (!h) return
    if (track === name) {
      const mv = typeof globalThis.RFSettings !== 'undefined' && globalThis.RFSettings.apply ? globalThis.RFSettings.apply().music : 0.5
      h.fade(0, mv, 500)
      h.play()
    } else if (h.playing()) {
      h.fade(h.volume(), 0, 350)
      setTimeout(() => {
        if (currentTrack !== track) h.stop()
      }, 380)
    }
  })
  currentTrack = name
}
