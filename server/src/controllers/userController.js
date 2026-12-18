const db = require('../config/db');
const HttpError = require('../utils/httpError');
const { removeUpload } = require('../utils/files');
const { notify, unnotify } = require('../utils/notify');

const USER_FIELDS = `
  u.id, u.username, u.display_name, u.bio, u.avatar, u.created_at,
  (SELECT COUNT(*) FROM posts   WHERE user_id = u.id)      AS posts_count,
  (SELECT COUNT(*) FROM follows WHERE following_id = u.id) AS followers_count,
  (SELECT COUNT(*) FROM follows WHERE follower_id = u.id)  AS following_count,
  EXISTS(SELECT 1 FROM follows WHERE follower_id = @me AND following_id = u.id) AS is_following`;

const shape = (row) => row && { ...row, is_following: !!row.is_following };

function getUserProfile(username, viewerId) {
  const row = db.prepare(`SELECT ${USER_FIELDS} FROM users u WHERE u.username = @username`).get({ username, me: viewerId || 0 });
  return shape(row);
}

exports.getUserProfile = getUserProfile;

exports.getProfile = (req, res) => {
  const user = getUserProfile(req.params.username, req.user?.id);
  if (!user) throw new HttpError(404, 'User not found');
  res.json({ user });
};

exports.updateMe = (req, res) => {
  const current = db.prepare('SELECT display_name, bio, avatar FROM users WHERE id = ?').get(req.user.id);
  const displayName = req.body.display_name !== undefined ? String(req.body.display_name).trim() : current.display_name;
  const bio = req.body.bio !== undefined ? String(req.body.bio).trim() : current.bio;

  if (!displayName || displayName.length > 40) throw new HttpError(400, 'Name is required (max 40 characters)');
  if (bio.length > 160) throw new HttpError(400, 'Bio is too long (max 160 characters)');

  let avatar = current.avatar;
  if (req.file) avatar = '/uploads/' + req.file.filename;
  else if (req.body.remove_avatar === 'true') avatar = null;

  db.prepare('UPDATE users SET display_name = ?, bio = ?, avatar = ? WHERE id = ?').run(displayName, bio, avatar, req.user.id);
  if (avatar !== current.avatar) removeUpload(current.avatar);

  res.json({ user: getUserProfile(req.user.username, req.user.id) });
};

exports.toggleFollow = (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!target) throw new HttpError(404, 'User not found');
  if (target.id === req.user.id) throw new HttpError(400, "You can't follow yourself");

  const existing = db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(req.user.id, target.id);
  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, target.id);
    unnotify({ userId: target.id, actorId: req.user.id, type: 'follow' });
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, target.id);
    notify({ userId: target.id, actorId: req.user.id, type: 'follow' });
  }

  const { c } = db.prepare('SELECT COUNT(*) AS c FROM follows WHERE following_id = ?').get(target.id);
  res.json({ following: !existing, followers_count: c });
};

function listUsers(whereSql, params, viewerId, limit = 50) {
  return db
    .prepare(`SELECT ${USER_FIELDS} FROM users u WHERE ${whereSql} LIMIT @limit`)
    .all({ ...params, me: viewerId || 0, limit })
    .map(shape);
}

exports.followers = (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!user) throw new HttpError(404, 'User not found');
  res.json({ users: listUsers('u.id IN (SELECT follower_id FROM follows WHERE following_id = @id)', { id: user.id }, req.user?.id) });
};

exports.following = (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!user) throw new HttpError(404, 'User not found');
  res.json({ users: listUsers('u.id IN (SELECT following_id FROM follows WHERE follower_id = @id)', { id: user.id }, req.user?.id) });
};

exports.search = (req, res) => {
  const q = String(req.query.q || '').trim().replace(/[%_]/g, '');
  if (!q) return res.json({ users: [] });
  res.json({
    users: listUsers('(u.username LIKE @q OR u.display_name LIKE @q)', { q: `%${q}%` }, req.user?.id, 20),
  });
};

exports.suggestions = (req, res) => {
  const me = req.user?.id || 0;
  const users = db
    .prepare(
      `SELECT ${USER_FIELDS} FROM users u
       WHERE u.id != @me AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = @me)
       ORDER BY followers_count DESC, u.id DESC LIMIT 5`
    )
    .all({ me })
    .map(shape);
  res.json({ users });
};
