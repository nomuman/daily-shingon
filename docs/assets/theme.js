(() => {
  const key = 'daily-shingon:theme';
  const root = document.documentElement;
  let theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'dark' || saved === 'light') theme = saved;
  } catch {
    // Browsers may disable storage even when the page is readable.
  }
  root.dataset.theme = theme;

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;
    button.hidden = false;
    button.setAttribute('aria-pressed', String(theme === 'dark'));
    button.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = theme;
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      try {
        localStorage.setItem(key, theme);
      } catch {
        return;
      }
    });
  });
})();
