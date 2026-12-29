const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const { EventEmitter } = require('events');
const { PassThrough } = require('stream');
const { AsyncLocalStorage } = require('async_hooks');
const { applyCompatShims, extractMissingFontFromLog, resolveTexIncludePath } = require('./pack23-compat');
const { stripComments } = require('./lib/tex-utils');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('turbo');

let resolveCompileTarget = null;
try {
  ({ resolveCompileTarget } = require('./pack9-root-detect'));
} catch (err) {
  dbg('pack9-root-detect unavailable', err);
}

const turboAls = new AsyncLocalStorage();
const compileCache = new Map();
const projectState = new Map();
const activeProcesses = new Map();
const activeProgress = new Map();

function updateProgressFromChunk(project, chunkText) {
  if (!project || !chunkText) return;
  const cur = activeProgress.get(project) || { phase: 'Compiling...', downloads: 0, lastLine: '', startedAt: Date.now() };
  const lines = String(chunkText).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  for (const line of lines) {
    cur.lastLine = line.slice(0, 140);
    if (/downloading\s+/i.test(line)) {
      cur.downloads = (cur.downloads || 0) + 1;
      const m = line.match(/downloading\s+([^\s]+)/i);
      cur.phase = `Fetching (${cur.downloads})`;
    } else if (/generating format/i.test(line)) {
      cur.phase = 'Init format';
    } else if (/running tex/i.test(line)) {
      cur.phase = 'Typesetting';
    } else if (/rerunning tex/i.test(line)) {
      cur.phase = 'Cross-refs';
    } else if (/running xdvipdfmx/i.test(line)) {
      cur.phase = 'Building PDF';
    } else if (/^error:/i.test(line)) {
      cur.phase = line.slice(0, 100);
    }
  }
  activeProgress.set(project, cur);
}
const lastRenderedKey = new Map();

function terminateActiveEntry(entry) {
  if (!entry) return false;
  const proc = entry.proc || entry;
  const ctx = entry.ctx || null;
  if (ctx) ctx.cancelled = true;
  if (proc && !proc.killed && typeof proc.kill === 'function') {
    try { proc.kill('SIGTERM'); } catch {}
    const killTimer = setTimeout(() => {
      try {
        if (proc && !proc.killed && proc.exitCode === null) proc.kill('SIGKILL');
      } catch {}
    }, 1500);
    if (typeof killTimer.unref === 'function') killTimer.unref();
  }
  if (ctx && ctx.shadowWrap) {
    try { finalizeShadowBuild(ctx.shadowWrap, false, ctx.projDir); } catch (err) { dbg('finalizeShadowBuild on cancel failed', err); }
  }
  return true;
}

function cancelProjectCompile(project) {
  const key = deps && deps.safeName ? deps.safeName(project) : String(project || '');
  activeProgress.delete(key);
  activeProgress.delete(project);
  const entry = activeProcesses.get(key) || activeProcesses.get(project);
  if (!entry) return false;
  activeProcesses.delete(key);
  activeProcesses.delete(project);
  return terminateActiveEntry(entry);
}

function killAllActiveProcesses() {
  let count = 0;
  for (const key of [...activeProcesses.keys()]) {
    if (cancelProjectCompile(key)) count++;
  }
  return count;
}

function clearProjectCompileCache(project, projDir = null) {
  const safeProj = deps && deps.safeName ? deps.safeName(project) : String(project || '');
  for (const k of [...compileCache.keys()]) {
    if (k.startsWith(safeProj + '|')) compileCache.delete(k);
  }
  lastRenderedKey.delete(safeProj);
  lastRenderedKey.delete(project);
  if (projDir) {
    const pState = getOrCreateProjState(safeProj, projDir);
    pState.lastGoodPreambleSig = null;
    pState.lastGoodStructSig = null;
    pState.preferTectonic = false;
    saveDiskState(projDir, pState);
    try {
      const cacheDir = path.join(projDir, BUILD_CACHE_DIR);
      if (fs.existsSync(cacheDir)) fs.rmSync(cacheDir, { recursive: true, force: true });
    } catch {}
  } else {
    projectState.delete(safeProj);
    projectState.delete(project);
  }
}

let pack26 = null;
try { pack26 = require('./pack26-book-studio'); } catch (err) { dbg('pack26-book-studio unavailable', err); }

let deps = null;
let cliCaps = {
  probed: false,
  onlyCached: true,
  keepIntermediates: true,
  reruns: true,
  continueOnErrors: false,
  hasPdflatex: false,
  hasBibtex: false
};
let cpPatched = false;

const TRACKED_EXT_RE = /\.(tex|bib|cls|sty|bst|def|cfg|png|jpg|jpeg|svg|eps|ttf|otf)$/i;
const TURBO_PREFIX = '_turbo_';
const BUILD_CACHE_DIR = '.lotusx-build';
const STATE_FILE = '.turbo_state.json';
const TECTONIC_BIN = process.env.TECTONIC_BIN || 'tectonic';
const isTectonicCmd = (cmd) => {
  const b = path.basename(String(cmd || ''));
  return b === 'tectonic' || (TECTONIC_BIN !== 'tectonic' && (cmd === TECTONIC_BIN || b === path.basename(TECTONIC_BIN)));
};

const AUX_EXTS = ['.aux', '.toc', '.nav', '.snm', '.out', '.bbl', '.blg', '.vrb', '.lof', '.lot'];
const TEXT_AUX_EXTS = new Set(['.aux', '.nav', '.toc', '.out', '.snm', '.lof', '.lot']);

function probeTectonicCaps() {
  if (cliCaps.probed) return cliCaps;
  let helpOk = false;
  try {
    const out = cp.execFileSync(TECTONIC_BIN, ['--help'], { timeout: 8000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    cliCaps.onlyCached = /--only-cached|\-C\b/.test(out);
    cliCaps.keepIntermediates = /--keep-intermediates|\-k\b/.test(out);
    cliCaps.reruns = /--reruns|\-r\b/.test(out);
    helpOk = true;
  } catch (err) {
    dbg('tectonic --help probe failed (keeping optimistic defaults)', err);
  }
  if (helpOk) {
    cliCaps.probed = true;
    try {
      const zout = cp.execFileSync(TECTONIC_BIN, ['-Z', 'help'], { timeout: 8000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      cliCaps.continueOnErrors = /continue-on-errors/i.test(zout);
    } catch (err) {
      dbg('tectonic -Z help probe failed', err);
    }
    try {
      cp.execFileSync('pdflatex', ['--version'], { timeout: 2500, stdio: 'ignore' });
      cliCaps.hasPdflatex = true;
    } catch {}
    try {
      cp.execFileSync('bibtex', ['--version'], { timeout: 2000, stdio: 'ignore' });
      cliCaps.hasBibtex = true;
    } catch {}
  }
  return cliCaps;
}

let detectedCacheDir = null;
let verifiedCacheWarm = false;

function dirHasRealCacheContent(dir) {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name === 'studio-kits-ready.json' || e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isFile()) return true;
      if (e.isDirectory()) {
        try {
          const sub = fs.readdirSync(full);
          if (sub.some(s => s !== 'studio-kits-ready.json' && !s.startsWith('.'))) return true;
        } catch {}
      }
    }
  } catch {}
  return false;
}

function hasWarmTectonicCache() {
  if (verifiedCacheWarm) return true;
  const cands = [
    detectedCacheDir,
    path.join(os.homedir(), '.cache', 'Tectonic'),
    path.join(os.homedir(), '.cache', 'tectonic'),
    process.env.XDG_CACHE_HOME ? path.join(process.env.XDG_CACHE_HOME, 'Tectonic') : '',
    process.env.XDG_CACHE_HOME ? path.join(process.env.XDG_CACHE_HOME, 'tectonic') : '',
    path.join(os.homedir(), '.local', 'share', 'Tectonic')
  ].filter(Boolean);

  if (!detectedCacheDir) {
    try {
      const cliDir = cp.execFileSync(TECTONIC_BIN, ['-X', 'show', 'user-cache-dir'], {
        timeout: 5000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']
      }).trim();
      if (cliDir) { detectedCacheDir = cliDir; cands.unshift(cliDir); }
    } catch (err) {
      dbg('tectonic user-cache-dir probe failed', err);
    }
  }

  for (const d of cands) {
    try {
      if (fs.existsSync(d) && dirHasRealCacheContent(d)) {
        detectedCacheDir = d;
        verifiedCacheWarm = true;
        return true;
      }
    } catch {}
  }
  return false;
}

function computeProjectFingerprint(projDir, listFilesRecursive) {
  const files = listFilesRecursive(projDir)
    .filter(f => {
      const b = path.basename(f);
      return !b.startsWith(TURBO_PREFIX) && !b.startsWith('.') && TRACKED_EXT_RE.test(f);
    })
    .sort();
  const h = crypto.createHash('sha1');
  for (const rel of files) {
    try {
      const st = fs.statSync(path.join(projDir, rel));
      h.update(`${rel}:${st.size}:${Math.round(st.mtimeMs)}|`);
    } catch {}
  }
  return h.digest('hex').slice(0, 20);
}

function extractSignatures(projDir, rootFile, listFilesRecursive) {
  let pkgLines = [];
  let structLines = [];
  let preambleRaw = '';
  let isBeamer = false;
  const allFiles = listFilesRecursive(projDir).filter(f => {
    const b = path.basename(f);
    return !b.startsWith(TURBO_PREFIX) && !b.startsWith('.');
  });
  const texFiles = allFiles.filter(f => f.toLowerCase().endsWith('.tex')).sort();
  const styleFiles = allFiles.filter(f => /\.(sty|cls|cfg|def)$/i.test(f)).sort();
  const bibFiles = allFiles.filter(f => f.toLowerCase().endsWith('.bib')).sort();

  const preambleHash = crypto.createHash('sha1');
  for (const rel of texFiles) {
    let src = '';
    try { src = stripComments(fs.readFileSync(path.join(projDir, rel), 'utf8')); } catch { continue; }
    if (rel === rootFile) {
      const m = src.match(/\\(?:documentclass|usepackage|usetheme|usecolortheme|usetikzlibrary|RequirePackage|babelfont|setmainfont|setsansfont|setmonofont)(?:\[[^\]]*\])?\{[^}]+\}/g);
      if (m) pkgLines = pkgLines.concat(m);
      const bdIdx = src.search(/\\begin\s*\{document\}/);
      preambleRaw = bdIdx >= 0 ? src.slice(0, bdIdx) : src;
      isBeamer = /\\documentclass(?:\[[^\]]*\])?\{\s*beamer\s*\}/i.test(preambleRaw);
      preambleHash.update('ROOT:' + preambleRaw + '\n');
      const incRe = /\\(?:input|include)\s*\{([^}]+)\}/g;
      let im;
      while ((im = incRe.exec(preambleRaw))) {
        const arg = im[1].trim();
        const hit = resolveTexIncludePath(arg, rel, texFiles);
        if (hit && hit.rel) {
          try {
            preambleHash.update('PINC:' + hit.rel + ':' + stripComments(fs.readFileSync(path.join(projDir, hit.rel), 'utf8')) + '\n');
          } catch {}
        }
      }
    }
    const sm = src.match(/\\(?:part|chapter|section|subsection|subsubsection|label|ref|pageref|autoref|eqref|cite[a-zA-Z]*|nocite|bibitem|bibliography|addbibresource|tableofcontents|listoffigures|listoftables|input|include|subfile|pagenumbering|newtcbtheorem)\*?(?:\[[^\]]*\])?\{[^}]+\}/g);
    if (sm) structLines.push(rel + ':' + sm.join('|'));
  }

  for (const rel of styleFiles) {
    try {
      preambleHash.update('STY:' + rel + ':' + stripComments(fs.readFileSync(path.join(projDir, rel), 'utf8')) + '\n');
    } catch {}
  }

  for (const rel of bibFiles) {
    try {
      const st = fs.statSync(path.join(projDir, rel));
      structLines.push(`BIB:${rel}:${st.size}:${Math.round(st.mtimeMs)}`);
    } catch {}
  }

  return {
    pkgSig: crypto.createHash('sha1').update(pkgLines.join('|')).digest('hex').slice(0, 16),
    preambleSig: preambleHash.digest('hex').slice(0, 16),
    structSig: crypto.createHash('sha1').update(structLines.join('\n')).digest('hex').slice(0, 16),
    isBeamer
  };
}

function normalizeTexRef(str) {
  return String(str || '').trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\.tex$/i, '').toLowerCase();
}

function canUsePdflatexForSource(rawTex) {
  const clean = stripComments(rawTex);
  // If document has an explicit \ifPDFTeX branch (e.g. IMRAD template), pdflatex IS supported!
  if (/\\ifPDFTeX\b|\\ifpdftex\b/i.test(clean)) return true;
  // Reject XeTeX/LuaTeX-only packages
  if (/\\usepackage(?:\[[^\]]*\])?\{[^}]*\b(?:fontspec|polyglossia|xeCJK|luacode|luaotfload|unicode-math|bidi)\b/.test(clean)) return false;
  if (/\\(?:setmainfont|setsansfont|setmonofont|babelfont)\b/.test(clean)) return false;
  // Reject literal Unicode math symbols (e.g. ℤ, ∈, ≤) which XeTeX handles natively
  if (/[\u2100-\u2BFF\u{1D400}-\u{1D7FF}]/u.test(clean)) return false;
  return true;
}

function injectBeamerHandout(texSrc) {
  let applied = false;
  const out = texSrc.replace(/\\documentclass\s*(\[[^\]]*\])?\s*\{beamer\}/, (match, opt) => {
    if (opt && /\bhandout\b/.test(opt)) return match;
    applied = true;
    if (opt) return `\\documentclass[handout,${opt.slice(1, -1)}]{beamer}`;
    return '\\documentclass[handout]{beamer}';
  });
  return { content: out, applied };
}

function generateChapterOnlySource(projDir, rootRel, activeRel) {
  if (!rootRel || !activeRel) return null;
  if (normalizeTexRef(rootRel) === normalizeTexRef(activeRel)) return null;

  const rootFull = path.join(projDir, rootRel);
  const activeFull = path.join(projDir, activeRel);
  if (!fs.existsSync(rootFull) || !fs.existsSync(activeFull)) return null;

  const rawRoot = fs.readFileSync(rootFull, 'utf8');
  const cleanRoot = stripComments(rawRoot);
  const bdM = cleanRoot.match(/\\begin\s*\{document\}/);
  if (!bdM) return null;

  const preamble = rawRoot.slice(0, rawRoot.search(/\\begin\s*\{document\}/));
  const body = cleanRoot.slice(bdM.index + bdM[0].length);
  const targetNorm = normalizeTexRef(activeRel);

  const incRe = /\\(include|input)\s*\{([^}]+)\}/g;
  let m, matched = null;
  const precedingFiles = [];
  while ((m = incRe.exec(body))) {
    const cmd = m[1], arg = m[2].trim();
    const norm = normalizeTexRef(arg);
    const rootDirPosix = path.posix.dirname(rootRel);
    const joinedNorm = rootDirPosix && rootDirPosix !== '.' ? normalizeTexRef(path.posix.join(rootDirPosix, arg)) : norm;
    const dashNorm = norm.replace(/\//g, '-');
    const underNorm = norm.replace(/\//g, '_');
    if (norm === targetNorm || joinedNorm === targetNorm || dashNorm === targetNorm || underNorm === targetNorm) {
      matched = { cmd, arg, idx: m.index };
      break;
    }
    precedingFiles.push({ arg });
  }
  if (!matched) return null;

  let chapCount = 0;
  const rootDir = path.dirname(rootFull);
  const beforeRootBody = body.slice(0, matched.idx);
  const directCh = beforeRootBody.match(/\\chapter\s*(?:\[[^\]]*\])?\{/g);
  if (directCh) chapCount += directCh.length;

  for (const pf of precedingFiles) {
    const cands = [
      path.join(projDir, pf.arg),
      path.join(projDir, pf.arg + '.tex'),
      path.join(rootDir, pf.arg),
      path.join(rootDir, pf.arg + '.tex'),
      path.join(projDir, pf.arg.replace(/\//g, '-') + '.tex')
    ];
    const hit = cands.find(p => fs.existsSync(p) && !fs.statSync(p).isDirectory());
    if (hit) {
      try {
        const s = stripComments(fs.readFileSync(hit, 'utf8'));
        const cm = s.match(/\\chapter\s*(?:\[[^\]]*\])?\{/g);
        if (cm) chapCount += cm.length;
      } catch {}
    }
  }

  return [
    preamble.trimEnd(),
    '',
    '\\begin{document}',
    chapCount > 0 ? `\\setcounter{chapter}{${chapCount}}` : '',
    `\\input{${matched.arg}}`,
    '\\end{document}',
    ''
  ].join('\n');
}

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanTurboFilesSync(dir) {
  if (!dir) return;
  try {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      if (name.startsWith(TURBO_PREFIX)) {
        try { fs.unlinkSync(path.join(dir, name)); } catch {}
      }
    }
  } catch {}
}

function remapShadowLog(txt, ctx) {
  if (!txt || !ctx || !ctx.shadowWrap) return txt;
  const wrap = ctx.shadowWrap;
  const map = new Map();
  if (wrap.stagedFiles && typeof wrap.stagedFiles === 'object') {
    for (const [staged, realRel] of Object.entries(wrap.stagedFiles)) {
      if (staged && realRel) map.set(staged, realRel);
    }
  }
  const wrapperName = path.posix.basename(wrap.wrapperRel || `${TURBO_PREFIX}build.tex`);
  if (!map.has(wrapperName)) map.set(wrapperName, wrap.rootRel);
  const wrapperStem = wrapperName.replace(/\.tex$/i, '');
  map.set(`${wrapperStem}.aux`, `${wrap.rootBase}.aux`);
  map.set(`${wrapperStem}.log`, `${wrap.rootBase}.log`);

  const prefixes = new Set();
  const rootDirPosix = path.posix.dirname(wrap.rootRel || '');
  const addProjPrefix = (base) => {
    if (!base) return;
    const norm = String(base).replace(/\\/g, '/').replace(/\/+$/, '');
    prefixes.add(norm + '/');
    if (rootDirPosix && rootDirPosix !== '.') prefixes.add(`${norm}/${rootDirPosix}/`);
  };
  addProjPrefix(ctx.projDir);
  try { addProjPrefix(fs.realpathSync(ctx.projDir)); } catch {}
  if (rootDirPosix && rootDirPosix !== '.') {
    prefixes.add(`${rootDirPosix}/`);
    prefixes.add(`./${rootDirPosix}/`);
  }
  const sortedPrefixes = [...prefixes]
    .sort((a, b) => b.length - a.length)
    .map(p => escapeRegex(p).replace(/\//g, '[\\\\/]'));
  sortedPrefixes.push('(?:\\.[\\\\/])+', '(?:/[^\\s:()]*[\\\\/])');
  const prefixAlt = `(?:${sortedPrefixes.join('|')})?`;

  let out = String(txt);
  const pairs = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const [staged, realRel] of pairs) {
    const re = new RegExp(`(?<![A-Za-z0-9_\\\\/])${prefixAlt}${escapeRegex(staged)}(?![A-Za-z0-9_])`, 'g');
    out = out.replace(re, () => realRel);
  }
  return out;
}

function loadDiskState(projDir) {
  try {
    const p = path.join(projDir, STATE_FILE);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')) || {};
  } catch (err) {
    dbg('loadDiskState failed', err);
  }
  return {};
}

function saveDiskState(projDir, stateObj) {
  try {
    const p = path.join(projDir, STATE_FILE);
    fs.writeFileSync(p, JSON.stringify({
      lastGoodPkgSig: stateObj.lastGoodPkgSig || null,
      lastGoodPreambleSig: stateObj.lastGoodPreambleSig || null,
      lastGoodStructSig: stateObj.lastGoodStructSig || null,
      preferTectonic: Boolean(stateObj.preferTectonic),
      lastEngine: stateObj.lastEngine || null,
      lastStagedFiles: stateObj.lastStagedFiles && typeof stateObj.lastStagedFiles === 'object' ? stateObj.lastStagedFiles : {},
      updatedAt: Date.now()
    }), 'utf8');
  } catch (err) {
    dbg('saveDiskState failed', err);
  }
}

function getOrCreateProjState(project, projDir) {
  if (!projectState.has(project)) {
    const disk = projDir ? loadDiskState(projDir) : {};
    projectState.set(project, {
      lastGoodPkgSig: disk.lastGoodPkgSig || null,
      lastGoodPreambleSig: disk.lastGoodPreambleSig || null,
      lastGoodStructSig: disk.lastGoodStructSig || null,
      preferTectonic: Boolean(disk.preferTectonic),
      lastEngine: disk.lastEngine || null,
      lastStagedFiles: disk.lastStagedFiles && typeof disk.lastStagedFiles === 'object' ? disk.lastStagedFiles : {},
      stats: { totalBuilds: 0, cacheHits: 0, lastMs: 0, bestMs: 0, avgMs: 0, lastMode: 'Smart', lastEngine: disk.lastEngine || 'tectonic', lastCompatFixes: [], recent: [] }
    });
  }
  return projectState.get(project);
}

function getCacheStem(rootBase) {
  return String(rootBase || 'main').replace(/[\\/]+/g, '__');
}

function copyAuxWithJobnameRewrite(srcPath, dstPath, ext, fromStem, toStem) {
  if (!fs.existsSync(srcPath)) return false;
  try {
    fs.mkdirSync(path.dirname(dstPath), { recursive: true });
    if (fromStem && toStem && fromStem !== toStem && TEXT_AUX_EXTS.has(ext)) {
      const content = fs.readFileSync(srcPath, 'utf8');
      const re = new RegExp(escapeRegex(fromStem) + '\\.(aux|nav|toc|out|snm|vrb|lof|lot|bbl)\\b', 'g');
      fs.writeFileSync(dstPath, content.replace(re, `${toStem}.$1`), 'utf8');
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
    return true;
  } catch (err) {
    dbg(`copyAuxWithJobnameRewrite failed: ${ext}`, err);
    return false;
  }
}

function restoreIntermediatesFromCache(projDir, rootBase) {
  const cacheDir = path.join(projDir, BUILD_CACHE_DIR);
  if (!fs.existsSync(cacheDir)) return 0;
  const cacheStem = getCacheStem(rootBase);
  let restored = 0;
  for (const ext of AUX_EXTS) {
    const dst = path.join(projDir, rootBase + ext);
    let hasValidDst = false;
    try { hasValidDst = fs.existsSync(dst) && fs.statSync(dst).size > 0; } catch {}
    if (hasValidDst) continue;
    const src = path.join(cacheDir, cacheStem + ext);
    try {
      if (fs.existsSync(src) && fs.statSync(src).size > 0) {
        fs.copyFileSync(src, dst);
        restored++;
      }
    } catch (err) { dbg(`restoreIntermediatesFromCache failed: ${ext}`, err); }
  }
  return restored;
}

function persistIntermediatesToCache(projDir, srcBase, rootBase) {
  const cacheDir = path.join(projDir, BUILD_CACHE_DIR);
  const cacheStem = getCacheStem(rootBase);
  const fromLeaf = path.basename(srcBase);
  const toLeaf = path.basename(rootBase);
  try { fs.mkdirSync(cacheDir, { recursive: true }); } catch {}
  for (const ext of AUX_EXTS) {
    const src = path.join(projDir, srcBase + ext);
    try {
      if (!fs.existsSync(src) || fs.statSync(src).size === 0) continue;
      if (srcBase !== rootBase) {
        copyAuxWithJobnameRewrite(src, path.join(projDir, rootBase + ext), ext, fromLeaf, toLeaf);
      }
      copyAuxWithJobnameRewrite(src, path.join(cacheDir, cacheStem + ext), ext, fromLeaf, toLeaf);
    } catch (err) { dbg(`persistIntermediatesToCache failed: ${ext}`, err); }
  }
}

function materializeShadowWrap(ctx, sourceOverride = null) {
  if (!ctx || !ctx.projDir || !ctx.targetFile) return null;
  const { projDir, targetFile, compileMode } = ctx;
  const rootFull = path.join(projDir, targetFile);
  if (!fs.existsSync(rootFull)) return null;

  const rootDirPosix = path.posix.dirname(targetFile);
  const wrapperName = `${TURBO_PREFIX}build.tex`;
  const wrapperRel = rootDirPosix === '.' ? wrapperName : path.posix.join(rootDirPosix, wrapperName);
  const wrapperFull = path.join(projDir, wrapperRel);
  const wrapperDir = path.dirname(wrapperFull);
  const rootBase = targetFile.replace(/\.tex$/i, '');
  const wrapperBase = wrapperRel.replace(/\.tex$/i, '');
  const srcToWrite = typeof sourceOverride === 'string'
    ? sourceOverride
    : (typeof ctx.finalSource === 'string' ? ctx.finalSource : fs.readFileSync(rootFull, 'utf8'));

  fs.writeFileSync(wrapperFull, srcToWrite, 'utf8');

  // Seed ALL warm TeX auxiliary files (.aux, .toc, .nav, .snm, .out, .bbl, .vrb...) with jobname rewriting
  const cacheDir = path.join(projDir, BUILD_CACHE_DIR);
  const cacheStem = getCacheStem(rootBase);
  const fromLeaf = path.basename(rootBase);
  const toLeaf = path.basename(wrapperBase);
  for (const ext of AUX_EXTS) {
    const srcProj = path.join(projDir, rootBase + ext);
    const srcCache = path.join(cacheDir, cacheStem + ext);
    const dst = path.join(projDir, wrapperBase + ext);
    const src = fs.existsSync(srcProj) ? srcProj : (fs.existsSync(srcCache) ? srcCache : null);
    if (src) copyAuxWithJobnameRewrite(src, dst, ext, fromLeaf, toLeaf);
  }

  const wrap = {
    rootRel: targetFile,
    rootFull,
    rootBase,
    wrapperRel,
    wrapperFull,
    wrapperBase,
    wrapperDir,
    stagedFiles: { ...(ctx._compatStagedFiles || {}), [wrapperName]: targetFile },
    isChapterOnly: Boolean(ctx.isChapterOnly),
    isDraft: compileMode === 'draft',
    origPdf: path.join(projDir, rootBase + '.pdf'),
    turboPdf: path.join(projDir, wrapperBase + '.pdf'),
    origSynctex: path.join(projDir, rootBase + '.synctex.gz'),
    turboSynctex: path.join(projDir, wrapperBase + '.synctex.gz'),
    finalized: false
  };
  ctx.shadowWrap = wrap;
  ctx.finalSource = srcToWrite;
  return wrap;
}

function prepareShadowBuild(ctx) {
  const { projDir, targetFile, activeFile, compileMode, compatEnabled, failedFonts } = ctx;
  const rootFull = path.join(projDir, targetFile);
  if (!fs.existsSync(rootFull)) return null;

  const rootDirPosix = path.posix.dirname(targetFile);
  const wrapperName = `${TURBO_PREFIX}build.tex`;
  const wrapperRel = rootDirPosix === '.' ? wrapperName : path.posix.join(rootDirPosix, wrapperName);
  const wrapperFull = path.join(projDir, wrapperRel);
  const wrapperDir = path.dirname(wrapperFull);
  cleanTurboFilesSync(wrapperDir);

  let baseSource = null;
  let isChapterOnly = false;
  if (compileMode === 'draft' && activeFile && normalizeTexRef(activeFile) !== normalizeTexRef(targetFile)) {
    const chSrc = generateChapterOnlySource(projDir, targetFile, activeFile);
    if (chSrc) {
      baseSource = chSrc;
      isChapterOnly = true;
    }
  }
  if (baseSource === null) {
    baseSource = fs.readFileSync(rootFull, 'utf8');
  }

  let draftNotes = [];
  let draftIsoLabel = '';
  if (compileMode === 'draft') {
    if (!isChapterOnly && pack26 && ctx.cursorLine > 0) {
      const iso = pack26.isolateDraftAtCursor(baseSource, ctx.cursorLine);
      if (iso) {
        baseSource = iso.content;
        draftIsoLabel = iso.label;
        draftNotes.push(iso.note);
      }
    }
    const bh = injectBeamerHandout(baseSource);
    if (bh.applied) {
      baseSource = bh.content;
      draftNotes.push('Beamer handout (overlays collapsed)');
    }
  }
  ctx.draftIsoLabel = draftIsoLabel;

  let finalSource = baseSource;
  let fixes = [];
  let compatStagedFiles = {};
  if (compatEnabled) {
    const projFiles = deps ? deps.listFilesRecursive(projDir).filter(f => {
      const b = path.basename(f);
      return !b.startsWith(TURBO_PREFIX) && !b.startsWith('.');
    }) : [];
    const res = applyCompatShims(baseSource, failedFonts, {
      projDir,
      rootRel: targetFile,
      projectFiles: projFiles,
      shadowPrefix: TURBO_PREFIX
    });
    finalSource = res.content;
    fixes = res.fixes;
    compatStagedFiles = res.stagedFiles || {};
  }

  ctx.isChapterOnly = isChapterOnly;
  ctx.draftNotes = draftNotes;
  ctx.compatFixes = fixes;
  ctx.finalSource = finalSource;
  ctx._compatStagedFiles = compatStagedFiles;

  const hasSpaces = /\s/.test(path.basename(targetFile));
  const needsShadow = isChapterOnly || draftNotes.length > 0 || fixes.length > 0 || failedFonts.size > 0 || hasSpaces || Object.keys(compatStagedFiles).length > 0 || Boolean(ctx.bgStageCache) || finalSource !== baseSource;
  if (!needsShadow) {
    ctx.shadowWrap = null;
    return null;
  }

  const wrap = materializeShadowWrap(ctx, finalSource);
  if (ctx.bgStageCache && pack26 && typeof pack26.applyCachedPdfBackgroundsSync === 'function') {
    pack26.applyCachedPdfBackgroundsSync(ctx);
  }
  return wrap;
}

function finalizeShadowBuild(wrap, succeeded, projDir) {
  if (!wrap || wrap.finalized) return;
  wrap.finalized = true;
  try {
    if (succeeded && fs.existsSync(wrap.turboPdf)) {
      fs.copyFileSync(wrap.turboPdf, wrap.origPdf);
      if (fs.existsSync(wrap.turboSynctex)) {
        try { fs.copyFileSync(wrap.turboSynctex, wrap.origSynctex); } catch {}
      }
      // Persist ALL warm auxiliary files back to the real project jobname AND .lotusx-build/ for non-draft full builds!
      if (!wrap.isChapterOnly && !wrap.isDraft && projDir) {
        persistIntermediatesToCache(projDir, wrap.wrapperBase, wrap.rootBase);
      }
    }
  } catch {}
  cleanTurboFilesSync(wrap.wrapperDir);
}

function optimizeTectonicArgs(rawArgs, ctx) {
  const args = Array.isArray(rawArgs) ? [...rawArgs] : [];
  if (!ctx) return args;

  const caps = probeTectonicCaps();
  const isV2 = args[0] === '-X' && args[1] === 'compile';
  const insertPos = isV2 ? 2 : 0;

  const cleaned = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-r' || a === '--reruns') { i++; continue; }
    if (a.startsWith('--reruns=')) continue;
    if (a === '-Z' && args[i + 1] === 'continue-on-errors') { i++; continue; }
    if (a === '-C' || a === '--only-cached' || a === '-k' || a === '--keep-intermediates') continue;
    if (ctx.skipSynctex && (a === '--synctex' || a === '-Z' && args[i + 1] === 'synctex')) { if (a === '-Z') i++; continue; }
    cleaned.push(a);
  }

  if (ctx.shadowWrap) {
    const { rootRel, rootFull, wrapperRel, wrapperFull } = ctx.shadowWrap;
    const rootBase = path.basename(rootRel);
    for (let i = cleaned.length - 1; i >= 0; i--) {
      const a = cleaned[i];
      if (!a || a.startsWith('-')) continue;
      if (a === rootRel || path.basename(a) === rootBase || path.resolve(ctx.projDir, a) === path.resolve(rootFull)) {
        cleaned[i] = path.isAbsolute(a) ? wrapperFull : (a.includes('/') ? wrapperRel : path.basename(wrapperRel));
        break;
      }
    }
  }

  const extra = [];
  if (caps.keepIntermediates) extra.push('--keep-intermediates');
  if (ctx.useOfflineCache && caps.onlyCached) {
    extra.push('--only-cached');
    ctx.appliedOfflineCache = true;
  } else {
    ctx.appliedOfflineCache = false;
  }
  if (ctx.maxReruns !== null && ctx.maxReruns !== undefined && caps.reruns) {
    extra.push('--reruns', String(ctx.maxReruns));
    ctx.appliedSinglePass = ctx.maxReruns === 0;
  } else {
    ctx.appliedSinglePass = false;
  }
  if (ctx.useContinueOnErrors && caps.continueOnErrors) {
    extra.push('-Z', 'continue-on-errors');
    ctx.appliedContinueOnErrors = true;
  }

  const loggedFlags = [...extra];
  if (cleaned.includes('--synctex')) loggedFlags.push('--synctex');
  ctx.lastOptFlags = loggedFlags;

  cleaned.splice(insertPos, 0, ...extra);
  return cleaned;
}

function extractOutDirFromArgs(args, defaultDir) {
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '-o' || args[i] === '--outdir') && args[i + 1]) return args[i + 1];
    if (args[i].startsWith('--outdir=')) return args[i].slice(9);
  }
  return defaultDir;
}

const NET_ERR_RE = /(?:error sending request for url|failed to lookup address|could not resolve host|temporary failure in name resolution|dns error|network is unreachable|no route to host|connection refused|connection timed out|operation timed out|error trying to connect|tcp connect error|tls handshake|failed to fetch[^\n]*bundle|unable to open[^\n]*bundle|cannot download|reqwest|hyper::error)/i;
const CACHE_ONLY_ERR_RE = /(?:cache-only mode|cannot use the network|not in the cache|not in cache|only-cached|failed to open[^\n]*bundle|unable to retrieve|cannot open bundle|generating format[^\n]*failed|cannot find format|need to download|could not open[^\n]*bundle)/i;
const TEX_PKG_EXT_RE = /\.(?:sty|cls|def|fd|tfm|cfg|bst|clo|enc|map|otf|ttf|pfb|vf|fmt|ldf|bbx|cbx|lbx|dbx|mf|dtx|ins|code\.tex)$/i;

function detectMissingTexPackages(logText) {
  const txt = String(logText || '');
  const isNetworkError = NET_ERR_RE.test(txt);
  const isCacheMissText = CACHE_ONLY_ERR_RE.test(txt);
  const found = new Set();

  let m;
  const fileNotFoundRe = /File [`']([^'`\r\n]+)['`] not found/gi;
  while ((m = fileNotFoundRe.exec(txt))) {
    const name = m[1].trim();
    if (TEX_PKG_EXT_RE.test(name)) found.add(name);
  }

  const cantFindRe = /I can't find file [`']([^'`\r\n]+)['`]/gi;
  while ((m = cantFindRe.exec(txt))) {
    const name = m[1].trim();
    if (TEX_PKG_EXT_RE.test(name)) found.add(name);
  }

  const cannotFindRe = /cannot (?:find|open) (?:file|font|bundle) [`'"]?([^'`"\s\r\n]+)[`'"]?/gi;
  while ((m = cannotFindRe.exec(txt))) {
    const name = m[1].trim();
    if (TEX_PKG_EXT_RE.test(name) || /bundle/i.test(m[0])) found.add(name);
  }

  const tfmRe = /Font [^=\r\n]+?=([^\s\r\n]+)[^\r\n]*not loadable[^\r\n]*(?:TFM|metric|not found)/gi;
  while ((m = tfmRe.exec(txt))) {
    const name = m[1].trim();
    if (name) found.add(name + ' (font)');
  }

  if (isNetworkError || isCacheMissText) {
    const dlRe = /downloading\s+([^\s\r\n]+)/gi;
    while ((m = dlRe.exec(txt))) {
      const name = m[1].trim().replace(/[.,:;)]+$/, '');
      if (name && name.length < 80) found.add(name);
    }
    const fmtRe = /generating format [`"]?([^\s`"\r\n]+)[`"]?/gi;
    while ((m = fmtRe.exec(txt))) {
      const name = m[1].trim();
      if (name) found.add(name + ' (format)');
    }
  }

  const missingResources = [...found].slice(0, 12);
  const isCacheMiss = isCacheMissText || missingResources.length > 0;
  return { isCacheMiss, isNetworkError, missingResources };
}

async function checkInternetQuick() {
  if (deps && typeof deps.checkInternetReachable === 'function') {
    try {
      const st = await deps.checkInternetReachable(true, 1800);
      return Boolean(st && st.online);
    } catch {}
  }
  return true;
}

async function decideRetryActionAsync(ctx, logText) {
  const caps = probeTectonicCaps();
  const flagMatch = String(logText || '').match(/(?:unexpected argument|unrecognized option|Found argument|unknown option)[^\n]*(--reruns|--only-cached|--keep-intermediates)/i);
  if (flagMatch) {
    const flag = flagMatch[1].toLowerCase();
    if (flag === '--reruns' && caps.reruns) { caps.reruns = false; return 'flag-retry'; }
    if (flag === '--only-cached' && caps.onlyCached) { caps.onlyCached = false; return 'flag-retry'; }
    if (flag === '--keep-intermediates' && caps.keepIntermediates) { caps.keepIntermediates = false; return 'flag-retry'; }
  }
  const miss = detectMissingTexPackages(logText);

  if (ctx.appliedOfflineCache && (miss.isCacheMiss || miss.isNetworkError)) {
    const online = await checkInternetQuick();
    if (!online) {
      ctx.needsOnline = true;
      ctx.missingResources = miss.missingResources;
      ctx.offlineReason = 'Some LaTeX packages or fonts required by this document are not cached on this device yet.';
      return null;
    }
    ctx.useOfflineCache = false;
    ctx.appliedOfflineCache = false;
    ctx._cacheMissResources = miss.missingResources;
    return 'online-retry';
  }

  if (!ctx.appliedOfflineCache && miss.isNetworkError) {
    ctx.needsOnline = true;
    ctx.missingResources = [...new Set([...(ctx._cacheMissResources || []), ...miss.missingResources])].slice(0, 12);
    ctx.offlineReason = 'Tectonic tried to download required LaTeX packages, but this device appears to be offline.';
    return null;
  }

  if (!ctx.appliedOfflineCache && miss.missingResources.length > 0) {
    const online = await checkInternetQuick();
    if (!online) {
      ctx.needsOnline = true;
      ctx.missingResources = miss.missingResources;
      ctx.offlineReason = 'Some LaTeX packages are not cached locally and require an internet connection once.';
      return null;
    }
  }

  if (ctx.compatEnabled) {
    const missingFont = extractMissingFontFromLog(logText);
    if (missingFont && !ctx.failedFonts.has(missingFont)) {
      ctx.failedFonts.add(missingFont);
      prepareShadowBuild(ctx);
      return 'font-retry';
    }
  }
  if (ctx.compatEnabled && !ctx.useContinueOnErrors && caps.continueOnErrors && /halted on potentially-recoverable error/i.test(logText) && !/Unable to load picture|Image inclusion failed/i.test(logText)) {
    ctx.useContinueOnErrors = true;
    ctx.compatFixes = [...new Set([...(ctx.compatFixes || []), 'engine: enabled recoverable-error tolerance'])];
    return 'tolerant-retry';
  }
  return null;
}

function runPdflatexSequence(ctx, baseArgs, opts, origSpawn, onDone) {
  const cwd = (opts && opts.cwd) || ctx.projDir;
  const outDir = extractOutDirFromArgs(baseArgs, cwd);
  const texArg = ctx.shadowWrap
    ? (ctx.shadowWrap.wrapperRel.includes('/') ? ctx.shadowWrap.wrapperRel : path.basename(ctx.shadowWrap.wrapperRel))
    : ctx.targetFile;
  const pdfArgs = ['-interaction=nonstopmode', '-file-line-error', '-synctex=1', `-output-directory=${outDir}`, texArg];

  const logs = [];
  let killed = false;
  let currentChild = null;
  let passes = 0;

  const runOne = (cmd, args, cb) => {
    if (killed) return cb(1, '');
    const child = origSpawn.call(cp, cmd, args, opts);
    currentChild = child;
    const chunks = [];
    if (child.stdout) child.stdout.on('data', d => chunks.push(Buffer.isBuffer(d) ? d : Buffer.from(String(d))));
    if (child.stderr) child.stderr.on('data', d => chunks.push(Buffer.isBuffer(d) ? d : Buffer.from(String(d))));
    child.on('error', err => cb(1, String(err.message || err)));
    child.on('close', code => cb(code, Buffer.concat(chunks).toString('utf8')));
  };

  const finish = (code) => {
    ctx.passesRun = passes;
    onDone(code, logs.join('\n'));
  };

  // Pass 1
  passes++;
  runOne('pdflatex', pdfArgs, (code1, out1) => {
    logs.push(out1);
    if (code1 !== 0 || killed) return finish(code1);

    const jobBase = texArg.replace(/\.tex$/i, '');
    const auxPath = path.resolve(outDir, path.basename(jobBase) + '.aux');
    const bblPath = path.resolve(outDir, path.basename(jobBase) + '.bbl');
    let needsBib = false;
    try {
      if (cliCaps.hasBibtex && fs.existsSync(auxPath)) {
        const auxTxt = fs.readFileSync(auxPath, 'utf8');
        if (/\\bibdata\{/.test(auxTxt) && (!fs.existsSync(bblPath) || ctx.compileMode === 'full')) {
          needsBib = true;
        }
      }
    } catch {}

    const needsRerun = !ctx.useSinglePass && (/Rerun to get|Label\(s\) may have changed|Rerun LaTeX/i.test(out1) || ctx.auxWasCold || ctx.compileMode === 'full');

    const doPass2 = (afterBib) => {
      passes++;
      runOne('pdflatex', pdfArgs, (code2, out2) => {
        logs.push(out2);
        if (code2 !== 0 || killed) return finish(code2);
        if (afterBib && /Rerun to get|Label\(s\) may have changed/i.test(out2)) {
          passes++;
          return runOne('pdflatex', pdfArgs, (code3, out3) => {
            logs.push(out3);
            finish(code3);
          });
        }
        finish(0);
      });
    };

    if (needsBib) {
      runOne('bibtex', [path.basename(jobBase)], () => doPass2(true));
    } else if (needsRerun) {
      doPass2(false);
    } else {
      finish(0);
    }
  });

  return {
    kill(sig) {
      killed = true;
      if (currentChild && !currentChild.killed) { try { currentChild.kill(sig); } catch {} }
    }
  };
}

function patchChildProcess() {
  if (cpPatched) return;
  cpPatched = true;
  probeTectonicCaps();

  const origSpawn = cp.spawn;
  const origExecFile = cp.execFile;

  cp.spawn = function patchedSpawn(command, args, options) {
    const ctx = turboAls.getStore();
    if (isTectonicCmd(command)) command = TECTONIC_BIN;
    if (ctx && isTectonicCmd(command)) {
      let a = args, opts = options;
      if (a && !Array.isArray(a)) { opts = a; a = []; }
      const baseArgs = a || [];

      const prev = activeProcesses.get(ctx.project);
      if (prev) terminateActiveEntry(prev);

      const proxy = new EventEmitter();
      proxy.stdout = new PassThrough();
      proxy.stderr = new PassThrough();
      let activeHandle = null;
      let killedManually = false;

      proxy.kill = (sig) => {
        killedManually = true;
        ctx.cancelled = true;
        if (activeHandle && typeof activeHandle.kill === 'function') { try { activeHandle.kill(sig); } catch {} }
      };
      Object.defineProperty(proxy, 'killed', { get: () => killedManually });
      activeProcesses.set(ctx.project, { proc: proxy, ctx });

      const emitDone = (code, outText, errText) => {
        if (activeProcesses.get(ctx.project)?.proc === proxy) {
          activeProcesses.delete(ctx.project);
          activeProgress.delete(ctx.project);
        }
        if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, code === 0 && !ctx.cancelled, ctx.projDir);

        if (code === 0 && !ctx.cancelled) {
          const notes = [];
          notes.push(`engine=${ctx.actualEngine}`);
          if (ctx.appliedSinglePass) notes.push('1-pass');
          if (ctx.appliedOfflineCache) notes.push('offline-cache');
          if (ctx.draftNotes && ctx.draftNotes.length) notes.push(...ctx.draftNotes);
          if (ctx.compatFixes && ctx.compatFixes.length) notes.push(...ctx.compatFixes);
          proxy.stdout.write(`note: Turbo (${notes.join(' | ')})\n`);
        }
        if (outText) proxy.stdout.write(remapShadowLog(outText, ctx));
        if (errText) proxy.stderr.write(remapShadowLog(errText, ctx));
        proxy.stdout.end();
        proxy.stderr.end();
        setImmediate(() => {
          proxy.emit('exit', code, null);
          proxy.emit('close', code, null);
        });
      };

      const runTectonicAttempt = (attempt) => {
        ctx.actualEngine = 'tectonic';
        const optArgs = optimizeTectonicArgs(baseArgs, ctx);
        const child = origSpawn.call(cp, command, optArgs, opts);
        activeHandle = child;

        const outChunks = [];
        const errChunks = [];
        if (child.stdout) child.stdout.on('data', d => {
          const buf = Buffer.isBuffer(d) ? d : Buffer.from(String(d));
          outChunks.push(buf);
          updateProgressFromChunk(ctx.project, buf.toString('utf8'));
        });
        if (child.stderr) child.stderr.on('data', d => {
          const buf = Buffer.isBuffer(d) ? d : Buffer.from(String(d));
          errChunks.push(buf);
          updateProgressFromChunk(ctx.project, buf.toString('utf8'));
        });

        child.on('error', (err) => {
          if (activeProcesses.get(ctx.project)?.proc === proxy) {
            activeProcesses.delete(ctx.project);
            activeProgress.delete(ctx.project);
          }
          if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, false, ctx.projDir);
          proxy.stdout.end();
          proxy.stderr.end();
          proxy.emit('error', err);
        });

        child.on('close', async (code) => {
          const outStr = Buffer.concat(outChunks).toString('utf8');
          const errStr = Buffer.concat(errChunks).toString('utf8');
          const combined = outStr + '\n' + errStr;
          const runHits = combined.match(/(?:Running|Rerunning) TeX/g);
          ctx.passesRun = runHits ? runHits.length : (ctx.appliedSinglePass ? 1 : 2);
          const dlHits = combined.match(/note:\s+downloading\s+/gi);
          ctx.downloadedPkgs = (ctx.downloadedPkgs || 0) + (dlHits ? dlHits.length : 0);

          if (code !== 0 && !killedManually && !ctx.cancelled && attempt < 3) {
            const retryKind = await decideRetryActionAsync(ctx, combined);
            if (retryKind && !killedManually && !ctx.cancelled) return runTectonicAttempt(attempt + 1);
          }
          emitDone(code, outStr, errStr);
        });
      };

      if (ctx.tryPdflatexFirst) {
        ctx.actualEngine = 'pdflatex';
        activeHandle = runPdflatexSequence(ctx, baseArgs, opts, origSpawn, (code, outStr) => {
          if (code === 0 || killedManually || ctx.cancelled) return emitDone(code, outStr, '');
          // Missing package / font / unicode error in Termux TeX Live -> seamlessly fall back to Tectonic!
          if (/File [`'][^']+['] not found|Font .* not loadable|Unicode character|not found/i.test(outStr)) {
            ctx.pdflatexFallback = true;
            return runTectonicAttempt(0);
          }
          emitDone(code, outStr, '');
        });
      } else {
        runTectonicAttempt(0);
      }

      return proxy;
    }
    return origSpawn.call(this, command, args, options);
  };

  cp.execFile = function patchedExecFile(file, args, options, callback) {
    const ctx = turboAls.getStore();
    if (isTectonicCmd(file)) file = TECTONIC_BIN;
    if (ctx && isTectonicCmd(file)) {
      let a = [], opts = {}, cb = null;
      if (typeof args === 'function') cb = args;
      else if (Array.isArray(args)) {
        a = args;
        if (typeof options === 'function') cb = options;
        else { opts = options || {}; cb = callback; }
      } else if (args && typeof args === 'object') {
        opts = args;
        if (typeof options === 'function') cb = options;
      }

      const prev = activeProcesses.get(ctx.project);
      if (prev) terminateActiveEntry(prev);

      let activeHandle = null;

      const runTectonicExec = (attempt) => {
        ctx.actualEngine = 'tectonic';
        const optArgs = optimizeTectonicArgs(a, ctx);
        activeHandle = origExecFile.call(cp, file, optArgs, opts, async (err, stdout, stderr) => {
          const outRaw = String(stdout || '');
          const errRaw = String(stderr || '');
          const combined = outRaw + '\n' + errRaw;

          // Accurate pass & package-download telemetry for execFile builds
          const runHits = combined.match(/(?:Running|Rerunning) TeX/g);
          ctx.passesRun = runHits ? runHits.length : (ctx.appliedSinglePass ? 1 : 2);
          const dlHits = combined.match(/note:\s+downloading\s+/gi);
          ctx.downloadedPkgs = (ctx.downloadedPkgs || 0) + (dlHits ? dlHits.length : 0);

          if (err && !ctx.cancelled && attempt < 3) {
            const retryKind = await decideRetryActionAsync(ctx, combined);
            if (retryKind && !ctx.cancelled) return runTectonicExec(attempt + 1);
          }

          if (activeProcesses.get(ctx.project)?.proc === activeHandle) {
            activeProcesses.delete(ctx.project);
            activeProgress.delete(ctx.project);
          }
          if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, !err && !ctx.cancelled, ctx.projDir);

          const notes = [];
          if (!err && !ctx.cancelled) {
            notes.push(`engine=${ctx.actualEngine}`);
            if (ctx.appliedSinglePass) notes.push('1-pass');
            if (ctx.appliedOfflineCache) notes.push('offline-cache');
            if (ctx.draftNotes && ctx.draftNotes.length) notes.push(...ctx.draftNotes);
            if (ctx.compatFixes && ctx.compatFixes.length) notes.push(...ctx.compatFixes);
          }
          const prefixNote = notes.length ? `note: Turbo (${notes.join(' | ')})\n` : '';
          if (typeof cb === 'function') cb(err, prefixNote + remapShadowLog(outRaw, ctx), remapShadowLog(errRaw, ctx));
        });
        const existingProg = attempt > 0 ? activeProgress.get(ctx.project) : null;
        activeProgress.set(ctx.project, {
          phase: attempt > 0 ? 'Downloading packs...' : 'Starting',
          downloads: existingProg ? (existingProg.downloads || 0) : 0,
          lastLine: existingProg ? (existingProg.lastLine || '') : '',
          startedAt: existingProg ? existingProg.startedAt : Date.now()
        });
        if (activeHandle && activeHandle.stdout) activeHandle.stdout.on('data', d => updateProgressFromChunk(ctx.project, d.toString()));
        if (activeHandle && activeHandle.stderr) activeHandle.stderr.on('data', d => updateProgressFromChunk(ctx.project, d.toString()));
        activeProcesses.set(ctx.project, { proc: activeHandle, ctx });
      };

      if (ctx.tryPdflatexFirst) {
        ctx.actualEngine = 'pdflatex';
        activeProgress.set(ctx.project, { phase: 'Typesetting', downloads: 0, lastLine: '', startedAt: Date.now() });
        activeHandle = runPdflatexSequence(ctx, a, opts, origSpawn, (code, outStr) => {
          if (activeProcesses.get(ctx.project)?.proc === activeHandle) {
            activeProcesses.delete(ctx.project);
            activeProgress.delete(ctx.project);
          }
          if (code === 0 && !ctx.cancelled) {
            if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, true, ctx.projDir);
            return typeof cb === 'function' && cb(null, remapShadowLog(outStr, ctx), '');
          }
          if (ctx.cancelled) {
            if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, false, ctx.projDir);
            return typeof cb === 'function' && cb(new Error('Compilation cancelled by user.'), remapShadowLog(outStr, ctx), '');
          }
          if (/File [`'][^']+['] not found|Font .* not loadable|Unicode character|not found/i.test(outStr)) {
            ctx.pdflatexFallback = true;
            return runTectonicExec(0);
          }
          if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, false, ctx.projDir);
          if (typeof cb === 'function') cb(new Error('pdflatex exited with code ' + code), remapShadowLog(outStr, ctx), '');
        });
        activeProcesses.set(ctx.project, { proc: activeHandle, ctx });
      } else {
        runTectonicExec(0);
      }
      return activeHandle;
    }
    return origExecFile.call(this, file, args, options, callback);
  };
}

function createTurboMiddleware() {
  return async function turboCompileMiddleware(req, res, next) {
    if (req.method !== 'POST' || !deps) return next();
    const m = req.path.match(/^\/api\/projects\/([^/]+)\/compile$/);
    if (!m) return next();

    const { PROJECTS_DIR, safeName, listFilesRecursive } = deps;
    const project = safeName(decodeURIComponent(m[1]));
    if (!project) return next();
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return next();

    const t0 = Date.now();
    const body = req.body || {};
    const forceFull = Boolean(body.forceFull);
    const rawMode = String(body.compileMode || '').toLowerCase();
    const compileMode = forceFull
      ? 'full'
      : (rawMode === 'fast'
          ? 'smart'
          : (['smart', 'draft', 'full'].includes(rawMode) ? rawMode : ((body.chapterOnly ? 'draft' : 'smart'))));
    const enginePref = ['auto', 'pdflatex', 'tectonic'].includes(body.enginePref) ? body.enginePref : 'auto';
    const allowOffline = body.offlineCache !== false;
    const compatEnabled = body.autoCompat !== false;
    const activeFile = String(body.activeFile || '').replace(/\\/g, '/').replace(/^\/+/, '');
    const cursorLine = parseInt(body.cursorLine, 10) || 0;
    let targetFile = String(body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');

    if (resolveCompileTarget) {
      try {
        const r = resolveCompileTarget(projDir, targetFile, listFilesRecursive);
        if (r && r.targetFile) targetFile = r.targetFile;
      } catch {}
    }

    const pState = getOrCreateProjState(project, projDir);
    const fingerprint = computeProjectFingerprint(projDir, listFilesRecursive);
    const isSubActive = Boolean(activeFile && normalizeTexRef(activeFile) !== normalizeTexRef(targetFile));
    const draftSlot = (compileMode === 'draft' && !isSubActive && pack26 && cursorLine > 0) ? pack26.detectDraftCursorSlot(projDir, targetFile, cursorLine) : '';
    const cacheKey = `${project}|${targetFile}|${compileMode}|${compileMode === 'draft' && isSubActive ? activeFile : (draftSlot || 'ALL')}|${enginePref}|${compatEnabled ? 'C1' : 'C0'}`;
    const targetBase = targetFile.replace(/\.tex$/i, '');
    const targetPdfFull = path.join(projDir, targetBase + '.pdf');
    const targetAuxFull = path.join(projDir, targetBase + '.aux');
    const targetNavFull = path.join(projDir, targetBase + '.nav');
    const targetBblFull = path.join(projDir, targetBase + '.bbl');

    // 1. ZERO-CHANGE INSTANT CACHE HIT (~5ms) — strictly only for cached SUCCESSFUL compiles!
    if (!forceFull && compileMode !== 'full') {
      const hit = compileCache.get(cacheKey);
      if (hit && hit.response && hit.response.ok === true && hit.fingerprint === fingerprint && lastRenderedKey.get(project) === cacheKey && fs.existsSync(targetPdfFull)) {
        const ms = Math.max(1, Date.now() - t0);
        pState.stats.cacheHits++;
        pState.stats.lastMs = ms;
        pState.stats.lastMode = 'Cached';
        const hitLog = String(hit.response.log || '');
        const hitHdr = `[LoTusX Compile] mode=${compileMode} (Cached) | engine=${pState.lastEngine || 'tectonic'} | flags=cache-hit | passes=0 | elapsed=${(ms / 1000).toFixed(2)}s\n`;
        return res.json({
          ...hit.response,
          log: hitLog.startsWith('[LoTusX Compile]') ? hitLog : hitHdr + hitLog,
          needsOnline: false,
          turbo: {
            durationMs: ms, cacheHit: true, modeLabel: 'Cached',
            compileMode, engine: pState.lastEngine || 'tectonic',
            chapterOnly: Boolean(hit.isChapterOnly), singlePass: false, offlineCached: true,
            compatFixes: hit.compatFixes || []
          }
        });
      }
    }

    // Restore persistent intermediates (.aux/.nav/.toc/.out/.bbl...) before validating warm state
    restoreIntermediatesFromCache(projDir, targetBase);

    const { pkgSig, preambleSig, structSig, isBeamer } = extractSignatures(projDir, targetFile, listFilesRecursive);
    let warmAux = false;
    try { warmAux = fs.existsSync(targetAuxFull) && fs.statSync(targetAuxFull).size > 0; } catch {}
    let warmNav = !isBeamer;
    if (isBeamer) {
      try { warmNav = fs.existsSync(targetNavFull) && fs.statSync(targetNavFull).size > 0; } catch { warmNav = false; }
    }
    let warmBbl = true;
    if (warmAux) {
      try {
        const auxTxt = fs.readFileSync(targetAuxFull, 'utf8');
        if (/\\bibdata\{|\\abx@aux@/.test(auxTxt)) {
          warmBbl = fs.existsSync(targetBblFull) && fs.statSync(targetBblFull).size > 0;
        }
      } catch {}
    }
    const hasValidIntermediates = warmAux && warmNav && warmBbl;
    const samePkgs = Boolean(pState.lastGoodPkgSig && pState.lastGoodPkgSig === pkgSig);
    const samePreamble = Boolean(pState.lastGoodPreambleSig && pState.lastGoodPreambleSig === preambleSig);
    const sameStruct = Boolean(pState.lastGoodStructSig && pState.lastGoodStructSig === structSig);
    const canSinglePass = compileMode === 'smart' && hasValidIntermediates && samePreamble && sameStruct;

    const ctx = {
      project,
      projDir,
      targetFile,
      activeFile,
      cursorLine,
      draftIsoLabel: '',
      compileMode,
      compatEnabled,
      failedFonts: new Set(),
      compatFixes: [],
      draftNotes: [],
      isChapterOnly: false,
      shadowWrap: null,
      auxWasCold: !hasValidIntermediates,
      warmAux,
      warmNav,
      isBeamer,
      lastOptFlags: [],
      // Always try local cache first when warm (even in Full mode) so offline compiling works seamlessly;
      // decideRetryActionAsync retries online automatically if online & a package is missing!
      useOfflineCache: allowOffline && (hasWarmTectonicCache() || samePkgs),
      // Smart/Fast: 1 pass (--reruns 0) when intermediates (.aux/.nav/.bbl) are valid & preamble+structure unchanged;
      // Draft: 1 pass + skip synctex; Full or changed/cold: uncapped multi-pass so refs/TOC/nav converge cleanly.
      useSinglePass: compileMode === 'draft' || canSinglePass,
      maxReruns: compileMode === 'draft' ? 0 : (canSinglePass ? 0 : null),
      skipSynctex: compileMode === 'draft',
      passesRun: 0,
      downloadedPkgs: 0,
      useContinueOnErrors: false,
      appliedOfflineCache: false,
      appliedSinglePass: false,
      appliedContinueOnErrors: false,
      tryPdflatexFirst: false,
      pdflatexFallback: false,
      actualEngine: 'tectonic',
      needsOnline: false,
      missingResources: [],
      offlineReason: ''
    };

    const prevProc = activeProcesses.get(project);
    if (prevProc) {
      activeProcesses.delete(project);
      activeProgress.delete(project);
      terminateActiveEntry(prevProc);
    }

    prepareShadowBuild(ctx);
    if (pack26 && typeof pack26.optimizePdfBackgrounds === 'function') {
      try { await pack26.optimizePdfBackgrounds(ctx, listFilesRecursive, materializeShadowWrap); }
      catch (err) { dbg('optimizePdfBackgrounds failed', err); }
    }

    // Auto-select pdflatex if installed in Termux and compatible with this document!
    const caps = probeTectonicCaps();
    if (caps.hasPdflatex && enginePref !== 'tectonic') {
      const compatForPdf = canUsePdflatexForSource(ctx.finalSource || '');
      if (enginePref === 'pdflatex' || (compatForPdf && !pState.preferTectonic)) {
        ctx.tryPdflatexFirst = true;
      }
    }

    const origJson = res.json.bind(res);
    res.json = (payload) => {
      const ms = Math.max(1, Date.now() - t0);
      if (ctx.shadowWrap) finalizeShadowBuild(ctx.shadowWrap, false, ctx.projDir);

      if (ctx.cancelled && payload && typeof payload === 'object') {
        payload.ok = false;
        payload.cancelled = true;
        const logStr = String(payload.log || '');
        if (!/cancelled by user/i.test(logStr)) {
          payload.log = (logStr ? logStr + '\n' : '') + 'Compilation cancelled by user.';
        }
      }

      // CRITICAL: Never treat failed compiles (ok: false / error / HTTP >= 400) as cacheable successes!
      const explicitFail = Boolean(payload && (payload.ok === false || payload.success === false || payload.error));
      const isOk = Boolean(
        !ctx.cancelled &&
        payload &&
        typeof payload === 'object' &&
        !explicitFail &&
        (payload.ok === true || payload.success === true) &&
        res.statusCode < 400 &&
        fs.existsSync(targetPdfFull)
      );

      const modeLabel = ctx.isChapterOnly
        ? 'Draft · Ch'
        : (compileMode === 'draft'
            ? (ctx.draftIsoLabel ? `Draft · ${ctx.draftIsoLabel}` : 'Draft')
            : (ctx.appliedSinglePass ? '1-Pass' : (compileMode === 'full' ? 'Full' : 'Smart')));

      const passesRun = ctx.passesRun || (ctx.appliedSinglePass ? 1 : 2);
      if (isOk) {
        verifiedCacheWarm = true;
        pState.lastGoodPkgSig = pkgSig;
        if (!ctx.isChapterOnly && compileMode !== 'draft') {
          pState.lastGoodPreambleSig = preambleSig;
          pState.lastGoodStructSig = structSig;
          if (!ctx.shadowWrap) {
            persistIntermediatesToCache(projDir, targetBase, targetBase);
          }
        }
        if (ctx.pdflatexFallback) pState.preferTectonic = true;
        pState.lastEngine = ctx.actualEngine;
        pState.lastStagedFiles = ctx.shadowWrap && ctx.shadowWrap.stagedFiles ? { ...ctx.shadowWrap.stagedFiles } : {};
        saveDiskState(projDir, pState);

        const st = pState.stats;
        st.totalBuilds++;
        st.lastMs = ms;
        st.lastMode = modeLabel;
        st.lastEngine = ctx.actualEngine;
        st.lastCompatFixes = [...(ctx.compatFixes || [])];
        st.bestMs = st.bestMs ? Math.min(st.bestMs, ms) : ms;
        st.recent.unshift({ ms, mode: modeLabel, engine: ctx.actualEngine, passes: passesRun, dl: ctx.downloadedPkgs || 0, ts: Date.now() });
        if (st.recent.length > 8) st.recent.pop();
        st.avgMs = Math.round(st.recent.reduce((a, b) => a + b.ms, 0) / st.recent.length);

        lastRenderedKey.set(project, cacheKey);
        if (compileCache.has(cacheKey)) compileCache.delete(cacheKey);
        compileCache.set(cacheKey, {
          fingerprint,
          response: { ...payload, ok: true },
          compatFixes: [...(ctx.compatFixes || [])],
          isChapterOnly: Boolean(ctx.isChapterOnly),
          ts: Date.now()
        });
        while (compileCache.size > 40) {
          const oldest = compileCache.keys().next().value;
          if (!oldest || oldest === cacheKey) break;
          compileCache.delete(oldest);
        }
      } else if (ctx.appliedOfflineCache && !ctx.cancelled) {
        pState.lastGoodPkgSig = null;
        saveDiskState(projDir, pState);
      }

      if (payload && typeof payload === 'object') {
        if (!ctx.cancelled) {
          const logStr = String(payload.log || '');
          if (!logStr.startsWith('[LoTusX Compile]')) {
            const flagsTxt = (ctx.lastOptFlags && ctx.lastOptFlags.length) ? ctx.lastOptFlags.join(' ') : 'default';
            const hdr = `[LoTusX Compile] mode=${compileMode} (${modeLabel}) | engine=${ctx.actualEngine} | flags=${flagsTxt} | passes=${passesRun} | warmAux=${ctx.warmAux ? 'yes' : 'no'}${ctx.isBeamer ? ` | warmNav=${ctx.warmNav ? 'yes' : 'no'}` : ''} | elapsed=${(ms / 1000).toFixed(2)}s\n`;
            payload.log = hdr + logStr;
          }
        }
        if (!isOk && !ctx.cancelled && ctx.needsOnline) {
          payload.needsOnline = true;
          payload.missingResources = Array.isArray(ctx.missingResources) ? ctx.missingResources.slice(0, 12) : [];
          payload.offlineReason = ctx.offlineReason || 'Additional LaTeX packages need to be downloaded while online.';
        } else {
          payload.needsOnline = false;
        }
        payload.turbo = {
          durationMs: ms,
          cacheHit: false,
          modeLabel,
          compileMode,
          engine: ctx.actualEngine,
          chapterOnly: Boolean(ctx.isChapterOnly),
          singlePass: Boolean(ctx.appliedSinglePass),
          offlineCached: Boolean(ctx.appliedOfflineCache),
          passes: passesRun,
          downloadedPkgs: ctx.downloadedPkgs || 0,
          compatFixes: [...(ctx.compatFixes || [])]
        };
      }
      return origJson(payload);
    };

    turboAls.run(ctx, () => next());
  };
}

function initPack21(app, injectedDeps) {
  deps = {
    ...injectedDeps,
    checkInternetReachable: app && app.locals ? app.locals.checkInternetReachable : null
  };
  probeTectonicCaps();

  app.post('/api/projects/:project/compile/cancel', (req, res) => {
    const project = deps.safeName(req.params.project);
    const cancelled = cancelProjectCompile(project);
    res.json({ ok: true, cancelled });
  });

  app.get('/api/projects/:project/compile-progress', (req, res) => {
    const project = deps.safeName(req.params.project);
    const active = activeProcesses.has(project);
    const prog = activeProgress.get(project) || null;
    res.json({ active, progress: prog });
  });

  app.get('/api/projects/:project/turbo-stats', (req, res) => {
    const project = deps.safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const projDir = path.join(deps.PROJECTS_DIR, project);
    const st = getOrCreateProjState(project, projDir).stats;
    res.json({
      caps: cliCaps,
      warmBundleCache: hasWarmTectonicCache(),
      stats: st
    });
  });

  app.post('/api/projects/:project/repair-prism-paths', (req, res) => {
    const project = deps.safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const projDir = path.join(deps.PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });

    const files = deps.listFilesRecursive(projDir).filter(f => !path.basename(f).startsWith(TURBO_PREFIX));
    const texFiles = files.filter(f => f.toLowerCase().endsWith('.tex'));
    const moved = [];

    for (const tf of texFiles) {
      let src = '';
      try { src = stripComments(fs.readFileSync(path.join(projDir, tf), 'utf8')); } catch { continue; }
      const re = /\\(include|input|subfile)\s*\{([^}]+)\}/g;
      let m;
      while ((m = re.exec(src))) {
        const arg = m[2].trim().replace(/\\/g, '/').replace(/^\.\//, '');
        if (!arg.includes('/')) continue;
        const desiredRel = arg.toLowerCase().endsWith('.tex') ? arg : arg + '.tex';
        const desiredFull = deps.resolveInProject(project, desiredRel);
        if (!desiredFull || fs.existsSync(desiredFull)) continue;

        const hit = resolveTexIncludePath(arg, tf, files);
        if (hit && hit.flattened) {
          const srcFull = path.join(projDir, hit.rel);
          if (fs.existsSync(srcFull)) {
            fs.mkdirSync(path.dirname(desiredFull), { recursive: true });
            fs.renameSync(srcFull, desiredFull);
            moved.push({ from: hit.rel, to: desiredRel });
          }
        }
      }
    }
    res.json({ ok: true, moved });
  });

  app.post('/api/projects/:project/turbo-clear-cache', (req, res) => {
    const project = deps.safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const projDir = path.join(deps.PROJECTS_DIR, project);
    clearProjectCompileCache(project, projDir);
    res.json({ ok: true });
  });
}

module.exports = {
  patchChildProcess,
  createTurboMiddleware,
  initPack21,
  remapShadowLog,
  cancelProjectCompile,
  killAllActiveProcesses,
  clearProjectCompileCache,
  detectMissingTexPackages
};
