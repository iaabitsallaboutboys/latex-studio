const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');
const AdmZip = require('adm-zip');

const RICH_TEMPLATES = {
  academic_article: {
    'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath, amssymb, amsthm, booktabs, enumitem, hyperref}

\\newtheorem{theorem}{Theorem}[section]
\\newtheorem{lemma}[theorem]{Lemma}
\\theoremstyle{definition}
\\newtheorem{definition}[theorem]{Definition}
\\theoremstyle{remark}
\\newtheorem{remark}[theorem]{Remark}

\\title{Title of Your Academic Article}
\\author{Author Name \\\\ Institution or Department}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
Provide a concise summary of the problem statement, methodology, main findings, and significance of this article.
\\end{abstract}

\\section{Introduction}
Introduce the background and motivation for your work. Highlight the primary contributions of this paper:
\\begin{enumerate}[label=\\arabic*.]
  \\item First contribution or research question.
  \\item Second contribution or analytical result.
  \\item Third contribution or empirical finding.
\\end{enumerate}

Previous studies provide essential context for these results~\\cite{sample2026}.

\\section{Preliminaries}
\\begin{definition}
Let $X$ be a nonempty set equipped with a metric $d : X \\times X \\to [0, \\infty)$. We call $(X, d)$ a \\emph{metric space} if $d$ satisfies positivity, symmetry, and the triangle inequality.
\\end{definition}

\\section{Main Results}
\\begin{theorem}
For every integer $n \\ge 1$, the sum of the first $n$ positive integers satisfies
\\[
  \\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}.
\\]
\\end{theorem}
\\begin{proof}
We proceed by mathematical induction. For $n = 1$, both sides equal $1$. Assuming the identity holds for $n = m$, we obtain
\\[
  \\sum_{k=1}^{m+1} k = \\frac{m(m+1)}{2} + (m+1) = \\frac{(m+1)(m+2)}{2},
\\]
which completes the induction.
\\end{proof}

Table~\\ref{tab:summary} summarizes the sample evaluation metrics.

\\begin{table}[ht]
  \\centering
  \\caption{Summary of experimental results.}
  \\label{tab:summary}
  \\begin{tabular}{lccc}
    \\toprule
    Method & Metric A & Metric B & Time (s) \\\\
    \\midrule
    Baseline & 0.812 & 0.784 & 1.24 \\\\
    Proposed & \\textbf{0.934} & \\textbf{0.918} & \\textbf{0.89} \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}

\\section{Conclusion}
Summarize the main conclusions and outline promising directions for future research.

\\begin{thebibliography}{9}
\\bibitem{sample2026}
A.~Author, \`\`Sample Reference Title,'' \\emph{Journal of Research}, vol.~1, no.~1, pp.~1--12, 2026.
\\end{thebibliography}

\\end{document}
`
  },
  beamer_defense: {
    'main.tex': `\\documentclass[aspectratio=169]{beamer}
\\usetheme{Madrid}
\\usecolortheme{default}
\\usepackage{amsmath, amssymb, booktabs}

\\title[Defense Presentation]{Thesis / Project Defense Title}
\\subtitle{Subtitle or Degree Program}
\\author{Presenter Name}
\\institute[Dept.]{Department Name \\\\ University or Institution}
\\date{\\today}

\\begin{document}

\\begin{frame}
  \\titlepage
\\end{frame}

\\begin{frame}{Outline}
  \\tableofcontents
\\end{frame}

\\section{Problem Statement}
\\begin{frame}{Problem Statement \\& Objectives}
  \\begin{block}{Motivation}
    Briefly state the core problem and why it matters.
  \\end{block}
  \\vspace{0.6em}
  \\begin{itemize}
    \\item Objective 1: Formulate the research question clearly.
    \\item Objective 2: Develop and analyze the proposed approach.
    \\item Objective 3: Evaluate performance against existing baselines.
  \\end{itemize}
\\end{frame}

\\section{Methodology}
\\begin{frame}{Methodology}
  \\begin{columns}[T]
    \\begin{column}{0.48\\textwidth}
      \\textbf{Data \\& Setup}
      \\begin{itemize}
        \\item Describe the input dataset or model assumptions.
        \\item Specify evaluation criteria.
      \\end{itemize}
    \\end{column}
    \\begin{column}{0.48\\textwidth}
      \\textbf{Proposed Pipeline}
      \\begin{enumerate}
        \\item Preprocessing and feature extraction.
        \\item Core algorithm or derivation.
        \\item Validation and sensitivity checks.
      \\end{enumerate}
    \\end{column}
  \\end{columns}
\\end{frame}

\\section{Key Results}
\\begin{frame}{Key Results}
  \\begin{block}{Main Result}
    For any real $x$, the exponential series converges absolutely:
    \\[
      e^{x} = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}.
    \\]
  \\end{block}
  \\vspace{0.5em}
  \\begin{table}
    \\centering
    \\begin{tabular}{lcc}
      \\toprule
      Configuration & Accuracy & Runtime (s) \\\\
      \\midrule
      Baseline & 84.2\\% & 2.1 \\\\
      Proposed & \\textbf{93.7\\%} & \\textbf{1.4} \\\\
      \\bottomrule
    \\end{tabular}
  \\end{table}
\\end{frame}

\\section{Conclusion}
\\begin{frame}{Conclusion \\& Future Work}
  \\begin{itemize}
    \\item Summarize the key takeaway in one concise sentence.
    \\item Highlight practical or theoretical impact.
    \\item Future work: extend to larger domains and test robustness.
  \\end{itemize}
\\end{frame}

\\begin{frame}
  \\centering
  {\\Huge \\textbf{Thank You!}}\\\\[1em]
  {\\large Questions \\& Discussion}
\\end{frame}

\\end{document}
`
  },
  thesis_skeleton: {
    'main.tex': `\\documentclass[12pt]{report}
\\usepackage[margin=1in]{geometry}
\\usepackage{setspace, amsmath, amssymb, amsthm, booktabs, graphicx, hyperref}
\\onehalfspacing

\\newtheorem{theorem}{Theorem}[chapter]
\\theoremstyle{definition}
\\newtheorem{definition}[theorem]{Definition}

\\begin{document}

\\begin{titlepage}
  \\centering
  \\vspace*{2cm}
  {\\LARGE \\textbf{Thesis Title Goes Here}\\par}
  \\vspace{1cm}
  {\\large A Thesis Submitted in Partial Fulfillment of the Requirements\\\\for the Degree of [Degree Name]\\par}
  \\vspace{2cm}
  {\\large \\textbf{Author Name}\\par}
  \\vspace{0.5cm}
  {\\normalsize Adviser: Adviser Name\\par}
  \\vfill
  {\\normalsize Department Name \\\\ Institution Name \\\\ \\today\\par}
\\end{titlepage}

\\begin{abstract}
Write a concise abstract covering the background, objectives, methodology, key results, and conclusions of your thesis.
\\end{abstract}

\\tableofcontents

\\input{chapters/ch1_intro}
\\input{chapters/ch2_methodology}
\\input{chapters/ch3_conclusion}

\\begin{thebibliography}{9}
\\bibitem{sample2026}
A.~Author, \`\`Foundational Reference Work,'' \\emph{Academic Press}, 2026.
\\end{thebibliography}

\\end{document}
`,
    'chapters/ch1_intro.tex': `\\chapter{Introduction}
\\label{ch:intro}

\\section{Background}
Provide the context and motivation for the thesis. Cite foundational literature such as~\\cite{sample2026}.

\\section{Problem Statement}
Clearly define the research problem addressed by this study.

\\section{Objectives}
\\begin{itemize}
  \\item Primary objective of the thesis.
  \\item Secondary objective supporting the main goal.
\\end{itemize}

\\section{Thesis Organization}
Chapter~\\ref{ch:methodology} describes the research design and methodology. Chapter~\\ref{ch:conclusion} presents the main conclusions and recommendations.
`,
    'chapters/ch2_methodology.tex': `\\chapter{Methodology}
\\label{ch:methodology}

\\section{Research Design}
Outline the theoretical framework, experimental protocol, or analytical strategy used in this work.

\\begin{definition}
Define the key terms, symbols, and constructs used throughout the study.
\\end{definition}

\\section{Data Collection and Evaluation}
Describe how data are gathered, preprocessed, and evaluated.

\\begin{table}[ht]
  \\centering
  \\caption{Sample comparison matrix.}
  \\label{tab:thesis_sample}
  \\begin{tabular}{lcc}
    \\toprule
    Case & Parameter & Observation \\\\
    \\midrule
    Control & 1.0 & Baseline \\\\
    Test & 2.0 & Improved \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}
`,
    'chapters/ch3_conclusion.tex': `\\chapter{Conclusion and Recommendations}
\\label{ch:conclusion}

\\section{Summary of Findings}
Restate the most important findings in direct relation to the objectives listed in Chapter~\\ref{ch:intro}.

\\section{Limitations}
Discuss any scope constraints or assumptions affecting interpretation.

\\section{Future Work}
Suggest concrete extensions and follow-up studies for future researchers.
`
  },
  lab_report: {
    'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=0.9in]{geometry}
\\usepackage{amsmath, amssymb, booktabs, enumitem, xcolor, hyperref}

\\title{Laboratory Report: Experiment Title}
\\author{Course Code -- Section}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{tabular}{@{}ll@{\\hspace{2.5cm}}ll@{}}
  \\textbf{Student Name:} & Your Name & \\textbf{Date Performed:} & \\today \\\\
  \\textbf{Lab Partner:} & Partner Name & \\textbf{Instructor:} & Instructor Name \\\\
\\end{tabular}

\\vspace{0.8em}
\\hrule
\\vspace{0.8em}

\\section{Objective}
State the purpose of the experiment clearly in one to three sentences.

\\section{Apparatus and Materials}
\\begin{itemize}
  \\item Primary measuring instrument (precision / least count)
  \\item Experimental apparatus or sample material
  \\item Data logging or timing device
\\end{itemize}

\\section{Theory}
Summarize the governing equations used in your calculations. For example, for uniform acceleration:
\\[
  s = v_0 t + \\frac{1}{2} a t^2.
\\]

\\section{Procedure}
\\begin{enumerate}[label=\\arabic*.]
  \\item Set up the apparatus and verify initial zero readings.
  \\item Record repeated trials while varying the independent parameter.
  \\item Repeat measurements for consistency and note any anomalies.
\\end{enumerate}

\\section{Data and Observations}
\\begin{table}[ht]
  \\centering
  \\caption{Recorded measurements across trials.}
  \\label{tab:lab_data}
  \\begin{tabular}{cccc}
    \\toprule
    Trial & Input $x$ & Measured $y$ & Relative Error (\\%) \\\\
    \\midrule
    1 & 1.00 & 1.02 & 2.0 \\\\
    2 & 2.00 & 1.98 & 1.0 \\\\
    3 & 3.00 & 3.05 & 1.7 \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}

\\section{Error Analysis and Discussion}
Compute percentage error using:
\\[
  \\%\\text{Error} = \\left| \\frac{y_{\\text{exp}} - y_{\\text{theo}}}{y_{\\text{theo}}} \\right| \\times 100\\%.
\\]
Discuss systematic and random sources of error and how they affect the observed results.

\\section{Conclusion}
State whether the objective was achieved, cite key quantitative findings, and summarize what was learned.

\\end{document}
`
  },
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
    const rawName = body.name !== undefined ? String(body.name).trim() : 'Untitled';
    if (!rawName || rawName === '.' || rawName === '..' || /[\\/]/.test(rawName) || rawName.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawName)) {
      return res.status(400).json({ ok: false, error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' });
    }
    const tplKey = String(body.template || 'academic_article');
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
    const rawNew = body.newName !== undefined ? String(body.newName).trim() : `${srcName}_Copy`;
    if (!rawNew || rawNew === '.' || rawNew === '..' || /[\\/]/.test(rawNew) || rawNew.includes('..') || /[\x00-\x1f<>:"|?*]/.test(rawNew)) {
      return res.status(400).json({ error: 'Project name cannot be empty or contain /, \\, .., or invalid characters.' });
    }
    const newName = uniqueProjectName(rawNew);
    const destDir = path.join(PROJECTS_DIR, newName);
    fs.cpSync(srcDir, destDir, { recursive: true });
    res.json({ ok: true, name: newName });
  });
};
