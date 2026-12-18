import { api } from '../api.js';
import { currentToken } from '../nav.js';
import { userRow } from '../components/user.js';
import { esc, skeletonPosts, $ } from '../utils.js';

export async function searchPage(query) {
  const token = currentToken();
  $('#main').innerHTML = `<div class="card"><h1 class="page-title">Results for "${esc(query)}"</h1><div id="results" style="margin-top:8px">${skeletonPosts(1)}</div></div>`;
  try {
    const { users } = await api(`/users/search?q=${encodeURIComponent(query)}`);
    if (token !== currentToken()) return;
    $('#results').innerHTML = users.length ? users.map((u) => userRow(u)).join('') : '<div class="empty"><b>No people found</b>Try a different name or username.</div>';
  } catch (err) {
    if (token === currentToken()) $('#results').textContent = err.message;
  }
}
