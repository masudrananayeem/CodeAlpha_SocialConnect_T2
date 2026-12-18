const db = require('../config/db');

// Never notify someone about their own actions. Likes/follows are de-duplicated by a unique index.
function notify({ userId, actorId, type, postId = null }) {
  if (userId === actorId) return;
  db.prepare('INSERT OR IGNORE INTO notifications (user_id, actor_id, type, post_id) VALUES (?, ?, ?, ?)').run(userId, actorId, type, postId);
}

function unnotify({ userId, actorId, type, postId = null }) {
  db.prepare('DELETE FROM notifications WHERE user_id = ? AND actor_id = ? AND type = ? AND COALESCE(post_id, 0) = ?').run(userId, actorId, type, postId || 0);
}

module.exports = { notify, unnotify };
