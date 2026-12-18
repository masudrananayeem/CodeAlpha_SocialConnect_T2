// Tiny global store: logged-in user + unread notification count
import { api, tokenStore } from './api.js';

export const state = { user: null, unread: 0 };

export async function loadUser() {
  if (!tokenStore.get()) return null;
  try {
    state.user = (await api('/auth/me')).user;
  } catch (err) {
    if (err.status === 401) tokenStore.clear();
    state.user = null;
  }
  return state.user;
}

export function setSession(token, user) {
  tokenStore.set(token);
  state.user = user;
}

export function logout() {
  tokenStore.clear();
  state.user = null;
  state.unread = 0;
}

export async function refreshUnread() {
  if (!state.user) return;
  try {
    state.unread = (await api('/notifications/unread-count')).count;
    document.querySelectorAll('[data-badge]').forEach((b) => {
      b.textContent = state.unread > 99 ? '99+' : state.unread;
      b.classList.toggle('hidden', !state.unread);
    });
  } catch { /* ignore polling errors */ }
}
