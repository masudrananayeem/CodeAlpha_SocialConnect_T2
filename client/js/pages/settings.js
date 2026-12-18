import { api } from '../api.js';
import { logout } from '../state.js';
import { renderNavbar } from '../navbar.js';
import { getTheme, setTheme } from '../theme.js';
import { toast, confirmDialog, $ } from '../utils.js';

export function settingsPage() {
  const theme = getTheme();
  const seg = (v, label) => `<button data-theme-set="${v}" class="${theme === v ? 'active' : ''}">${label}</button>`;
  $('#main').innerHTML = `
    <h1 class="page-title">Settings</h1>
    <div class="card"><h3>Appearance</h3><div class="seg" id="theme-seg">${seg('light', 'Light')}${seg('dark', 'Dark')}${seg('system', 'System')}</div></div>

    <form class="card" id="pw-form" novalidate>
      <h3>Change password</h3>
      <div class="field"><label for="cp">Current password</label><input id="cp" name="current_password" type="password" autocomplete="current-password" /></div>
      <div class="field"><label for="np">New password (min 6 characters)</label><input id="np" name="new_password" type="password" autocomplete="new-password" /></div>
      <div class="form-error" id="pw-msg" role="alert"></div>
      <button class="btn">Update password</button>
    </form>

    <form class="card danger-zone" id="del-form" novalidate>
      <h3>Delete account</h3>
      <p class="muted" style="margin-top:0">This permanently deletes your profile, posts, comments and likes. This cannot be undone.</p>
      <div class="field"><label for="dp">Confirm with your password</label><input id="dp" name="password" type="password" autocomplete="current-password" /></div>
      <div class="form-error" id="del-msg" role="alert"></div>
      <button class="btn danger">Delete my account</button>
    </form>`;

  $('#theme-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme-set]');
    if (!b) return;
    setTheme(b.dataset.themeSet);
    document.querySelectorAll('#theme-seg button').forEach((x) => x.classList.toggle('active', x === b));
    renderNavbar();
  });

  $('#pw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#pw-msg');
    msg.className = 'form-error'; msg.textContent = '';
    try {
      await api('/auth/password', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) });
      e.target.reset();
      toast('Password updated');
    } catch (err) { msg.textContent = err.message; }
  });

  $('#del-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#del-msg');
    msg.textContent = '';
    if (!(await confirmDialog('Delete your account?', 'All your content will be removed forever.', 'Yes, delete'))) return;
    try {
      await api('/auth/account', { method: 'DELETE', body: Object.fromEntries(new FormData(e.target)) });
      logout(); renderNavbar();
      toast('Your account was deleted');
      location.hash = '#/register';
    } catch (err) { msg.textContent = err.message; }
  });
}
