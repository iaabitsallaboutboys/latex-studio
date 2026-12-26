const fs = require('fs');
const path = require('path');

function parseBibEntries(content, fileName) {
  const entries = [];
  const src = String(content || '');
  const re = /@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,/g;
  let m;
  while ((m = re.exec(src))) {
    const type = m[1].toLowerCase();
    if (type === 'comment' || type === 'preamble' || type === 'string') continue;
    const key = m[2].trim();

    // Find matching closing brace for this entry
    let depth = 1, i = re.lastIndex;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      i++;
    }
    const body = src.slice(re.lastIndex, Math.max(re.lastIndex, i - 1));

    const getField = (field) => {
      const fr = new RegExp('\\b' + field + '\\s*=\\s*(?:\\{([\\s\\S]*?)\\}|"([^"]*)"|(\\d+))', 'i');
      const fm = body.match(fr);
      if (!fm) return '';
      return (fm[1] || fm[2] || fm[3] || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
    };

    entries.push({
      key,
      type,
      file: fileName,
      title: getField('title'),
      author: getField('author') || getField('editor'),
      year: getField('year') || getField('date').slice(0, 4)
    });
    re.lastIndex = i;
  }
  return entries;
}

module.exports = function registerPack3Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  const { atomicWriteFileSync } = require('./lib/fs-safe');

  // Parse all .bib files in project
  app.get('/api/projects/:project/bib', (req, res) => {
    const project = safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const dir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
    const files = listFilesRecursive(dir).filter(f => f.toLowerCase().endsWith('.bib'));
    const entries = [];
    for (const f of files) {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf8');
        entries.push(...parseBibEntries(raw, f));
      } catch {}
    }
    res.json({ files, entries });
  });

  // Append a BibTeX entry to a .bib file (creates references.bib if needed)
  app.post('/api/projects/:project/bib/append', (req, res) => {
    const project = safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const body = req.body || {};
    const targetFile = String(body.file || 'references.bib').replace(/\\/g, '/').replace(/^\/+/, '');
    const entry = String(body.entry || '').trim();
    if (!entry) return res.status(400).json({ error: 'BibTeX entry is empty.' });
    const full = resolveInProject(project, targetFile);
    if (!full) return res.status(400).json({ error: 'Invalid .bib file path.' });

    const existing = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
    const sep = existing.trim().length ? '\n\n' : '';
    atomicWriteFileSync(full, existing.trimEnd() + sep + entry + '\n', 'utf8');
    res.json({ ok: true, file: targetFile });
  });

  // Fetch official BibTeX from a DOI (requires internet)
  app.post('/api/bib/doi', async (req, res) => {
    const body = req.body || {};
    const raw = String(body.doi || '').trim()
      .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '');
    if (!raw || !raw.includes('/')) return res.status(400).json({ error: 'Enter a valid DOI (e.g. 10.1007/s00208-012-0816-2).' });
    try {
      const r = await fetch('https://doi.org/' + encodeURIComponent(raw), {
        headers: { Accept: 'application/x-bibtex; charset=utf-8' }
      });
      if (!r.ok) return res.status(404).json({ error: 'DOI not found (HTTP ' + r.status + ').' });
      const bibtex = (await r.text()).trim();
      if (!bibtex.startsWith('@')) return res.status(400).json({ error: 'DOI did not return a valid BibTeX record.' });
      res.json({ ok: true, bibtex });
    } catch (err) {
      res.status(500).json({ error: 'Could not reach doi.org: ' + err.message });
    }
  });

  // Multi-file search across all text files in the project
  app.get('/api/projects/:project/search', (req, res) => {
    const project = safeName(req.params.project);
    if (!project) return res.status(400).json({ error: 'Invalid project name' });
    const dir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'Project not found' });
    const rawQ = String(req.query.q || '');
    const cs = req.query.cs === '1';
    if (!rawQ.trim()) return res.json({ total: 0, files: [] });

    const q = cs ? rawQ : rawQ.toLowerCase();
    const textExt = /\.(tex|bib|sty|cls|txt|md|cfg|def|bst|json|csv)$/i;
    const files = listFilesRecursive(dir).filter(f => textExt.test(f));
    const results = [];
    let total = 0;

    for (const f of files) {
      try {
        const content = fs.readFileSync(path.join(dir, f), 'utf8');
        const lines = content.split(/\r?\n/);
        const matches = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const hay = cs ? line : line.toLowerCase();
          let pos = 0;
          while ((pos = hay.indexOf(q, pos)) !== -1) {
            matches.push({ line: i + 1, ch: pos, len: rawQ.length, text: line });
            total++;
            pos += rawQ.length;
            if (total >= 300) break;
          }
          if (total >= 300) break;
        }
        if (matches.length) results.push({ file: f, matches });
      } catch {}
      if (total >= 300) break;
    }

    res.json({ total, truncated: total >= 300, files: results });
  });
};
