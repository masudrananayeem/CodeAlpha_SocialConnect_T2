const db = require('../config/db');
const HttpError = require('../utils/httpError');
const { notify } = require('../utils/notify');

const COMMENT_SELECT = `
  SELECT c.id, c.content, c.created_at, c.post_id,
         u.id AS author_id, u.username, u.display_name, u.avatar
  FROM comments c JOIN users u ON u.id = c.user_id`;

const shape = (r) => ({
  id: r.id,
  post_id: r.post_id,
  content: r.content,
  created_at: r.created_at,
  author: { id: r.author_id, username: r.username, display_name: r.display_name, avatar: r.avatar },
});

exports.list = (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) throw new HttpError(404, 'Post not found');
  const rows = db.prepare(`${COMMENT_SELECT} WHERE c.post_id = ? ORDER BY c.id ASC`).all(post.id);
  res.json({ comments: rows.map(shape) });
};

exports.create = (req, res) => {
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) throw new HttpError(404, 'Post not found');
  const content = String(req.body.content || '').trim();
  if (!content) throw new HttpError(400, 'Comment cannot be empty');
  if (content.length > 300) throw new HttpError(400, 'Comment is too long (max 300 characters)');

  const { lastInsertRowid } = db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)').run(post.id, req.user.id, content);
  notify({ userId: post.user_id, actorId: req.user.id, type: 'comment', postId: post.id });
  const row = db.prepare(`${COMMENT_SELECT} WHERE c.id = ?`).get(lastInsertRowid);
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM comments WHERE post_id = ?').get(post.id);
  res.status(201).json({ comment: shape(row), comments_count: c });
};

exports.remove = (req, res) => {
  const comment = db
    .prepare('SELECT c.id, c.user_id, c.post_id, p.user_id AS post_owner FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?')
    .get(req.params.id);
  if (!comment) throw new HttpError(404, 'Comment not found');
  // comment author or the post owner may delete
  if (comment.user_id !== req.user.id && comment.post_owner !== req.user.id) throw new HttpError(403, 'Not allowed');
  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM comments WHERE post_id = ?').get(comment.post_id);
  res.json({ ok: true, comments_count: c });
};
