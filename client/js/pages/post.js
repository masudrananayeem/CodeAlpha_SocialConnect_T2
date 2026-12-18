import { api } from '../api.js';
import { currentToken } from '../nav.js';
import { postCard, bindPostEvents, hydrateDetail } from '../components/post.js';
import { esc, skeletonPosts, $ } from '../utils.js';

export async function postPage(id) {
  const token = currentToken();
  const main = $('#main');
  main.innerHTML = skeletonPosts(1);
  try {
    const { post } = await api(`/posts/${id}`);
    if (token !== currentToken()) return;
    // bind on a fresh wrapper: #main itself lives forever and must not collect listeners
    main.innerHTML = `<div id="detail" class="col-detail" style="display:flex;flex-direction:column;gap:14px"><a class="muted" href="#/" id="back" style="font-weight:600">&larr; Back</a>${postCard(post, { detail: true })}</div>`;
    const detail = $('#detail');
    document.title = `${post.author.display_name}: ${post.content.slice(0, 40)} - Circle`;
    $('#back').addEventListener('click', (e) => { e.preventDefault(); history.length > 1 ? history.back() : (location.hash = '#/'); });
    bindPostEvents(detail, { onDeleted: () => (location.hash = '#/') });
    hydrateDetail(detail);
  } catch (err) {
    if (token !== currentToken()) return;
    main.innerHTML = `<div class="card empty"><b>${err.status === 404 ? 'Post not found' : 'Something went wrong'}</b>${esc(err.message)}<br /><br /><a class="btn sm" href="#/">Go home</a></div>`;
  }
}
