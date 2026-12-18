const router = require('express').Router();
const n = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', n.list);
router.get('/unread-count', n.unreadCount);
router.post('/read', n.markAllRead);

module.exports = router;
