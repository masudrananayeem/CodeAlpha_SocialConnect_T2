// Demo data:  npm run seed   (all demo users have password "password123")
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const users = [
  ['nayeem', 'nayeem@example.com', 'Masud Rana Nayeem', 'CSE student | Full-stack developer | Building cool things'],
  ['sadia', 'sadia@example.com', 'Sadia Rahman', 'Designer & coffee lover'],
  ['rafi', 'rafi@example.com', 'Rafi Ahmed', 'ML enthusiast. Long-distance runner.'],
  ['tania', 'tania@example.com', 'Tania Islam', 'Reading, writing, wandering.'],
];

const hash = bcrypt.hashSync('password123', 10);
const insertUser = db.prepare('INSERT OR IGNORE INTO users (username, email, password_hash, display_name, bio) VALUES (?,?,?,?,?)');
users.forEach(([u, e, n, b]) => insertUser.run(u, e, hash, n, b));

const id = (u) => db.prepare('SELECT id FROM users WHERE username = ?').get(u).id;
const posts = [
  ['nayeem', 'Just finished my CodeAlpha full stack internship project! Express + SQLite + vanilla JS. #codealpha #webdev'],
  ['sadia', 'Good design is as little design as possible.'],
  ['rafi', 'Morning run done. 10km before breakfast.'],
  ['tania', 'Currently reading three books at once. Send help.'],
  ['sadia', 'Dark mode or light mode? Defending both sides today. #design #webdev'],
];
const hasPosts = db.prepare('SELECT COUNT(*) c FROM posts').get().c > 0;
if (!hasPosts) {
  const ip = db.prepare('INSERT INTO posts (user_id, content) VALUES (?, ?)');
  const it = db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag) VALUES (?, ?)');
  posts.forEach(([u, c]) => {
    const { lastInsertRowid } = ip.run(id(u), c);
    (c.match(/#([a-zA-Z0-9_]+)/g) || []).forEach((t) => it.run(lastInsertRowid, t.slice(1).toLowerCase()));
  });
  const follow = db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)');
  [['nayeem', 'sadia'], ['nayeem', 'rafi'], ['sadia', 'nayeem'], ['rafi', 'tania']].forEach(([a, b]) => follow.run(id(a), id(b)));
  db.prepare('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, 2)').run(id('nayeem'));
  db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (2, ?, ?)').run(id('rafi'), 'Totally agree!');
}
console.log('Seeded demo data. Login: nayeem / password123');
