// Keep the emulator, styles, and content index off the normal reading path.
const button = document.querySelector('.terminal-toggle');
const panel = document.getElementById('terminal');
const title = document.querySelector('.terminal-name');
const screen = document.getElementById('screen');
let terminal, loading, scroll;

function load() {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('./lib/xterm.css', import.meta.url);
  const styled = new Promise((resolve, reject) => {
    css.onload = resolve;
    css.onerror = reject;
  });
  document.head.append(css);
  return Promise.all([import('./terminal.js'), styled])
    .then(([module]) => module.mount(screen, close));
}

function show(active) {
  panel.hidden = title.hidden = !active;
  document.body.classList.toggle('in-terminal', active);
  button.setAttribute('aria-expanded', active);
  button.textContent = active ? 'Web view' : 'Terminal';
}

function close() {
  show(false);
  button.focus({ preventScroll: true });
  window.scrollTo(0, scroll);
}

button.addEventListener('click', async () => {
  if (!panel.hidden) return close();
  scroll = window.scrollY;
  show(true);
  if (!terminal) {
    screen.textContent = 'Loading terminal…';
    try {
      loading ??= load();
      terminal = await loading;
    } catch {
      loading = null;
      screen.textContent = 'Could not load the terminal. Return to Web view and try again.';
      return;
    }
  }
  if (!panel.hidden) terminal.focus();
});
button.hidden = false;
