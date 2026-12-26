const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');
const AdmZip = require('adm-zip');

const RICH_TEMPLATES = {
  beamer: {
    'main.tex': `\\documentclass[aspectratio=169]{beamer}
\\usepackage{amsmath, amssymb, amsthm, graphicx}
\\usepackage{tikz}
\\usetikzlibrary{arrows.meta, positioning, cd}
\\usetheme{Madrid}
\\usecolortheme{default}

\\title{Presentation Title}
\\subtitle{Subtitle or Course}
\\author{Your Name}
\\date{\\today}

\\begin{document}

\\begin{frame}
  \\titlepage
\\end{frame}

\\begin{frame}{Overview}
  \\begin{itemize}
    \\item First key point
    \\item Second key point
    \\item Press \\textbf{Ctrl+Enter} to compile and \\textbf{F5} to present
  \\end{itemize}
\\end{frame}

\\begin{frame}{Main Result}
  \\begin{block}{Theorem}
    Let $A$ be a structure with property $P$. Then:
    \\[
      \\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}.
    \\]
  \\end{block}
\\end{frame}

\\end{document}
`
  },
  math_paper: {
    'main.tex': `\\documentclass[12pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath, amssymb, amsthm, graphicx, hyperref}
\\usepackage{tikz}
\\usetikzlibrary{arrows.meta, positioning, cd}

\\newtheorem{theorem}{Theorem}[section]
\\newtheorem{lemma}[theorem]{Lemma}
\\newtheorem{proposition}[theorem]{Proposition}
\\newtheorem{corollary}[theorem]{Corollary}
\\theoremstyle{definition}
\\newtheorem{definition}[theorem]{Definition}
\\newtheorem{example}[theorem]{Example}
\\theoremstyle{remark}
\\newtheorem{remark}[theorem]{Remark}

\\title{Paper Title}
\\author{Your Name}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
Write a brief summary of your results here.
\\end{abstract}

\\section{Introduction}
Start writing your introduction here. Cite sources using \\texttt{\\textbackslash cite\\{...\\}} (see \\cite{sample2026}).

\\section{Preliminaries}
\\begin{definition}
Define your core mathematical objects here.
\\end{definition}

\\section{Main Results}
\\begin{theorem}
State your main theorem here.
\\end{theorem}
\\begin{proof}
Write your proof here.
\\end{proof}

\\bibliographystyle{plain}
\\bibliography{references}
\\end{document}
`,
    'references.bib': `@article{sample2026,
  author  = {Author Name},
  title   = {Sample Reference Entry},
  journal = {Journal of Mathematics},
  year    = {2026},
  volume  = {1},
  pages   = {1--10}
}
`
  },
  worksheet: {
    'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=0.9in]{geometry}
\\usepackage{amsmath, amssymb, enumitem, xcolor}

\\title{Problem Set / Worksheet}
\\author{Course Name}
\\date{\\today}

\\begin{document}
\\maketitle

\\noindent \\textbf{Name:} \\underline{\\hspace{6.5cm}} \\hfill \\textbf{Score:} \\underline{\\hspace{2.5cm}}
\\vspace{1em}

\\begin{enumerate}[label=\\textbf{\\arabic*.}, itemsep=1.2em]
  \\item Evaluate the integral:
  \\[
    \\int_0^1 x^2 e^x \\,dx
  \\]
  \\item Prove or disprove the following statement...
\\end{enumerate}

\\end{document}
`
  },
  report: {
    'main.tex': `\\documentclass[12pt]{report}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath, amssymb, graphicx, hyperref}

\\title{Report Title}
\\author{Your Name}
\\date{\\today}

\\begin{document}
\\maketitle
\\tableofcontents

\\chapter{Introduction}
Write your background and objectives here.

\\chapter{Methodology}
Describe your methods and analysis here.

\\chapter{Conclusion}
Summarize key takeaways here.

\\end{document}
`
  },
  blank: {
    'main.tex': `\\documentclass{article}
\\begin{document}
Hello, LaTeX!
\\end{document}
`
  }
};

const JUNK_EXT = /\.(aux|log|out|fls|fdb_latexmk|toc|nav|snm|vrb|bbl|blg|synctex\.gz)$/i;

module.exports = function registerPack5Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive }) {
  function uniqueProjectName(rawBase) {
    const clean = safeName(rawBase || 'Imported_Project')
      .replace(/\.zip$/i, '')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Imported_Project';
    let candidate = clean;
    let n = 2;
    while (fs.existsSync(path.join(PROJECTS_DIR, candidate))) {
      candidate = `${clean}_${n++}`;
    }
    return candidate;
  }

  function detectMainTex(projDir) {
    const files = listFilesRecursive(projDir);
    const texFiles = files.filter(f => f.toLowerCase().endsWith('.tex'));
    if (!texFiles.length) return files[0] || null;
    if (texFiles.includes('main.tex')) return 'main.tex';

    const rootTex = texFiles.filter(f => !f.includes('/'));
    for (const f of [...rootTex, ...texFiles]) {
      try {
        const head = fs.readFileSync(path.join(projDir, f), 'utf8').slice(0, 6000);
        if (/\\documentclass/.test(head) && /\\begin\{document\}/.test(head)) return f;
      } catch {}
    }
    for (const f of [...rootTex, ...texFiles]) {
      try {
        const head = fs.readFileSync(path.join(projDir, f), 'utf8').slice(0, 6000);
        if (/\\documentclass/.test(head)) return f;
      } catch {}
    }
    return rootTex[0] || texFiles[0];
  }

  const { ensureTmpDir, atomicWriteFileSync, wrapMulter } = require('./lib/fs-safe');
  const { MAX_ZIP_BYTES } = require('./lib/zip-importer');

  // Create project from expanded templates
  app.post('/api/projects/create-rich', (req, res) => {
    const body = req.body || {};
    const rawName = String(body.name || 'Untitled').trim();
    const tplKey = String(body.template || 'beamer');
    const tpl = RICH_TEMPLATES[tplKey] || RICH_TEMPLATES.blank;
    const name = uniqueProjectName(rawName);
    const dir = path.join(PROJECTS_DIR, name);
    fs.mkdirSync(dir, { recursive: true });

    for (const [rel, content] of Object.entries(tpl)) {
      const dest = resolveInProject(name, rel);
      if (!dest) continue;
      atomicWriteFileSync(dest, content, 'utf8');
    }
    res.json({ ok: true, name, mainFile: detectMainTex(dir) });
  });

  // Create brand-new project directly from a Prism / Overleaf .zip archive
  const zipMulter = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, ensureTmpDir()),
      filename: (_req, _file, cb) => cb(null, `ls_p5zip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.zip`)
    }),
    limits: { fileSize: MAX_ZIP_BYTES }
  });
  app.post('/api/projects/create-from-zip', wrapMulter(zipMulter.single('zip')), (req, res) => {
    if (!req.file) return res.status(400).json({ ok: false, error: 'Please choose a .zip file.' });
    try {
      // Validate zip BEFORE creating any project folder so corrupt archives leave no orphans
      let zip;
      try {
        zip = new AdmZip(req.file.path);
      } catch (zErr) {
        return res.status(400).json({ ok: false, error: 'Invalid or corrupted .zip archive: ' + zErr.message });
      }
      const entries = zip.getEntries().filter(e => {
        if (e.isDirectory) return false;
        const n = e.entryName.replace(/\\/g, '/');
        const base = path.basename(n);
        if (n.startsWith('__MACOSX/') || n.includes('/__MACOSX/')) return false;
        if (base === '.DS_Store' || base.startsWith('._')) return false;
        if (JUNK_EXT.test(base)) return false;
        return true;
      });

      const rawName = (req.body && req.body.name && req.body.name.trim())
        ? req.body.name.trim()
        : req.file.originalname.replace(/\.zip$/i, '');
      const name = uniqueProjectName(rawName);
      const projDir = path.join(PROJECTS_DIR, name);
      fs.mkdirSync(projDir, { recursive: true });

      // Unwrap single root folder if all files share one (common in Prism & Overleaf exports)
      let stripPrefix = '';
      if (entries.length > 0 && entries.every(e => e.entryName.replace(/\\/g, '/').includes('/'))) {
        const firstSeg = entries[0].entryName.replace(/\\/g, '/').split('/')[0] + '/';
        if (entries.every(e => e.entryName.replace(/\\/g, '/').startsWith(firstSeg))) {
          stripPrefix = firstSeg;
        }
      }

      let count = 0;
      for (const entry of entries) {
        const norm = entry.entryName.replace(/\\/g, '/');
        const rel = stripPrefix ? norm.slice(stripPrefix.length) : norm;
        const dest = resolveInProject(name, rel);
        if (!dest) continue;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, entry.getData());
        count++;
      }

      if (count === 0) {
        atomicWriteFileSync(path.join(projDir, 'main.tex'), RICH_TEMPLATES.blank['main.tex'], 'utf8');
      }

      const mainFile = detectMainTex(projDir);
      res.json({ ok: true, name, count, mainFile });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'Failed to import zip: ' + err.message });
    } finally {
      fs.unlink(req.file.path, () => {});
    }
  });

  // Create brand-new project from individual .tex / .bib / image files
  const filesMulter = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, ensureTmpDir()),
      filename: (_req, _file, cb) => cb(null, `ls_p5f_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`)
    }),
    limits: { fileSize: 250 * 1024 * 1024 }
  });
  app.post('/api/projects/create-from-files', wrapMulter(filesMulter.array('files')), (req, res) => {
    const uploaded = req.files || [];
    if (!uploaded.length) return res.status(400).json({ ok: false, error: 'Please select at least one file.' });
    try {
      const firstBase = uploaded[0].originalname.replace(/\.[^.]+$/, '');
      const rawName = (req.body && req.body.name && req.body.name.trim()) ? req.body.name.trim() : firstBase;
      const name = uniqueProjectName(rawName);
      const projDir = path.join(PROJECTS_DIR, name);
      fs.mkdirSync(projDir, { recursive: true });

      let count = 0;
      for (const f of uploaded) {
        const cleanFile = safeName(f.originalname) || `file_${count + 1}`;
        const dest = resolveInProject(name, cleanFile);
        if (dest) {
          fs.copyFileSync(f.path, dest);
          count++;
        }
        fs.unlink(f.path, () => {});
      }

      const mainFile = detectMainTex(projDir);
      res.json({ ok: true, name, count, mainFile });
    } catch (err) {
      uploaded.forEach(f => fs.unlink(f.path, () => {}));
      res.status(500).json({ ok: false, error: 'Failed to create project from files: ' + err.message });
    }
  });

  // Duplicate an existing project
  app.post('/api/projects/:project/duplicate', (req, res) => {
    const srcName = safeName(req.params.project);
    if (!srcName) return res.status(400).json({ error: 'Invalid project name' });
    const srcDir = path.join(PROJECTS_DIR, srcName);
    if (!fs.existsSync(srcDir)) return res.status(404).json({ error: 'Project not found' });
    const body = req.body || {};
    const newName = uniqueProjectName(body.newName || `${srcName}_Copy`);
    const destDir = path.join(PROJECTS_DIR, newName);
    fs.cpSync(srcDir, destDir, { recursive: true });
    res.json({ ok: true, name: newName });
  });
};
