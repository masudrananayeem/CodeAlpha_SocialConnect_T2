const KEY = 'circle_theme';
const mq = window.matchMedia('(prefers-color-scheme: dark)');

export const getTheme = () => localStorage.getItem(KEY) || 'system';

export function applyTheme() {
  const pref = getTheme();
  const dark = pref === 'dark' || (pref === 'system' && mq.matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}

export function setTheme(pref) {
  localStorage.setItem(KEY, pref);
  applyTheme();
}

export const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
export const toggleTheme = () => setTheme(isDark() ? 'light' : 'dark');

mq.addEventListener?.('change', () => getTheme() === 'system' && applyTheme());
