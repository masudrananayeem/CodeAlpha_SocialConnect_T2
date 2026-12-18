const router = require('express').Router();
const auth = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const limiters = require('../middleware/rateLimiters');

router.post('/register', limiters.auth, auth.register);
router.post('/login', limiters.auth, auth.login);
router.get('/me', requireAuth, auth.me);
router.put('/password', requireAuth, limiters.auth, auth.changePassword);
router.delete('/account', requireAuth, limiters.auth, auth.deleteAccount);

module.exports = router;
