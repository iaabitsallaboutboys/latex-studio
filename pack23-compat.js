const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const { splitLineComment, readBalanced } = require('./lib/tex-utils');
const { createLogger } = require('./lib/debug');
const dbg = createLogger('compat');

const RTL_LANG_RE = /\b(?:arabic|hebrew|persian|farsi|urdu|syriac|kurdish|pashto|yiddish)\b/i;
const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.pdf', '.eps', '.svg'];
const IMAGE_EXT_RE = /\.(png|jpg|jpeg|pdf|eps|svg)$/i;

const FONT_ALIAS_MAP = {
  'times new roman': 'TeX Gyre Termes',
  'times': 'TeX Gyre Termes',
  'liberation serif': 'TeX Gyre Termes',
  'nimbus roman': 'TeX Gyre Termes',
  'arial': 'TeX Gyre Heros',
  'helvetica': 'TeX Gyre Heros',
  'helvetica neue': 'TeX Gyre Heros',
  'liberation sans': 'TeX Gyre Heros',
  'calibri': 'TeX Gyre Heros',
  'carlito': 'TeX Gyre Heros',
  'aptos': 'TeX Gyre Heros',
  'segoe ui': 'TeX Gyre Heros',
  'inter': 'TeX Gyre Heros',
  'roboto': 'TeX Gyre Heros',
  'noto sans': 'TeX Gyre Heros',
  'open sans': 'TeX Gyre Heros',
  'lato': 'TeX Gyre Heros',
  'georgia': 'TeX Gyre Pagella',
  'cambria': 'TeX Gyre Pagella',
  'palatino': 'TeX Gyre Pagella',
  'palatino linotype': 'TeX Gyre Pagella',
  'book antiqua': 'TeX Gyre Pagella',
  'noto serif': 'TeX Gyre Pagella',
  'garamond': 'TeX Gyre Pagella',
  'bookman old style': 'TeX Gyre Bonum',
  'century schoolbook': 'TeX Gyre Schola',
  'courier new': 'TeX Gyre Cursor',
  'courier': 'TeX Gyre Cursor',
  'consolas': 'TeX Gyre Cursor',
  'menlo': 'TeX Gyre Cursor',
  'monaco': 'TeX Gyre Cursor',
  'jetbrains mono': 'TeX Gyre Cursor',
  'noto sans mono': 'TeX Gyre Cursor'
};

let installedFontsCache = null;

function getInstalledFonts() {
  if (installedFontsCache) return installedFontsCache;
  const set = new Set();
  try {
    const out = cp.execFileSync('fc-list', [':', 'family'], {
      timeout: 2500,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    for (const line of String(out || '').split(/\r?\n/)) {
      for (const fam of line.split(',')) {
        const clean = fam.trim().toLowerCase();
        if (clean) set.add(clean);
      }
    }
  } catch (err) {
    dbg('fc-list font probe failed', err);
  }
  installedFontsCache = set;
  return set;
}

function cleanOptList(opts) {
  return String(opts || '')
    .replace(/,\s*,+/g, ',')
    .replace(/^\s*,\s*|\s*,\s*$/g, '')
    .trim();
}

function defaultFallbackForSlot(slot) {
  const s = String(slot || '').toLowerCase();
  if (s === 'sf' || s === 'sans') return 'Latin Modern Sans';
  if (s === 'tt' || s === 'mono') return 'Latin Modern Mono';
  return 'Latin Modern Roman';
}

// Detect mismatched image header (e.g. JPEG saved with .png extension)
function detectRealImageExt(fullPath) {
  try {
    const fd = fs.openSync(fullPath, 'r');
    const buf = Buffer.alloc(12);
    const n = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (n < 4) return null;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return '.pdf';
    if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf.slice(8, 12).toString('ascii') === 'WEBP') return '.webp';
  } catch (err) {
    dbg(`detectRealImageExt failed: ${fullPath}`, err);
  }
  return null;
}

// Universal resolver for \include / \input / \subfile
function resolveTexIncludePath(targetArg, fromRel, projectFiles) {
  const clean = String(targetArg || '').trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!clean) return null;

  const files = (projectFiles || []).map(f => String(f).replace(/\\/g, '/'));
  const exactSet = new Set(files);
  const lowerMap = new Map(files.map(f => [f.toLowerCase(), f]));
  const baseDir = fromRel ? path.posix.dirname(fromRel) : '';

  const exactCands = [clean, clean + '.tex'];
  if (baseDir && baseDir !== '.') {
    exactCands.push(path.posix.join(baseDir, clean), path.posix.join(baseDir, clean + '.tex'));
  }
  for (const c of exactCands) {
    if (exactSet.has(c)) return { rel: c, flattened: false, needsRewrite: false };
  }
  for (const c of exactCands) {
    const hit = lowerMap.get(c.toLowerCase());
    if (hit) return { rel: hit, flattened: false, needsRewrite: true }; // case-mismatch fix
  }

  // Prism flattened formats (chapters/01.tex -> chapters-01.tex or chapters_01.tex)
  const flatCands = [];
  if (clean.includes('/')) {
    const dash = clean.replace(/\//g, '-');
    const under = clean.replace(/\//g, '_');
    flatCands.push(dash, dash + '.tex', under, under + '.tex');
    if (baseDir && baseDir !== '.') {
      flatCands.push(path.posix.join(baseDir, dash), path.posix.join(baseDir, dash + '.tex'));
    }
  }
  for (const c of flatCands) {
    const hit = lowerMap.get(c.toLowerCase());
    if (hit) return { rel: hit, flattened: true, needsRewrite: true };
  }

  // Subfolder or unique basename fallback
  const wantBase = path.posix.basename(clean).replace(/\.tex$/i, '').toLowerCase();
  const baseMatches = files.filter(f => {
    if (!f.toLowerCase().endsWith('.tex')) return false;
    const b = path.posix.basename(f).replace(/\.tex$/i, '').toLowerCase();
    return b === wantBase || b.endsWith('-' + wantBase) || b.endsWith('_' + wantBase);
  });
  if (baseMatches.length === 1) {
    return { rel: baseMatches[0], flattened: true, needsRewrite: true };
  }

  return null;
}

// Universal resolver for \includegraphics, \bibliography, \addbibresource (subfolders, case-insensitive, flattened, extensionless)
function resolveProjectAsset(targetArg, fromRel, projectFiles, exts = IMAGE_EXTS) {
  const clean = String(targetArg || '').trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!clean || clean.includes('\\')) return null;

  const files = (projectFiles || []).map(f => String(f).replace(/\\/g, '/'));
  const exactSet = new Set(files);
  const lowerMap = new Map(files.map(f => [f.toLowerCase(), f]));
  const baseDir = fromRel ? path.posix.dirname(fromRel) : '';
  const hasExt = /\.[a-z0-9]{2,5}$/i.test(clean);
  const extList = hasExt ? [''] : ['', ...exts];

  const cands = [];
  for (const ext of extList) {
    cands.push(clean + ext);
    if (baseDir && baseDir !== '.') cands.push(path.posix.join(baseDir, clean + ext));
  }

  // 1. Exact case match (already works natively!)
  for (const c of cands) {
    if (exactSet.has(c)) return { rel: c, needsRewrite: false, reason: 'exact' };
  }

  // 2. Case-insensitive exact match (Android/Linux ext4 fix)
  for (const c of cands) {
    const hit = lowerMap.get(c.toLowerCase());
    if (hit) return { rel: hit, needsRewrite: true, reason: 'case' };
  }

  // 3. Prism-flattened match (figures/logo.png -> figures-logo.png)
  if (clean.includes('/')) {
    const dash = clean.replace(/\//g, '-');
    const under = clean.replace(/\//g, '_');
    for (const ext of extList) {
      for (const fc of [dash + ext, under + ext]) {
        const hit = lowerMap.get(fc.toLowerCase());
        if (hit) return { rel: hit, needsRewrite: true, reason: 'flattened' };
      }
    }
  }

  // 4. Search ALL project subdirectories (fixes dejillo_proposal_defense_source/msu_logo.png, figures/, images/, etc.!)
  const wantFileLower = path.posix.basename(clean).toLowerCase();
  const wantStemLower = wantFileLower.replace(/\.[a-z0-9]{2,5}$/i, '');

  const subMatches = files.filter(f => {
    const fl = f.toLowerCase();
    const b = path.posix.basename(fl);
    const stem = b.replace(/\.[a-z0-9]{2,5}$/i, '');
    if (hasExt) return b === wantFileLower || b.endsWith('-' + wantFileLower) || b.endsWith('_' + wantFileLower);
    return (stem === wantStemLower || stem.endsWith('-' + wantStemLower) || stem.endsWith('_' + wantStemLower)) && exts.some(e => fl.endsWith(e));
  });

  if (subMatches.length >= 1) {
    // Prefer exact basename match first, then shortest path
    subMatches.sort((a, b) => {
      const aExact = path.posix.basename(a).toLowerCase() === wantFileLower ? 0 : 1;
      const bExact = path.posix.basename(b).toLowerCase() === wantFileLower ? 0 : 1;
      return (aExact - bExact) || (a.length - b.length);
    });
    return { rel: subMatches[0], needsRewrite: true, reason: 'subfolder' };
  }

  return null;
}

function makeRelFromShadowDir(projDir, shadowDir, targetRel) {
  if (!projDir || !shadowDir) return targetRel;
  const fullTarget = path.join(projDir, targetRel);
  return path.relative(shadowDir, fullTarget).replace(/\\/g, '/');
}

const LEGACY_UNICODE_PUNCT_RE = /[\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u00A0]/g;
const LEGACY_UNICODE_PUNCT_MAP = {
  '\u2013': '--',
  '\u2014': '---',
  '\u2018': '`',
  '\u2019': "'",
  '\u201C': '``',
  '\u201D': "''",
  '\u2026': '\\ldots{}',
  '\u00A0': '~'
};
const VERBATIM_ENV_RE = /(?:verbatim\*?|lstlisting|minted|Verbatim|BVerbatim|LVerbatim)/;
const PROTECTED_PATH_CMD_RE = /\\(?:includepdf|includegraphics|input|include|subfile|bibliography|addbibresource|url|href|label|ref|eqref|pageref|cite[a-z]*|hyperref)\*?(?:\s*<[^>]*>|\s*\[[^\]]*\])*\s*\{/g;

function replaceUnicodePunctSegment(seg) {
  return seg.replace(LEGACY_UNICODE_PUNCT_RE, (ch) => LEGACY_UNICODE_PUNCT_MAP[ch] || ch);
}

function mapLegacyUnicodePunctuation(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  let inVerbatim = null;
  let changed = false;

  const outLines = lines.map((line) => {
    if (inVerbatim) {
      const endRe = new RegExp(`\\\\end\\s*\\{\\s*${inVerbatim.replace('*', '\\*')}\\s*\\}`);
      if (endRe.test(line)) inVerbatim = null;
      return line;
    }

    const [codePart, commentPart] = splitLineComment(line);
    if (!codePart) return line;

    const begM = codePart.match(new RegExp(`\\\\begin\\s*\\{\\s*(${VERBATIM_ENV_RE.source})\\s*\\}`));
    if (begM) {
      const env = begM[1];
      const endSameLine = new RegExp(`\\\\end\\s*\\{\\s*${env.replace('*', '\\*')}\\s*\\}`).test(codePart.slice(begM.index + begM[0].length));
      if (!endSameLine) inVerbatim = env;
      return line;
    }

    if (!LEGACY_UNICODE_PUNCT_RE.test(codePart)) return line;
    LEGACY_UNICODE_PUNCT_RE.lastIndex = 0;

    let res = '';
    let last = 0;
    PROTECTED_PATH_CMD_RE.lastIndex = 0;
    let m;
    while ((m = PROTECTED_PATH_CMD_RE.exec(codePart))) {
      const braceStart = m.index + m[0].length - 1;
      res += replaceUnicodePunctSegment(codePart.slice(last, braceStart + 1));
      const blk = readBalanced(codePart, braceStart, '{', '}');
      if (blk) {
        res += blk.content + '}';
        last = blk.end;
        PROTECTED_PATH_CMD_RE.lastIndex = blk.end;
      } else {
        last = braceStart + 1;
      }
    }
    res += replaceUnicodePunctSegment(codePart.slice(last));

    if (res !== codePart) changed = true;
    return res + commentPart;
  });

  return { content: outLines.join('\n'), changed };
}

function applyCompatShims(rawTex, failedFontsSet = new Set(), envOpts = {}) {
  let out = String(rawTex || '');
  const fixes = envOpts._sharedFixes || [];
  const installed = getInstalledFonts();
  const failedLower = new Set([...failedFontsSet].map(f => String(f || '').trim().toLowerCase()));
  const {
    projDir = '',
    rootRel = '',
    currentRel = rootRel,
    projectFiles = null,
    shadowPrefix = '_turbo_',
    isRoot = true,
    _state = { incIdx: 0, imgIdx: 0, stagedMap: new Map(), stagedToReal: new Map(), visited: new Set(), isLegacyFontDoc: false }
  } = envOpts || {};

  const rootDirPosix = rootRel ? path.posix.dirname(rootRel) : '.';
  const shadowDir = projDir ? (rootDirPosix === '.' ? projDir : path.join(projDir, rootDirPosix)) : '';

  const recordFix = (msg) => {
    if (!fixes.includes(msg)) fixes.push(msg);
  };

  if (isRoot) {
    const strippedRoot = out.split(/\r?\n/).map(ln => splitLineComment(ln)[0]).join('\n');
    const hasUnicodeFontPkg =
      /\\usepackage(?:\[[^\]]*\])?\{[^}]*\b(?:fontspec|polyglossia|xeCJK|unicode-math)\b/.test(strippedRoot) ||
      /\\(?:setmainfont|setsansfont|setmonofont|babelfont)\b/.test(strippedRoot);
    _state.isLegacyFontDoc = !hasUnicodeFontPkg;

    // 1. Fix babel LuaTeX-only bidi=basic / bidi=bidi-l / bidi=bidi-r
    out = out.replace(/\\usepackage\s*\[([\s\S]*?)\]\s*\{babel\}/g, (match, opts) => {
      if (!/\bbidi\s*=\s*(?:basic(?:-r)?|bidi-[lr])\b/i.test(opts)) return match;
      if (RTL_LANG_RE.test(opts)) {
        const next = opts.replace(/\bbidi\s*=\s*(?:basic(?:-r)?|bidi-[lr])\b/gi, 'bidi=default');
        recordFix('babel: bidi=basic → bidi=default (XeTeX)');
        return `\\usepackage[${next}]{babel}`;
      }
      const next = cleanOptList(opts.replace(/\bbidi\s*=\s*(?:basic(?:-r)?|bidi-[lr])\b/gi, ''));
      recordFix('babel: removed LuaTeX-only bidi=basic');
      return next ? `\\usepackage[${next}]{babel}` : '\\usepackage{babel}';
    });

    // 2. Strip LuaTeX-only onchar=... inside \babelprovide[...]
    out = out.replace(/\\babelprovide\s*\[([\s\S]*?)\]\s*\{([^}]+)\}/g, (match, opts, lang) => {
      if (!/\bonchar\s*=/i.test(opts)) return match;
      const next = cleanOptList(opts.replace(/\bonchar\s*=\s*[^,\]]+/gi, ''));
      recordFix('babelprovide: removed LuaTeX-only onchar option');
      return next ? `\\babelprovide[${next}]{${lang}}` : `\\babelprovide{${lang}}`;
    });

    // 3. Disable LuaTeX-only packages under XeTeX
    out = out.replace(/^([ \t]*)(\\usepackage(?:\[[^\]]*\])?\{\s*(?:luacode|luatex85|luaotfload|luatexbase|selnolig|emoji|epstopdf)\s*\})/gm, (match, ind, cmd) => {
      recordFix(`disabled non-XeTeX package: ${cmd.match(/\{([^}]+)\}/)?.[1]?.trim()}`);
      return `${ind}% [Auto-Compat XeTeX] ${cmd}`;
    });

    // 4a. Disable pdfLaTeX-only \DeclareUnicodeCharacter (XeTeX handles UTF-8 natively)
    out = out.replace(/^([ \t]*)(\\DeclareUnicodeCharacter\s*\{[^}]+\}\s*\{[^\n]*)/gm, (match, ind, cmd) => {
      recordFix('skipped pdfTeX-only \\DeclareUnicodeCharacter (native UTF-8 in XeTeX)');
      return `${ind}% [Auto-Compat XeTeX] ${cmd}`;
    });

    // 4. Disable pdfLaTeX-only primitives (\pdfoutput, \pdfglyphtounicode, \input{glyphtounicode})
    out = out.replace(/^([ \t]*)(\\(?:pdfoutput|pdfgentounicode|pdfglyphtounicode)\b[^\n]*|\\input\s*\{glyphtounicode\})/gm, (match, ind, cmd) => {
      recordFix('disabled pdfLaTeX-only primitive');
      return `${ind}% [Auto-Compat XeTeX] ${cmd}`;
    });

    // 5. Strip incompatible pdftex/dvips driver flags on graphicx/hyperref/xcolor/geometry
    out = out.replace(/\\usepackage\s*\[([\s\S]*?)\]\s*\{(graphicx|graphics|hyperref|xcolor|color|geometry)\}/g, (match, opts, pkg) => {
      if (!/\b(?:pdftex|dvips|dvipdfm)\b/i.test(opts)) return match;
      const next = cleanOptList(opts.replace(/\b(?:pdftex|dvips|dvipdfm)\b/gi, ''));
      recordFix(`${pkg}: stripped incompatible pdfTeX/dvips driver option`);
      return next ? `\\usepackage[${next}]{${pkg}}` : `\\usepackage{${pkg}}`;
    });

    // 6. Disable redundant [utf8]{inputenc} when fontspec is loaded
    if (/\\usepackage(?:\[[^\]]*\])?\{[^}]*\bfontspec\b/.test(out)) {
      out = out.replace(/^([ \t]*)(\\usepackage\s*\[\s*utf8x?\s*\]\s*\{inputenc\})/gm, (match, ind, cmd) => {
        recordFix('skipped [utf8]{inputenc} (native UTF-8 in XeTeX)');
        return `${ind}% [Auto-Compat XeTeX] ${cmd}`;
      });
    }

    // 7. Disable microtype expansion=true (not supported in XeTeX)
    out = out.replace(/\\usepackage\s*\[([\s\S]*?)\]\s*\{microtype\}/g, (match, opts) => {
      if (!/\bexpansion\s*=\s*true\b/i.test(opts)) return match;
      recordFix('microtype: expansion=true → false (XeTeX)');
      return `\\usepackage[${opts.replace(/\bexpansion\s*=\s*true\b/gi, 'expansion=false')}]{microtype}`;
    });

    // 8. Resolve missing desktop fonts
    const resolveFontReplacement = (rawFontName, slot) => {
      const clean = String(rawFontName || '').trim();
      const low = clean.toLowerCase();
      if (!clean || /\.(?:otf|ttf)$/i.test(clean)) return { action: 'keep', font: clean };
      if (failedLower.has(low)) {
        if (/^(?:tex gyre|latin modern)/i.test(clean)) return { action: 'disable', font: clean };
        const fb = defaultFallbackForSlot(slot);
        return failedLower.has(fb.toLowerCase()) ? { action: 'disable', font: clean } : { action: 'replace', font: fb };
      }
      if (installed.size > 0 && installed.has(low)) return { action: 'keep', font: clean };
      if (low in FONT_ALIAS_MAP) {
        const target = FONT_ALIAS_MAP[low];
        if (failedLower.has(target.toLowerCase())) {
          const fb = defaultFallbackForSlot(slot);
          return failedLower.has(fb.toLowerCase()) ? { action: 'disable', font: clean } : { action: 'replace', font: fb };
        }
        return { action: 'replace', font: target };
      }
      return { action: 'keep', font: clean };
    };

    out = out.replace(
      /^([ \t]*)(\\babelfont(?:\s*\[[^\]]*\])?\s*\{\s*(rm|sf|tt)\s*\}(?:\s*\[[^\]]*\])?\s*\{)([^}]+)(\})/gm,
      (match, ind, pre, slot, fontName, post) => {
        const res = resolveFontReplacement(fontName, slot);
        if (res.action === 'keep') return match;
        if (res.action === 'disable') { recordFix(`font fallback: skipped missing "${fontName.trim()}"`); return `${ind}% [Auto-Compat] ${pre}${fontName}${post}`; }
        recordFix(`font: ${fontName.trim()} → ${res.font}`);
        return `${ind}${pre}${res.font}${post}`;
      }
    );
    out = out.replace(
      /^([ \t]*)(\\set(main|sans|mono)font(?:\s*\[[^\]]*\])?\s*\{)([^}]+)(\})/gm,
      (match, ind, pre, slot, fontName, post) => {
        const res = resolveFontReplacement(fontName, slot);
        if (res.action === 'keep') return match;
        if (res.action === 'disable') { recordFix(`font fallback: skipped missing "${fontName.trim()}"`); return `${ind}% [Auto-Compat] ${pre}${fontName}${post}`; }
        recordFix(`font: ${fontName.trim()} → ${res.font}`);
        return `${ind}${pre}${res.font}${post}`;
      }
    );
  }

  // 9. Universal Asset & Path Resolution (Images, Bibliographies, and Recursive \include/\input!)
  if (projectFiles && projectFiles.length) {
    // 9a. Rewrite \includegraphics[...]{path} across every uncommented line
    const rewriteIncludeGraphics = (codePart) => {
      let res = '', last = 0;
      const re = /\\includegraphics\*?(?![a-zA-Z])/g;
      let m;
      while ((m = re.exec(codePart))) {
        let pos = re.lastIndex;
        // Skip optional <overlay> (Beamer!) and [options]
        while (pos < codePart.length) {
          while (pos < codePart.length && /\s/.test(codePart[pos])) pos++;
          if (codePart[pos] === '<') {
            const ov = readBalanced(codePart, pos, '<', '>');
            if (ov) { pos = ov.end; continue; }
          }
          if (codePart[pos] === '[') {
            const opt = readBalanced(codePart, pos, '[', ']');
            if (opt) { pos = opt.end; continue; }
          }
          break;
        }
        if (codePart[pos] !== '{') continue;
        const argBlk = readBalanced(codePart, pos, '{', '}');
        if (!argBlk) continue;

        const rawPath = argBlk.content.trim();
        const hit = resolveProjectAsset(rawPath, currentRel, projectFiles, IMAGE_EXTS);
        if (!hit) continue;

        const fullAssetPath = projDir ? path.join(projDir, hit.rel) : '';
        const realExt = fullAssetPath && fs.existsSync(fullAssetPath) ? detectRealImageExt(fullAssetPath) : null;
        const declaredExt = path.extname(hit.rel).toLowerCase();
        const extMismatch = Boolean(realExt && realExt !== '.webp' && declaredExt && realExt !== declaredExt && !(realExt === '.jpg' && declaredExt === '.jpeg'));
        const relFromShadow = makeRelFromShadowDir(projDir, shadowDir, hit.rel);
        const hasWeirdChars = /[&#%~\s]/.test(relFromShadow);

        if (hit.needsRewrite || extMismatch || hasWeirdChars) {
          let finalRef = relFromShadow;
          if ((extMismatch || hasWeirdChars) && shadowDir && fullAssetPath && fs.existsSync(fullAssetPath)) {
            const cacheKey = `img:${hit.rel}:${realExt || declaredExt}`;
            if (_state.stagedMap.has(cacheKey)) {
              finalRef = _state.stagedMap.get(cacheKey);
            } else {
              const useExt = extMismatch ? realExt : (declaredExt || realExt || '.png');
              const stagedName = `${shadowPrefix}img_${++_state.imgIdx}${useExt}`;
              try {
                fs.copyFileSync(fullAssetPath, path.join(shadowDir, stagedName));
                finalRef = stagedName;
                _state.stagedMap.set(cacheKey, stagedName);
                _state.stagedToReal.set(stagedName, hit.rel);
              } catch (err) {
                dbg(`stage image copy failed: ${hit.rel}`, err);
              }
            }
          }
          recordFix(`image: ${rawPath} → ${hit.rel}${extMismatch ? ` (${realExt.slice(1)} header)` : ''}`);
          res += codePart.slice(last, pos + 1) + finalRef + '}';
          last = argBlk.end;
          re.lastIndex = argBlk.end;
        }
      }
      return res + codePart.slice(last);
    };

    // 9b. Rewrite \bibliography{...} & \addbibresource{...}
    const rewriteBibs = (codePart) => {
      return codePart.replace(/\\(bibliography|addbibresource)(?:\[[^\]]*\])?\s*\{([^}]+)\}/g, (match, cmd, arg) => {
        const items = arg.split(',').map(x => x.trim()).filter(Boolean);
        let changedAny = false;
        const mapped = items.map(it => {
          const hit = resolveProjectAsset(it, currentRel, projectFiles, ['.bib']);
          if (!hit || !hit.needsRewrite) return it;
          changedAny = true;
          recordFix(`bib: ${it} → ${hit.rel}`);
          const rel = makeRelFromShadowDir(projDir, shadowDir, hit.rel);
          return cmd === 'bibliography' ? rel.replace(/\.bib$/i, '') : rel;
        });
        if (!changedAny) return match;
        return match.replace(`{${arg}}`, `{${mapped.join(',')}}`);
      });
    };

    // 9c. Rewrite \include / \input / \subfile (AND recursively shim included .tex files if they contain broken image/input paths!)
    const rewriteIncludes = (codePart) => {
      return codePart.replace(/\\(include|input|subfile)\s*\{([^}]+)\}/g, (match, cmd, arg) => {
        const hit = resolveTexIncludePath(arg, currentRel, projectFiles);
        if (!hit) return match;

        const fullChild = projDir ? path.join(projDir, hit.rel) : '';
        const hasSpecialChars = /[&#%~\s]/.test(hit.rel);
        const cacheKey = `tex:${hit.rel}`;
        const alreadyStaged = _state.stagedMap.get(cacheKey);
        let childContent = null;
        let childShimmed = Boolean(alreadyStaged);

        if (!alreadyStaged && fullChild && fs.existsSync(fullChild) && !_state.visited.has(hit.rel)) {
          _state.visited.add(hit.rel);
          try {
            const rawChild = fs.readFileSync(fullChild, 'utf8');
            const subRes = applyCompatShims(rawChild, failedFontsSet, {
              projDir,
              rootRel,
              currentRel: hit.rel,
              projectFiles,
              shadowPrefix,
              isRoot: false,
              _sharedFixes: fixes,
              _state
            });
            if (subRes.changed) {
              childContent = subRes.content;
              childShimmed = true;
            }
          } catch (err) {
            dbg(`recursive shim failed: ${hit.rel}`, err);
          }
        }

        if (!hit.needsRewrite && !hasSpecialChars && !childShimmed) return match;

        let targetRef = makeRelFromShadowDir(projDir, shadowDir, hit.rel);
        if ((hasSpecialChars || childShimmed) && shadowDir && fullChild && fs.existsSync(fullChild)) {
          if (alreadyStaged) {
            targetRef = alreadyStaged;
          } else {
            const stagedName = `${shadowPrefix}inc_${++_state.incIdx}.tex`;
            try {
              if (childContent !== null) fs.writeFileSync(path.join(shadowDir, stagedName), childContent, 'utf8');
              else fs.copyFileSync(fullChild, path.join(shadowDir, stagedName));
              targetRef = stagedName;
              _state.stagedMap.set(cacheKey, stagedName);
              _state.stagedToReal.set(stagedName, hit.rel);
            } catch (err) {
              dbg(`stage include write failed: ${hit.rel}`, err);
            }
          }
        }

        if (hit.flattened) recordFix(`path: ${arg.trim()} → ${hit.rel}`);
        else if (hasSpecialChars) recordFix(`safe filename: ${hit.rel}`);

        return cmd === 'include'
          ? `\\clearpage\\input{${targetRef}}\\clearpage`
          : `\\input{${targetRef}}`;
      });
    };

    out = out.split(/\r?\n/).map(line => {
      const [codePart, commentPart] = splitLineComment(line);
      if (!codePart) return line;
      let next = rewriteIncludeGraphics(codePart);
      next = rewriteBibs(next);
      next = rewriteIncludes(next);
      return next + commentPart;
    }).join('\n');

    // 9d. Inject safe non-overwriting \Ginput@path for every clean image subdirectory (catches images loaded inside macros/.sty/.cls!)
    if (isRoot && shadowDir) {
      const imgDirs = new Set();
      for (const f of projectFiles) {
        if (!IMAGE_EXT_RE.test(f)) continue;
        // Skip root compiled pdf
        if (rootRel && f.toLowerCase() === rootRel.replace(/\.tex$/i, '.pdf').toLowerCase()) continue;
        const dirRel = path.dirname(makeRelFromShadowDir(projDir, shadowDir, f)).replace(/\\/g, '/');
        if (dirRel && dirRel !== '.' && !/[&#%~\s]/.test(dirRel)) {
          imgDirs.add(dirRel.endsWith('/') ? dirRel : dirRel + '/');
        }
      }
      if (imgDirs.size > 0) {
        const gPaths = '{./}' + [...imgDirs].map(d => `{${d}}`).join('');
        const injectSnippet = `\\makeatletter\\@ifundefined{Ginput@path}{\\def\\Ginput@path{${gPaths}}}{\\g@addto@macro\\Ginput@path{${gPaths}}}\\makeatother`;
        const linesArr = out.split(/\r?\n/);
        for (let idx = 0; idx < linesArr.length; idx++) {
          const [codePart, commentPart] = splitLineComment(linesArr[idx]);
          if (/\\begin\s*\{document\}/.test(codePart)) {
            linesArr[idx] = codePart.replace(/\\begin\s*\{document\}/, (m) => `${injectSnippet} ${m}`) + commentPart;
            out = linesArr.join('\n');
            recordFix(`graphicspath: added ${[...imgDirs].join(', ')}`);
            break;
          }
        }
      }
    }
  }

  if (_state.isLegacyFontDoc) {
    const mapped = mapLegacyUnicodePunctuation(out);
    if (mapped.changed) {
      out = mapped.content;
      recordFix('unicode: mapped punctuation for 8-bit TeX font');
    }
  }

  return {
    content: out,
    fixes,
    changed: out !== rawTex,
    stagedFiles: Object.fromEntries(_state.stagedToReal.entries())
  };
}

function extractMissingFontFromLog(logText) {
  const txt = String(logText || '');
  const m = txt.match(/The font "([^"]+)" cannot be found/i)
    || txt.match(/Font\s+[^\n]*?"([^"]+)"[^\n]*?not loadable/i)
    || txt.match(/cannot find font\s+"?([^"\n]+)"?/i);
  return m ? m[1].trim() : null;
}

module.exports = { applyCompatShims, extractMissingFontFromLog, resolveTexIncludePath, resolveProjectAsset };
