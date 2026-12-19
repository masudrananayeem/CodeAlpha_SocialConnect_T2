// Helpers: escaping, text formatting, time, toasts, modals
import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Escape first (XSS-safe), then turn URLs, #hashtags and @mentions into links
export function formatText(raw = '') {
  return esc(raw)
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>`)
    .replace(/(^|[\s(])#([a-zA-Z0-9_]{1,50})/g, (_, p, t) => `${p}<a href="#/tag/${t.toLowerCase()}">#${t}</a>`)
    .replace(/(^|[\s(])@([a-zA-Z0-9_]{3,20})/g, (_, p, u) => `${p}<a href="#/u/${u}">@${u}</a>`);
}

export function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 45) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${Math.max(m, 1)}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d > 330 ? 'numeric' : undefined });
}

export const fullDate = (iso) => new Date(iso).toLocaleString();

export function avatar(user, size = '') {
  if (user.avatar) return `<img class="avatar ${size}" src="${esc(user.avatar)}" alt="" loading="lazy" />`;
  const letter = esc((user.display_name || user.username || '?').trim().charAt(0).toUpperCase());
  return `<span class="avatar ${size}" style="background:${userGradient(user.username)}" aria-hidden="true">${letter}</span>`;
}

// stable, pretty gradient derived from a username (avatars + profile covers)
export function userGradient(username = 'x') {
  const hue = [...username].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;
  return `linear-gradient(135deg, hsl(${hue} 72% 56%), hsl(${(hue + 48) % 360} 72% 46%))`;
}

export function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

export function debounce(fn, ms = 250) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function openModal(title, html) {
  const root = $('#modal-root');
  const previouslyFocused = document.activeElement;
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Close">${icon('x', 20)}</button></div>
        <div class="modal-body">${html}</div>
      </div>
    </div>`;
  const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); previouslyFocused?.focus?.(); };
  const onKey = (e) => e.key === 'Escape' && close();
  document.addEventListener('keydown', onKey);
  root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop') || e.target.closest('[data-close]')) close();
  });
  return { el: root.querySelector('.modal-body'), close };
}

// Promise-based replacement for window.confirm()
export function confirmDialog(title, message, okLabel = 'Delete') {
  return new Promise((resolve) => {
    const m = openModal(title, `<p class="muted" style="margin-top:0">${esc(message)}</p>
      <div class="row end"><button class="btn outline" data-no>Cancel</button><button class="btn danger" data-yes>${esc(okLabel)}</button></div>`);
    m.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-yes]')) { m.close(); resolve(true); }
      if (e.target.closest('[data-no]')) { m.close(); resolve(false); }
    });
    $('[data-yes]', m.el).focus();
    $('#modal-root').querySelector('.modal-backdrop').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop') || e.target.closest('.modal-head [data-close]')) resolve(false);
    });
  });
}

export const skeletonPosts = (n = 2) =>
  Array.from({ length: n }, () => `
    <div class="card skeleton-card" aria-hidden="true">
      <div class="row"><span class="sk sk-circle"></span><div style="flex:1"><div class="sk sk-line w40"></div><div class="sk sk-line w25"></div></div></div>
      <div class="sk sk-line w90"></div><div class="sk sk-line w70"></div><div class="sk sk-block"></div>
    </div>`).join('');

export const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); toast('Link copied'); }
  catch { toast('Could not copy the link', 'error'); }
};
