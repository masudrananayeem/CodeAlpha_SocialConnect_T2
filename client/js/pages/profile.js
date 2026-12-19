import { api } from '../api.js';
import { state } from '../state.js';
import { currentToken } from '../nav.js';
import { icon } from '../icons.js';
import { renderNavbar } from '../navbar.js';
import { userRow, followButton } from '../components/user.js';
import { postList } from '../components/lists.js';
import { $, esc, avatar, openModal, skeletonPosts, toast, userGradient } from '../utils.js';

export async function profilePage(username) {
  const token = currentToken();
  const main = $('#main');
  main.innerHTML = skeletonPosts(1);

  let user;
  try {
    ({ user } = await api(`/users/${encodeURIComponent(username)}`));
  } catch (err) {
    if (token !== currentToken()) return;
    main.innerHTML = `<div class="card empty"><b>${err.status === 404 ? "This account doesn't exist" : 'Something went wrong'}</b>${esc(err.message)}<br /><br /><a class="btn sm" href="#/explore">Go to Explore</a></div>`;
    return;
  }
  if (token !== currentToken()) return;

  document.title = `${user.display_name} (@${user.username}) - Circle`;
  const isMe = state.user && state.user.id === user.id;
  const joined = new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  main.innerHTML = `
    <div class="card profile-card">
      <div class="cover" style="background:${userGradient(user.username)}"></div>
      <div class="profile-info">
        <div class="profile-top">
          ${avatar(user, 'xl')}
          <div class="actions">
            ${isMe ? '<button class="btn outline" id="edit-profile">Edit profile</button>' : state.user ? followButton(user, true) : '<a class="btn" href="#/login">Follow</a>'}
          </div>
        </div>
        <h1>${esc(user.display_name)}</h1>
        <span class="muted">@${esc(user.username)} &middot; Joined ${joined}</span>
        ${user.bio ? `<p class="bio">${esc(user.bio)}</p>` : isMe ? '<p class="bio muted">Add a bio to tell people about yourself.</p>' : ''}
        <div class="stats">
          <div><b>${user.posts_count}</b><span class="muted">posts</span></div>
          <button data-list="followers"><b id="followers-count">${user.followers_count}</b><span class="muted">followers</span></button>
          <button data-list="following"><b>${user.following_count}</b><span class="muted">following</span></button>
        </div>
      </div>
      <div class="tabs" role="tablist">
        <button class="tab active" role="tab" data-mode="list">${icon('list', 18)} Posts</button>
        <button class="tab" role="tab" data-mode="grid">${icon('grid', 18)} Grid</button>
      </div>
    </div>
    <div id="feed"></div>`;

  const empty = isMe ? '<b>Share your first post</b>Your posts will appear here.' : '<b>No posts yet</b>Nothing to see here.';
  const show = (mode) => postList($('#feed'), `/posts/user/${encodeURIComponent(user.username)}`, empty, mode);
  show('list');

  $('.tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (!t) return;
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
    show(t.dataset.mode);
  });

  document.querySelectorAll('[data-list]').forEach((b) =>
    b.addEventListener('click', async () => {
      const kind = b.dataset.list;
      const modal = openModal(kind === 'followers' ? 'Followers' : 'Following', '<div class="spinner">Loading...</div>');
      try {
        const { users } = await api(`/users/${encodeURIComponent(user.username)}/${kind}`);
        modal.el.innerHTML = users.length ? users.map((u) => userRow(u, { closeOnClick: true })).join('') : `<div class="empty">No ${kind} yet.</div>`;
      } catch (err) { modal.el.textContent = err.message; }
    })
  );

  $('#edit-profile')?.addEventListener('click', () => editProfileModal(user));
}

function editProfileModal(user) {
  const modal = openModal('Edit profile', `
    <form id="edit-form" novalidate>
      <div class="row" style="margin-bottom:14px">
        <span id="av-preview">${avatar(user, 'md')}</span>
        <label class="btn soft sm" style="cursor:pointer">Change photo<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp,image/gif" hidden /></label>
        ${user.avatar ? '<label class="muted" style="font-size:13px"><input type="checkbox" name="remove_avatar" value="true" /> Remove photo</label>' : ''}
      </div>
      <div class="field"><label for="ef-name">Name</label><input id="ef-name" type="text" name="display_name" maxlength="40" value="${esc(user.display_name)}" /></div>
      <div class="field"><label for="ef-bio">Bio</label><textarea id="ef-bio" name="bio" rows="3" maxlength="160">${esc(user.bio)}</textarea></div>
      <div class="form-error" id="edit-error" role="alert"></div>
      <div class="row end"><button type="button" class="btn outline" data-close>Cancel</button><button class="btn">Save</button></div>
    </form>`);

  const fileInput = $('input[type=file]', modal.el);
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (f) $('#av-preview', modal.el).innerHTML = `<img class="avatar md" src="${URL.createObjectURL(f)}" alt="" />`;
  });

  $('#edit-form', modal.el).addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!fd.get('avatar')?.size) fd.delete('avatar');
    const btn = $('button:not([type=button])', e.target);
    btn.disabled = true;
    try {
      const { user: updated } = await api('/users/me', { method: 'PUT', form: fd });
      state.user = updated;
      modal.close();
      renderNavbar();
      toast('Profile updated');
      profilePage(updated.username);
    } catch (err) {
      $('#edit-error').textContent = err.message;
      btn.disabled = false;
    }
  });
}
