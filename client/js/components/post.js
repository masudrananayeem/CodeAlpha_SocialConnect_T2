import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../icons.js';
import { esc, formatText, timeAgo, fullDate, avatar, toast, confirmDialog, copyText } from '../utils.js';

let lightboxTimer;
function openLightbox(src, alt) {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.innerHTML = `<button class="icon-btn" aria-label="Close">${icon('x', 26)}</button><img src="${esc(src)}" alt="${esc(alt)}" />`;
  const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => e.key === 'Escape' && close();
  box.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(box);
}

const likeLabel = (n) => `${n} like${n === 1 ? '' : 's'}`;
const commentLabel = (n) => `${n} comment${n === 1 ? '' : 's'}`;

export function postCard(post, { detail = false } = {}) {
  const a = post.author;
  const own = state.user && state.user.id === a.id;
  const bigText = !post.image && post.content.length < 90 && !post.content.includes('\n');
  return `
  <article class="card post" data-post="${post.id}" data-owner="${a.id}">
    <div class="post-head">
      <a href="#/u/${esc(a.username)}">${avatar(a)}</a>
      <div class="grow">
        <a class="name" href="#/u/${esc(a.username)}">${esc(a.display_name)}</a>
        <small>@${esc(a.username)} &middot; <a href="#/post/${post.id}" title="${esc(fullDate(post.created_at))}">${timeAgo(post.created_at)}</a>${post.edited_at ? ' &middot; edited' : ''}</small>
      </div>
      <div class="menu-wrap">
        <button class="icon-btn" data-act="menu" aria-label="Post options" aria-haspopup="true">${icon('dots')}</button>
        <div class="dropdown hidden">
          <button class="item" data-act="copy">${icon('link', 18)} Copy link</button>
          ${own ? `<button class="item" data-act="edit">${icon('edit', 18)} Edit post</button>
                   <button class="item" data-act="delete-post" style="color:var(--danger)">${icon('trash', 18)} Delete post</button>` : ''}
        </div>
      </div>
    </div>
    ${post.content ? `<div class="post-body"><p class="post-text ${bigText ? 'big' : ''}">${formatText(post.content)}</p></div>` : ''}
    ${post.image ? `<div class="post-media" data-act="media" title="Double-click to like"><img src="${esc(post.image)}" alt="Photo by ${esc(a.display_name)}" loading="lazy" /><span class="heart-pop">${icon('heartFill', 96)}</span></div>` : ''}
    <div class="post-stats">
      <span class="likes-label">${likeLabel(post.likes_count)}</span>
      <button data-act="comments" class="comments-label">${commentLabel(post.comments_count)}</button>
    </div>
    <div class="post-actions">
      <button class="action ${post.liked_by_me ? 'liked' : ''}" data-act="like" aria-pressed="${post.liked_by_me}">${icon(post.liked_by_me ? 'heartFill' : 'heart', 20)} <span>Like</span></button>
      <button class="action" data-act="comments">${icon('comment', 20)} <span>Comment</span></button>
      <button class="action" data-act="copy">${icon('link', 20)} <span>Share</span></button>
    </div>
    <div class="comments ${detail ? '' : 'hidden'}" ${detail ? 'data-autoload="1"' : ''}></div>
  </article>`;
}

function commentHtml(c, ownerId) {
  const me = state.user;
  const canDelete = me && (me.id === c.author.id || me.id === ownerId);
  return `
  <div class="comment" data-comment="${c.id}">
    <a href="#/u/${esc(c.author.username)}">${avatar(c.author, 'sm')}</a>
    <div style="min-width:0">
      <div class="bubble"><b><a href="#/u/${esc(c.author.username)}">${esc(c.author.display_name)}</a></b><p>${formatText(c.content)}</p></div>
      <div class="comment-meta"><span>${timeAgo(c.created_at)}</span>${canDelete ? '<button data-act="delete-comment">Delete</button>' : ''}</div>
    </div>
  </div>`;
}

async function loadComments(card) {
  const box = card.querySelector('.comments');
  if (box.dataset.loaded) return;
  box.innerHTML = '<div class="spinner">Loading comments...</div>';
  const { comments } = await api(`/posts/${card.dataset.post}/comments`);
  const owner = +card.dataset.owner;
  box.innerHTML = `
    <div class="comment-list">${comments.map((c) => commentHtml(c, owner)).join('')}</div>
    ${state.user
      ? `<form class="comment-form">${avatar(state.user, 'sm')}<input type="text" placeholder="Write a comment..." maxlength="300" aria-label="Write a comment" /><button class="btn sm">Send</button></form>`
      : '<p class="muted" style="margin:10px 0 0"><a href="#/login"><b>Log in</b></a> to join the conversation.</p>'}`;
  box.dataset.loaded = '1';
}

export function hydrateDetail(container) {
  const card = container.querySelector('.post[data-post]');
  if (card && card.querySelector('[data-autoload]')) loadComments(card).catch((e) => toast(e.message, 'error'));
}

async function doLike(card, forceOn = false) {
  if (!state.user) return (location.hash = '#/login');
  const btn = card.querySelector('.action[data-act="like"]');
  const isLiked = btn.classList.contains('liked');
  if (forceOn && isLiked) return;
  const r = await api(`/posts/${card.dataset.post}/like`, { method: 'POST' });
  btn.classList.toggle('liked', r.liked);
  btn.setAttribute('aria-pressed', r.liked);
  btn.innerHTML = `${icon(r.liked ? 'heartFill' : 'heart', 20)} <span>Like</span>`;
  card.querySelector('.likes-label').textContent = likeLabel(r.likes_count);
}

function startEdit(card) {
  const body = card.querySelector('.post-body') || (() => {
    const d = document.createElement('div'); d.className = 'post-body';
    card.querySelector('.post-head').after(d); return d;
  })();
  const old = body.querySelector('.post-text')?.textContent ?? '';
  body.dataset.old = body.innerHTML;
  body.innerHTML = `<form class="edit-form"><textarea maxlength="500" rows="3" aria-label="Edit post">${esc(old)}</textarea>
    <div class="row"><button type="button" class="btn outline sm" data-act="cancel-edit">Cancel</button><button class="btn sm">Save</button></div></form>`;
  const ta = body.querySelector('textarea');
  ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
}

// Delegated handlers for a container full of post cards
export function bindPostEvents(container, { onDeleted } = {}) {
  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.post');
    if (!card) return;
    const act = btn.dataset.act;
    const id = card.dataset.post;

    try {
      if (act === 'menu') {
        const dd = btn.nextElementSibling;
        document.querySelectorAll('.menu-wrap .dropdown').forEach((d) => d !== dd && d.classList.add('hidden'));
        dd.classList.toggle('hidden');
        return;
      }
      card.querySelectorAll('.menu-wrap .dropdown').forEach((d) => d.classList.add('hidden'));

      if (act === 'media') {
        // single click opens the lightbox; a double click (like) cancels it
        const img = btn.querySelector('img');
        clearTimeout(lightboxTimer);
        lightboxTimer = setTimeout(() => openLightbox(img.src, img.alt), 260);
      } else if (act === 'like') await doLike(card);
      else if (act === 'copy') copyText(`${location.origin}/#/post/${id}`);
      else if (act === 'comments') {
        const box = card.querySelector('.comments');
        const willOpen = box.classList.contains('hidden');
        box.classList.toggle('hidden', !willOpen);
        if (willOpen) { await loadComments(card); box.querySelector('input')?.focus(); }
      } else if (act === 'edit') startEdit(card);
      else if (act === 'cancel-edit') {
        const body = btn.closest('.post-body');
        body.innerHTML = body.dataset.old;
      } else if (act === 'delete-post') {
        if (!(await confirmDialog('Delete post?', 'This will permanently remove the post, its comments and likes.'))) return;
        await api(`/posts/${id}`, { method: 'DELETE' });
        card.remove();
        toast('Post deleted');
        onDeleted?.(id);
      } else if (act === 'delete-comment') {
        const cEl = btn.closest('.comment');
        const r = await api(`/comments/${cEl.dataset.comment}`, { method: 'DELETE' });
        cEl.remove();
        card.querySelector('.comments-label').textContent = commentLabel(r.comments_count);
      }
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // double-click image = like (Instagram style)
  container.addEventListener('dblclick', async (e) => {
    const media = e.target.closest('.post-media');
    if (!media) return;
    clearTimeout(lightboxTimer);
    const pop = media.querySelector('.heart-pop');
    pop.classList.remove('go'); void pop.offsetWidth; pop.classList.add('go');
    try { await doLike(media.closest('.post'), true); } catch (err) { toast(err.message, 'error'); }
  });

  container.addEventListener('submit', async (e) => {
    const card = e.target.closest('.post');
    if (!card) return;
    e.preventDefault();

    if (e.target.classList.contains('comment-form')) {
      const input = e.target.querySelector('input');
      const content = input.value.trim();
      if (!content) return;
      const btn = e.target.querySelector('button');
      btn.disabled = true;
      try {
        const r = await api(`/posts/${card.dataset.post}/comments`, { method: 'POST', body: { content } });
        card.querySelector('.comment-list').insertAdjacentHTML('beforeend', commentHtml(r.comment, +card.dataset.owner));
        card.querySelector('.comments-label').textContent = commentLabel(r.comments_count);
        input.value = '';
      } catch (err) { toast(err.message, 'error'); } finally { btn.disabled = false; }
    }

    if (e.target.classList.contains('edit-form')) {
      const content = e.target.querySelector('textarea').value.trim();
      try {
        const { post } = await api(`/posts/${card.dataset.post}`, { method: 'PUT', body: { content } });
        const fresh = document.createElement('div');
        fresh.innerHTML = postCard(post, { detail: !!card.querySelector('[data-autoload]') });
        const keepComments = card.querySelector('.comments');
        const newCard = fresh.firstElementChild;
        newCard.querySelector('.comments').replaceWith(keepComments);
        card.replaceWith(newCard);
        toast('Post updated');
      } catch (err) { toast(err.message, 'error'); }
    }
  });
}

// close any open "..." menu when clicking elsewhere
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu-wrap')) document.querySelectorAll('.post .menu-wrap .dropdown').forEach((d) => d.classList.add('hidden'));
});
