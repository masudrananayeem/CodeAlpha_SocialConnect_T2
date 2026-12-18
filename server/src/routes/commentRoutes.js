const router = require('express').Router();
const comments = require('../controllers/commentController');
const { requireAuth } = require('../middleware/auth');

router.delete('/:id', requireAuth, comments.remove);

module.exports = router;
