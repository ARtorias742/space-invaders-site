/* Shared settings panel: music/SFX volume, screen shake. Injected into every page. */
(function (global) {
  const store = () => global.SpaceInvadersStore
  function apply() {
    const s = store() ? store().getSettings() : { music: 0.5, sfx: 0.6, shake: true }
    if (global.Howler) global.Howler.volume(s.sfx)
    if (global.audio) {
      Object.entries(global.audio).forEach(([k, h]) => {
        if (!h || !h.volume) return
        if (['menuTheme', 'battleTheme', 'bossTheme', 'backgroundMusic'].includes(k)) h.volume(s.music)
        else if (!['select', 'click'].includes(k)) h.volume(Math.min(1, 0.7 * s.sfx / 0.6))
      })
    }
    return s
  }
  function mount() {
    const actions = document.querySelector('.nav-actions')
    if (!actions || document.getElementById('settingsBtn')) return
    if (!store()) return
    const btn = document.createElement('button')
    btn.className = 'icon-btn'; btn.id = 'settingsBtn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Settings'); btn.textContent = '⚙'
    actions.insertBefore(btn, actions.firstChild)
    const dlg = document.createElement('dialog')
    dlg.className = 'settings-dialog'; dlg.id = 'settingsDialog'; dlg.setAttribute('aria-label', 'Game settings')
    const render = () => {
      const s = store().getSettings()
      dlg.innerHTML = `<div class="settings-box">
        <div class="settings-head"><h3>Settings</h3><button class="icon-btn" type="button" data-close aria-label="Close">✕</button></div>
        <label class="settings-row"><span>Music volume <b>${Math.round(s.music * 100)}%</b></span><input type="range" min="0" max="1" step="0.05" value="${s.music}" data-set="music"></label>
        <label class="settings-row"><span>SFX volume <b>${Math.round(s.sfx * 100)}%</b></span><input type="range" min="0" max="1" step="0.05" value="${s.sfx}" data-set="sfx"></label>
        <label class="settings-row inline"><span>Screen shake</span><input type="checkbox" data-set="shake" ${s.shake ? 'checked' : ''}></label>
        <label class="settings-row inline"><span>Sound enabled</span><input type="checkbox" data-sound ${store().getSoundEnabled() ? 'checked' : ''}></label>
        <p class="tiny" style="color:var(--muted);margin:4px 0 0">Settings are stored locally. Press Esc to close.</p>
      </div>`
      dlg.querySelectorAll('[data-set]').forEach((el) => el.addEventListener('input', () => {
        const key = el.dataset.set
        const val = key === 'shake' ? el.checked : Number(el.value)
        store().setSettings({ [key]: val })
        render(); apply()
      }))
      dlg.querySelector('[data-sound]')?.addEventListener('change', (e) => {
        store().setSoundEnabled(e.target.checked); render(); apply()
        const sb = document.getElementById('soundToggle'); if (sb) sb.textContent = e.target.checked ? '🔊' : '🔇'
      })
      dlg.querySelector('[data-close]')?.addEventListener('click', () => dlg.close())
    }
    render()
    document.body.appendChild(dlg)
    btn.addEventListener('click', () => { render(); dlg.showModal() })
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close() })
  }
  global.RFSettings = { apply, mount, open: () => document.getElementById('settingsBtn')?.click() }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount)
  else mount()
})(typeof window !== 'undefined' ? window : globalThis)
