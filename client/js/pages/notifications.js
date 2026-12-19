import { api } from '../api.js';
import { state, refreshUnread } from '../state.js';
import { currentToken } from '../nav.js';
import { icon } from '../icons.js';
import { esc, avatar, timeAgo, skeletonPosts, $ } from '../utils.js';

const TEXT = { like: 'liked your post', comment: 'commented on your post', follow: 'started following you' };
const PILL = { like: 'heartFill', comment: 'comment', follow: 'users' };

export async function notificationsPage() {
  const token = currentToken();
  $('#main').innerHTML = `<h1 class="page-title">Notifications</h1><div class="card notifs-card" id="list">${skeletonPosts(1)}</div>`;
  try {
    const { notifications } = await api('/notifications');
    if (token !== currentToken()) return;
    const row = (n) => {
          const href = n.post_id ? `#/post/${n.post_id}` : `#/u/${esc(n.actor.username)}`;
          return `<a class="notif ${n.is_read ? '' : 'unread'}" href="${href}">
            <span class="ico">${avatar(n.actor, 'md')}<span class="pill ${n.type}">${icon(PILL[n.type], 12)}</span></span>
            <span class="txt grow"><b>${esc(n.actor.display_name)}</b> ${TEXT[n.type]}${n.post_preview ? `: <span class="muted">&ldquo;${esc(n.post_preview)}&rdquo;</span>` : ''}<br /><small>${timeAgo(n.created_at)}</small></span>
          </a>`;
    };
    const fresh = notifications.filter((n) => !n.is_read);
    const older = notifications.filter((n) => n.is_read);
    $('#list').innerHTML = notifications.length
      ? `${fresh.length ? `<div class="notif-head">New</div>${fresh.map(row).join('')}` : ''}${older.length ? `<div class="notif-head">Earlier</div>${older.map(row).join('')}` : ''}`
      : `<div class="empty"><div class="empty-ic">${icon('bell', 40)}</div><b>No notifications yet</b>Likes, comments and new followers will show up here.</div>`;

    if (notifications.some((n) => !n.is_read)) {
      await api('/notifications/read', { method: 'POST' });
      state.unread = 0;
      refreshUnread();
    }
  } catch (err) {
    if (token === currentToken()) $('#list').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
  }
}
