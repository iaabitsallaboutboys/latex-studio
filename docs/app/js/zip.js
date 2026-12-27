/**
 * LoTusX Studio PWA — Zero-Dependency Browser ZIP Import & Export
 * Uses native CompressionStream / DecompressionStream ('deflate-raw') with
 * STORE (uncompressed) fallback so .zip archives work offline on Safari 16.4+,
 * iPadOS, iOS, macOS, Windows Chrome/Edge, and Firefox.
 */
(function (global) {
  'use strict';

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder('utf-8', { fatal: false });

  // Precomputed CRC32 table (IEEE 802.3)
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function concatUint8Arrays(chunks) {
    let total = 0;
    for (const c of chunks) total += c.byteLength;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.byteLength;
    }
    return out;
  }

  async function deflateRaw(bytes) {
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const reader = cs.readable.getReader();
      const chunks = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      return concatUint8Arrays(chunks);
    } catch (_) {
      return null;
    }
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser does not support compressed ZIP extraction (DecompressionStream).');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const reader = ds.readable.getReader();
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    return concatUint8Arrays(chunks);
  }

  function dosDateTime(date) {
    const d = date || new Date();
    const year = Math.max(1980, d.getFullYear()) - 1980;
    const dosTime = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() >> 1) & 0x1f);
    const dosDate = ((year & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
    return { dosTime, dosDate };
  }

  /**
   * Build a standard ZIP Blob from a map of `{ [relativePath]: string | Uint8Array | { isBinary, text, binary } }`.
   */
  async function createZipBlob(filesMap, rootFolderName) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    let entryCount = 0;
    const { dosTime, dosDate } = dosDateTime(new Date());
    const prefix = rootFolderName ? String(rootFolderName).replace(/[\\/:*?"<>|]/g, '_').trim() + '/' : '';

    const paths = Object.keys(filesMap || {}).sort();
    for (const relPath of paths) {
      const val = filesMap[relPath];
      let rawBytes;
      if (val instanceof Uint8Array) {
        rawBytes = val;
      } else if (val && typeof val === 'object' && val.isBinary) {
        rawBytes = val.binary instanceof Uint8Array ? val.binary : new Uint8Array(val.binary || 0);
      } else {
        const str = typeof val === 'string' ? val : String((val && val.text) || '');
        rawBytes = textEncoder.encode(str);
      }

      const fullName = prefix + relPath.replace(/^\/+/, '');
      const nameBytes = textEncoder.encode(fullName);
      const crc = crc32(rawBytes);

      let method = 0; // STORE
      let payload = rawBytes;
      if (rawBytes.byteLength >= 64) {
        const deflated = await deflateRaw(rawBytes);
        if (deflated && deflated.byteLength < rawBytes.byteLength) {
          method = 8; // DEFLATE
          payload = deflated;
        }
      }

      // Local File Header (30 bytes + filename)
      const lh = new Uint8Array(30 + nameBytes.byteLength);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, method, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, payload.byteLength, true);
      lv.setUint32(22, rawBytes.byteLength, true);
      lv.setUint16(26, nameBytes.byteLength, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, payload);

      // Central Directory Header (46 bytes + filename)
      const ch = new Uint8Array(46 + nameBytes.byteLength);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true); // version made by
      cv.setUint16(6, 20, true); // version needed
      cv.setUint16(8, 0x0800, true); // UTF-8 flag
      cv.setUint16(10, method, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, payload.byteLength, true);
      cv.setUint32(24, rawBytes.byteLength, true);
      cv.setUint16(28, nameBytes.byteLength, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centralParts.push(ch);
      offset += lh.byteLength + payload.byteLength;
      entryCount++;
    }

    const centralBytes = concatUint8Arrays(centralParts);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entryCount, true);
    ev.setUint16(10, entryCount, true);
    ev.setUint32(12, centralBytes.byteLength, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, centralBytes, eocd], { type: 'application/zip' });
  }

  const IGNORED_PATH_RE = /(?:^|\/)(?:__MACOSX|\.DS_Store|Thumbs\.db|\.git|\.svn|node_modules)(?:\/|$)/i;
  const BUILD_JUNK_RE = /\.(?:aux|log|out|fls|fdb_latexmk|synctex\.gz|nav|snm|toc|vrb|bbl|blg|bcf|run\.xml|idx|ilg|ind)$/i;

  function looksLikeText(bytes, path) {
    if (global.LotusTemplates && typeof global.LotusTemplates.isTextFilePath === 'function') {
      if (global.LotusTemplates.isTextFilePath(path)) return true;
    }
    if (/\.(?:png|jpe?g|gif|webp|bmp|pdf|eps|ttf|otf|woff2?|zip|gz)$/i.test(path)) return false;
    const sampleLen = Math.min(bytes.byteLength, 2048);
    let nonPrint = 0;
    for (let i = 0; i < sampleLen; i++) {
      const b = bytes[i];
      if (b === 0) return false;
      if (b < 9 || (b > 13 && b < 32)) nonPrint++;
    }
    return sampleLen === 0 || (nonPrint / sampleLen) < 0.08;
  }

  /**
   * Parse a .zip ArrayBuffer / Uint8Array into a cleaned project file map.
   * Strips a single top-level wrapper directory automatically and skips macOS/build junk.
   */
  async function extractZipBuffer(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    // Locate End of Central Directory (EOCD) scanning backwards up to 65KB
    let eocdOffset = -1;
    const minSearch = Math.max(0, bytes.byteLength - 65557);
    for (let i = bytes.byteLength - 22; i >= minSearch; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error('Invalid or corrupted .zip archive (missing central directory).');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    let ptr = cdOffset;
    const rawEntries = [];

    for (let i = 0; i < totalEntries; i++) {
      if (ptr + 46 > bytes.byteLength || view.getUint32(ptr, true) !== 0x02014b50) {
        break;
      }
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);

      const rawName = textDecoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      const cleanName = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
      if (!cleanName || cleanName.endsWith('/')) continue;
      if (IGNORED_PATH_RE.test(cleanName)) continue;

      // Read local header to compute exact compressed payload start
      if (localHeaderOffset + 30 > bytes.byteLength) continue;
      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compSlice = bytes.subarray(dataStart, dataStart + compSize);

      let contentBytes;
      if (method === 0) {
        contentBytes = compSlice.slice();
      } else if (method === 8) {
        contentBytes = await inflateRaw(compSlice);
      } else {
        throw new Error(`Unsupported ZIP compression method (${method}) for ${cleanName}.`);
      }

      rawEntries.push({ path: cleanName, bytes: contentBytes });
    }

    // Filter out LaTeX temporary build files unless the archive ONLY contains them
    let filtered = rawEntries.filter((e) => !BUILD_JUNK_RE.test(e.path));
    if (filtered.length === 0) filtered = rawEntries;
    if (filtered.length === 0) {
      throw new Error('This .zip archive does not contain any importable files.');
    }

    // Strip a shared top-level folder if every entry lives under the exact same folder
    let suggestedName = '';
    const firstSegments = new Set(
      filtered.map((e) => (e.path.includes('/') ? e.path.split('/')[0] : ''))
    );
    if (firstSegments.size === 1) {
      const onlyRoot = Array.from(firstSegments)[0];
      if (onlyRoot) {
        suggestedName = onlyRoot;
        const prefix = onlyRoot + '/';
        filtered = filtered.map((e) => ({
          path: e.path.startsWith(prefix) ? e.path.slice(prefix.length) : e.path,
          bytes: e.bytes
        }));
      }
    }

    const files = {};
    for (const entry of filtered) {
      const p = entry.path.replace(/^\/+/, '').replace(/\.\.\//g, '');
      if (!p) continue;
      if (looksLikeText(entry.bytes, p)) {
        files[p] = {
          path: p,
          isBinary: false,
          text: textDecoder.decode(entry.bytes),
          binary: null,
          size: entry.bytes.byteLength
        };
      } else {
        files[p] = {
          path: p,
          isBinary: true,
          text: '',
          binary: entry.bytes,
          size: entry.bytes.byteLength
        };
      }
    }

    return { files, suggestedName, fileCount: Object.keys(files).length };
  }

  global.LotusZip = {
    createZipBlob,
    extractZipBuffer
  };
})(window);
