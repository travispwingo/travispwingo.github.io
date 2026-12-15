(() => {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  const system = window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    return root.dataset.theme || (system.matches ? 'dark' : 'light');
  }

  function update() {
    button.textContent = currentTheme() === 'dark' ? 'Light mode' : 'Dark mode';
  }

  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
    update();
  });
  system.addEventListener('change', update);
  update();
  button.hidden = false;
})();
