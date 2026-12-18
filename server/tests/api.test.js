// Run with:  npm test   (uses an in-memory database, nothing on disk is touched except temporary uploads)
process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test_secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

let server, base;
before(() => new Promise((resolve) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; resolve(); }); }));
after(() => new Promise((resolve) => server.close(resolve)));

async function call(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = typeof body === 'string' ? body : JSON.stringify(body); }
  const res = await fetch(base + '/api' + path, { method, headers, body: payload });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

const register = (username) => call('POST', '/auth/register', { body: { username, email: `${username}@test.com`, password: 'secret12' } });

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const imageForm = (content, bytes = PNG, type = 'image/png') => {
  const f = new FormData();
  if (content) f.append('content', content);
  f.append('image', new Blob([bytes], { type }), 'x.png');
  return f;
};

let alice, bob; // { token, user }

test('health check', async () => {
  const r = await call('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'ok');
});

test('register validates input and rejects duplicates', async () => {
  assert.equal((await call('POST', '/auth/register', { body: { username: 'a', email: 'bad', password: '1' } })).status, 400);
  assert.equal((await call('POST', '/auth/register', {})).status, 400); // no body at all
  alice = (await register('alice')).data;
  bob = (await register('bob')).data;
  assert.ok(alice.token && alice.user.username === 'alice');
  assert.equal((await register('alice')).status, 409);
});

test('login works with username or email, fails with a wrong password', async () => {
  assert.equal((await call('POST', '/auth/login', { body: { identifier: 'alice', password: 'secret12' } })).status, 200);
  assert.equal((await call('POST', '/auth/login', { body: { identifier: 'alice@test.com', password: 'secret12' } })).status, 200);
  assert.equal((await call('POST', '/auth/login', { body: { identifier: 'alice', password: 'nope' } })).status, 401);
});

test('invalid JSON and bad tokens are handled cleanly', async () => {
  assert.equal((await call('POST', '/auth/login', { body: '{bad json' })).status, 400);
  assert.equal((await call('GET', '/auth/me', { token: 'garbage' })).status, 401);
  assert.equal((await call('GET', '/nope')).status, 404);
});

let postId;
test('create, read, edit and validate posts (with hashtags)', async () => {
  assert.equal((await call('POST', '/posts', { token: alice.token, body: { content: '   ' } })).status, 400);
  assert.equal((await call('POST', '/posts', { token: alice.token, body: { content: 'x'.repeat(501) } })).status, 400);
  assert.equal((await call('POST', '/posts', { body: { content: 'hi' } })).status, 401);

  const r = await call('POST', '/posts', { token: alice.token, body: { content: 'Hello world #Testing #node' } });
  assert.equal(r.status, 201);
  postId = r.data.post.id;

  const tag = await call('GET', '/posts/tag/testing');
  assert.equal(tag.data.posts.length, 1);

  const edit = await call('PUT', `/posts/${postId}`, { token: alice.token, body: { content: 'Edited #other' } });
  assert.equal(edit.status, 200);
  assert.ok(edit.data.post.edited_at);
  assert.equal((await call('GET', '/posts/tag/testing')).data.posts.length, 0);
  assert.equal((await call('GET', '/posts/tag/other')).data.posts.length, 1);
  assert.equal((await call('PUT', `/posts/${postId}`, { token: bob.token, body: { content: 'hijack' } })).status, 403);

  const trending = await call('GET', '/posts/trending-tags');
  assert.ok(trending.data.tags.some((t) => t.tag === 'other'));
});

test('image upload accepts real images and rejects fake ones', async () => {
  const ok = await call('POST', '/posts', { token: alice.token, form: imageForm('with pic') });
  assert.equal(ok.status, 201);
  assert.match(ok.data.post.image, /^\/uploads\/[a-f0-9]+\.png$/);
  const del = await call('DELETE', `/posts/${ok.data.post.id}`, { token: alice.token });
  assert.equal(del.status, 200);

  const fake = await call('POST', '/posts', { token: alice.token, form: imageForm('fake', Buffer.from('<?php echo 1; ?>')) });
  assert.equal(fake.status, 400);
  const wrongType = await call('POST', '/posts', { token: alice.token, form: imageForm('x', PNG, 'text/html') });
  assert.equal(wrongType.status, 400);
});

test('likes toggle and generate a single notification', async () => {
  let r = await call('POST', `/posts/${postId}/like`, { token: bob.token });
  assert.deepEqual([r.data.liked, r.data.likes_count], [true, 1]);
  let n = await call('GET', '/notifications', { token: alice.token });
  assert.equal(n.data.notifications.filter((x) => x.type === 'like').length, 1);
  assert.equal((await call('GET', '/notifications/unread-count', { token: alice.token })).data.count, 1);

  r = await call('POST', `/posts/${postId}/like`, { token: bob.token });
  assert.deepEqual([r.data.liked, r.data.likes_count], [false, 0]);
  n = await call('GET', '/notifications', { token: alice.token });
  assert.equal(n.data.notifications.length, 0); // unliking removes the notification

  await call('POST', `/posts/${postId}/like`, { token: alice.token }); // own like: no self notification
  assert.equal((await call('GET', '/notifications', { token: alice.token })).data.notifications.length, 0);
});

test('comments: add, list, permissions, delete', async () => {
  assert.equal((await call('POST', `/posts/${postId}/comments`, { token: bob.token, body: { content: '' } })).status, 400);
  const c = await call('POST', `/posts/${postId}/comments`, { token: bob.token, body: { content: 'nice post' } });
  assert.equal(c.status, 201);
  assert.equal(c.data.comments_count, 1);
  assert.equal((await call('GET', `/posts/${postId}/comments`)).data.comments.length, 1);

  const carol = (await register('carol')).data;
  assert.equal((await call('DELETE', `/comments/${c.data.comment.id}`, { token: carol.token })).status, 403);
  assert.equal((await call('DELETE', `/comments/${c.data.comment.id}`, { token: alice.token })).status, 200); // post owner may delete
  assert.equal((await call('POST', '/posts/9999/comments', { token: bob.token, body: { content: 'x' } })).status, 404);
});

test('follow system, feed and notifications', async () => {
  assert.equal((await call('POST', '/users/alice/follow', { token: alice.token })).status, 400); // cannot follow self
  assert.equal((await call('GET', '/posts/feed', { token: bob.token })).data.posts.length, 0);

  const f = await call('POST', '/users/alice/follow', { token: bob.token });
  assert.deepEqual([f.data.following, f.data.followers_count], [true, 1]);
  assert.equal((await call('GET', '/posts/feed', { token: bob.token })).data.posts.length, 1);
  assert.ok((await call('GET', '/notifications', { token: alice.token })).data.notifications.some((x) => x.type === 'follow'));

  const profile = await call('GET', '/users/alice', { token: bob.token });
  assert.equal(profile.data.user.is_following, true);
  assert.equal((await call('GET', '/users/alice/followers')).data.users[0].username, 'bob');

  await call('POST', '/notifications/read', { token: alice.token });
  assert.equal((await call('GET', '/notifications/unread-count', { token: alice.token })).data.count, 0);

  const u = await call('POST', '/users/alice/follow', { token: bob.token });
  assert.equal(u.data.following, false);
});

test('feed pagination uses a cursor', async () => {
  for (let i = 0; i < 12; i++) await call('POST', '/posts', { token: bob.token, body: { content: `bulk ${i}` } });
  const p1 = await call('GET', '/posts/explore');
  assert.equal(p1.data.posts.length, 10);
  assert.ok(p1.data.next_before);
  const p2 = await call('GET', `/posts/explore?before=${p1.data.next_before}`);
  assert.ok(p2.data.posts.length > 0);
  assert.ok(p2.data.posts.every((p) => p.id < p1.data.next_before));
});

test('profile update, search and suggestions', async () => {
  const f = new FormData();
  f.append('display_name', 'Alice A');
  f.append('bio', 'hello bio');
  const r = await call('PUT', '/users/me', { token: alice.token, form: f });
  assert.equal(r.data.user.display_name, 'Alice A');
  const long = new FormData(); long.append('bio', 'x'.repeat(161));
  assert.equal((await call('PUT', '/users/me', { token: alice.token, form: long })).status, 400);

  assert.equal((await call('GET', '/users/search?q=ali')).data.users[0].username, 'alice');
  assert.equal((await call('GET', '/users/search?q=%25')).data.users.length, 0);
  assert.equal((await call('GET', '/users/suggestions', { token: alice.token })).data.users.every((u) => u.username !== 'alice'), true);
  assert.equal((await call('GET', '/users/ghost')).status, 404);
});

test('change password and delete account', async () => {
  assert.equal((await call('PUT', '/auth/password', { token: bob.token, body: { current_password: 'wrong', new_password: 'newpass1' } })).status, 401);
  assert.equal((await call('PUT', '/auth/password', { token: bob.token, body: { current_password: 'secret12', new_password: '123' } })).status, 400);
  assert.equal((await call('PUT', '/auth/password', { token: bob.token, body: { current_password: 'secret12', new_password: 'newpass1' } })).status, 200);
  assert.equal((await call('POST', '/auth/login', { body: { identifier: 'bob', password: 'newpass1' } })).status, 200);

  assert.equal((await call('DELETE', '/auth/account', { token: bob.token, body: { password: 'bad' } })).status, 401);
  assert.equal((await call('DELETE', '/auth/account', { token: bob.token, body: { password: 'newpass1' } })).status, 200);
  assert.equal((await call('GET', '/users/bob')).status, 404);
  assert.equal((await call('GET', '/auth/me', { token: bob.token })).status, 401); // token of a deleted user is useless
});
