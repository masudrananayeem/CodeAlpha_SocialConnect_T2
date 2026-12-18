const fs = require('fs');
const path = require('path');

const uploadsDir = path.join(__dirname, '../../uploads');

// Remove an uploaded file given its public path (e.g. /uploads/abc.png)
function removeUpload(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const file = path.join(uploadsDir, path.basename(publicPath));
  fs.unlink(file, () => {});
}

module.exports = { uploadsDir, removeUpload };
