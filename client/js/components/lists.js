// Paginated post list with infinite scroll (IntersectionObserver) + a "Load more" fallback
import { api } from '../api.js';
import { currentToken } from '../nav.js';
import { esc, skeletonPosts } from '../utils.js';
import { icon } from '../icons.js';
import { postCard, bindPostEvents } from './post.js';

function tile(p) {
  const inner = p.image
    ? `<img src="${esc(p.image)}" alt="" loading="lazy" />`
    : `<div class="txt">${esc(p.content)}</div>`;
  return `<a class="tile" href="#/post/${p.id}" aria-label="Open post">${inner}
    <div class="overlay"><span>${icon('heartFill', 18)} ${p.likes_count}</span><span>${icon('comment', 18)} ${p.comments_count}</span></div></a>`;
}

/**
 * @param {HTMLElement} el          container to fill
 * @param {string} endpoint         e.g. '/posts/feed'
 * @param {string} emptyHtml        shown when there is nothing to display
 * @param {'list'|'grid'} mode      card list or Instagram-style grid
 */
export function postList(el, endpoint, emptyHtml, mode = 'list') {
  const token = currentToken();
  const stale = () => token !== currentToken();
  let next = null, loading = false, done = false, observer;

  el.innerHTML = `<div class="${mode === 'grid' ? 'grid' : 'col-list'}" data-items style="${mode === 'grid' ? '' : 'display:flex;flex-direction:column;gap:14px'}"></div><div data-status></div><div class="sentinel"></div>`;
  const items = el.querySelector('[data-items]');
  const status = el.querySelector('[data-status]');
  const sentinel = el.querySelector('.sentinel');

  const showEmpty = () => { if (!items.children.length) status.innerHTML = `<div class="card empty"><div class="empty-ic">${icon(mode === 'grid' ? 'grid' : 'image', 40)}</div>${emptyHtml}</div>`; };
  if (mode === 'list') bindPostEvents(items, { onDeleted: showEmpty });

  async function load() {
    if (loading || done) return;
    loading = true;
    status.innerHTML = mode === 'grid' ? '<div class="spinner">Loading...</div>' : skeletonPosts(items.children.length ? 1 : 2);
    try {
      const url = endpoint + (next ? `${endpoint.includes('?') ? '&' : '?'}before=${next}` : '');
      const data = await api(url);
      if (stale()) return;
      items.insertAdjacentHTML('beforeend', data.posts.map((p) => (mode === 'grid' ? tile(p) : postCard(p))).join(''));
      next = data.next_before;
      done = !next;
      status.innerHTML = '';
      showEmpty();
      if (done) observer?.disconnect();
      else if (!observer) status.innerHTML = '<button class="btn outline more-btn" data-more>Load more</button>';
    } catch (err) {
      if (stale()) return;
      status.innerHTML = `<div class="card empty"><b>Couldn't load posts</b>${esc(err.message)}<br /><br /><button class="btn sm" data-retry>Try again</button></div>`;
    } finally {
      loading = false;
    }
  }

  status.addEventListener('click', (e) => {
    if (e.target.closest('[data-more],[data-retry]')) load();
  });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => entries[0].isIntersecting && load(), { rootMargin: '600px' });
    observer.observe(sentinel);
  }
  load();
  return { prepend: (post) => { status.innerHTML = ''; items.insertAdjacentHTML('afterbegin', postCard(post)); } };
}
