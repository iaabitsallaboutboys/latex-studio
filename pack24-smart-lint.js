const fs = require('fs');
const path = require('path');
const { resolveTexIncludePath } = require('./pack23-compat');

function stripComments(src) {
  return String(src || '').split(/\r?\n/).map(line => {
    let esc = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '\\') { esc = !esc; continue; }
      if (line[i] === '%' && !esc) return line.slice(0, i);
      esc = false;
    }
    return line;
  }).join('\n');
}

function readBalanced(str, startIdx, openCh = '{', closeCh = '}') {
  if (str[startIdx] !== openCh) return null;
  let depth = 0;
  for (let i = startIdx; i < str.length; i++) {
    if (str[i] === '\\') { i++; continue; }
    if (str[i] === openCh) depth++;
    else if (str[i] === closeCh) {
      depth--;
      if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
    }
  }
  return null;
}

function collectProjectLintContext(projDir, listFilesRecursive) {
  const allFiles = listFilesRecursive(projDir).filter(f => !path.basename(f).startsWith('_turbo_'));
  const texFiles = allFiles.filter(f => f.toLowerCase().endsWith('.tex'));
  const bibFiles = allFiles.filter(f => f.toLowerCase().endsWith('.bib'));

  const allTexContents = new Map();
  for (const tf of texFiles) {
    try { allTexContents.set(tf, stripComments(fs.readFileSync(path.join(projDir, tf), 'utf8'))); } catch {}
  }

  // 1. Discover \newtcbtheorem[...]{envName}{Display}{style}{prefix} across project
  const tcbPrefixByEnv = new Map(); // envName -> prefix (e.g. _definition -> def)
  for (const clean of allTexContents.values()) {
    const re = /\\newtcbtheorem(?:\s*\[[^\]]*\])?\s*\{([^}]+)\}\s*\{/g;
    let m;
    while ((m = re.exec(clean))) {
      const envName = m[1].trim();
      let pos = m.index + m[0].length - 1;
      const a2 = readBalanced(clean, pos, '{', '}'); if (!a2) continue;
      pos = a2.end; while (pos < clean.length && /\s/.test(clean[pos])) pos++;
      const a3 = readBalanced(clean, pos, '{', '}'); if (!a3) continue;
      pos = a3.end; while (pos < clean.length && /\s/.test(clean[pos])) pos++;
      const a4 = readBalanced(clean, pos, '{', '}'); if (!a4) continue;
      tcbPrefixByEnv.set(envName, a4.content.trim());
      re.lastIndex = a4.end;
    }
  }

  // 2. Discover \NewDocumentEnvironment{wrapper}{...}{\begin{inner}...} wrappers (like Prism's definition -> _definition)
  for (const clean of allTexContents.values()) {
    const re = /\\(?:New|Renew|Provide|Declare)DocumentEnvironment\s*\{([^}]+)\}\s*\{([^}]*)\}\s*\{/g;
    let m;
    while ((m = re.exec(clean))) {
      const wrapEnv = m[1].trim();
      const beginBlock = readBalanced(clean, m.index + m[0].length - 1, '{', '}');
      if (!beginBlock) continue;
      const innerM = beginBlock.content.match(/\\begin\{([^}]+)\}/);
      if (innerM && tcbPrefixByEnv.has(innerM[1].trim())) {
        tcbPrefixByEnv.set(wrapEnv, tcbPrefixByEnv.get(innerM[1].trim()));
      }
      re.lastIndex = beginBlock.end;
    }
  }

  // 3. Collect ALL labels (\label{...} + tcolorbox labels) & citations across the entire project!
  const labels = new Set();
  const cites = new Set();
  const flattenedIncludes = [];

  for (const [tf, clean] of allTexContents.entries()) {
    let m;
    const labRe = /\\label\s*\{([^}]+)\}/g;
    while ((m = labRe.exec(clean))) labels.add(m[1].trim());

    // tcolorbox direct & wrapped environments:
    //   \begin{_definition}{Title}{key}   OR   \begin{definition}{Title}[key]
    for (const [envName, prefix] of tcbPrefixByEnv.entries()) {
      const envEsc = envName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const eRe = new RegExp(`\\\\begin\\{${envEsc}\\}\\s*\\{`, 'g');
      while ((m = eRe.exec(clean))) {
        const titleBlk = readBalanced(clean, m.index + m[0].length - 1, '{', '}');
        if (!titleBlk) continue;
        let pos = titleBlk.end;
        while (pos < clean.length && /\s/.test(clean[pos])) pos++;
        let key = '';
        if (clean[pos] === '[') {
          const kb = readBalanced(clean, pos, '[', ']');
          if (kb) key = kb.content.trim();
        } else if (clean[pos] === '{') {
          const kb = readBalanced(clean, pos, '{', '}');
          if (kb) key = kb.content.trim();
        }
        if (key) {
          labels.add(prefix ? `${prefix}:${key}` : key);
          labels.add(key);
        }
      }
    }

    const bibItemRe = /\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}/g;
    while ((m = bibItemRe.exec(clean))) cites.add(m[1].trim());

    // Check for Prism-flattened includes
    const incRe = /\\(include|input|subfile)\s*\{([^}]+)\}/g;
    while ((m = incRe.exec(clean))) {
      const hit = resolveTexIncludePath(m[2], tf, allFiles);
      if (hit && hit.flattened) {
        flattenedIncludes.push({ from: tf, ref: m[2].trim(), resolved: hit.rel });
      }
    }
  }

  for (const bf of bibFiles) {
    try {
      const src = fs.readFileSync(path.join(projDir, bf), 'utf8');
      const r = /@[a-zA-Z]+\s*\{\s*([^,\s]+)\s*,/g;
      let m;
      while ((m = r.exec(src))) cites.add(m[1].trim());
    } catch {}
  }

  return {
    files: allFiles,
    labels: [...labels],
    cites: [...cites],
    tcbEnvs: Object.fromEntries(tcbPrefixByEnv.entries()),
    flattenedIncludes
  };
}

module.exports = function registerPack24Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  app.get('/api/projects/:project/lint-context', (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
    try {
      res.json(collectProjectLintContext(projDir, listFilesRecursive));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
