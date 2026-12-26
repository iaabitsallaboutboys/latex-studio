'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

/**
 * Ensure the process temp directory exists (Android OS can evict cacheDir/tmp at runtime).
 */
function ensureTmpDir() {
  const dir = os.tmpdir();
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {}
  return dir;
}

/**
 * Atomic file write: writes to a temp file in the same directory then renames over target.
 * Prevents 0-byte or half-written files on process kill, power loss, or ENOSPC.
 */
function atomicWriteFileSync(filePath, data, options = 'utf8') {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const suffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}`;
  const tmpPath = path.join(dir, `.ls_tmp_${path.basename(filePath)}.${suffix}`);
  try {
    if (Buffer.isBuffer(data)) {
      fs.writeFileSync(tmpPath, data);
    } else {
      fs.writeFileSync(tmpPath, data, options);
    }
    try {
      fs.renameSync(tmpPath, filePath);
    } catch (renameErr) {
      // Fallback for cross-device / Android SAF edge cases
      if (renameErr && (renameErr.code === 'EXDEV' || renameErr.code === 'EPERM' || renameErr.code === 'EACCES')) {
        if (Buffer.isBuffer(data)) fs.writeFileSync(filePath, data);
        else fs.writeFileSync(filePath, data, options);
        try { fs.unlinkSync(tmpPath); } catch {}
      } else {
        throw renameErr;
      }
    }
  } catch (err) {
    try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
    throw err;
  }
}

/**
 * Safe single path segment (project name, snapshot id, template id, filename).
 * Strictly rejects empty strings, ".", "..", and path separators.
 */
function safeNameStrict(str) {
  const raw = String(str || '').trim();
  if (!raw || raw === '.' || raw === '..') return '';
  const cleaned = path.basename(raw.replace(/\\/g, '/')).replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  if (!cleaned || cleaned === '.' || cleaned === '..' || /^\.+$/.test(cleaned)) return '';
  return cleaned;
}

/**
 * Format human-readable multer / upload errors and ensure JSON response (never Express HTML).
 */
function formatUploadError(err) {
  if (!err) return { status: 400, message: 'Upload failed.' };
  const code = err.code || '';
  if (code === 'LIMIT_FILE_SIZE') {
    return { status: 413, message: 'The uploaded file exceeds the maximum allowed size limit.' };
  }
  if (code === 'LIMIT_FILE_COUNT') {
    return { status: 400, message: 'Too many files in a single upload batch.' };
  }
  if (code === 'LIMIT_FIELD_VALUE' || code === 'LIMIT_FIELD_SIZE') {
    return { status: 413, message: 'Upload metadata payload is too large.' };
  }
  if (code === 'LIMIT_UNEXPECTED_FILE') {
    return { status: 400, message: 'Unexpected upload field. Please try selecting the file again.' };
  }
  if (code === 'ENOSPC') {
    return { status: 507, message: 'Not enough storage space on device to save the uploaded file.' };
  }
  return { status: 400, message: err.message || 'Upload failed.' };
}

/**
 * Wrap any multer middleware so tmpdir is recreated if evicted and errors always return JSON.
 */
function wrapMulter(multerMiddleware) {
  return (req, res, next) => {
    ensureTmpDir();
    multerMiddleware(req, res, (err) => {
      if (!err) return next();
      const { status, message } = formatUploadError(err);
      if (res.headersSent) return;
      return res.status(status).json({ ok: false, error: message, code: err.code || 'UPLOAD_ERROR' });
    });
  };
}

/**
 * Move a temp file safely across filesystems (handles Android/Termux EXDEV).
 */
function moveTempFileSafe(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      fs.copyFileSync(src, dest);
      try { fs.unlinkSync(src); } catch {}
    } else {
      throw err;
    }
  }
}

module.exports = {
  ensureTmpDir,
  atomicWriteFileSync,
  safeNameStrict,
  formatUploadError,
  wrapMulter,
  moveTempFileSafe
};
