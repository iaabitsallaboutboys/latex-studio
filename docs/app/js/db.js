/**
 * LoTusX Studio PWA — Private On-Device Storage (IndexedDB)
 * Stores projects, files (text + binary), settings, last compiled PDFs,
 * and cached TeX Live WASM packages strictly on the user's device.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'lotusx_studio_pwa_v1';
  const DB_VERSION = 1;

  const STORES = {
    PROJECTS: 'projects',
    FILES: 'files',
    PDFS: 'pdfs',
    SETTINGS: 'settings',
    TEX_FILES: 'tex_files',
    TEX_META: 'tex_meta'
  };

  const DEFAULT_SETTINGS = {
    theme: 'dark',
    fontSize: 14,
    lineWrapping: true,
    lineNumbers: true,
    autoRerun: true,
    pdfMode: 'auto', // 'auto' | 'single' | 'scroll'
    texliveEndpoint: 'https://texlive.texlyre.org/',
    offlineOnly: false,
    dismissedIosHint: false
  };

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORES.PROJECTS)) {
          const ps = db.createObjectStore(STORES.PROJECTS, { keyPath: 'id' });
          ps.createIndex('updatedAt', 'updatedAt', { unique: false });
          ps.createIndex('openedAt', 'openedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.FILES)) {
          const fs = db.createObjectStore(STORES.FILES, { keyPath: 'key' });
          fs.createIndex('projectId', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.PDFS)) {
          db.createObjectStore(STORES.PDFS, { keyPath: 'projectId' });
        }
        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORES.TEX_FILES)) {
          db.createObjectStore(STORES.TEX_FILES, { keyPath: 'path' });
        }
        if (!db.objectStoreNames.contains(STORES.TEX_META)) {
          db.createObjectStore(STORES.TEX_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Failed to open IndexedDB'));
      };
    });
    return dbPromise;
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
    });
  }

  function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  function normalizePath(filePath) {
    return String(filePath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .replace(/\/+/g, '/')
      .replace(/\.\.\//g, '')
      .trim();
  }

  function fileKey(projectId, filePath) {
    return projectId + '::' + normalizePath(filePath);
  }

  /* ======================== SETTINGS ======================== */

  async function getSettings() {
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readonly');
    const row = await reqToPromise(tx.objectStore(STORES.SETTINGS).get('app_settings'));
    return Object.assign({}, DEFAULT_SETTINGS, (row && row.value) || {});
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const next = Object.assign({}, current, partial);
    const db = await openDB();
    const tx = db.transaction(STORES.SETTINGS, 'readwrite');
    tx.objectStore(STORES.SETTINGS).put({ key: 'app_settings', value: next });
    await txDone(tx);
    return next;
  }

  /* ======================== PROJECTS & FILES ======================== */

  async function listProjects() {
    const db = await openDB();
    const tx = db.transaction(STORES.PROJECTS, 'readonly');
    const all = await reqToPromise(tx.objectStore(STORES.PROJECTS).getAll());
    return Array.isArray(all) ? all : [];
  }

  async function getProject(projectId) {
    const db = await openDB();
    const tx = db.transaction(STORES.PROJECTS, 'readonly');
    return await reqToPromise(tx.objectStore(STORES.PROJECTS).get(projectId));
  }

  async function getProjectFiles(projectId) {
    const db = await openDB();
    const tx = db.transaction(STORES.FILES, 'readonly');
    const idx = tx.objectStore(STORES.FILES).index('projectId');
    const rows = await reqToPromise(idx.getAll(projectId));
    const map = {};
    for (const row of rows || []) {
      map[row.path] = {
        path: row.path,
        isBinary: !!row.isBinary,
        text: row.isBinary ? '' : String(row.text || ''),
        binary: row.isBinary && row.binary ? new Uint8Array(row.binary) : null,
        size: row.size || 0,
        updatedAt: row.updatedAt || Date.now()
      };
    }
    return map;
  }

  function computeProjectMeta(name, filesInput, preferredRoot) {
    if (global.LotusTemplates && typeof global.LotusTemplates.analyzeProjectMetadata === 'function') {
      return global.LotusTemplates.analyzeProjectMetadata(name, filesInput, preferredRoot);
    }
    const keys = Object.keys(filesInput || {});
    return {
      rootFile: preferredRoot || keys[0] || 'main.tex',
      badge: 'LaTeX',
      docTitle: name,
      fileCount: keys.length
    };
  }

  async function createProject({ name, files, rootFile, templateId }) {
    const db = await openDB();
    const id = makeId();
    const now = Date.now();
    const cleanName = String(name || 'Untitled Project').trim() || 'Untitled Project';

    const normalizedMap = {};
    for (const [rawPath, val] of Object.entries(files || {})) {
      const p = normalizePath(rawPath);
      if (!p) continue;
      if (val instanceof Uint8Array) {
        normalizedMap[p] = { path: p, isBinary: true, text: '', binary: val, size: val.byteLength };
      } else if (val && typeof val === 'object' && val.isBinary) {
        const bytes = val.binary instanceof Uint8Array ? val.binary : new Uint8Array(val.binary || 0);
        normalizedMap[p] = { path: p, isBinary: true, text: '', binary: bytes, size: bytes.byteLength };
      } else {
        const txt = typeof val === 'string' ? val : String((val && val.text) || '');
        normalizedMap[p] = { path: p, isBinary: false, text: txt, binary: null, size: new TextEncoder().encode(txt).byteLength };
      }
    }

    if (Object.keys(normalizedMap).length === 0) {
      const fallback = '\\documentclass{article}\n\\begin{document}\nHello from LoTusX Studio!\n\\end{document}\n';
      normalizedMap['main.tex'] = {
        path: 'main.tex',
        isBinary: false,
        text: fallback,
        binary: null,
        size: fallback.length
      };
    }

    const meta = computeProjectMeta(cleanName, normalizedMap, rootFile);

    const project = {
      id,
      name: cleanName,
      rootFile: meta.rootFile,
      badge: meta.badge,
      docTitle: meta.docTitle,
      fileCount: meta.fileCount,
      templateId: templateId || 'custom',
      pinned: false,
      createdAt: now,
      updatedAt: now,
      openedAt: now
    };

    const tx = db.transaction([STORES.PROJECTS, STORES.FILES], 'readwrite');
    tx.objectStore(STORES.PROJECTS).put(project);
    const fStore = tx.objectStore(STORES.FILES);
    for (const entry of Object.values(normalizedMap)) {
      fStore.put({
        key: fileKey(id, entry.path),
        projectId: id,
        path: entry.path,
        isBinary: entry.isBinary,
        text: entry.isBinary ? '' : entry.text,
        binary: entry.isBinary ? entry.binary : null,
        size: entry.size,
        updatedAt: now
      });
    }
    await txDone(tx);
    return project;
  }

  async function updateProject(projectId, patch) {
    const db = await openDB();
    const existing = await getProject(projectId);
    if (!existing) return null;
    const next = Object.assign({}, existing, patch, { id: projectId });
    const tx = db.transaction(STORES.PROJECTS, 'readwrite');
    tx.objectStore(STORES.PROJECTS).put(next);
    await txDone(tx);
    return next;
  }

  async function refreshProjectMetadata(projectId) {
    const project = await getProject(projectId);
    if (!project) return null;
    const files = await getProjectFiles(projectId);
    const meta = computeProjectMeta(project.name, files, project.rootFile);
    return await updateProject(projectId, {
      rootFile: meta.rootFile,
      badge: meta.badge,
      docTitle: meta.docTitle,
      fileCount: meta.fileCount,
      updatedAt: Date.now()
    });
  }

  async function saveFile(projectId, rawPath, content, isBinary) {
    const p = normalizePath(rawPath);
    if (!p) throw new Error('Invalid file path');
    const db = await openDB();
    const now = Date.now();

    let binaryData = null;
    let textData = '';
    let size = 0;

    if (isBinary || content instanceof Uint8Array) {
      binaryData = content instanceof Uint8Array ? content : new Uint8Array(content || 0);
      size = binaryData.byteLength;
      isBinary = true;
    } else {
      textData = String(content || '');
      size = new TextEncoder().encode(textData).byteLength;
      isBinary = false;
    }

    const tx = db.transaction(STORES.FILES, 'readwrite');
    tx.objectStore(STORES.FILES).put({
      key: fileKey(projectId, p),
      projectId,
      path: p,
      isBinary,
      text: textData,
      binary: binaryData,
      size,
      updatedAt: now
    });
    await txDone(tx);
    await refreshProjectMetadata(projectId);
    return { path: p, isBinary, text: textData, binary: binaryData, size, updatedAt: now };
  }

  async function deleteFile(projectId, rawPath) {
    const p = normalizePath(rawPath);
    const db = await openDB();
    const tx = db.transaction(STORES.FILES, 'readwrite');
    tx.objectStore(STORES.FILES).delete(fileKey(projectId, p));
    await txDone(tx);
    await refreshProjectMetadata(projectId);
  }

  async function renameFile(projectId, oldPath, newPath) {
    const oldNorm = normalizePath(oldPath);
    const newNorm = normalizePath(newPath);
    if (!oldNorm || !newNorm || oldNorm === newNorm) return;
    const files = await getProjectFiles(projectId);
    const src = files[oldNorm];
    if (!src) throw new Error('File not found: ' + oldNorm);
    if (files[newNorm]) throw new Error('A file already exists at ' + newNorm);

    const db = await openDB();
    const tx = db.transaction(STORES.FILES, 'readwrite');
    const store = tx.objectStore(STORES.FILES);
    store.delete(fileKey(projectId, oldNorm));
    store.put({
      key: fileKey(projectId, newNorm),
      projectId,
      path: newNorm,
      isBinary: src.isBinary,
      text: src.isBinary ? '' : src.text,
      binary: src.isBinary ? src.binary : null,
      size: src.size,
      updatedAt: Date.now()
    });
    await txDone(tx);

    const project = await getProject(projectId);
    if (project && project.rootFile === oldNorm) {
      await updateProject(projectId, { rootFile: newNorm });
    }
    await refreshProjectMetadata(projectId);
  }

  async function duplicateProject(projectId, newName) {
    const src = await getProject(projectId);
    if (!src) throw new Error('Project not found');
    const files = await getProjectFiles(projectId);
    return await createProject({
      name: newName || (src.name + ' (Copy)'),
      files,
      rootFile: src.rootFile,
      templateId: src.templateId
    });
  }

  async function deleteProject(projectId) {
    const db = await openDB();
    const files = await getProjectFiles(projectId);
    const tx = db.transaction([STORES.PROJECTS, STORES.FILES, STORES.PDFS], 'readwrite');
    tx.objectStore(STORES.PROJECTS).delete(projectId);
    tx.objectStore(STORES.PDFS).delete(projectId);
    const fStore = tx.objectStore(STORES.FILES);
    for (const p of Object.keys(files)) {
      fStore.delete(fileKey(projectId, p));
    }
    await txDone(tx);
  }

  /* ======================== LAST COMPILED PDF CACHE ======================== */

  async function saveProjectPdf(projectId, pdfBytes, logText) {
    if (!pdfBytes || !pdfBytes.byteLength) return;
    const db = await openDB();
    const tx = db.transaction(STORES.PDFS, 'readwrite');
    tx.objectStore(STORES.PDFS).put({
      projectId,
      pdf: new Uint8Array(pdfBytes),
      log: String(logText || ''),
      compiledAt: Date.now()
    });
    await txDone(tx);
  }

  async function getProjectPdf(projectId) {
    const db = await openDB();
    const tx = db.transaction(STORES.PDFS, 'readonly');
    const row = await reqToPromise(tx.objectStore(STORES.PDFS).get(projectId));
    if (!row || !row.pdf) return null;
    return {
      pdf: new Uint8Array(row.pdf),
      log: row.log || '',
      compiledAt: row.compiledAt || 0
    };
  }

  /* ======================== PERSISTENT OFFLINE TEX LIVE CACHE ======================== */

  async function loadTexCache() {
    const db = await openDB();
    const tx = db.transaction([STORES.TEX_FILES, STORES.TEX_META], 'readonly');
    const [files, metaRows] = await Promise.all([
      reqToPromise(tx.objectStore(STORES.TEX_FILES).getAll()),
      reqToPromise(tx.objectStore(STORES.TEX_META).getAll())
    ]);
    const maps = { tex200: {}, tex404: {}, pk200: {}, pk404: {} };
    for (const row of metaRows || []) {
      if (row && row.key && row.value && Object.prototype.hasOwnProperty.call(maps, row.key)) {
        maps[row.key] = row.value;
      }
    }
    let totalBytes = 0;
    const normalizedFiles = (files || []).map((f) => {
      const data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data || 0);
      totalBytes += data.byteLength;
      return { path: f.path, data };
    });
    return {
      files: normalizedFiles,
      tex200: maps.tex200,
      tex404: maps.tex404,
      pk200: maps.pk200,
      pk404: maps.pk404,
      fileCount: normalizedFiles.length,
      totalBytes
    };
  }

  async function mergeTexCache(delta) {
    if (!delta) return;
    const hasFiles = Array.isArray(delta.files) && delta.files.length > 0;
    const hasMaps =
      (delta.tex200 && Object.keys(delta.tex200).length > 0) ||
      (delta.tex404 && Object.keys(delta.tex404).length > 0) ||
      (delta.pk200 && Object.keys(delta.pk200).length > 0) ||
      (delta.pk404 && Object.keys(delta.pk404).length > 0);
    if (!hasFiles && !hasMaps) return;

    const db = await openDB();
    const existingMeta = {};
    if (hasMaps) {
      const rtx = db.transaction(STORES.TEX_META, 'readonly');
      const rows = await reqToPromise(rtx.objectStore(STORES.TEX_META).getAll());
      for (const r of rows || []) existingMeta[r.key] = r.value || {};
    }

    const tx = db.transaction([STORES.TEX_FILES, STORES.TEX_META], 'readwrite');
    if (hasFiles) {
      const tf = tx.objectStore(STORES.TEX_FILES);
      for (const item of delta.files) {
        if (!item || !item.path || !item.data) continue;
        const arr = item.data instanceof Uint8Array ? item.data : new Uint8Array(item.data);
        tf.put({ path: item.path, data: arr, size: arr.byteLength, savedAt: Date.now() });
      }
    }
    if (hasMaps) {
      const tm = tx.objectStore(STORES.TEX_META);
      for (const key of ['tex200', 'tex404', 'pk200', 'pk404']) {
        if (delta[key] && Object.keys(delta[key]).length > 0) {
          const merged = Object.assign({}, existingMeta[key] || {}, delta[key]);
          tm.put({ key, value: merged });
        }
      }
    }
    await txDone(tx);
  }

  async function getTexCacheStats() {
    const db = await openDB();
    const tx = db.transaction(STORES.TEX_FILES, 'readonly');
    const files = await reqToPromise(tx.objectStore(STORES.TEX_FILES).getAll());
    let totalBytes = 0;
    for (const f of files || []) {
      totalBytes += f.size || (f.data ? f.data.byteLength : 0);
    }
    return { fileCount: (files || []).length, totalBytes };
  }

  async function clearTexCache() {
    const db = await openDB();
    const tx = db.transaction([STORES.TEX_FILES, STORES.TEX_META], 'readwrite');
    tx.objectStore(STORES.TEX_FILES).clear();
    tx.objectStore(STORES.TEX_META).clear();
    await txDone(tx);
  }

  /* ======================== INITIAL SEED ======================== */

  async function ensureSeeded() {
    const existing = await listProjects();
    if (existing.length > 0) return existing;

    const db = await openDB();
    const rtx = db.transaction(STORES.SETTINGS, 'readonly');
    const seededRow = await reqToPromise(rtx.objectStore(STORES.SETTINGS).get('seeded_v1'));
    if (seededRow && seededRow.value) return existing;

    const articleTpl = global.LotusTemplates.getTemplateById('article');
    const seeded = await createProject({
      name: 'Welcome to LoTusX',
      files: articleTpl.files,
      rootFile: articleTpl.rootFile,
      templateId: 'article'
    });

    const wtx = db.transaction(STORES.SETTINGS, 'readwrite');
    wtx.objectStore(STORES.SETTINGS).put({ key: 'seeded_v1', value: true });
    await txDone(wtx);

    return [seeded];
  }

  async function getStorageEstimate() {
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      try {
        const est = await navigator.storage.estimate();
        return { usage: est.usage || 0, quota: est.quota || 0 };
      } catch (_) {}
    }
    return { usage: 0, quota: 0 };
  }

  global.LotusDB = {
    DEFAULT_SETTINGS,
    normalizePath,
    openDB,
    getSettings,
    saveSettings,
    listProjects,
    getProject,
    getProjectFiles,
    createProject,
    updateProject,
    refreshProjectMetadata,
    saveFile,
    deleteFile,
    renameFile,
    duplicateProject,
    deleteProject,
    saveProjectPdf,
    getProjectPdf,
    loadTexCache,
    mergeTexCache,
    getTexCacheStats,
    clearTexCache,
    ensureSeeded,
    getStorageEstimate
  };
})(window);
