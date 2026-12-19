// Right-rail cards
import { api } from '../api.js';
import { state } from '../state.js';
import { esc, avatar } from '../utils.js';
import { userRow } from './user.js';

async function suggestions() {
  if (!state.user) return '';
  try {
    const { users } = await api('/users/suggestions');
    return users.length ? `<div class="card"><h3>Who to follow</h3>${users.map((u) => userRow(u)).join('')}</div>` : '';
  } catch { return ''; }
}

async function trending() {
  try {
    const { tags } = await api('/posts/trending-tags');
    if (!tags.length) return '';
    return `<div class="card"><h3>Trending</h3>${tags
      .map((t) => `<a class="trend" href="#/tag/${esc(t.tag)}"><b>#${esc(t.tag)}</b><small>${t.posts_count} post${t.posts_count === 1 ? '' : 's'}</small></a>`)
      .join('')}</div>`;
  } catch { return ''; }
}

export async function renderRightRail(target, isStale) {
  const [a, b] = await Promise.all([suggestions(), trending()]);
  if (isStale()) return;
  target.innerHTML = `${a}${b}
    <div class="footer">Circle &middot; MIT License &copy; ${new Date().getFullYear()}<br />Built for the CodeAlpha Full Stack Internship</div>`;
}

// Instagram "stories"-style row of people (the ones you follow, or suggestions if you follow nobody)
export async function peopleRow(isStale) {
  if (!state.user) return '';
  try {
    let { users } = await api(`/users/${encodeURIComponent(state.user.username)}/following`);
    let label = 'Following';
    if (!users.length) { users = (await api('/users/suggestions')).users; label = 'Suggested'; }
    if (isStale()) return '';
    if (!users.length) return '';
    const bubble = (u, you = false) => `<a class="story" href="#/u/${esc(u.username)}"><span class="ring">${avatar(u, 'md')}</span><span class="ellipsis">${you ? 'You' : esc(u.display_name.split(' ')[0])}</span></a>`;
    return `<div class="card stories" aria-label="${label}">${bubble(state.user, true)}${users.slice(0, 14).map((u) => bubble(u)).join('')}</div>`;
  } catch { return ''; }
}
