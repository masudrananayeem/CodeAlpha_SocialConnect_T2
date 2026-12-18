const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const config = require('../config/env');
const { uploadsDir, removeUpload } = require('../utils/files');
const HttpError = require('../utils/httpError');

fs.mkdirSync(uploadsDir, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!EXT[file.mimetype]) return cb(new HttpError(400, 'Only JPG, PNG, WEBP or GIF images are allowed'));
    cb(null, true);
  },
});

// The browser-supplied mimetype can be faked, so also check the real file signature ("magic bytes")
function looksLikeImage(file) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(file.path, 'r');
  try { fs.readSync(fd, buf, 0, 12, 0); } finally { fs.closeSync(fd); }
  const hex = buf.toString('hex');
  return (
    hex.startsWith('ffd8ff') ||                         // JPEG
    hex.startsWith('89504e470d0a1a0a') ||               // PNG
    buf.toString('ascii', 0, 4) === 'GIF8' ||           // GIF
    (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') // WEBP
  );
}

function verifyImage(req, _res, next) {
  if (req.file && !looksLikeImage(req.file)) {
    removeUpload('/uploads/' + req.file.filename);
    req.file = undefined;
    return next(new HttpError(400, 'The uploaded file is not a valid image'));
  }
  next();
}

// usage in routes: router.post('/', ...uploadImage('image'), handler)
const uploadImage = (field) => [upload.single(field), verifyImage];

module.exports = { uploadImage };
