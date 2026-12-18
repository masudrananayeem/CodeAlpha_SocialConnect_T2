const router = require('express').Router();
const users = require('../controllers/userController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const limiters = require('../middleware/rateLimiters');

router.get('/search', optionalAuth, users.search);
router.get('/suggestions', optionalAuth, users.suggestions);
router.put('/me', requireAuth, limiters.write, ...uploadImage('avatar'), users.updateMe);
router.get('/:username', optionalAuth, users.getProfile);
router.get('/:username/followers', optionalAuth, users.followers);
router.get('/:username/following', optionalAuth, users.following);
router.post('/:username/follow', requireAuth, limiters.write, users.toggleFollow);

module.exports = router;
