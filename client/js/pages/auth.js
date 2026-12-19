import { api } from '../api.js';
import { setSession, refreshUnread } from '../state.js';
import { renderNavbar } from '../navbar.js';
import { $ } from '../utils.js';

function authPage({ title, fields, button, footer, onSubmit }) {
  $('#main').innerHTML = `
    <div class="auth-hero">
      <div>
        <h1>Connect with <span>your circle</span>.</h1>
        <p>Share photos and thoughts, follow people you like and join the conversation.</p>
        <div class="mock card" aria-hidden="true"><div class="row"><span class="avatar" style="background:linear-gradient(135deg,#f97316,#c026d3)">S</span><div><b>Sadia</b><br /><small class="muted">just now</small></div></div><p>Golden hour at the river today &#127749; #sunset</p><div class="mock-img"></div><div class="row muted"><b style="color:var(--like)">&#9829; 128</b><span>&#128172; 14</span></div></div>
        <ul><li>Posts, photos, likes &amp; comments</li><li>Follow friends and see their updates</li><li>Light and dark mode, works on every screen</li></ul>
      </div>
      <form class="card auth-card" novalidate>
        <h2>${title}</h2>
        ${fields.map((f) => `
          <div class="field"><label for="${f.name}">${f.label}</label>
          <input id="${f.name}" name="${f.name}" type="${f.type || 'text'}" autocomplete="${f.auto || 'off'}" ${f.max ? `maxlength="${f.max}"` : ''} /></div>`).join('')}
        <div class="form-error" id="form-error" role="alert"></div>
        <button class="btn block">${button}</button>
        <p class="alt">${footer}</p>
      </form>
    </div>`;

  const form = $('form', $('#main'));
  $('input', form).focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button', form);
    btn.disabled = true;
    $('#form-error').textContent = '';
    try {
      const res = await onSubmit(Object.fromEntries(new FormData(form)));
      setSession(res.token, res.user);
      await refreshUnread();
      renderNavbar();
      location.hash = '#/';
    } catch (err) {
      $('#form-error').textContent = err.message;
      btn.disabled = false;
    }
  });
}

export const loginPage = () => authPage({
  title: 'Log in',
  button: 'Log in',
  fields: [
    { name: 'identifier', label: 'Username or email', auto: 'username' },
    { name: 'password', label: 'Password', type: 'password', auto: 'current-password' },
  ],
  footer: 'New to Circle? <a href="#/register">Create an account</a>',
  onSubmit: (data) => api('/auth/login', { method: 'POST', body: data }),
});

export const registerPage = () => authPage({
  title: 'Create your account',
  button: 'Sign up',
  fields: [
    { name: 'display_name', label: 'Full name', max: 40, auto: 'name' },
    { name: 'username', label: 'Username (letters, numbers, _)', max: 20, auto: 'username' },
    { name: 'email', label: 'Email', type: 'email', auto: 'email' },
    { name: 'password', label: 'Password (min 6 characters)', type: 'password', auto: 'new-password' },
  ],
  footer: 'Already have an account? <a href="#/login">Log in</a>',
  onSubmit: (data) => api('/auth/register', { method: 'POST', body: data }),
});
