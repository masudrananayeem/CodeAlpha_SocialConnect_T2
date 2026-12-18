const db = require('../config/db');
const HttpError = require('../utils/httpError');
const { removeUpload } = require('../utils/files');
const { notify, unnotify } = require('../utils/notify');

const POST_SELECT = `
  SELECT p.id, p.content, p.image, p.created_at, p.edited_at,
         u.id AS author_id, u.username, u.display_name, u.avatar,
         (SELECT COUNT(*) FROM likes    WHERE post_id = p.id) AS likes_count,
         (SELECT COUNT(*) FROM comments WHERE post_id = p.id) AS comments_count,
         EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = @me) AS liked_by_me
  FROM posts p JOIN users u ON u.id = p.user_id`;

const shape = (r) => ({
  id: r.id,
  content: r.content,
  image: r.image,
  created_at: r.created_at,
  edited_at: r.edited_at,
  likes_count: r.likes_count,
  comments_count: r.comments_count,
  liked_by_me: !!r.liked_by_me,
  author: { id: r.author_id, username: r.username, display_name: r.display_name, avatar: r.avatar },
});

const LIMIT = 10;

// hashtags are stored in their own table so #tag pages stay fast and exact
function extractTags(content) {
  return [...new Set((content.match(/(?:^|[\s(])#([a-zA-Z0-9_]{1,50})/g) || []).map((m) => m.trim().replace(/^\(?#/, '').toLowerCase()))];
}
function syncTags(postId, content) {
  db.prepare('DELETE FROM post_tags WHERE post_id = ?').run(postId);
  const ins = db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag) VALUES (?, ?)');
  extractTags(content).forEach((t) => ins.run(postId, t));
}

function page(req, where) {
  const before = parseInt(req.query.before, 10) || null;
  const rows = db
    .prepare(`${POST_SELECT} WHERE ${where} AND (@before IS NULL OR p.id < @before) ORDER BY p.id DESC LIMIT @limit`)
    .all({ me: req.user?.id || 0, before, limit: LIMIT + 1, ...req.queryParams });
  const hasMore = rows.length > LIMIT;
  const posts = rows.slice(0, LIMIT).map(shape);
  return { posts, next_before: hasMore ? posts[posts.length - 1].id : null };
}

exports.feed = (req, res) => {
  req.queryParams = {};
  res.json(page(req, `(p.user_id = @me OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = @me))`));
};

exports.explore = (req, res) => {
  req.queryParams = {};
  res.json(page(req, '1 = 1'));
};

exports.byUser = (req, res) => {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!user) throw new HttpError(404, 'User not found');
  req.queryParams = { uid: user.id };
  res.json(page(req, 'p.user_id = @uid'));
};

exports.byTag = (req, res) => {
  const tag = String(req.params.tag).toLowerCase().replace(/^#/, '');
  req.queryParams = { tag };
  res.json(page(req, 'p.id IN (SELECT post_id FROM post_tags WHERE tag = @tag)'));
};

exports.trendingTags = (_req, res) => {
  const tags = db
    .prepare(`SELECT tag, COUNT(*) AS posts_count FROM post_tags GROUP BY tag ORDER BY posts_count DESC, MAX(post_id) DESC LIMIT 6`)
    .all();
  res.json({ tags });
};

exports.update = (req, res) => {
  const post = db.prepare('SELECT user_id, image, content FROM posts WHERE id = ?').get(req.params.id);
  if (!post) throw new HttpError(404, 'Post not found');
  if (post.user_id !== req.user.id) throw new HttpError(403, 'You can only edit your own posts');

  const content = String(req.body.content ?? '').trim();
  if (!content && !post.image) throw new HttpError(400, 'Post cannot be empty');
  if (content.length > 500) throw new HttpError(400, 'Post is too long (max 500 characters)');

  if (content !== post.content) {
    db.transaction(() => {
      db.prepare("UPDATE posts SET content = ?, edited_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(content, req.params.id);
      syncTags(req.params.id, content);
    })();
  }
  const row = db.prepare(`${POST_SELECT} WHERE p.id = @id`).get({ id: req.params.id, me: req.user.id });
  res.json({ post: shape(row) });
};

exports.getOne = (req, res) => {
  const row = db.prepare(`${POST_SELECT} WHERE p.id = @id`).get({ id: req.params.id, me: req.user?.id || 0 });
  if (!row) throw new HttpError(404, 'Post not found');
  res.json({ post: shape(row) });
};

exports.create = (req, res) => {
  const content = String(req.body.content || '').trim();
  const image = req.file ? '/uploads/' + req.file.filename : null;
  if (!content && !image) throw new HttpError(400, 'Write something or add an image');
  if (content.length > 500) throw new HttpError(400, 'Post is too long (max 500 characters)');

  const create = db.transaction(() => {
    const { lastInsertRowid } = db.prepare('INSERT INTO posts (user_id, content, image) VALUES (?, ?, ?)').run(req.user.id, content, image);
    syncTags(lastInsertRowid, content);
    return lastInsertRowid;
  });
  const lastInsertRowid = create();
  const row = db.prepare(`${POST_SELECT} WHERE p.id = @id`).get({ id: lastInsertRowid, me: req.user.id });
  res.status(201).json({ post: shape(row) });
};

exports.remove = (req, res) => {
  const post = db.prepare('SELECT user_id, image FROM posts WHERE id = ?').get(req.params.id);
  if (!post) throw new HttpError(404, 'Post not found');
  if (post.user_id !== req.user.id) throw new HttpError(403, 'You can only delete your own posts');
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  removeUpload(post.image);
  res.json({ ok: true });
};

exports.toggleLike = (req, res) => {
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) throw new HttpError(404, 'Post not found');
  const liked = db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?').get(req.user.id, post.id);
  if (liked) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(req.user.id, post.id);
    unnotify({ userId: post.user_id, actorId: req.user.id, type: 'like', postId: post.id });
  } else {
    db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(req.user.id, post.id);
    notify({ userId: post.user_id, actorId: req.user.id, type: 'like', postId: post.id });
  }
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM likes WHERE post_id = ?').get(post.id);
  res.json({ liked: !liked, likes_count: c });
};
