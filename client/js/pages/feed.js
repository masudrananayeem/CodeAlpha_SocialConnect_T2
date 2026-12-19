// Home, Explore, hashtag pages and the mobile "new post" page
import { state } from '../state.js';
import { composerHtml, bindComposer } from '../components/composer.js';
import { postList } from '../components/lists.js';
import { peopleRow } from '../components/widgets.js';
import { currentToken } from '../nav.js';
import { esc, $ } from '../utils.js';

export function homePage() {
  $('#main').innerHTML = `<div id="people"></div>${composerHtml()}<div id="feed"></div>`;
  const token = currentToken();
  peopleRow(() => token !== currentToken()).then((html) => { if (token === currentToken() && html) $('#people').outerHTML = html; });
  const list = postList($('#feed'), '/posts/feed', '<b>Your feed is empty</b>Follow some people or browse <a href="#/explore" style="color:var(--brand);font-weight:700">Explore</a> to find posts.');
  bindComposer((post) => list.prepend(post));
}

export function explorePage() {
  $('#main').innerHTML = `${state.user ? composerHtml() : ''}
    <div class="card"><h1 class="page-title">Explore</h1><span class="muted">The latest posts from everyone</span></div><div id="feed"></div>`;
  const list = postList($('#feed'), '/posts/explore', '<b>No posts yet</b>Be the first to share something!');
  if (state.user) bindComposer((post) => list.prepend(post));
}

export function tagPage(tag) {
  $('#main').innerHTML = `<div class="card"><h1 class="page-title" style="color:var(--brand)">#${esc(tag)}</h1><span class="muted">Posts with this hashtag</span></div><div id="feed"></div>`;
  postList($('#feed'), `/posts/tag/${encodeURIComponent(tag)}`, `<b>Nothing here yet</b>No posts use #${esc(tag)} yet.`);
}

export function newPostPage() {
  $('#main').innerHTML = `<h1 class="page-title">New post</h1>${composerHtml()}`;
  const ta = bindComposer(() => { location.hash = '#/'; });
  ta.focus();
}
