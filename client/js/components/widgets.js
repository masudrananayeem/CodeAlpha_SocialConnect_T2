// Right-rail cards
import { api } from '../api.js';
import { state } from '../state.js';
import { esc } from '../utils.js';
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
