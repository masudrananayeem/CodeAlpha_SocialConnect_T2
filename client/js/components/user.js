import { api } from '../api.js';
import { state } from '../state.js';
import { esc, avatar, toast, $ } from '../utils.js';

export function followButton(user, profile = false) {
  return `<button class="btn sm ${user.is_following ? 'outline' : ''}" data-follow="${esc(user.username)}" ${profile ? 'data-profile="1"' : ''}>${user.is_following ? 'Following' : 'Follow'}</button>`;
}

export function userRow(user, { closeOnClick = false } = {}) {
  const isMe = state.user && state.user.id === user.id;
  const attr = closeOnClick ? 'data-close' : '';
  return `
  <div class="user-row">
    <a href="#/u/${esc(user.username)}" ${attr}>${avatar(user, 'md')}</a>
    <a class="grow who" href="#/u/${esc(user.username)}" ${attr}><b class="ellipsis">${esc(user.display_name)}</b><small class="ellipsis">@${esc(user.username)}</small></a>
    ${state.user && !isMe ? followButton(user) : ''}
  </div>`;
}

// One delegated listener handles every follow button in the app
export function bindFollowButtons() {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-follow]');
    if (!btn) return;
    if (!state.user) return (location.hash = '#/login');
    btn.disabled = true;
    try {
      const r = await api(`/users/${encodeURIComponent(btn.dataset.follow)}/follow`, { method: 'POST' });
      document.querySelectorAll(`[data-follow="${CSS.escape(btn.dataset.follow)}"]`).forEach((b) => {
        b.textContent = r.following ? 'Following' : 'Follow';
        b.classList.toggle('outline', r.following);
      });
      const counter = $('#followers-count');
      if (counter && btn.dataset.profile) counter.textContent = r.followers_count;
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}
