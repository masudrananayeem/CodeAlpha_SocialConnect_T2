import { state } from './state.js';
import { icon } from './icons.js';
import { esc, avatar, $, $$ } from './utils.js';

export function renderSidebar() {
  const u = state.user;
  $('#left').innerHTML = u
    ? `<a class="side-card row side-profile" href="#/u/${esc(u.username)}">${avatar(u, 'md')}
         <span class="grow"><b class="ellipsis" style="display:block">${esc(u.display_name)}</b><small class="muted ellipsis" style="display:block">@${esc(u.username)}</small></span></a>
       <nav class="side-card" aria-label="Sidebar">
         <a class="side-link" href="#/" data-nav="/">${icon('home')} Home</a>
         <a class="side-link" href="#/explore" data-nav="/explore">${icon('compass')} Explore</a>
         <a class="side-link" href="#/notifications" data-nav="/notifications">${icon('bell')} Notifications <span class="badge ${state.unread ? '' : 'hidden'}" data-badge>${state.unread}</span></a>
         <a class="side-link" href="#/u/${esc(u.username)}" data-nav="/u/${esc(u.username)}">${icon('user')} Profile</a>
         <a class="side-link" href="#/settings" data-nav="/settings">${icon('settings')} Settings</a>
       </nav>`
    : `<div class="card"><h3>Join Circle</h3><p class="muted" style="margin-top:0">Share moments, follow people and join the conversation.</p>
         <a class="btn block" href="#/register">Create account</a><div style="height:8px"></div><a class="btn outline block" href="#/login">Log in</a></div>
       <nav class="side-card"><a class="side-link" href="#/explore" data-nav="/explore">${icon('compass')} Explore</a></nav>`;
}

export function highlightSidebar() {
  const path = location.hash.slice(1) || '/';
  $$('#left [data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === path));
}
