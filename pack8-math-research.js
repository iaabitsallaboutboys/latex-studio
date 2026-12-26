const fs = require('fs');
const path = require('path');

const STD_CMDS = new Set((
  'documentclass usepackage RequirePackage ProvidesPackage NeedsTeXFormat input include includeonly subfile import ' +
  'begin end title subtitle author date institute thanks maketitle titlepage tableofcontents listoffigures listoftables ' +
  'part chapter section subsection subsubsection paragraph subparagraph appendix frontmatter mainmatter backmatter ' +
  'label ref eqref pageref autoref cref Cref nameref vref cite citep citet citealt citealp citeauthor citeyear nocite ' +
  'bibliography bibliographystyle addbibresource printbibliography bibitem ' +
  'newcommand renewcommand providecommand DeclareMathOperator DeclareMathSymbol DeclareRobustCommand def gdef edef xdef let global ' +
  'newenvironment renewenvironment newtheorem theoremstyle newcounter setcounter addtocounter stepcounter refstepcounter ' +
  'setlength addtolength newlength settoheight settowidth ' +
  'textbf textit texttt textrm textsf textsc textmd textup textsl textnormal emph underline overline sout texorpdfstring ' +
  'rm bf it sf tt sc sl normalfont upshape mdseries bfseries itshape slshape scshape ' +
  'mathbf mathit mathrm mathsf mathtt mathbb mathcal mathfrak mathscr mathds mathop mathrel mathbin mathord mathclose mathopen ' +
  'bm boldsymbol text mbox hbox vbox parbox makebox framebox fbox raisebox scalebox resizebox rotatebox ' +
  'tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge fontsize selectfont ' +
  'centering raggedright raggedleft flushleft flushright noindent indent par newline linebreak pagebreak clearpage cleardoublepage newpage leavevmode ' +
  'vspace hspace vfill hfill vskip hskip quad qquad enspace thinspace medspace thickspace bigskip medskip smallskip phantom hphantom vphantom ' +
  'baselineskip parskip parindent textwidth linewidth textheight columnwidth ' +
  'item itemsep caption footnote footnotetext footnotemark marginpar url href hyperref hypersetup hypertarget hyperlink ' +
  'includegraphics graphicspath tikzset usetikzlibrary usetheme usecolortheme usefonttheme useinnertheme useoutertheme ' +
  'setbeamercolor setbeamerfont setbeamertemplate frametitle framesubtitle pause only uncover visible onslide alert block alertblock exampleblock ' +
  'column columns multicolumn multirow hline cline toprule midrule bottomrule cmidrule arraystretch tabcolsep ' +
  'color textcolor colorbox fcolorbox definecolor colorlet pagecolor ' +
  'left right big Big bigg Bigg bigl bigr Bigl Bigr biggl biggr Biggl Biggr middle ' +
  'frac dfrac tfrac cfrac binom dbinom tbinom sqrt root over under overset underset stackrel substack atop choose ' +
  'sum prod coprod int iint iiint iiiint oint idotsint lim limsup liminf sup inf max min arg deg det dim exp gcd hom ker lg ln log Pr ' +
  'sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh coth ' +
  'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa varkappa lambda mu nu xi pi varpi rho varrho sigma varsigma tau upsilon phi varphi chi psi omega ' +
  'Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega ' +
  'forall exists nexists neg lnot land lor wedge vee bigwedge bigvee implies impliedby iff to gets mapsto longmapsto ' +
  'rightarrow leftarrow leftrightarrow Rightarrow Leftarrow Leftrightarrow longrightarrow longleftarrow longleftrightarrow Longrightarrow Longleftarrow Longleftrightarrow ' +
  'hookrightarrow hookleftarrow twoheadrightarrow twoheadleftarrow xrightarrow xleftarrow uparrow downarrow updownarrow Uparrow Downarrow Updownarrow nearrow searrow swarrow nwarrow ' +
  'in ni notin subset subseteq supset supseteq subsetneq supsetneq sqsubset sqsubseteq sqsupset sqsupseteq cup cap bigcup bigcap sqcup sqcap setminus smallsetminus emptyset varnothing ' +
  'leq le geq ge neq ne approx equiv cong simeq sim asymp propto perp parallel nparallel mid nmid divides prec preceq succ succeq ll gg triangleleft triangleright ' +
  'cdot cdots ldots vdots ddots dots times otimes bigotimes oplus bigoplus odot bigodot oslash ominus circ bullet star ast pm mp dagger ddagger amalg wr ' +
  'infty partial nabla hbar ell wp Re Im aleph beth gimel daleth flat natural sharp prime backprime surd top bot angle measuredangle sphericalangle triangle square lozenge diamond ' +
  'hat widehat tilde widetilde bar vec dot ddot dddot acute grave breve check mathring overrightarrow overleftarrow overbrace underbrace ' +
  'not langle rangle lfloor rfloor lceil rceil lvert rvert lVert rVert vert Vert backslash ' +
  'qed qedhere tag notag nonumber intertext shortintertext smash mathclap mathllap mathrlap ' +
  'node draw fill filldraw path clip coordinate scope foreach pgfmathsetmacro arrow ' +
  'today TeX LaTeX LaTeXe BibTeX xspace ' +
  'makeatletter makeatother at ifthenelse newif fi else ifnum ifx ifdim AtBeginDocument ' +
  'pagestyle thispagestyle markboth markright fancyhf lhead chead rhead lfoot cfoot rfoot fancyhead fancyfoot ' +
  'pagenumbering addcontentsline addtocontents phantomsection ' +
  'geometry newgeometry restoregeometry linespread setstretch onehalfspacing doublespacing singlespacing ' +
  'numberwithin displaymath mathstyle displaystyle textstyle scriptstyle scriptscriptstyle ' +
  'limits nolimits sideset colon'
).split(/\s+/));

const BASE_THEOREM_MAP = {
  theorem: 'Theorem', thm: 'Theorem',
  lemma: 'Lemma', lem: 'Lemma',
  proposition: 'Proposition', prop: 'Proposition',
  corollary: 'Corollary', cor: 'Corollary',
  definition: 'Definition', defn: 'Definition', def: 'Definition',
  remark: 'Remark', rem: 'Remark',
  example: 'Example', ex: 'Example', exmp: 'Example',
  conjecture: 'Conjecture', conj: 'Conjecture',
  claim: 'Claim',
  axiom: 'Axiom',
  assumption: 'Assumption',
  notation: 'Notation',
  fact: 'Fact',
  observation: 'Observation', obs: 'Observation'
};

const MATH_ENVS = new Set([
  'equation', 'equation*', 'align', 'align*', 'gather', 'gather*',
  'multline', 'multline*', 'flalign', 'flalign*', 'alignat', 'alignat*', 'eqnarray', 'eqnarray*'
]);

const BARE_FUNCS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'coth', 'log', 'ln', 'exp', 'lim', 'limsup',
  'liminf', 'sup', 'inf', 'max', 'min', 'det', 'dim', 'ker', 'deg', 'gcd', 'arg'
]);

const KEY_OPERATORS = {
  '\\bigoplus': 'Direct sum',
  '\\bigotimes': 'Tensor product',
  '\\oplus': 'Direct sum',
  '\\otimes': 'Tensor product',
  '\\cong': 'Isomorphic to',
  '\\simeq': 'Isomorphic / equivalent to',
  '\\hookrightarrow': 'Injective / inclusion map',
  '\\twoheadrightarrow': 'Surjective map',
  '\\mapsto': 'Maps to',
  '\\setminus': 'Set difference',
  '\\emptyset': 'Empty set',
  '\\varnothing': 'Empty set',
  '\\ker': 'Kernel',
  '\\dim': 'Dimension',
  '\\deg': 'Degree',
  '\\hom': 'Homomorphism set',
  '\\det': 'Determinant',
  '\\triangleleft': 'Ideal / normal subgroup'
};

function stripComment(line) {
  let esc = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\') { esc = !esc; continue; }
    if (ch === '%' && !esc) return line.slice(0, i);
    esc = false;
  }
  return line;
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

function classifyCanonicalType(displayType) {
  const s = String(displayType || '').toLowerCase();
  if (s.includes('theo')) return 'theorem';
  if (s.includes('lem')) return 'lemma';
  if (s.includes('prop')) return 'proposition';
  if (s.includes('cor')) return 'corollary';
  if (s.includes('def')) return 'definition';
  if (s.includes('conj')) return 'conjecture';
  if (s.includes('claim')) return 'claim';
  if (s.includes('ax')) return 'axiom';
  if (s.includes('notat')) return 'notation';
  if (s.includes('ex')) return 'example';
  if (s.includes('rem') || s.includes('obs')) return 'remark';
  return 'other';
}

function isLayoutMacro(name, def, kind) {
  if (kind === 'operator') return false;
  const bare = name.replace(/^\\/, '').toLowerCase();
  if (/dean|chair|member|advis|panel|committ|program|degree|college|dept|depart|univ|school|campus|course|instit|abstract|acknow|dedic|cover|header|footer|logo|thesis|dissert/.test(bare)) {
    return true;
  }
  if (/^(author|title|subtitle|date|month|year|name|thm|lem|prop|cor|defn|def|rem|exmp|ex|proof|claim|obs|notat)$/.test(bare)) {
    if (/\\begin\{/.test(def) || !/[\\^_$]/.test(def)) return true;
  }
  if (/\\(?:begin|end|chapter|section|subsection|vspace|hspace|baselineskip|fontsize|textwidth|linewidth|includegraphics|centering|raggedright|newpage|clearpage|pagestyle|thispagestyle|addcontentsline|textbf|textit|textsc|underline|Large|LARGE|huge|Huge|small|footnotesize|noindent|par|vskip|hskip|setcounter|renewcommand|newtheorem|leavevmode)\b/.test(def)) {
    return true;
  }
  if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(def) && !/[\\^_$]/.test(def)) {
    return true;
  }
  return false;
}

function normalizeMathExpr(expr) {
  return String(expr || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/([_^])\{([A-Za-z0-9])\}/g, '$1$2');
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Smartly collapse concrete indexed instances (e.g. A_0, A_1, A_{-1} -> A_\gamma; L_k(1,2) -> L_k(1,n))
function collapseNotations(rawItems) {
  const result = [];
  const symGroups = new Map(); // "A_" or "R^" -> { vars: [], ints: [] }
  const structures = [];
  const rest = [];

  const SYM_RE = /^([A-Z]|\\(?:Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega))([_^])(?:\{([^{}]+)\}|(\\[a-zA-Z]+|[A-Za-z0-9]))$/;
  const VAR_IDX_RE = /^(?:[a-z]|\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|lambda|mu|nu|sigma|tau|phi|varphi|psi|omega))$/;
  const INT_IDX_RE = /^-?\d+$/;
  const PREF_VARS = new Set(['\\gamma', 'g', 'n', 'm', 'i', 'k', '\\alpha']);

  for (const item of rawItems) {
    if (item.kind === 'Symbol') {
      const m = item.expr.match(SYM_RE);
      if (m) {
        const base = m[1], op = m[2], idx = (m[3] || m[4] || '').trim();
        const isInt = INT_IDX_RE.test(idx);
        const isVar = !isInt && VAR_IDX_RE.test(idx);
        if (isInt || isVar) {
          const gKey = base + op;
          if (!symGroups.has(gKey)) symGroups.set(gKey, { base, op, vars: [], ints: [] });
          const g = symGroups.get(gKey);
          if (isVar) g.vars.push({ item, idx });
          else g.ints.push({ item, idx });
          continue;
        }
      }
      // Drop 1-use non-definition stray symbols
      if (!item.inDef && item.count < 2) continue;
      rest.push(item);
    } else if (item.kind === 'Structure') {
      structures.push({ ...item, variants: [] });
    } else {
      // Keep Operators only if used at least twice or introduced in a definition
      if (item.kind === 'Operator' && !item.inDef && item.count < 2) continue;
      rest.push(item);
    }
  }

  // 1. Collapse indexed Symbol groups
  for (const g of symGroups.values()) {
    if (g.vars.length > 0) {
      // Sort symbolic candidates: inDef -> preferred index letter -> highest usage count
      g.vars.sort((a, b) =>
        (b.item.inDef ? 1 : 0) - (a.item.inDef ? 1 : 0) ||
        (PREF_VARS.has(b.idx) ? 1 : 0) - (PREF_VARS.has(a.idx) ? 1 : 0) ||
        b.item.count - a.item.count
      );
      const primary = { ...g.vars[0].item, variants: [] };
      const absorbed = [...g.vars.slice(1).map(x => x.item), ...g.ints.map(x => x.item)];
      for (const a of absorbed) {
        primary.count += a.count;
        if (a.inDef && !primary.inDef) { primary.inDef = true; primary.file = a.file; primary.line = a.line; }
        primary.variants.push(a.expr);
      }
      if (primary.inDef || primary.count >= 2) result.push(primary);
    } else if (g.ints.length >= 3) {
      // 3+ concrete numeric indices with no general form (e.g. M_1, M_2, M_3) -> auto-generalize to M_i / M^n
      g.ints.sort((a, b) => (b.item.inDef ? 1 : 0) - (a.item.inDef ? 1 : 0) || b.item.count - a.item.count);
      const first = g.ints[0].item;
      const genIdx = g.op === '^' ? 'n' : 'i';
      const merged = {
        ...first,
        expr: `${g.base}${g.op}${genIdx}`,
        count: g.ints.reduce((s, x) => s + x.item.count, 0),
        inDef: g.ints.some(x => x.item.inDef),
        variants: g.ints.map(x => x.item.expr)
      };
      result.push(merged);
    } else {
      // 1 or 2 concrete numeric indices (e.g. E^0 and E^1, or K_0) -> keep distinct if used >= 2 or inDef
      for (const x of g.ints) {
        if (x.item.inDef || x.item.count >= 2) result.push({ ...x.item, variants: [] });
      }
    }
  }

  // 2. Collapse concrete numeric Structure specializations into general templates (e.g. L_k(1,2) -> L_k(1,n))
  const structTemplates = [];
  const structConcrete = [];
  for (const s of structures) {
    const open = s.expr.indexOf('(');
    const close = s.expr.lastIndexOf(')');
    if (open !== -1 && close > open) {
      const prefix = s.expr.slice(0, open);
      const inside = s.expr.slice(open + 1, close);
      const varTokens = inside.match(/\b[a-z]\b/g) || [];
      if (varTokens.length > 0) {
        const pattern = inside
          .split(/(\b[a-z]\b)/)
          .map(part => /^[a-z]$/.test(part) ? '-?\\d+' : escapeRegExp(part).replace(/\s+/g, '\\s*'))
          .join('');
        const re = new RegExp('^' + escapeRegExp(prefix) + '\\(\\s*' + pattern + '\\s*\\)$');
        structTemplates.push({ item: s, re, varCount: varTokens.length });
      } else if (/^[\d,\s+-]+$/.test(inside)) {
        structConcrete.push(s);
      } else {
        result.push(s);
      }
    } else {
      result.push(s);
    }
  }
  // Prefer more specific templates first (e.g. L_k(1,n) before L_k(m,n))
  structTemplates.sort((a, b) => a.varCount - b.varCount || b.item.count - a.item.count);
  for (const c of structConcrete) {
    const match = structTemplates.find(t => t.re.test(c.expr));
    if (match) {
      match.item.count += c.count;
      if (c.inDef && !match.item.inDef) { match.item.inDef = true; match.item.file = c.file; match.item.line = c.line; }
      match.item.variants.push(c.expr);
    } else {
      result.push(c);
    }
  }
  for (const t of structTemplates) result.push(t.item);

  for (const r of rest) result.push({ ...r, variants: [] });
  return result;
}

function extractMathSpansFromBody(cleanLines, startLineIdx) {
  const spans = [];
  let inDef = false;
  let inMathEnv = null;
  let mathEnvLines = [];
  let mathEnvStart = 0;

  for (let i = startLineIdx; i < cleanLines.length; i++) {
    const line = cleanLines[i];
    const lineNo = i + 1;
    if (line.includes('\\end{document}')) break;

    if (/\\begin\{(?:definition|defn|notation)\b/i.test(line)) inDef = true;

    if (!inMathEnv) {
      const mStart = line.match(/\\begin\{(equation|align|gather|multline|flalign|alignat)\*?\}/);
      if (mStart) {
        inMathEnv = mStart[0].slice(7, -1);
        mathEnvStart = lineNo;
        mathEnvLines = [line.slice(mStart.index + mStart[0].length)];
        const closeTag = '\\end{' + inMathEnv + '}';
        if (mathEnvLines[0].includes(closeTag)) {
          spans.push({ text: mathEnvLines[0].split(closeTag)[0], line: lineNo, inDef });
          inMathEnv = null;
        }
        continue;
      }

      let pos = 0;
      const n = line.length;
      const isEsc = (k) => { let c = 0; for (let p = k - 1; p >= 0 && line[p] === '\\'; p--) c++; return c % 2 === 1; };
      while (pos < n) {
        if (line[pos] === '$' && line[pos + 1] === '$' && !isEsc(pos)) {
          let j = pos + 2;
          while (j < n - 1 && !(line[j] === '$' && line[j + 1] === '$' && !isEsc(j))) j++;
          if (j < n - 1) { spans.push({ text: line.slice(pos + 2, j), line: lineNo, inDef }); pos = j + 2; continue; }
        } else if (line[pos] === '$' && !isEsc(pos)) {
          let j = pos + 1;
          while (j < n && !(line[j] === '$' && !isEsc(j))) j++;
          if (j < n) { spans.push({ text: line.slice(pos + 1, j), line: lineNo, inDef }); pos = j + 1; continue; }
        } else if (line[pos] === '\\' && (line[pos + 1] === '(' || line[pos + 1] === '[') && !isEsc(pos)) {
          const closeTok = line[pos + 1] === '(' ? '\\)' : '\\]';
          const j = line.indexOf(closeTok, pos + 2);
          if (j !== -1) { spans.push({ text: line.slice(pos + 2, j), line: lineNo, inDef }); pos = j + 2; continue; }
        }
        pos++;
      }
    } else {
      const closeTag = '\\end{' + inMathEnv + '}';
      if (line.includes(closeTag)) {
        mathEnvLines.push(line.split(closeTag)[0]);
        spans.push({ text: mathEnvLines.join(' '), line: mathEnvStart, inDef });
        inMathEnv = null;
      } else {
        mathEnvLines.push(line);
      }
    }

    if (/\\end\{(?:definition|defn|notation)\b/i.test(line)) inDef = false;
  }
  return spans;
}

function parseBibMap(projDir, files) {
  const map = {};
  for (const f of files.filter(x => x.toLowerCase().endsWith('.bib'))) {
    let src = '';
    try { src = fs.readFileSync(path.join(projDir, f), 'utf8'); } catch { continue; }
    const re = /@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,/g;
    let m;
    while ((m = re.exec(src))) {
      const type = m[1].toLowerCase();
      if (type === 'comment' || type === 'preamble' || type === 'string') continue;
      const key = m[2].trim();
      let depth = 1, i = re.lastIndex;
      while (i < src.length && depth > 0) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      const body = src.slice(re.lastIndex, Math.max(re.lastIndex, i - 1));
      const getF = (field) => {
        const fr = new RegExp('\\b' + field + '\\s*=\\s*(?:\\{([\\s\\S]*?)\\}|"([^"]*)"|(\\d+))', 'i');
        const fm = body.match(fr);
        return fm ? (fm[1] || fm[2] || fm[3] || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim() : '';
      };
      map[key] = {
        key, type, file: f,
        title: getF('title'),
        author: getF('author') || getF('editor'),
        year: getF('year') || getF('date').slice(0, 4),
        venue: getF('journal') || getF('booktitle') || getF('publisher') || ''
      };
      re.lastIndex = i;
    }
  }
  return map;
}

module.exports = function registerPack8Routes(app, { PROJECTS_DIR, safeName, listFilesRecursive }) {
  function resolveRel(rawTarget, fromRel, lowerMap) {
    let p = String(rawTarget || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    if (!p) return null;
    const tries = [p, p + '.tex'];
    const dir = path.posix.dirname(fromRel || '');
    if (dir && dir !== '.') tries.push(path.posix.join(dir, p), path.posix.join(dir, p + '.tex'));
    for (const t of tries) {
      const hit = lowerMap.get(t.toLowerCase());
      if (hit) return hit;
    }
    return null;
  }

  function getOrderedTexFiles(projDir, mainFile) {
    const all = listFilesRecursive(projDir);
    const tex = all.filter(f => f.toLowerCase().endsWith('.tex'));
    const lowerMap = new Map();
    for (const f of all) lowerMap.set(f.toLowerCase(), f);

    const ordered = [];
    const visited = new Set();
    function walk(rel) {
      if (!rel || visited.has(rel)) return;
      const full = path.join(projDir, rel);
      if (!fs.existsSync(full)) return;
      visited.add(rel);
      ordered.push(rel);
      try {
        const clean = fs.readFileSync(full, 'utf8').split(/\r?\n/).map(stripComment).join('\n');
        const re = /\\(?:input|include|subfile|import\{[^}]*\})\{([^}]+)\}/g;
        let m;
        while ((m = re.exec(clean))) {
          const hit = resolveRel(m[1], rel, lowerMap);
          if (hit) walk(hit);
        }
      } catch {}
    }

    const start = resolveRel(mainFile, '', lowerMap) || (tex.includes('main.tex') ? 'main.tex' : tex[0]);
    if (start) walk(start);
    for (const f of tex) if (!visited.has(f)) ordered.push(f);
    return { all, tex: ordered };
  }

  function analyzeProject(projDir, mainFile) {
    const { all, tex: texFiles } = getOrderedTexFiles(projDir, mainFile);
    const bibs = parseBibMap(projDir, all);
    const hasBibFiles = all.some(f => f.toLowerCase().endsWith('.bib'));

    const fileContents = new Map();
    const theoremEnvMap = { ...BASE_THEOREM_MAP };
    const macros = [];
    const definedNames = new Set();
    const macroDefHits = new Map();
    const macroConflicts = [];

    for (const file of texFiles) {
      let raw = '';
      try { raw = fs.readFileSync(path.join(projDir, file), 'utf8'); } catch { continue; }
      const rawLines = raw.split(/\r?\n/);
      const cleanLines = rawLines.map(stripComment);
      const cleanText = cleanLines.join('\n');
      fileContents.set(file, { raw, rawLines, cleanLines, cleanText });

      const ntRe = /\\newtheorem\*?\{([^}]+)\}(?:\[[^\]]*\])?\{([^}]+)\}/g;
      let m;
      while ((m = ntRe.exec(cleanText))) {
        const envKey = m[1].trim();
        const disp = m[2].trim().replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1');
        theoremEnvMap[envKey] = disp;
      }

      const lineStarts = [0];
      for (let i = 0; i < cleanLines.length; i++) lineStarts.push(lineStarts[i] + cleanLines[i].length + 1);
      const idxToLine = (idx) => {
        let lo = 0, hi = lineStarts.length - 1;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (lineStarts[mid] <= idx) lo = mid;
          else hi = mid - 1;
        }
        return lo + 1;
      };

      const addMacro = (name, args, def, line, kind) => {
        if (definedNames.has(name)) {
          macroConflicts.push({
            name, file, line,
            message: kind === 'newcommand' ? `Duplicate \\newcommand for ${name}` : `${name} redefined via \\${kind}`
          });
        }
        definedNames.add(name);
        macroDefHits.set(name, (macroDefHits.get(name) || 0) + 1);
        const category = isLayoutMacro(name, def, kind) ? 'layout' : 'math';
        macros.push({ name, args, def, file, line, kind, category, count: 0 });
      };

      const ncRe = /\\(newcommand|renewcommand|providecommand)\*?\s*\{\\([a-zA-Z]+)\}/g;
      while ((m = ncRe.exec(cleanText))) {
        const kind = m[1];
        const name = '\\' + m[2];
        const line = idxToLine(m.index);
        let pos = ncRe.lastIndex;
        let args = 0;
        while (pos < cleanText.length && /\s/.test(cleanText[pos])) pos++;
        if (cleanText[pos] === '[') {
          const argB = readBalanced(cleanText, pos, '[', ']');
          if (argB) { args = parseInt(argB.content, 10) || 0; pos = argB.end; }
        }
        while (pos < cleanText.length && /\s/.test(cleanText[pos])) pos++;
        if (cleanText[pos] === '[') {
          const defOpt = readBalanced(cleanText, pos, '[', ']');
          if (defOpt) pos = defOpt.end;
        }
        while (pos < cleanText.length && /\s/.test(cleanText[pos])) pos++;
        const bodyB = readBalanced(cleanText, pos, '{', '}');
        addMacro(name, args, bodyB ? bodyB.content.trim() : '', line, kind);
      }

      const opRe = /\\DeclareMathOperator(\*?)\s*\{\\([a-zA-Z]+)\}\s*\{([^}]+)\}/g;
      while ((m = opRe.exec(cleanText))) {
        addMacro('\\' + m[2], 0, `\\operatorname${m[1]}{${m[3].trim()}}`, idxToLine(m.index), 'operator');
      }

      const defRe = /\\def\\([a-zA-Z]+)\s*\{([^{}\n]+)\}/g;
      while ((m = defRe.exec(cleanText))) {
        addMacro('\\' + m[1], 0, m[2].trim(), idxToLine(m.index), 'def');
      }
    }

    const labels = {};
    const nodes = [];
    const nodeByLabel = new Map();
    const proofs = [];
    const unknownCmdMap = new Map();
    const envCounters = {};
    const notationMap = new Map();

    const addNotation = (rawExpr, kind, file, line, inDef, hint = '') => {
      const expr = normalizeMathExpr(rawExpr);
      if (!expr || expr.length < 2 || expr.length > 48) return;
      const key = expr.replace(/\s+/g, '');
      const prev = notationMap.get(key);
      if (prev) {
        prev.count++;
        if (inDef && !prev.inDef) { prev.inDef = true; prev.file = file; prev.line = line; }
        if (hint && !prev.hint) prev.hint = hint;
      } else {
        notationMap.set(key, { expr, kind, count: 1, file, line, inDef: Boolean(inDef), hint });
      }
    };

    for (const file of texFiles) {
      const fc = fileContents.get(file);
      if (!fc) continue;
      const { cleanLines, cleanText } = fc;

      for (const mac of macros) {
        const esc = mac.name.slice(1);
        const r = new RegExp('\\\\' + esc + '(?![a-zA-Z])', 'g');
        const hits = cleanText.match(r);
        if (hits) mac.count += hits.length;
      }

      const docIdx = cleanText.indexOf('\\begin{document}');
      const bodyStartLine = docIdx === -1 ? 0 : cleanText.slice(0, docIdx).split('\n').length;

      const mathSpans = extractMathSpansFromBody(cleanLines, bodyStartLine);
      for (const sp of mathSpans) {
        const masked = sp.text.replace(
          /\\(?:text|textbf|textit|emph|mbox|label|ref|eqref|cite|hspace|vspace|color)\*?\{[^}]*\}/g,
          ' '
        );
        let m;

        // 1. Parametrized algebraic structures: L_k(1,n), L_K(E), M_n(R), K_0(R)
        const paramRe = /(?:\\(?:mathbb|mathcal|mathfrak|mathscr|mathrm|mathbf|operatorname\*?)\{[A-Za-z0-9]+\}|(?<![a-zA-Z\\])[A-Z])(?:_(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*+-])|\^(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*+-]))*\([A-Za-z0-9,\s_^{}\\*+-]{1,20}\)/g;
        while ((m = paramRe.exec(masked))) {
          const tok = m[0].trim();
          if (/[_^\\,]/.test(tok) || sp.inDef) addNotation(tok, 'Structure', file, sp.line, sp.inDef);
        }

        // 2. Styled sets / spaces / rings: \mathbb{Z}^{>0}, \mathscr{S}, \mathcal{A}
        const styledRe = /\\(?:mathbb|mathcal|mathfrak|mathscr|mathbf|mathsf|mathds)\{[A-Za-z0-9]+\}(?:_(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*+-])|\^(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*><+-]))*/g;
        while ((m = styledRe.exec(masked))) {
          addNotation(m[0], 'Set / Space', file, sp.line, sp.inDef);
        }

        // 3. Direct sums / graded decompositions: \bigoplus_{\gamma \in \Gamma} A_\gamma
        const bigSumRe = /\\(?:bigoplus|bigotimes)_(?:\{[^{}]{1,22}\}|\\[a-zA-Z]+|[A-Za-z0-9]+)(?:\s+[A-Za-z](?:_(?:\{[^{}]{1,10}\}|\\[a-zA-Z]+|[A-Za-z0-9])|\^(?:\{[^{}]{1,10}\}|[A-Za-z0-9*+-]))*)?/g;
        while ((m = bigSumRe.exec(masked))) {
          addNotation(m[0], 'Structure', file, sp.line, sp.inDef);
        }

        // 4. Upright math operators: \mathrm{deg}, \operatorname{supp}
        const opNameRe = /\\(?:operatorname\*?|mathrm)\{[A-Za-z][A-Za-z0-9\s-]{1,18}\}/g;
        while ((m = opNameRe.exec(masked))) {
          addNotation(m[0], 'Operator', file, sp.line, sp.inDef);
        }

        // 5. Subscripted / superscripted uppercase & Greek objects: A_\gamma, S^*, R^n, E^0
        const subSupRe = /(?:(?<![a-zA-Z\\])[A-Z]|\\(?:Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega))(?:_(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*+-])|\^(?:\{[^{}]{1,14}\}|\\[a-zA-Z]+|[A-Za-z0-9*><+-]))+/g;
        while ((m = subSupRe.exec(masked))) {
          addNotation(m[0], 'Symbol', file, sp.line, sp.inDef);
        }

        // 6. Standard algebraic operators & relations
        const keyOpRe = /\\(bigoplus|bigotimes|oplus|otimes|cong|simeq|hookrightarrow|twoheadrightarrow|mapsto|setminus|emptyset|varnothing|ker|dim|deg|hom|det|triangleleft)\b/g;
        while ((m = keyOpRe.exec(masked))) {
          const tok = '\\' + m[1];
          addNotation(tok, 'Operator', file, sp.line, sp.inDef, KEY_OPERATORS[tok] || '');
        }

        // 7. Uppercase Greek groups/sets only (\Gamma, \Delta, \Lambda, etc.) — skips lowercase dummy indices
        const greekRe = /\\(Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega)\b/g;
        while ((m = greekRe.exec(masked))) {
          addNotation('\\' + m[1], 'Greek', file, sp.line, sp.inDef);
        }
      }

      for (let i = bodyStartLine; i < cleanLines.length; i++) {
        const ln = cleanLines[i];
        const cmdRe = /\\([a-zA-Z]{2,})/g;
        let cm;
        while ((cm = cmdRe.exec(ln))) {
          const word = cm[1];
          const full = '\\' + word;
          if (STD_CMDS.has(word) || definedNames.has(full)) continue;
          if (/^(?:begin|end|ref|cite|label|new|renew|Declare|set|use|if|the|@)/.test(word)) continue;
          const prev = unknownCmdMap.get(full);
          if (prev) prev.count++;
          else unknownCmdMap.set(full, { name: full, count: 1, file, line: i + 1 });
        }
      }

      const envStack = [];
      let lastThmNodeId = null;
      let inBody = docIdx === -1;

      for (let i = 0; i < cleanLines.length; i++) {
        const line = cleanLines[i];
        const lineNo = i + 1;
        if (!inBody) {
          if (line.includes('\\begin{document}')) inBody = true;
          continue;
        }
        if (line.includes('\\end{document}')) break;

        const secM = line.match(/\\(part|chapter|section|subsection|subsubsection)\*?\{([^}]+)\}/);
        if (secM) {
          const secKind = secM[1].charAt(0).toUpperCase() + secM[1].slice(1);
          const secTitle = secM[2].trim();
          const lookAhead = [line, cleanLines[i + 1] || '', cleanLines[i + 2] || ''].join(' ');
          const lm = lookAhead.match(/\\label\{([^}]+)\}/);
          if (lm && !labels[lm[1]]) {
            labels[lm[1]] = {
              label: lm[1], kind: secKind, env: secM[1], title: secTitle,
              file, line: lineNo, snippet: secTitle, isMath: false
            };
          }
        }

        const beginRe = /\\begin\{([a-zA-Z0-9*]+)\}(?:\[([^\]]*)\])?/g;
        let bm;
        while ((bm = beginRe.exec(line))) {
          const env = bm[1];
          const optTitle = (bm[2] || '').trim();
          const isThm = Boolean(theoremEnvMap[env]);
          const isMath = MATH_ENVS.has(env);
          const isProof = env === 'proof';
          if (isThm || isMath || isProof || env === 'figure' || env === 'table') {
            envStack.push({
              env, startLine: lineNo, title: optTitle, bodyLines: [],
              isThm, isMath, isProof, afterBegin: line.slice(bm.index + bm[0].length)
            });
          }
        }

        for (const st of envStack) {
          if (st.startLine === lineNo) st.bodyLines.push(st.afterBegin);
          else st.bodyLines.push(line);
        }

        const endRe = /\\end\{([a-zA-Z0-9*]+)\}/g;
        let em;
        while ((em = endRe.exec(line))) {
          const env = em[1];
          for (let s = envStack.length - 1; s >= 0; s--) {
            if (envStack[s].env !== env) continue;
            const blk = envStack.splice(s, 1)[0];
            if (blk.bodyLines.length) {
              const lastIdx = blk.bodyLines.length - 1;
              blk.bodyLines[lastIdx] = blk.bodyLines[lastIdx].replace(new RegExp('\\\\end\\{' + env.replace(/\*/g, '\\*') + '\\}.*$'), '');
            }
            const body = blk.bodyLines.join('\n').trim();

            if (blk.isThm) {
              const cleanBody = body.replace(/\\label\{[^}]+\}/g, '').trim();
              if (/^(?:\\(?:rm|it|bf|em|normalfont|upshape)\s*)*#\d\s*$/.test(cleanBody)) break;
              const disp = theoremEnvMap[env];
              const canon = classifyCanonicalType(disp);
              envCounters[canon] = (envCounters[canon] || 0) + 1;
              const lm = body.match(/\\label\{([^}]+)\}/);
              const lab = lm ? lm[1].trim() : null;
              const id = lab || `${file}:${blk.startLine}`;
              const isCited = /^[\s{(\[]*(?:\\rm\s*)?\\cite/.test(cleanBody) || /\\cite/.test(blk.title);

              const stmtRefs = [];
              const rr = /\\(?:eq|auto|page|c|C)?ref\{([^}]+)\}/g;
              let rm;
              while ((rm = rr.exec(cleanBody))) {
                rm[1].split(',').forEach(k => { if (k.trim()) stmtRefs.push(k.trim()); });
              }

              const node = {
                id, label: lab, env, displayType: disp, type: canon,
                num: envCounters[canon], title: blk.title,
                file, line: blk.startLine, endLine: lineNo,
                snippet: cleanBody.slice(0, 900),
                stmtRefs: [...new Set(stmtRefs)],
                proofRefs: [], hasProof: false, isCited,
                inDegree: 0, outDegree: 0
              };
              nodes.push(node);
              if (lab) {
                nodeByLabel.set(lab, node);
                labels[lab] = {
                  label: lab, kind: disp, env,
                  title: blk.title || `${disp} ${node.num}`,
                  file, line: blk.startLine, snippet: cleanBody.slice(0, 900), isMath: false
                };
              }
              lastThmNodeId = node.id;
            } else if (blk.isProof) {
              let targetLabel = null;
              const tm = blk.title.match(/\\(?:eq|auto|page|c|C)?ref\{([^}]+)\}/);
              if (tm) targetLabel = tm[1].split(',')[0].trim();

              const pRefs = [];
              const rr = /\\(?:eq|auto|page|c|C)?ref\{([^}]+)\}/g;
              let rm;
              while ((rm = rr.exec(body))) {
                rm[1].split(',').forEach(k => { if (k.trim()) pRefs.push(k.trim()); });
              }
              proofs.push({ file, line: blk.startLine, targetLabel, prevNodeId: lastThmNodeId, refs: [...new Set(pRefs)] });
            } else if (blk.isMath) {
              const lRe = /\\label\{([^}]+)\}/g;
              let lm;
              while ((lm = lRe.exec(body))) {
                const lab = lm[1].trim();
                let mathExpr = body.replace(/\\label\{[^}]+\}/g, '').replace(/\\notag|\\nonumber/g, '').trim();
                if (env.startsWith('align') || env.startsWith('flalign')) mathExpr = `\\begin{aligned}${mathExpr}\\end{aligned}`;
                else if (env.startsWith('gather')) mathExpr = `\\begin{gathered}${mathExpr}\\end{gathered}`;
                labels[lab] = {
                  label: lab, kind: 'Equation', env, title: `Equation (${lab})`,
                  file, line: blk.startLine, snippet: mathExpr.slice(0, 900), isMath: true
                };
              }
            } else if (env === 'figure' || env === 'table') {
              const lm = body.match(/\\label\{([^}]+)\}/);
              if (lm) {
                const capM = body.match(/\\caption(?:\[[^\]]*\])?\{([^}]+)\}/);
                labels[lm[1].trim()] = {
                  label: lm[1].trim(), kind: env === 'figure' ? 'Figure' : 'Table', env,
                  title: capM ? capM[1].trim() : lm[1].trim(),
                  file, line: blk.startLine, snippet: capM ? capM[1].trim() : `${env} in ${file}`, isMath: false
                };
              }
            }
            break;
          }
        }

        const anyLabRe = /\\label\{([^}]+)\}/g;
        let al;
        while ((al = anyLabRe.exec(line))) {
          const lab = al[1].trim();
          if (!labels[lab]) {
            const ctx = cleanLines.slice(Math.max(0, i - 1), Math.min(cleanLines.length, i + 3)).join('\n').trim();
            labels[lab] = {
              label: lab, kind: 'Label', env: '', title: lab,
              file, line: lineNo, snippet: ctx.slice(0, 400), isMath: false
            };
          }
        }
      }
    }

    for (const mac of macros) {
      mac.count = Math.max(0, mac.count - (macroDefHits.get(mac.name) || 1));
    }

    const nodeById = new Map(nodes.map(n => [n.id, n]));
    for (const pr of proofs) {
      let target = null;
      if (pr.targetLabel && nodeByLabel.has(pr.targetLabel)) target = nodeByLabel.get(pr.targetLabel);
      else if (pr.prevNodeId && nodeById.has(pr.prevNodeId)) target = nodeById.get(pr.prevNodeId);
      if (target) {
        target.hasProof = true;
        target.proofLine = pr.line;
        target.proofRefs = [...new Set([...target.proofRefs, ...pr.refs])];
      }
    }

    const edges = [];
    const edgeSeen = new Set();
    const adj = new Map(nodes.map(n => [n.id, []]));
    for (const node of nodes) {
      const addDeps = (refList, kind) => {
        for (const r of refList) {
          const dep = nodeByLabel.get(r);
          if (!dep || dep.id === node.id) continue;
          const ek = `${dep.id}=>${node.id}`;
          if (edgeSeen.has(ek)) continue;
          edgeSeen.add(ek);
          edges.push({ from: dep.id, to: node.id, kind });
          adj.get(dep.id).push(node.id);
          dep.outDegree++;
          node.inDegree++;
        }
      };
      addDeps(node.proofRefs, 'proof');
      addDeps(node.stmtRefs, 'statement');
    }

    const color = new Map();
    const cycleNodes = new Set();
    const cycleEdges = new Set();
    const pathStack = [];
    function dfs(u) {
      color.set(u, 1);
      pathStack.push(u);
      for (const v of adj.get(u) || []) {
        const c = color.get(v) || 0;
        if (c === 1) {
          cycleEdges.add(`${u}=>${v}`);
          const idx = pathStack.indexOf(v);
          for (let k = idx; k < pathStack.length; k++) cycleNodes.add(pathStack[k]);
        } else if (c === 0) dfs(v);
      }
      pathStack.pop();
      color.set(u, 2);
    }
    for (const n of nodes) if (!color.get(n.id)) dfs(n.id);

    const unusedLemmas = nodes
      .filter(n => (n.type === 'lemma' || n.type === 'claim') && n.outDegree === 0)
      .map(n => n.id);

    const lint = [];
    const pushLint = (item) => { if (lint.length < 350) lint.push(item); };

    for (const file of texFiles) {
      const fc = fileContents.get(file);
      if (!fc) continue;
      const { cleanLines } = fc;
      let inDocument = !fc.cleanText.includes('\\begin{document}');
      let inMathEnv = false;
      let leftCountFile = 0, rightCountFile = 0;

      for (let i = 0; i < cleanLines.length; i++) {
        const line = cleanLines[i];
        const lineNo = i + 1;
        if (!inDocument) {
          if (line.includes('\\begin{document}')) inDocument = true;
          else continue;
        }
        if (line.includes('\\end{document}')) break;
        if (/\\begin\{(equation|align|gather|multline|flalign)\*?\}/.test(line)) inMathEnv = true;

        const refRe = /\\(?:eq|auto|page|c|C)?ref\{([^}]+)\}/g;
        let rm;
        while ((rm = refRe.exec(line))) {
          for (const rawK of rm[1].split(',')) {
            const k = rawK.trim();
            if (k && !labels[k]) {
              pushLint({
                severity: 'error', category: 'refs', code: 'broken-ref',
                file, line: lineNo, ch: rm.index, len: rm[0].length,
                message: `Undefined label "${k}" in ${rm[0]}`, excerpt: line.trim()
              });
            }
          }
        }

        if (hasBibFiles || Object.keys(bibs).length > 0) {
          const citeRe = /\\(?:[a-z]*cite[a-z]*|nocite)\*?(?:\[[^\]]*\]){0,2}\{([^}]+)\}/g;
          let cm;
          while ((cm = citeRe.exec(line))) {
            for (const rawK of cm[1].split(',')) {
              const k = rawK.trim();
              if (k && k !== '*' && !bibs[k]) {
                pushLint({
                  severity: 'error', category: 'refs', code: 'broken-cite',
                  file, line: lineNo, ch: cm.index, len: cm[0].length,
                  message: `Missing BibTeX entry "${k}"`, excerpt: line.trim()
                });
              }
            }
          }
        }

        const ddIdx = line.indexOf('$$');
        if (ddIdx !== -1 && (ddIdx === 0 || line[ddIdx - 1] !== '\\')) {
          pushLint({
            severity: 'info', category: 'math', code: 'double-dollar',
            file, line: lineNo, ch: ddIdx, len: 2,
            message: 'Prefer \\[ ... \\] over plain TeX $$ ... $$ for proper spacing', excerpt: line.trim()
          });
        }

        const ellRe = /(?<!\.)\.\.\.(?!\.)/g;
        let em;
        while ((em = ellRe.exec(line))) {
          pushLint({
            severity: 'warning', category: 'math', code: 'raw-ellipsis',
            file, line: lineNo, ch: em.index, len: 3,
            message: 'Use \\dots or \\cdots instead of three raw periods "..."',
            excerpt: line.trim(), fix: { find: '...', replace: '\\dots' }
          });
        }

        const lMatches = line.match(/\\left(?![a-zA-Z])/g) || [];
        const rMatches = line.match(/\\right(?![a-zA-Z])/g) || [];
        leftCountFile += lMatches.length;
        rightCountFile += rMatches.length;
        if (!inMathEnv && lMatches.length !== rMatches.length && (lMatches.length + rMatches.length) > 0) {
          pushLint({
            severity: 'warning', category: 'math', code: 'left-right-line',
            file, line: lineNo, ch: line.indexOf(lMatches.length > rMatches.length ? '\\left' : '\\right'), len: 6,
            message: `Unbalanced \\left (${lMatches.length}) and \\right (${rMatches.length}) on this line`, excerpt: line.trim()
          });
        }

        const mathSpansLine = [];
        if (inMathEnv) mathSpansLine.push({ start: 0, text: line });
        else {
          const spanRe = /\$([^$]+)\$|\\\((.+?)\\\)|\\\[(.+?)\\\]/g;
          let sm;
          while ((sm = spanRe.exec(line))) {
            const inner = sm[1] ?? sm[2] ?? sm[3] ?? '';
            mathSpansLine.push({ start: sm.index + sm[0].indexOf(inner), text: inner });
          }
        }
        for (const sp of mathSpansLine) {
          const masked = sp.text.replace(
            /\\(?:text|textrm|textit|textbf|mathrm|operatorname|mbox|label|ref|eqref|cite|begin|end|color)\*?\{[^}]*\}/g,
            (s) => ' '.repeat(s.length)
          );
          const fnRe = /\b([a-z]{2,7})\b/g;
          let fm;
          while ((fm = fnRe.exec(masked))) {
            const w = fm[1];
            if (!BARE_FUNCS.has(w)) continue;
            const prevCh = fm.index > 0 ? masked[fm.index - 1] : '';
            if (prevCh === '\\' || prevCh === '_') continue;
            pushLint({
              severity: 'warning', category: 'math', code: 'bare-func',
              file, line: lineNo, ch: sp.start + fm.index, len: w.length,
              message: `Use upright math operator \\${w} instead of bare "${w}"`,
              excerpt: line.trim(), fix: { find: w, replace: '\\' + w }
            });
          }
        }

        if (!inMathEnv) {
          const prose = line
            .replace(/\$[^$]*\$/g, (s) => ' '.repeat(s.length))
            .replace(/\\[a-zA-Z]+\*?(?:\{[^}]*\})?/g, (s) => ' '.repeat(s.length));
          const dupRe = /\b([a-zA-Z]{2,})\s+\1\b/gi;
          let dm;
          while ((dm = dupRe.exec(prose))) {
            pushLint({
              severity: 'warning', category: 'prose', code: 'repeated-word',
              file, line: lineNo, ch: dm.index, len: dm[0].length,
              message: `Repeated word "${dm[0]}"`,
              excerpt: line.trim(), fix: { find: dm[0], replace: dm[1] }
            });
          }

          const qRe = /(^|[\s(])"([A-Za-z][^"\n]{1,40})"/g;
          let qm;
          while ((qm = qRe.exec(prose))) {
            const startCh = qm.index + qm[1].length;
            pushLint({
              severity: 'info', category: 'prose', code: 'straight-quotes',
              file, line: lineNo, ch: startCh, len: qm[2].length + 2,
              message: `Use LaTeX quotes \`\`${qm[2]}'' instead of straight quotes`,
              excerpt: line.trim(), fix: { find: `"${qm[2]}"`, replace: `\`\`${qm[2]}''` }
            });
          }
        }

        if (/\\end\{(equation|align|gather|multline|flalign)\*?\}/.test(line)) inMathEnv = false;
      }

      if (leftCountFile !== rightCountFile) {
        pushLint({
          severity: 'error', category: 'math', code: 'left-right-file',
          file, line: 1, ch: 0, len: 0,
          message: `File-wide \\left (${leftCountFile}) / \\right (${rightCountFile}) mismatch in ${file}`, excerpt: file
        });
      }
    }

    // Collapse concrete indexed variants into general forms before ranking
    const collapsed = collapseNotations([...notationMap.values()]);
    const kindWeight = { 'Structure': 4, 'Set / Space': 3.5, 'Operator': 2.5, 'Symbol': 2.2, 'Greek': 1.5 };
    const symbols = collapsed
      .sort((a, b) =>
        ((b.inDef ? 3 : 0) + (kindWeight[b.kind] || 1) + Math.min(b.count, 15) * 0.25) -
        ((a.inDef ? 3 : 0) + (kindWeight[a.kind] || 1) + Math.min(a.count, 15) * 0.25) ||
        b.count - a.count
      )
      .slice(0, 100);

    const undefinedMacros = [...unknownCmdMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 40);

    return {
      files: texFiles,
      labels,
      bibs,
      graph: {
        nodes, edges,
        cycleNodes: [...cycleNodes],
        cycleEdges: [...cycleEdges],
        unusedLemmas
      },
      notation: {
        macros: macros.sort((a, b) => (a.category === b.category ? b.count - a.count || a.name.localeCompare(b.name) : a.category === 'math' ? -1 : 1)),
        conflicts: macroConflicts,
        undefinedMacros,
        symbols
      },
      lint
    };
  }

  app.get('/api/projects/:project/math-analyze', (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found' });
    const mainFile = String(req.query.mainFile || 'main.tex');
    try {
      res.json(analyzeProject(projDir, mainFile));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
