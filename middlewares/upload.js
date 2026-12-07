const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function upload(folder) {
  const dir = path.join(__dirname, '..', 'public', 'uploads', folder);
  fs.mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      cb(null, name + path.extname(file.originalname).toLowerCase());
    },
  });

  return multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
      ALLOWED.includes(file.mimetype)
        ? cb(null, true)
        : cb(new AppError(400, 'Only image files are allowed (jpg, png, webp, gif)')),
  });
}

function filePath(folder, file) {
  return file ? `/uploads/${folder}/${file.filename}` : null;
}

function deleteFile(relativePath) {
  if (!relativePath) return;
  fs.unlink(path.join(__dirname, '..', 'public', relativePath), () => {});
}

module.exports = { upload, filePath, deleteFile };