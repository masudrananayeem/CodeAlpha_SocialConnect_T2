const db = require('../config/db');

exports.list = (req, res) => {
  const rows = db
    .prepare(
      `SELECT n.id, n.type, n.post_id, n.is_read, n.created_at,
              u.username, u.display_name, u.avatar,
              p.content AS post_content, p.image AS post_image
       FROM notifications n
       JOIN users u ON u.id = n.actor_id
       LEFT JOIN posts p ON p.id = n.post_id
       WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 50`
    )
    .all(req.user.id);
  res.json({
    notifications: rows.map((r) => ({
      id: r.id,
      type: r.type,
      post_id: r.post_id,
      is_read: !!r.is_read,
      created_at: r.created_at,
      post_preview: r.post_content ? r.post_content.slice(0, 80) : r.post_image ? 'a photo' : null,
      actor: { username: r.username, display_name: r.display_name, avatar: r.avatar },
    })),
  });
};

exports.unreadCount = (req, res) => {
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id);
  res.json({ count: c });
};

exports.markAllRead = (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  res.json({ ok: true });
};
