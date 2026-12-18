const router = require('express').Router();
const posts = require('../controllers/postController');
const comments = require('../controllers/commentController');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const limiters = require('../middleware/rateLimiters');

router.get('/feed', requireAuth, posts.feed);
router.get('/explore', optionalAuth, posts.explore);
router.get('/trending-tags', posts.trendingTags);
router.get('/tag/:tag', optionalAuth, posts.byTag);
router.get('/user/:username', optionalAuth, posts.byUser);
router.post('/', requireAuth, limiters.write, ...uploadImage('image'), posts.create);
router.get('/:id', optionalAuth, posts.getOne);
router.put('/:id', requireAuth, limiters.write, posts.update);
router.delete('/:id', requireAuth, posts.remove);
router.post('/:id/like', requireAuth, limiters.write, posts.toggleLike);

router.get('/:id/comments', optionalAuth, comments.list);
router.post('/:id/comments', requireAuth, limiters.write, comments.create);

module.exports = router;
