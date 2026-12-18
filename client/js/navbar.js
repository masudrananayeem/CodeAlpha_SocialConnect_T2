import { api } from './api.js';
import { state, logout } from './state.js';
import { icon } from './icons.js';
import { toggleTheme, isDark } from './theme.js';
import { esc, avatar, debounce, $, $$ } from './utils.js';

const logoHtml = '<a class="logo" href="#/" aria-label="Circle home"><i></i><span>Circle</span></a>';
const badge = () => `<span class="badge ${state.unread ? '' : 'hidden'}" data-badge>${state.unread > 99 ? '99+' : state.unread}</span>`;

export function renderNavbar() {
  const u = state.user;
  $('#navbar').innerHTML = `
    <div class="nav-left">
      ${logoHtml}
      <div class="search-wrap">
        ${icon('search', 18)}
        <input type="search" id="search-input" placeholder="Search Circle" aria-label="Search people or #hashtags" autocomplete="off" />
        <div class="search-pop hidden" id="search-pop"></div>
      </div>
    </div>
    <nav class="nav-center" aria-label="Main">
      ${u ? `<a class="nav-btn" href="#/" data-nav="/" aria-label="Home">${icon('home', 26)}</a>` : ''}
      <a class="nav-btn" href="#/explore" data-nav="/explore" aria-label="Explore">${icon('compass', 26)}</a>
      ${u ? `<a class="nav-btn" href="#/notifications" data-nav="/notifications" aria-label="Notifications">${icon('bell', 26)}${badge()}</a>` : ''}
    </nav>
    <div class="nav-right">
      <button class="icon-btn" id="theme-btn" aria-label="Toggle dark mode">${icon(isDark() ? 'sun' : 'moon', 22)}</button>
      ${u ? `
        <div class="menu-wrap">
          <button class="icon-btn" id="me-btn" aria-label="Account menu" aria-haspopup="true" style="width:40px;height:40px">${avatar(u, 'sm')}</button>
          <div class="dropdown hidden" id="me-menu">
            <a href="#/u/${esc(u.username)}">${avatar(u, 'sm')}<span class="ellipsis"><b>${esc(u.display_name)}</b><br /><small class="muted">View your profile</small></span></a>
            <hr />
            <a href="#/settings">${icon('settings', 20)} Settings</a>
            <button class="item" id="logout">${icon('logout', 20)} Log out</button>
          </div>
        </div>`
      : `<div class="nav-auth"><a class="btn outline sm" href="#/login">Log in</a><a class="btn sm" href="#/register">Sign up</a></div>`}
    </div>`;

  renderBottomNav();
  bindSearch();

  $('#theme-btn').addEventListener('click', () => { toggleTheme(); $('#theme-btn').innerHTML = icon(isDark() ? 'sun' : 'moon', 22); });
  $('#me-btn')?.addEventListener('click', () => $('#me-menu').classList.toggle('hidden'));
  $('#me-menu')?.addEventListener('click', (e) => e.target.closest('a') && $('#me-menu').classList.add('hidden'));
  $('#logout')?.addEventListener('click', () => { logout(); renderNavbar(); location.hash = '#/login'; });
  highlightNav();
}

function renderBottomNav() {
  const u = state.user;
  $('#bottom-nav').innerHTML = u
    ? `<a href="#/" data-nav="/">${icon('home', 24)}<span>Home</span></a>
       <a href="#/explore" data-nav="/explore">${icon('compass', 24)}<span>Explore</span></a>
       <a href="#/new" data-nav="/new" class="plus" aria-label="New post"><span class="fab">${icon('plus', 22)}</span></a>
       <a href="#/notifications" data-nav="/notifications">${icon('bell', 24)}<span>Alerts</span>${badge()}</a>
       <a href="#/u/${esc(u.username)}" data-nav="/u/${esc(u.username)}">${icon('user', 24)}<span>Profile</span></a>`
    : `<a href="#/explore" data-nav="/explore">${icon('compass', 24)}<span>Explore</span></a>
       <a href="#/login" data-nav="/login">${icon('user', 24)}<span>Log in</span></a>
       <a href="#/register" data-nav="/register">${icon('plus', 24)}<span>Sign up</span></a>
       <a href="#/explore" style="visibility:hidden"></a><a href="#/explore" style="visibility:hidden"></a>`;
}

function bindSearch() {
  const input = $('#search-input');
  const pop = $('#search-pop');
  const close = () => pop.classList.add('hidden');

  const run = debounce(async () => {
    const q = input.value.trim();
    if (!q) return close();
    const tag = q.startsWith('#') ? q.slice(1).replace(/[^a-zA-Z0-9_]/g, '') : '';
    let html = tag ? `<a href="#/tag/${esc(tag.toLowerCase())}">${icon('hash', 20)}<span>Posts tagged <b>#${esc(tag)}</b></span></a>` : '';
    if (!tag) {
      try {
        const { users } = await api(`/users/search?q=${encodeURIComponent(q)}`);
        html += users.slice(0, 5).map((u) => `<a href="#/u/${esc(u.username)}">${avatar(u, 'sm')}<span class="ellipsis">${esc(u.display_name)}<small>@${esc(u.username)}</small></span></a>`).join('');
      } catch { /* ignore */ }
      html += `<a href="#/search/${encodeURIComponent(q)}">${icon('search', 20)}<span>See all results for <b>${esc(q)}</b></span></a>`;
    }
    pop.innerHTML = html;
    pop.classList.remove('hidden');
  }, 250);

  input.addEventListener('input', run);
  input.addEventListener('focus', () => input.value.trim() && run());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { close(); input.blur(); }
    if (e.key === 'Enter') {
      const q = input.value.trim();
      if (!q) return;
      close(); input.blur();
      location.hash = q.startsWith('#') ? `#/tag/${encodeURIComponent(q.slice(1).toLowerCase())}` : `#/search/${encodeURIComponent(q)}`;
    }
  });
  pop.addEventListener('click', () => { close(); input.value = ''; });
}

// close dropdowns / search results when clicking elsewhere
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) $('#search-pop')?.classList.add('hidden');
  if (!e.target.closest('#navbar .menu-wrap')) $('#me-menu')?.classList.add('hidden');
});

export function highlightNav() {
  const path = location.hash.slice(1) || '/';
  $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === path));
}
