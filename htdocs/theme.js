(() => {
  const root = document.documentElement
  const key = 'duwekkusu-theme'
  const system = matchMedia('(prefers-color-scheme: dark)')
  let choice
  try { choice = localStorage.getItem(key) } catch {}
  function apply() {
    const dark = choice === 'dark' || (choice !== 'light' && system.matches)
    root.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#0c151b' : '#f6f8f9'
    const label = dark ? 'Gunakan mode terang' : 'Gunakan mode gelap'
    document.querySelectorAll('[data-toggle-theme]').forEach(button => {
      button.title = label
      button.setAttribute('aria-label', label)
    })
  }
  apply()
  system.addEventListener('change', apply)
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      choice = event.newValue
      apply()
    }
  })
  function bindButtons() {
    document.querySelectorAll('[data-toggle-theme]').forEach(button => {
      button.addEventListener('click', () => {
        choice = root.dataset.theme === 'dark' ? 'light' : 'dark'
        try { localStorage.setItem(key, choice) } catch {}
        apply()
      })
    })
    apply()
  }
  bindButtons()
})()
