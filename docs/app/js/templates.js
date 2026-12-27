/**
 * LoTusX Studio PWA — Starter Templates & Project Metadata Helpers
 * Strictly client-side, zero server dependencies.
 */
(function (global) {
  'use strict';

  const STARTER_TEMPLATES = [
    {
      id: 'article',
      name: 'Article',
      badge: 'Article',
      tagline: 'Academic paper with abstract, theorems, booktabs table & references',
      defaultProjectName: 'Academic Article',
      rootFile: 'main.tex',
      files: {
        'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath, amssymb, amsthm, booktabs, enumitem, hyperref}

\\newtheorem{theorem}{Theorem}[section]
\\newtheorem{lemma}[theorem]{Lemma}
\\theoremstyle{definition}
\\newtheorem{definition}[theorem]{Definition}
\\theoremstyle{remark}
\\newtheorem{remark}[theorem]{Remark}

\\title{A Concise Study on Structured Mathematical Typesetting}
\\author{Your Name \\\\ Department or Institution}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
This starter template demonstrates an academic article layout built directly inside LoTusX Studio. Everything is stored privately on your device and compiled locally in your browser with WebAssembly.
\\end{abstract}

\\section{Introduction}
Introduce the background, motivation, and main contributions of your paper:
\\begin{enumerate}[label=\\arabic*.]
  \\item Clear problem formulation and notation setup.
  \\item Analytical results with structured theorem and proof environments.
  \\item Clean publication-grade tables using \\texttt{booktabs}.
\\end{enumerate}

Previous work provides helpful context for these methods~\\cite{lanzilotus2026}.

\\section{Preliminaries}
\\begin{definition}
Let $X$ be a nonempty set equipped with a distance function $d : X \\times X \\to [0, \\infty)$. We call $(X, d)$ a \\emph{metric space} if $d$ satisfies positivity, symmetry, and the triangle inequality.
\\end{definition}

\\section{Main Results}
\\begin{theorem}
For every positive integer $n \\ge 1$, the sum of the first $n$ integers satisfies
\\[
  \\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}.
\\]
\\end{theorem}
\\begin{proof}
We proceed by mathematical induction. For $n = 1$, both sides equal $1$. Assuming the claim holds for $n = m$, we obtain
\\[
  \\sum_{k=1}^{m+1} k = \\frac{m(m+1)}{2} + (m+1) = \\frac{(m+1)(m+2)}{2},
\\]
which completes the induction.
\\end{proof}

Table~\\ref{tab:results} summarizes sample evaluation metrics.

\\begin{table}[ht]
  \\centering
  \\caption{Summary of experimental results.}
  \\label{tab:results}
  \\begin{tabular}{lccc}
    \\toprule
    Method & Metric A & Metric B & Runtime (s) \\\\
    \\midrule
    Baseline & 0.812 & 0.784 & 1.24 \\\\
    Proposed & \\textbf{0.934} & \\textbf{0.918} & \\textbf{0.89} \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}

\\section{Conclusion}
Summarize your core findings and outline promising directions for future work.

\\begin{thebibliography}{9}
\\bibitem{lanzilotus2026}
L.~Author, \`\`Offline-First Mathematical Publishing,'' \\emph{Journal of Typesetting}, vol.~1, no.~1, pp.~1--12, 2026.
\\end{thebibliography}

\\end{document}
`
      }
    },
    {
      id: 'beamer',
      name: 'Beamer',
      badge: 'Beamer',
      tagline: '16:9 presentation slides with Madrid theme, outline, blocks & columns',
      defaultProjectName: 'Beamer Slides',
      rootFile: 'main.tex',
      files: {
        'main.tex': `\\documentclass[aspectratio=169]{beamer}
\\usetheme{Madrid}
\\usecolortheme{default}
\\usepackage{amsmath, amssymb, booktabs}

\\title[LoTusX Defense Deck]{Presentation \\& Defense Title}
\\subtitle{Subtitle, Course, or Research Seminar}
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
    State the core question clearly in one or two crisp sentences so your audience immediately grasps why it matters.
  \\end{block}
  \\vspace{0.6em}
  \\begin{itemize}
    \\item \\textbf{Objective 1:} Formulate the problem and underlying assumptions.
    \\item \\textbf{Objective 2:} Derive and analyze the proposed framework.
    \\item \\textbf{Objective 3:} Validate results against standard baselines.
  \\end{itemize}
\\end{frame}

\\section{Methodology}
\\begin{frame}{Methodology}
  \\begin{columns}[T]
    \\begin{column}{0.48\\textwidth}
      \\textbf{Setup \\& Assumptions}
      \\begin{itemize}
        \\item Describe input parameters or dataset characteristics.
        \\item Define evaluation metrics clearly.
      \\end{itemize}
    \\end{column}
    \\begin{column}{0.48\\textwidth}
      \\textbf{Proposed Pipeline}
      \\begin{enumerate}
        \\item Preprocessing and normalization.
        \\item Core analytical or algorithmic step.
        \\item Sensitivity checks and verification.
      \\end{enumerate}
    \\end{column}
  \\end{columns}
\\end{frame}

\\section{Key Results}
\\begin{frame}{Key Results}
  \\begin{block}{Core Identity}
    For every real or complex $x$, the exponential series converges absolutely:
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
\\begin{frame}{Conclusion \\& Next Steps}
  \\begin{itemize}
    \\item Restate the key takeaway concisely.
    \\item Highlight practical or theoretical impact.
    \\item Future work: extend to larger domains and test edge cases.
  \\end{itemize}
\\end{frame}

\\begin{frame}
  \\centering
  {\\Huge \\textbf{Thank You!}}\\\\[0.9em]
  {\\large Questions \\& Discussion}
\\end{frame}

\\end{document}
`
      }
    },
    {
      id: 'math_notes',
      name: 'Math Notes',
      badge: 'Math',
      tagline: 'Structured lecture & research notes with definitions, proofs & exercises',
      defaultProjectName: 'Math Notes',
      rootFile: 'main.tex',
      files: {
        'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=0.95in]{geometry}
\\usepackage{amsmath, amssymb, amsthm, mathtools, xcolor, enumitem, hyperref}

\\definecolor{lotusIndigo}{HTML}{4F46E5}
\\definecolor{lotusSlate}{HTML}{334155}

\\hypersetup{
  colorlinks=true,
  linkcolor=lotusIndigo,
  urlcolor=lotusIndigo
}

\\theoremstyle{plain}
\\newtheorem{theorem}{Theorem}[section]
\\newtheorem{proposition}[theorem]{Proposition}
\\newtheorem{lemma}[theorem]{Lemma}
\\newtheorem{corollary}[theorem]{Corollary}

\\theoremstyle{definition}
\\newtheorem{definition}[theorem]{Definition}
\\newtheorem{example}[theorem]{Example}
\\newtheorem{exercise}[theorem]{Exercise}

\\theoremstyle{remark}
\\newtheorem{remark}[theorem]{Remark}

\\newcommand{\\R}{\\mathbb{R}}
\\newcommand{\\N}{\\mathbb{N}}
\\newcommand{\\C}{\\mathbb{C}}
\\newcommand{\\norm}[1]{\\left\\lVert #1 \\right\\rVert}
\\newcommand{\\inner}[2]{\\left\\langle #1, #2 \\right\\rangle}

\\title{\\textcolor{lotusIndigo}{Lecture Notes: Real Analysis \\& Inner Product Spaces}}
\\author{Course Notes \\textbullet\\ LoTusX Studio}
\\date{\\today}

\\begin{document}
\\maketitle
\\tableofcontents
\\vspace{0.8em}
\\hrule
\\vspace{0.8em}

\\section{Inner Product Spaces}

\\begin{definition}[Inner Product]
Let $V$ be a real vector space. An \\emph{inner product} on $V$ is a map $\\inner{\\cdot}{\\cdot} : V \\times V \\to \\R$ that is symmetric, bilinear, and positive-definite:
\\begin{enumerate}[label=(\\roman*)]
  \\item $\\inner{u}{v} = \\inner{v}{u}$ for all $u, v \\in V$;
  \\item $\\inner{\\alpha u + \\beta w}{v} = \\alpha\\inner{u}{v} + \\beta\\inner{w}{v}$ for all $\\alpha, \\beta \\in \\R$;
  \\item $\\inner{v}{v} \\ge 0$, with equality if and only if $v = 0$.
\\end{enumerate}
The induced norm is defined by $\\norm{v} \\coloneqq \\sqrt{\\inner{v}{v}}$.
\\end{definition}

\\begin{theorem}[Cauchy--Schwarz Inequality]
\\label{thm:cs}
For all $u, v \\in V$,
\\[
  \\left|\\inner{u}{v}\\right| \\le \\norm{u}\\,\\norm{v},
\\]
with equality if and only if $u$ and $v$ are linearly dependent.
\\end{theorem}

\\begin{proof}
If $v = 0$, both sides vanish. Otherwise, let $t = \\inner{u}{v} / \\norm{v}^2$ and expand the nonnegative quantity $\\norm{u - tv}^2$:
\\begin{align*}
  0 \\le \\norm{u - tv}^2
    &= \\inner{u - tv}{u - tv} \\\\
    &= \\norm{u}^2 - 2t\\inner{u}{v} + t^2\\norm{v}^2 \\\\
    &= \\norm{u}^2 - \\frac{\\inner{u}{v}^2}{\\norm{v}^2}.
\\end{align*}
Multiplying by $\\norm{v}^2 > 0$ and taking square roots yields the desired bound.
\\end{proof}

\\begin{corollary}[Triangle Inequality]
For all $u, v \\in V$, $\\norm{u + v} \\le \\norm{u} + \\norm{v}$.
\\end{corollary}

\\section{Worked Examples \\& Practice}

\\begin{example}
In $V = \\R^n$ with the Euclidean inner product $\\inner{x}{y} = \\sum_{i=1}^n x_i y_i$, Theorem~\\ref{thm:cs} recovers
\\[
  \\left(\\sum_{i=1}^{n} x_i y_i\\right)^2 \\le \\left(\\sum_{i=1}^{n} x_i^2\\right)\\left(\\sum_{i=1}^{n} y_i^2\\right).
\\]
\\end{example}

\\begin{exercise}
Prove the parallelogram law: for all $u, v \\in V$,
\\[
  \\norm{u + v}^2 + \\norm{u - v}^2 = 2\\norm{u}^2 + 2\\norm{v}^2.
\\]
\\end{exercise}

\\begin{remark}
Use the quick symbol bar below the editor on iPhone and iPad to insert \\texttt{\\textbackslash frac}, \\texttt{\\textbackslash sum}, braces, and math delimiters with one tap.
\\end{remark}

\\end{document}
`
      }
    },
    {
      id: 'blank',
      name: 'Blank',
      badge: 'LaTeX',
      tagline: 'Minimal clean document ready for your custom preamble',
      defaultProjectName: 'Untitled Document',
      rootFile: 'main.tex',
      files: {
        'main.tex': `\\documentclass[11pt]{article}
\\usepackage[margin=1in]{geometry}
\\usepackage{amsmath, amssymb}

\\title{Untitled Document}
\\author{Author Name}
\\date{\\today}

\\begin{document}
\\maketitle

Start writing here.

\\end{document}
`
      }
    }
  ];

  const TEXT_EXTENSIONS = new Set([
    'tex', 'ltx', 'sty', 'cls', 'bib', 'bst', 'bbx', 'cbx', 'def', 'cfg',
    'txt', 'md', 'json', 'csv', 'tsv', 'yaml', 'yml', 'xml', 'svg', 'log', 'tikz', 'pgf'
  ]);

  const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg']);

  function getFileExtension(path) {
    const base = String(path || '').split('/').pop() || '';
    const dot = base.lastIndexOf('.');
    return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
  }

  function isTextFilePath(path) {
    const ext = getFileExtension(path);
    return !ext || TEXT_EXTENSIONS.has(ext);
  }

  function isImageFilePath(path) {
    return IMAGE_EXTENSIONS.has(getFileExtension(path));
  }

  function cleanLatexTitle(raw) {
    return String(raw || '')
      .replace(/\\texorpdfstring\{([^}]*)\}\{[^}]*\}/g, '$1')
      .replace(/\\textcolor\{[^}]*\}\{([^}]*)\}/g, '$1')
      .replace(/\\\\(?:\[[^\]]*\])?/g, ' ')
      .replace(/\\(?:textbf|textit|emph|underline|MakeUppercase|Large|LARGE|large|huge|Huge|bfseries|textbullet)\b/g, ' ')
      .replace(/\\&/g, '&')
      .replace(/\\[a-zA-Z]+\*?/g, ' ')
      .replace(/[{}$~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function readBalancedBraces(src, openIdx) {
    if (src[openIdx] !== '{') return null;
    let depth = 0;
    for (let i = openIdx; i < src.length; i++) {
      const ch = src[i];
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return src.slice(openIdx + 1, i);
        }
      }
    }
    return null;
  }

  function stripTexComments(src) {
    return String(src || '')
      .split('\n')
      .map((line) => {
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
            return line.slice(0, i);
          }
        }
        return line;
      })
      .join('\n');
  }

  /**
   * Detect recommended root .tex file, document badge (Article / Beamer / Math / LaTeX),
   * and extracted \title{...} from project files.
   */
  function analyzeProjectMetadata(projectName, filesMap, preferredRoot) {
    const paths = Object.keys(filesMap || {}).sort();
    const texPaths = paths.filter((p) => /\.tex$/i.test(p));

    let rootFile = preferredRoot && filesMap[preferredRoot] ? preferredRoot : '';
    if (!rootFile) {
      for (const p of texPaths) {
        const entry = filesMap[p];
        const content = typeof entry === 'string' ? entry : (entry && entry.text) || '';
        if (/\\documentclass\b/.test(content) && /\\begin\{document\}/.test(content)) {
          rootFile = p;
          if (/^main\.tex$/i.test(p)) break;
        }
      }
      if (!rootFile) {
        rootFile = texPaths.includes('main.tex') ? 'main.tex' : (texPaths[0] || paths[0] || '');
      }
    }

    const rootEntry = filesMap[rootFile];
    const rootSrc = stripTexComments(
      typeof rootEntry === 'string' ? rootEntry : (rootEntry && rootEntry.text) || ''
    );

    const dcMatch = rootSrc.match(/\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/);
    const docClass = dcMatch ? dcMatch[1].trim().toLowerCase() : '';
    const probe = (projectName + ' ' + rootSrc.slice(0, 3500)).toLowerCase();

    let badge = 'LaTeX';
    if (docClass === 'beamer') {
      badge = 'Beamer';
    } else if (
      /\b(lecture notes|math notes|course notes|homework|problem set|worksheet)\b|\\begin\{exercise\}/.test(probe)
    ) {
      badge = 'Math';
    } else if (docClass === 'article') {
      badge = 'Article';
    } else if (docClass === 'report' || docClass === 'book') {
      badge = 'Report';
    }

    let docTitle = '';
    const titleMatch = rootSrc.match(/\\title\s*(?:\[[^\]]*\])?\s*\{/);
    if (titleMatch) {
      const openIdx = titleMatch.index + titleMatch[0].length - 1;
      const inner = readBalancedBraces(rootSrc, openIdx);
      if (inner) docTitle = cleanLatexTitle(inner);
    }

    return {
      rootFile,
      badge,
      docTitle: docTitle || rootFile || projectName,
      fileCount: paths.length
    };
  }

  function extractOutline(texSource) {
    const lines = String(texSource || '').split('\n');
    const items = [];
    const secRe = /^\s*\\(part|chapter|section|subsection|subsubsection|begin\{frame\})\*?\s*(?:\[[^\]]*\])?\s*(?:\{([^}]*)\})?/;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*%/.test(line)) continue;
      const m = line.match(secRe);
      if (!m) continue;
      const kind = m[1];
      let title = (m[2] || '').trim();
      if (kind === 'begin{frame}') {
        const frameTitleMatch = line.match(/\\begin\{frame\}\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/);
        title = frameTitleMatch ? frameTitleMatch[1].trim() : `Slide (line ${i + 1})`;
      }
      if (!title) continue;
      const level =
        kind === 'part' || kind === 'chapter' ? 0 :
        kind === 'section' || kind === 'begin{frame}' ? 1 :
        kind === 'subsection' ? 2 : 3;
      items.push({
        line: i + 1,
        level,
        kind: kind === 'begin{frame}' ? 'frame' : kind,
        title: cleanLatexTitle(title) || title
      });
    }
    return items;
  }

  global.LotusTemplates = {
    STARTER_TEMPLATES,
    getTemplateById(id) {
      return STARTER_TEMPLATES.find((t) => t.id === id) || STARTER_TEMPLATES[0];
    },
    getFileExtension,
    isTextFilePath,
    isImageFilePath,
    analyzeProjectMetadata,
    extractOutline
  };
})(window);
