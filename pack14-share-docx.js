const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { execFile } = require('child_process');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const docxLib = require('docx');

const {
  Document, Packer, Paragraph, TextRun, ImageRun,
  Table, TableRow, TableCell, WidthType,
  HeadingLevel, AlignmentType, BorderStyle,
  Header, Footer, PageNumber, NumberFormat,
  TabStopType, LeaderType, Bookmark, SimpleField,
  XmlComponent, XmlAttributeComponent
} = docxLib;

let resolveCompileTarget = null;
try {
  ({ resolveCompileTarget } = require('./pack9-root-detect'));
} catch {}

// =========================================================================
// PART 1: PRECISION B&W EDITABLE WORD (.docx) WITH LOSSLESS OOXML MATH
// =========================================================================
const INK = '000000';
const NBSP = '\u00A0';
const NONE_B = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = {
  top: NONE_B, bottom: NONE_B, left: NONE_B, right: NONE_B,
  insideHorizontal: NONE_B, insideVertical: NONE_B
};

// Direct OOXML component builder (100% immune to XML-parser whitespace stripping!)
class OmmlAttrs extends XmlAttributeComponent {
  constructor(attrs) {
    super(attrs);
    this.xmlKeys = {};
    for (const k of Object.keys(attrs)) this.xmlKeys[k] = k;
  }
}
class OmmlEl extends XmlComponent {
  constructor(tag, attrs = null, children = []) {
    super(tag);
    if (attrs && Object.keys(attrs).length) this.root.push(new OmmlAttrs(attrs));
    for (const ch of children) {
      if (ch !== null && ch !== undefined && ch !== '') this.root.push(ch);
    }
  }
}

const CMD_SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ', rho: 'ρ',
  varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ', phi: 'φ',
  varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  ell: 'ℓ', hbar: 'ℏ', infty: '∞', partial: '∂', nabla: '∇',
  forall: '∀', exists: '∃', nexists: '∄', neg: '¬', lnot: '¬',
  in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
  subsetneq: '⊊', supsetneq: '⊋', cup: '∪', cap: '∩', bigcup: '⋃', bigcap: '⋂',
  setminus: '∖', smallsetminus: '∖', emptyset: '∅', varnothing: '∅',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  cong: '≅', simeq: '≃', approx: '≈', equiv: '≡', sim: '∼', propto: '∝',
  times: '×', cdot: '·', cdots: '⋯', ldots: '…', dots: '…', vdots: '⋮', ddots: '⋱',
  circ: '∘', bullet: '•', star: '⋆', ast: '∗', pm: '±', mp: '∓',
  oplus: '⊕', bigoplus: '⨁', otimes: '⊗', bigotimes: '⨂', odot: '⊙',
  sum: '∑', prod: '∏', coprod: '∐', int: '∫', iint: '∬', oint: '∮',
  to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
  longleftarrow: '⟵', longrightarrow: '⟶', longleftrightarrow: '⟷',
  mapsto: '↦', longmapsto: '⟼', hookrightarrow: '↪', twoheadrightarrow: '↠',
  Rightarrow: '⇒', implies: '⇒', Leftarrow: '⇐', impliedby: '⇐',
  Leftrightarrow: '⇔', iff: '⇔', uparrow: '↑', downarrow: '↓',
  langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉',
  mid: NBSP + '∣' + NBSP, nmid: '∤', parallel: '∥', perp: '⊥', triangleleft: '◁', triangleright: '▷',
  wedge: '∧', vee: '∨', land: '∧', lor: '∨', top: '⊤', bot: '⊥', prime: '′',
  quad: NBSP + NBSP, qquad: NBSP + NBSP + NBSP + NBSP,
  ' ': NBSP, ',': '\u2009', ';': NBSP, ':': '\u2009', '!': '',
  '{': '{', '}': '}', '%': '%', '&': '&', '$': '$', '_': '_', '#': '#', '|': '‖'
};

const UPRIGHT_OPS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
  'sinh', 'cosh', 'tanh', 'log', 'ln', 'exp', 'lim', 'limsup', 'liminf',
  'sup', 'inf', 'max', 'min', 'det', 'dim', 'ker', 'deg', 'gcd', 'hom', 'arg', 'Pr'
]);

const NARY_OPS = {
  sum: '∑', prod: '∏', coprod: '∐', int: '∫', iint: '∬', oint: '∮',
  bigoplus: '⨁', bigotimes: '⨂', bigcup: '⋃', bigcap: '⋂', bigvee: '⋁', bigwedge: '⋀'
};

const NARY_STOP_CMDS = new Set([
  'in', 'notin', 'subset', 'subseteq', 'supset', 'supseteq', 'leq', 'le', 'geq', 'ge',
  'neq', 'ne', 'cong', 'simeq', 'approx', 'equiv', 'sim', 'to', 'rightarrow', 'leftarrow',
  'leftrightarrow', 'mapsto', 'Rightarrow', 'implies', 'Leftarrow', 'Leftrightarrow', 'iff',
  'mid', 'quad', 'qquad', 'text', 'textrm'
]);

const BLACKBOARD = {
  A:'𝔸',B:'𝔹',C:'ℂ',D:'𝔻',E:'𝔼',F:'𝔽',G:'𝔾',H:'ℍ',I:'𝕀',J:'𝕁',K:'𝕂',L:'𝕃',M:'𝕄',
  N:'ℕ',O:'𝕆',P:'ℙ',Q:'ℚ',R:'ℝ',S:'𝕊',T:'𝕋',U:'𝕌',V:'𝕍',W:'𝕎',X:'𝕏',Y:'𝕐',Z:'ℤ'
};
const SCRIPT_CH = {
  A:'𝒜',B:'ℬ',C:'𝒞',D:'𝒟',E:'ℰ',F:'ℱ',G:'𝒢',H:'ℋ',I:'ℐ',J:'𝒥',K:'𝒦',L:'ℒ',M:'ℳ',
  N:'𝒩',O:'𝒪',P:'𝒫',Q:'𝒬',R:'ℛ',S:'𝒮',T:'𝒯',U:'𝒰',V:'𝒱',W:'𝒲',X:'𝒳',Y:'𝒴',Z:'𝒵'
};

const PROTECTED_CMDS = new Set([
  'begin', 'end', 'chapter', 'section', 'subsection', 'subsubsection', 'part',
  'label', 'ref', 'eqref', 'autoref', 'cref', 'cite', 'citep', 'citet', 'bibitem',
  'item', 'textbf', 'textit', 'emph', 'underline', 'texttt', 'textsc', 'textrm',
  'text', 'mathrm', 'mathbf', 'mathit', 'mathbb', 'mathcal', 'mathscr', 'mathfrak',
  'frac', 'dfrac', 'tfrac', 'sqrt', 'sum', 'prod', 'int', 'bigoplus', 'bigotimes',
  'newcommand', 'renewcommand', 'providecommand', 'def', 'gdef', 'let', 'newtheorem',
  'input', 'include', 'subfile', 'includegraphics', 'caption', 'footnote',
  'baselineskip', 'baselinestretch', 'arraystretch', 'tabcolsep', 'textwidth', 'linewidth',
  'thechapter', 'thesection', 'thesubsection', 'theequation', 'thepage', 'contentsname',
  'bibname', 'figurename', 'tablename', 'proofname', 'qedsymbol', 'clearpage', 'newpage',
  'cleardoublepage', 'tableofcontents', 'pagenumbering', 'pagestyle', 'thispagestyle',
  'addcontentsline', 'addtocontents', 'texorpdfstring', 'color', 'textcolor', 'vspace', 'hspace'
]);

const { readBalanced, stripTexComments: _stripTexComments } = require('./lib/tex-utils');
const stripTexComments = (src) => _stripTexComments(src, { stripCommentEnv: true });

function readMathArg(str, pos) {
  while (pos < str.length && /\s/.test(str[pos])) pos++;
  if (pos >= str.length) return { content: '', next: pos };
  if (str[pos] === '{') {
    const blk = readBalanced(str, pos, '{', '}');
    if (blk) return { content: blk.content, next: blk.end };
  }
  if (str[pos] === '\\') {
    const m = str.slice(pos).match(/^\\([a-zA-Z]+|[^a-zA-Z])/);
    if (m) return { content: m[0], next: pos + m[0].length };
  }
  return { content: str[pos], next: pos + 1 };
}

function stripCommandWithArgs(src, cmdName, argCount = 1) {
  let out = '', last = 0;
  const re = new RegExp('\\\\' + cmdName + '\\*?(?![a-zA-Z])', 'g');
  let m;
  while ((m = re.exec(src))) {
    let pos = re.lastIndex;
    while (pos < src.length) {
      let p = pos;
      while (p < src.length && /\s/.test(src[p])) p++;
      if (src[p] === '[') {
        const opt = readBalanced(src, p, '[', ']');
        if (opt) { pos = opt.end; continue; }
      }
      break;
    }
    let ok = true;
    for (let k = 0; k < argCount; k++) {
      let p = pos;
      while (p < src.length && /\s/.test(src[p])) p++;
      if (src[p] === '{') {
        const blk = readBalanced(src, p, '{', '}');
        if (blk) { pos = blk.end; continue; }
      }
      ok = false;
      break;
    }
    if (ok) {
      out += src.slice(last, m.index);
      last = pos;
      re.lastIndex = pos;
    }
  }
  return out + src.slice(last);
}

function convertTocDirectivesToMarkers(src) {
  let out = '', last = 0;
  const re = /\\(addcontentsline|tocchapter)(?![a-zA-Z])/g;
  let m;
  while ((m = re.exec(src))) {
    const cmd = m[1];
    let pos = re.lastIndex;
    const args = [];
    const need = cmd === 'addcontentsline' ? 3 : 1;
    let ok = true;
    for (let k = 0; k < need; k++) {
      while (pos < src.length && /\s/.test(src[pos])) pos++;
      if (src[pos] === '{') {
        const blk = readBalanced(src, pos, '{', '}');
        if (blk) { args.push(blk.content.trim()); pos = blk.end; continue; }
      }
      ok = false;
      break;
    }
    if (ok) {
      let marker = '';
      if (cmd === 'tocchapter') {
        marker = `\n@@TOC_MARK:0:${args[0]}@@\n`;
      } else if (args[0] === 'toc') {
        const lv = args[1] === 'chapter' || args[1] === 'part' ? 0 : (args[1] === 'section' ? 1 : 2);
        marker = `\n@@TOC_MARK:${lv}:${args[2]}@@\n`;
      }
      out += src.slice(last, m.index) + marker;
      last = pos;
      re.lastIndex = pos;
    }
  }
  return out + src.slice(last);
}

function resolveTexorpdfstring(src) {
  let out = '', last = 0;
  const re = /\\texorpdfstring(?![a-zA-Z])/g;
  let m;
  while ((m = re.exec(src))) {
    let pos = re.lastIndex;
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    const a1 = src[pos] === '{' ? readBalanced(src, pos, '{', '}') : null;
    if (!a1) continue;
    pos = a1.end;
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    const a2 = src[pos] === '{' ? readBalanced(src, pos, '{', '}') : null;
    if (!a2) continue;
    out += src.slice(last, m.index) + a1.content;
    last = a2.end;
    re.lastIndex = a2.end;
  }
  return out + src.slice(last);
}

// =========================================================================
// LOSSLESS OOXML MATH AST BUILDER (Zero whitespace stripping, real <m:nary> body)
// =========================================================================
function makeOmmlRun(txt, mode = 'italic') {
  if (!txt) return null;
  const safe = String(txt).replace(/^ +| +$/g, m => NBSP.repeat(m.length));
  const rPrChildren = [];
  if (mode === 'upright') rPrChildren.push(new OmmlEl('m:nor'));
  else if (mode === 'bold') rPrChildren.push(new OmmlEl('m:sty', { 'm:val': 'b' }));
  const rChildren = [];
  if (rPrChildren.length) rChildren.push(new OmmlEl('m:rPr', null, rPrChildren));
  rChildren.push(new OmmlEl('m:t', { 'xml:space': 'preserve' }, [safe]));
  return new OmmlEl('m:r', null, rChildren);
}

function wrapOmmlE(nodes) {
  const arr = (Array.isArray(nodes) ? nodes : [nodes]).filter(Boolean);
  return new OmmlEl('m:e', null, arr.length ? arr : [makeOmmlRun(' ', 'upright')]);
}

function parseDelimChar(tok) {
  const t = String(tok || '').trim();
  if (!t || t === '.') return '';
  if (t === '\\{' || t === '{') return '{';
  if (t === '\\}' || t === '}') return '}';
  if (t === '\\langle') return '⟨';
  if (t === '\\rangle') return '⟩';
  if (t === '\\lvert' || t === '\\rvert' || t === '|') return '|';
  if (t === '\\lVert' || t === '\\rVert' || t === '\\|') return '‖';
  if (t === '\\lfloor') return '⌊';
  if (t === '\\rfloor') return '⌋';
  if (t === '\\lceil') return '⌈';
  if (t === '\\rceil') return '⌉';
  return t.replace(/^\\/, '');
}

function readDelimToken(str, pos) {
  while (pos < str.length && /\s/.test(str[pos])) pos++;
  if (pos >= str.length) return { tok: '', next: pos };
  if (str[pos] === '\\') {
    const m = str.slice(pos).match(/^\\([a-zA-Z]+|[^a-zA-Z\s])/);
    if (m) return { tok: m[0], next: pos + m[0].length };
  }
  return { tok: str[pos], next: pos + 1 };
}

function findMatchingRight(str, startPos) {
  let depth = 1;
  const re = /\\(left|right)(?![a-zA-Z])/g;
  re.lastIndex = startPos;
  let m;
  while ((m = re.exec(str))) {
    if (m[1] === 'left') depth++;
    else {
      depth--;
      if (depth === 0) return { innerEnd: m.index, rightAfter: re.lastIndex };
    }
  }
  return null;
}

// Find where a summand/operand after \sum / \bigoplus naturally ends (at top-level relation, comma, semicolon, or closing paren/brace)
function findNaryOperandEnd(expr, startPos) {
  let braceDepth = 0, parenDepth = 0;
  let i = startPos;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === '{') { braceDepth++; i++; continue; }
    if (ch === '}') { if (braceDepth === 0) break; braceDepth--; i++; continue; }
    if (ch === '(' || ch === '[') { parenDepth++; i++; continue; }
    if (ch === ')' || ch === ']') { if (parenDepth === 0 && braceDepth === 0) break; if (parenDepth > 0) parenDepth--; i++; continue; }

    if (braceDepth === 0 && parenDepth === 0) {
      if (ch === '=' || ch === ',' || ch === ';' || ch === '<' || ch === '>') break;
      if (ch === '\\') {
        const cm = expr.slice(i).match(/^\\([a-zA-Z]+)/);
        if (cm && (NARY_STOP_CMDS.has(cm[1]) || cm[1] === 'right' || cm[1] === 'end')) break;
      }
    }
    if (ch === '\\') { i += 2; continue; }
    i++;
  }
  return i;
}

function buildOmmlMatrixNode(bodyStr, isCases = false, isDisplay = false) {
  const rawRows = bodyStr.split(/\\\\/).map(r => r.trim()).filter(Boolean);
  if (!rawRows.length) return null;
  let parsedRows = rawRows.map(r => r.split('&').map(c => c.trim()));

  // Drop completely empty leading/trailing alignment columns (e.g. \begin{aligned} & x = ... \end{aligned}) so zero ghost columns exist!
  let maxCols = Math.max(...parsedRows.map(r => r.length), 1);
  while (maxCols > 1 && parsedRows.every(r => !(r[0] || '').trim())) {
    parsedRows = parsedRows.map(r => r.slice(1));
    maxCols--;
  }
  while (maxCols > 1 && parsedRows.every(r => !(r[maxCols - 1] || '').trim())) {
    parsedRows = parsedRows.map(r => r.slice(0, maxCols - 1));
    maxCols--;
  }

  const mcs = Array.from({ length: maxCols }, () =>
    new OmmlEl('m:mc', null, [
      new OmmlEl('m:mcPr', null, [
        new OmmlEl('m:count', { 'm:val': '1' }),
        new OmmlEl('m:mcJc', { 'm:val': 'left' })
      ])
    ])
  );
  const mrNodes = parsedRows.map(r => {
    const cells = Array.from({ length: maxCols }, (_, ci) => {
      const cellNodes = latexToOmmlNodes(r[ci] || '', isDisplay);
      return wrapOmmlE(cellNodes);
    });
    return new OmmlEl('m:mr', null, cells);
  });

  const mat = new OmmlEl('m:m', null, [new OmmlEl('m:mPr', null, [new OmmlEl('m:mcs', null, mcs)]), ...mrNodes]);
  if (isCases) {
    return new OmmlEl('m:d', null, [
      new OmmlEl('m:dPr', null, [new OmmlEl('m:begChr', { 'm:val': '{' }), new OmmlEl('m:endChr', { 'm:val': '' })]),
      wrapOmmlE(mat)
    ]);
  }
  return mat;
}

function latexToOmmlNodes(rawExpr, isDisplay = false) {
  const forceDisplay = isDisplay || /\\displaystyle\b/.test(String(rawExpr || ''));
  const expr = String(rawExpr || '')
    .replace(/\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle|limits|nolimits|big|Big|bigg|Bigg|bigl|bigr|Bigl|Bigr)\b/g, '')
    .replace(/\\middle\s*\|/g, '\\mid ')
    .replace(/\\not\s*\\cong/g, '≇')
    .replace(/\\not\s*\\equiv/g, '≢')
    .replace(/\\not\s*\\in/g, '∉')
    .replace(/\\not\s*\\subseteq/g, '⊈')
    .replace(/\\not\s*=/g, '≠')
    .replace(/\\(?:notag|nonumber|qedhere)\b/g, '')
    .replace(/\\label\{[^}]*\}/g, '')
    .trim();

  const out = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      while (i < expr.length && (expr[i] === ' ' || expr[i] === '\t' || expr[i] === '\n' || expr[i] === '\r')) i++;
      continue;
    }

    let atom = null;
    let isNaryOp = null;

    // 1. Environments inside math
    const envM = expr.slice(i).match(/^\\begin\{(aligned|gathered|cases|pmatrix|bmatrix|vmatrix|matrix|array)\}(?:\{[^}]*\})?/);
    if (envM) {
      const env = envM[1];
      const endTag = `\\end{${env}}`;
      const endIdx = expr.indexOf(endTag, i + envM[0].length);
      if (endIdx !== -1) {
        let matNode = buildOmmlMatrixNode(expr.slice(i + envM[0].length, endIdx), env === 'cases', forceDisplay);
        if (matNode) {
          if (env === 'pmatrix') matNode = new OmmlEl('m:d', null, [new OmmlEl('m:dPr', null, [new OmmlEl('m:begChr', { 'm:val': '(' }), new OmmlEl('m:endChr', { 'm:val': ')' })]), wrapOmmlE(matNode)]);
          else if (env === 'bmatrix') matNode = new OmmlEl('m:d', null, [new OmmlEl('m:dPr', null, [new OmmlEl('m:begChr', { 'm:val': '[' }), new OmmlEl('m:endChr', { 'm:val': ']' })]), wrapOmmlE(matNode)]);
          else if (env === 'vmatrix') matNode = new OmmlEl('m:d', null, [new OmmlEl('m:dPr', null, [new OmmlEl('m:begChr', { 'm:val': '|' }), new OmmlEl('m:endChr', { 'm:val': '|' })]), wrapOmmlE(matNode)]);
          out.push(matNode);
        }
        i = endIdx + endTag.length;
        continue;
      }
    }

    // 2. Stretchy \left ... \right delimiters
    if (expr.slice(i).startsWith('\\left') && !/[a-zA-Z]/.test(expr[i + 5] || '')) {
      const openD = readDelimToken(expr, i + 5);
      const match = findMatchingRight(expr, openD.next);
      if (match) {
        const closeD = readDelimToken(expr, match.rightAfter);
        const begChr = parseDelimChar(openD.tok);
        const endChr = parseDelimChar(closeD.tok);
        const innerNodes = latexToOmmlNodes(expr.slice(openD.next, match.innerEnd), forceDisplay);
        atom = new OmmlEl('m:d', null, [
          new OmmlEl('m:dPr', null, [new OmmlEl('m:begChr', { 'm:val': begChr }), new OmmlEl('m:endChr', { 'm:val': endChr })]),
          wrapOmmlE(innerNodes)
        ]);
        i = closeD.next;
      } else {
        i += 5;
        continue;
      }
    } else if (ch === '{') {
      const blk = readBalanced(expr, i, '{', '}');
      if (blk) {
        const inner = latexToOmmlNodes(blk.content, forceDisplay);
        atom = inner.length === 1 ? inner[0] : inner;
        i = blk.end;
      } else {
        atom = makeOmmlRun('{', 'upright');
        i++;
      }
    } else if (ch === '\\') {
      const cm = expr.slice(i).match(/^\\([a-zA-Z]+|[^a-zA-Z\n\r])/);
      if (!cm) { i++; continue; }
      const cmd = cm[1];
      i += cm[0].length;

      if (cmd in NARY_OPS) {
        isNaryOp = NARY_OPS[cmd];
      } else if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const a1 = readMathArg(expr, i);
        const a2 = readMathArg(expr, a1.next);
        i = a2.next;
        const nNodes = latexToOmmlNodes(a1.content, forceDisplay);
        const dNodes = latexToOmmlNodes(a2.content, forceDisplay);
        atom = new OmmlEl('m:f', null, [
          new OmmlEl('m:num', null, nNodes.length ? nNodes : [makeOmmlRun(' ', 'upright')]),
          new OmmlEl('m:den', null, dNodes.length ? dNodes : [makeOmmlRun(' ', 'upright')])
        ]);
      } else if (cmd === 'sqrt') {
        let degNodes = null;
        while (i < expr.length && /\s/.test(expr[i])) i++;
        if (expr[i] === '[') {
          const opt = readBalanced(expr, i, '[', ']');
          if (opt) { degNodes = latexToOmmlNodes(opt.content, false); i = opt.end; }
        }
        const a1 = readMathArg(expr, i);
        i = a1.next;
        const bNodes = latexToOmmlNodes(a1.content, forceDisplay);
        atom = degNodes
          ? new OmmlEl('m:rad', null, [new OmmlEl('m:deg', null, degNodes), wrapOmmlE(bNodes)])
          : new OmmlEl('m:rad', null, [new OmmlEl('m:radPr', null, [new OmmlEl('m:degHide', { 'm:val': '1' })]), new OmmlEl('m:deg'), wrapOmmlE(bNodes)]);
      } else if (cmd === 'mathbb') {
        const a1 = readMathArg(expr, i); i = a1.next;
        atom = makeOmmlRun([...a1.content].map(c => BLACKBOARD[c] || c).join(''), 'upright');
      } else if (cmd === 'mathscr' || cmd === 'mathcal') {
        const a1 = readMathArg(expr, i); i = a1.next;
        atom = makeOmmlRun([...a1.content].map(c => SCRIPT_CH[c] || c).join(''), 'italic');
      } else if (cmd === 'tilde' || cmd === 'widetilde' || cmd === 'bar' || cmd === 'overline' || cmd === 'hat' || cmd === 'widehat') {
        const a1 = readMathArg(expr, i); i = a1.next;
        const accChar = (cmd === 'tilde' || cmd === 'widetilde') ? '\u0303' : (cmd === 'hat' || cmd === 'widehat' ? '\u0302' : '\u0304');
        const inner = latexToOmmlNodes(a1.content, forceDisplay);
        atom = new OmmlEl('m:acc', null, [
          new OmmlEl('m:accPr', null, [new OmmlEl('m:chr', { 'm:val': accChar })]),
          wrapOmmlE(inner)
        ]);
      } else if (['text', 'textrm', 'textbf', 'textit', 'mathrm', 'mathsf', 'operatorname', 'mbox'].includes(cmd)) {
        if (expr[i] === '*') i++;
        const a1 = readMathArg(expr, i); i = a1.next;
        atom = makeOmmlRun(a1.content.replace(/\\([%&$_#{}])/g, '$1'), 'upright');
      } else if (cmd === 'mathbf' || cmd === 'bm' || cmd === 'boldsymbol') {
        const a1 = readMathArg(expr, i); i = a1.next;
        atom = makeOmmlRun(a1.content, 'bold');
      } else if (cmd === 'mathit' || cmd === 'mathfrak') {
        const a1 = readMathArg(expr, i); i = a1.next;
        atom = makeOmmlRun(a1.content, 'italic');
      } else if (cmd === 'color' || cmd === 'textcolor') {
        const a1 = readMathArg(expr, i); i = a1.next;
        if (cmd === 'textcolor') {
          const a2 = readMathArg(expr, i); i = a2.next;
          const inner = latexToOmmlNodes(a2.content, forceDisplay);
          atom = inner.length === 1 ? inner[0] : inner;
        }
      } else if (UPRIGHT_OPS.has(cmd)) {
        atom = makeOmmlRun(cmd, 'upright');
      } else if (cmd in CMD_SYMBOLS) {
        const sym = CMD_SYMBOLS[cmd];
        if (sym) atom = makeOmmlRun(sym, 'upright');
      } else if (cmd !== 'left' && cmd !== 'right') {
        atom = makeOmmlRun(cmd, 'upright');
      }
    } else if (ch === '^' || ch === '_') {
      const isSup = ch === '^';
      const a1 = readMathArg(expr, i + 1);
      i = a1.next;
      const sc = latexToOmmlNodes(a1.content, false);
      out.push(isSup
        ? new OmmlEl('m:sSup', null, [wrapOmmlE(makeOmmlRun(' ', 'upright')), new OmmlEl('m:sup', null, sc)])
        : new OmmlEl('m:sSub', null, [wrapOmmlE(makeOmmlRun(' ', 'upright')), new OmmlEl('m:sub', null, sc)]));
      continue;
    } else {
      const isDigitOrPunct = /[0-9.,;:!?()\[\]=+<>*/|−-]/.test(ch);
      atom = makeOmmlRun(ch === '-' ? '−' : ch, isDigitOrPunct ? 'upright' : 'italic');
      i++;
    }

    if (!atom && !isNaryOp) continue;

    // Look ahead for _ and ^ scripts
    let subExpr = null, supExpr = null;
    while (i < expr.length) {
      let p = i;
      while (p < expr.length && /\s/.test(expr[p])) p++;
      if (expr[p] === '_' && subExpr === null) {
        const a = readMathArg(expr, p + 1); subExpr = a.content; i = a.next;
      } else if (expr[p] === '^' && supExpr === null) {
        const a = readMathArg(expr, p + 1); supExpr = a.content; i = a.next;
      } else break;
    }

    if (isNaryOp) {
      const subNodes = subExpr !== null ? latexToOmmlNodes(subExpr, false) : [];
      const supNodes = supExpr !== null ? latexToOmmlNodes(supExpr, false) : [];
      const limLoc = (forceDisplay && isNaryOp !== '∫' && isNaryOp !== '∬' && isNaryOp !== '∮') ? 'undOvr' : 'subSup';

      // Capture the summand/operand directly inside <m:nary><m:e>...</m:e></m:nary> (no stray ZWSP!)
      const opEnd = findNaryOperandEnd(expr, i);
      const operandStr = expr.slice(i, opEnd).trim();
      const operandNodes = operandStr ? latexToOmmlNodes(operandStr, forceDisplay) : [makeOmmlRun(' ', 'upright')];
      i = opEnd;

      out.push(new OmmlEl('m:nary', null, [
        new OmmlEl('m:naryPr', null, [
          new OmmlEl('m:chr', { 'm:val': isNaryOp }),
          new OmmlEl('m:limLoc', { 'm:val': limLoc }),
          new OmmlEl('m:subHide', { 'm:val': subNodes.length ? '0' : '1' }),
          new OmmlEl('m:supHide', { 'm:val': supNodes.length ? '0' : '1' })
        ]),
        new OmmlEl('m:sub', null, subNodes),
        new OmmlEl('m:sup', null, supNodes),
        wrapOmmlE(operandNodes)
      ]));
      continue;
    }

    const baseArr = Array.isArray(atom) ? atom : [atom];
    if (subExpr !== null && supExpr !== null) {
      out.push(new OmmlEl('m:sSubSup', null, [
        wrapOmmlE(baseArr),
        new OmmlEl('m:sub', null, latexToOmmlNodes(subExpr, false)),
        new OmmlEl('m:sup', null, latexToOmmlNodes(supExpr, false))
      ]));
    } else if (subExpr !== null) {
      out.push(new OmmlEl('m:sSub', null, [
        wrapOmmlE(baseArr),
        new OmmlEl('m:sub', null, latexToOmmlNodes(subExpr, false))
      ]));
    } else if (supExpr !== null) {
      out.push(new OmmlEl('m:sSup', null, [
        wrapOmmlE(baseArr),
        new OmmlEl('m:sup', null, latexToOmmlNodes(supExpr, false))
      ]));
    } else {
      for (const n of baseArr) if (n) out.push(n);
    }
  }
  return out;
}

function mathToPlainUnicode(expr) {
  let s = String(expr || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\\mathbb\{([A-Z])\}/g, (_, c) => BLACKBOARD[c] || c);
  s = s.replace(/\\(?:mathscr|mathcal)\{([A-Z])\}/g, (_, c) => SCRIPT_CH[c] || c);
  s = s.replace(/\\tilde\{([^{}]+)\}/g, (_, a) => mathToPlainUnicode(a) + '\u0303');
  s = s.replace(/\\([a-zA-Z]+)/g, (_, c) => (c in CMD_SYMBOLS ? CMD_SYMBOLS[c] : ''));
  return s.replace(/[{}]/g, '').trim();
}

function createNativeWordMath(expr, isDisplay = false) {
  const clean = String(expr || '').trim();
  if (!clean) return new TextRun({ text: '', color: INK });
  try {
    const children = latexToOmmlNodes(clean, isDisplay);
    if (children.length) {
      return new OmmlEl('m:oMath', { 'xmlns:m': 'http://schemas.openxmlformats.org/officeDocument/2006/math' }, children);
    }
  } catch {}
  return new TextRun({ text: mathToPlainUnicode(clean), font: 'Cambria Math', italics: true, size: 24, color: INK });
}

function readImageDimensions(buf) {
  if (!buf || buf.length < 24) return { w: 200, h: 200, type: 'png' };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), type: 'png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2;
    while (off + 8 < buf.length) {
      if (buf[off] !== 0xff) { off++; continue; }
      const marker = buf[off + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        return { h: buf.readUInt16BE(off + 5), w: buf.readUInt16BE(off + 7), type: 'jpg' };
      }
      const len = buf.readUInt16BE(off + 2);
      if (len < 2) break;
      off += 2 + len;
    }
    return { w: 300, h: 300, type: 'jpg' };
  }
  return { w: 240, h: 240, type: 'png' };
}

function resolveProjectImage(projDir, rawName) {
  const clean = String(rawName || '').trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!clean) return null;
  const exts = /\.[a-z0-9]+$/i.test(clean) ? [''] : ['', '.png', '.jpg', '.jpeg'];
  for (const ext of exts) {
    const p = path.join(projDir, clean + ext);
    if (fs.existsSync(p) && !fs.statSync(p).isDirectory()) return p;
  }
  return null;
}

function parseLengthToTwips(valStr, fallback = 1440) {
  const m = String(valStr || '').trim().match(/^(-?[\d.]+)\s*(in|cm|mm|pt|em|ex|\\baselineskip)$/i);
  if (!m) return fallback;
  const n = Math.abs(parseFloat(m[1])), u = m[2].toLowerCase();
  if (u === 'in') return Math.round(n * 1440);
  if (u === 'cm') return Math.round(n * 566.93);
  if (u === 'mm') return Math.round(n * 56.693);
  if (u === 'pt') return Math.round(n * 20);
  if (u === 'em') return Math.round(n * 240);
  if (u === 'ex') return Math.round(n * 120);
  if (u === '\\baselineskip') return Math.round(n * 290);
  return fallback;
}

function parsePageGeometry(preamble) {
  const isA4 = /\ba4paper\b/i.test(preamble);
  const pageSize = isA4 ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 };
  const margins = { top: 1440, right: 1440, bottom: 1440, left: 1440 };

  const gm = preamble.match(/\\usepackage\s*\[([^\]]+)\]\s*\{geometry\}|\\geometry\s*\{([^}]+)\}/);
  const opts = gm ? (gm[1] || gm[2] || '') : '';
  if (opts) {
    const allM = opts.match(/\bmargin\s*=\s*([^,\]]+)/i);
    if (allM) {
      const tw = parseLengthToTwips(allM[1], 1440);
      margins.top = margins.right = margins.bottom = margins.left = tw;
    }
    for (const side of ['top', 'bottom', 'left', 'right']) {
      const sm = opts.match(new RegExp(`\\b${side}\\s*=\\s*([^,\\]]+)`, 'i'));
      if (sm) margins[side] = parseLengthToTwips(sm[1], margins[side]);
    }
    const bo = opts.match(/\bbindingoffset\s*=\s*([^,\]]+)/i);
    if (bo) margins.left += parseLengthToTwips(bo[1], 0);
  }
  return { pageSize, margins };
}

function detectDocumentFont(preamble, userOverride) {
  if (userOverride && userOverride !== 'auto') return userOverride;
  const smf = preamble.match(/\\setmainfont(?:\[[^\]]*\])?\{([^}]+)\}/);
  if (smf) return smf[1].trim();
  if (/\\usepackage(?:\[[^\]]*\])?\{[^}]*\b(?:mathptmx|newtxtext|times|tgtermes|txfonts)\b/.test(preamble)) return 'Times New Roman';
  if (/\\usepackage(?:\[[^\]]*\])?\{[^}]*\b(?:mathpazo|palatino|newpxtext)\b/.test(preamble)) return 'Palatino Linotype';
  if (/\\usepackage(?:\[[^\]]*\])?\{[^}]*\bbookman\b/.test(preamble)) return 'Bookman Old Style';
  return 'Cambria';
}

function extractAndStripMacros(src, stripDefinitions = false) {
  const zeroArg = new Map();
  const oneArg = new Map();
  const removeRanges = [];

  const ncRe = /\\(?:re|provide)?newcommand\*?|\\DeclareRobustCommand\*?/g;
  let m;
  while ((m = ncRe.exec(src))) {
    const startIdx = m.index;
    let pos = ncRe.lastIndex;
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    let name = '';
    if (src[pos] === '{') {
      const nb = readBalanced(src, pos, '{', '}');
      if (!nb) continue;
      const nm = nb.content.trim().match(/^\\([a-zA-Z]+)$/);
      if (!nm) continue;
      name = nm[1];
      pos = nb.end;
    } else if (src[pos] === '\\') {
      const nm = src.slice(pos).match(/^\\([a-zA-Z]+)/);
      if (!nm) continue;
      name = nm[1];
      pos += nm[0].length;
    } else continue;

    let argc = 0;
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    if (src[pos] === '[') {
      const ab = readBalanced(src, pos, '[', ']');
      if (ab) { argc = parseInt(ab.content, 10) || 0; pos = ab.end; }
    }
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    if (src[pos] === '[') {
      const db = readBalanced(src, pos, '[', ']');
      if (db) pos = db.end;
    }
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    const body = src[pos] === '{' ? readBalanced(src, pos, '{', '}') : null;
    if (!body) continue;

    const val = body.content.trim();
    if (!PROTECTED_CMDS.has(name)) {
      if (argc === 0 && val.length < 500 && !val.includes('#1')) zeroArg.set(name, val);
      else if (argc === 1 && val.length < 500 && /\\begin\{(?:theorem|lemma|proposition|corollary|definition|remark|example|claim)\}/.test(val)) oneArg.set(name, val);
    }
    if (stripDefinitions) removeRanges.push([startIdx, body.end]);
    ncRe.lastIndex = body.end;
  }

  const defRe = /\\g?def\s*\\([a-zA-Z]+)\s*\{/g;
  while ((m = defRe.exec(src))) {
    const name = m[1];
    const blk = readBalanced(src, m.index + m[0].length - 1, '{', '}');
    if (!blk) continue;
    const val = blk.content.trim();
    if (!PROTECTED_CMDS.has(name) && val.length < 400 && !val.includes('#1')) zeroArg.set(name, val);
    if (stripDefinitions) removeRanges.push([m.index, blk.end]);
    defRe.lastIndex = blk.end;
  }

  const opRe = /\\DeclareMathOperator\*?\s*\{\\([a-zA-Z]+)\}\s*\{/g;
  while ((m = opRe.exec(src))) {
    const name = m[1];
    const blk = readBalanced(src, m.index + m[0].length - 1, '{', '}');
    if (!blk) continue;
    if (!PROTECTED_CMDS.has(name)) zeroArg.set(name, `\\operatorname{${blk.content.trim()}}`);
    if (stripDefinitions) removeRanges.push([m.index, blk.end]);
    opRe.lastIndex = blk.end;
  }

  let cleaned = src;
  if (stripDefinitions && removeRanges.length) {
    removeRanges.sort((a, b) => a[0] - b[0]);
    let out = '', cur = 0;
    for (const [s, e] of removeRanges) {
      if (s < cur) continue;
      out += src.slice(cur, s);
      cur = e;
    }
    cleaned = out + src.slice(cur);
  }
  return { zeroArg, oneArg, cleaned };
}

function expandMacros(body, { zeroArg, oneArg }) {
  let out = body;
  for (const [name, tpl] of oneArg.entries()) {
    const re = new RegExp('\\\\' + name + '\\s*\\{', 'g');
    let next = '', last = 0, m;
    while ((m = re.exec(out))) {
      const blk = readBalanced(out, m.index + m[0].length - 1, '{', '}');
      if (!blk) continue;
      next += out.slice(last, m.index) + '\n' + tpl.replace(/#1/g, () => blk.content) + '\n';
      last = blk.end;
      re.lastIndex = blk.end;
    }
    out = next + out.slice(last);
  }
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const [name, val] of zeroArg.entries()) {
      const re = new RegExp('\\\\' + name + '(?![a-zA-Z])', 'g');
      if (re.test(out)) {
        out = out.replace(re, () => val);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return out;
}

function parseTheoremSpecs(preamble) {
  const specs = {
    theorem:     { display: 'Theorem',     counter: 'theorem',     resetBy: 'chapter', italicBody: true },
    thm:         { display: 'Theorem',     counter: 'thm',         resetBy: 'chapter', italicBody: true },
    lemma:       { display: 'Lemma',       counter: 'lemma',       resetBy: 'chapter', italicBody: true },
    lem:         { display: 'Lemma',       counter: 'lem',         resetBy: 'chapter', italicBody: true },
    proposition: { display: 'Proposition', counter: 'proposition', resetBy: 'chapter', italicBody: true },
    prop:        { display: 'Proposition', counter: 'prop',        resetBy: 'chapter', italicBody: true },
    corollary:   { display: 'Corollary',   counter: 'corollary',   resetBy: 'chapter', italicBody: true },
    cor:         { display: 'Corollary',   counter: 'cor',         resetBy: 'chapter', italicBody: true },
    definition:  { display: 'Definition',  counter: 'definition',  resetBy: 'chapter', italicBody: false },
    defn:        { display: 'Definition',  counter: 'defn',        resetBy: 'chapter', italicBody: false },
    remark:      { display: 'Remark',      counter: 'remark',      resetBy: 'chapter', italicBody: false },
    example:     { display: 'Example',     counter: 'example',     resetBy: 'chapter', italicBody: false },
    proof:       { display: 'Proof',       counter: null,          resetBy: null,      italicBody: false },
    abstract:    { display: 'Abstract',    counter: null,          resetBy: null,      italicBody: false },
    frame:       { display: 'Slide',       counter: null,          resetBy: null,      italicBody: false }
  };

  let curStyle = 'plain';
  const re = /\\theoremstyle\{([^}]+)\}|\\newtheorem(\*?)\s*\{([^}]+)\}(?:\[([^\]]+)\])?\s*\{([^}]+)\}(?:\[([^\]]+)\])?/g;
  let m;
  while ((m = re.exec(preamble))) {
    if (m[1]) { curStyle = m[1].trim().toLowerCase(); continue; }
    const starred = m[2] === '*';
    const env = m[3].trim();
    const shared = m[4] ? m[4].trim() : null;
    const disp = m[5].trim().replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1');
    const resetBy = m[6] ? m[6].trim().toLowerCase() : (shared && specs[shared] ? specs[shared].resetBy : 'none');
    const counter = starred ? null : (shared ? (specs[shared]?.counter || shared) : env);
    specs[env] = { display: disp, counter, resetBy, italicBody: curStyle === 'plain' };
  }
  return specs;
}

function flattenTexProject(projDir, rootRel, listFilesRecursive) {
  const all = listFilesRecursive(projDir);
  const lowerMap = new Map(all.map(f => [f.toLowerCase(), f]));

  const resolveInc = (target, fromRel) => {
    let p = String(target || '').trim().replace(/\\/g, '/').replace(/^\.\//, '');
    if (!p) return null;
    const dir = path.posix.dirname(fromRel || '');
    const cands = [p, p + '.tex', p.replace(/\//g, '-'), p.replace(/\//g, '-') + '.tex', p.replace(/\//g, '_'), p.replace(/\//g, '_') + '.tex'];
    if (dir && dir !== '.') cands.push(path.posix.join(dir, p), path.posix.join(dir, p + '.tex'));
    for (const c of cands) {
      const hit = lowerMap.get(c.toLowerCase());
      if (hit) return hit;
    }
    return null;
  };

  function expand(rel, stack = new Set()) {
    if (!rel || stack.has(rel)) return '';
    const full = path.join(projDir, rel);
    if (!fs.existsSync(full)) return '';
    const nextStack = new Set(stack);
    nextStack.add(rel);
    const cleanSrc = stripTexComments(fs.readFileSync(full, 'utf8'));
    return cleanSrc.replace(/\\(input|include|subfile)\{([^}]+)\}/g, (match, cmd, target) => {
      const resolved = resolveInc(target, rel);
      if (!resolved) return '';
      const brk = cmd === 'include' ? '\n\\clearpage\n' : '\n';
      return brk + expand(resolved, nextStack) + '\n';
    });
  }
  return expand(rootRel);
}

function buildCitationNumberMap(body, projDir, listFilesRecursive) {
  const map = new Map();
  let n = 1;
  const bRe = /\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}/g;
  let m;
  while ((m = bRe.exec(body))) {
    const k = m[1].trim();
    if (!map.has(k)) map.set(k, n++);
  }
  const bibFiles = listFilesRecursive(projDir).filter(f => f.toLowerCase().endsWith('.bib'));
  for (const bf of bibFiles) {
    try {
      const src = fs.readFileSync(path.join(projDir, bf), 'utf8');
      const r = /@[a-zA-Z]+\s*\{\s*([^,\s]+)\s*,/g;
      while ((m = r.exec(src))) {
        const k = m[1].trim();
        if (!map.has(k)) map.set(k, n++);
      }
    } catch {}
  }
  return map;
}

const SIZE_SCALES = {
  tiny: 0.6, scriptsize: 0.72, footnotesize: 0.83, small: 0.91,
  normalsize: 1.0, large: 1.15, Large: 1.32, LARGE: 1.52, huge: 1.75, Huge: 2.0
};

function applyFontSwitch(cmd, curStyle, baseSize) {
  const next = { ...curStyle };
  if (cmd === 'bf' || cmd === 'bfseries') next.bold = true;
  else if (cmd === 'it' || cmd === 'itshape' || cmd === 'em' || cmd === 'sl' || cmd === 'slshape') next.italics = true;
  else if (cmd === 'sc' || cmd === 'scshape') next.smallCaps = true;
  else if (cmd === 'tt' || cmd === 'ttfamily') next.font = 'Consolas';
  else if (cmd === 'rm' || cmd === 'rmfamily' || cmd === 'normalfont' || cmd === 'upshape') { next.bold = false; next.italics = false; }
  else if (cmd === 'mdseries') next.bold = false;
  else if (cmd in SIZE_SCALES) next.size = Math.round(baseSize * SIZE_SCALES[cmd]);
  return next;
}

function parseRichInlineNodes(text, ctx, style = {}) {
  const baseFont = ctx.fontFamily || 'Cambria';
  const baseSize = ctx.fontSize || 24;
  let curStyle = { font: baseFont, size: baseSize, color: INK, ...style };

  let src = resolveTexorpdfstring(String(text || ''))
    .replace(/\{\\color\{white\}[^}]*\}/g, '')
    .replace(/\\textcolor\{white\}\{[^}]*\}/g, '')
    .replace(/\\color\{[^}]*\}/g, '')
    .replace(/\\textcolor\{[^}]*\}\{([^{}]*)\}/g, '$1')
    .replace(/\\makebox(?:\[[^\]]*\])?\{\\hrulefill\}/g, '_________________________')
    .replace(/\\rule(?:\[[^\]]*\])?\{[^}]*\}\{[^}]*\}/g, '_________________________')
    .replace(/\\hrulefill/g, '_________________________')
    .replace(/\\(?:label|index|hspace|vspace|leavevmode|centering|noindent|par|phantomsection|thispagestyle|pagestyle|baselineskip=[^\s}]+|linespread\{[^}]*\}|selectfont)\*?(?:\{[^}]*\})?/g, ' ')
    .replace(/\\(?:eq|auto|page|c|C)?ref\{([^}]+)\}/g, (_, k) => ctx.refMap.get(k.trim()) || k.trim())
    .replace(/\\(?:[a-z]*cite[a-z]*)\*?(?:\[([^\]]*)\])?\{([^}]+)\}/g, (_, opt, keys) => {
      const nums = keys.split(',').map(k => {
        const tk = k.trim();
        return ctx.citeMap.has(tk) ? String(ctx.citeMap.get(tk)) : tk;
      }).join(', ');
      return opt ? `[${nums}, ${opt.trim()}]` : `[${nums}]`;
    })
    .replace(/``/g, '“').replace(/''/g, '”').replace(/~/g, ' ')
    .replace(/---/g, '—').replace(/--/g, '–')
    .replace(/\s{2,}/g, ' ');

  if (style.trimEdges) src = src.trim();
  src = src.replace(/\s+([.,;:])/g, '$1');

  const out = [];
  let i = 0;
  let plainBuf = '';

  const flushPlain = (isEnd = false) => {
    if (!plainBuf) return;
    let cleaned = plainBuf
      .replace(/\\([%&$_#{}])/g, '$1')
      .replace(/\\[a-zA-Z]+\*?/g, '')
      .replace(/[{}]/g, '')
      .replace(/\s{2,}/g, ' ');
    plainBuf = '';
    if (out.length === 0 && style.trimEdges) cleaned = cleaned.replace(/^ +/, '');
    if (isEnd && style.trimEdges) cleaned = cleaned.replace(/ +$/, '');
    if (cleaned) out.push(new TextRun({ text: cleaned, ...curStyle }));
  };

  while (i < src.length) {
    if (src[i] === '\\' && i + 1 < src.length && /[%&$_#{}]/.test(src[i + 1])) {
      plainBuf += src[i + 1];
      i += 2;
      continue;
    }

    if (src[i] === '$' && src[i + 1] !== '$') {
      let j = i + 1;
      while (j < src.length && !(src[j] === '$' && src[j - 1] !== '\\')) j++;
      if (j < src.length) {
        flushPlain(false);
        out.push(createNativeWordMath(src.slice(i + 1, j), false));
        i = j + 1;
        continue;
      }
    }
    if (src[i] === '\\' && src[i + 1] === '(') {
      const j = src.indexOf('\\)', i + 2);
      if (j !== -1) {
        flushPlain(false);
        out.push(createNativeWordMath(src.slice(i + 2, j), false));
        i = j + 2;
        continue;
      }
    }

    if (src[i] === '{') {
      const blk = readBalanced(src, i, '{', '}');
      if (blk) {
        flushPlain(false);
        const atEnd = blk.end >= src.length;
        out.push(...parseRichInlineNodes(blk.content, ctx, { ...curStyle, trimEdges: style.trimEdges && (out.length === 0 || atEnd) }));
        i = blk.end;
        continue;
      }
    }

    const fmtM = src.slice(i).match(/^\\(textbf|emph|textit|underline|texttt|textsc|textrm|textmd|textup|textnormal|MakeUppercase|uppercase)\s*\{/);
    if (fmtM) {
      const cmd = fmtM[1];
      const braceIdx = i + fmtM[0].length - 1;
      const blk = readBalanced(src, braceIdx, '{', '}');
      if (blk) {
        flushPlain(false);
        const nextStyle = { ...curStyle, trimEdges: style.trimEdges && blk.end >= src.length };
        let inner = blk.content;
        if (cmd === 'textbf') nextStyle.bold = true;
        else if (cmd === 'emph' || cmd === 'textit') nextStyle.italics = true;
        else if (cmd === 'underline') nextStyle.underline = {};
        else if (cmd === 'texttt') { nextStyle.font = 'Consolas'; nextStyle.size = Math.max(18, curStyle.size - 2); }
        else if (cmd === 'textsc') nextStyle.smallCaps = true;
        else if (cmd === 'textup' || cmd === 'textnormal' || cmd === 'textrm') nextStyle.italics = false;
        else if (cmd === 'textmd') nextStyle.bold = false;
        else if (cmd === 'MakeUppercase' || cmd === 'uppercase') inner = inner.toUpperCase();
        out.push(...parseRichInlineNodes(inner, ctx, nextStyle));
        i = blk.end;
        continue;
      }
    }

    const swM = src.slice(i).match(/^\\(bfseries|itshape|scshape|ttfamily|rmfamily|normalfont|upshape|mdseries|slshape|tiny|scriptsize|footnotesize|small|normalsize|large|Large|LARGE|huge|Huge|bf|it|em|sc|tt|rm|sl)(?![a-zA-Z])/);
    if (swM) {
      flushPlain(false);
      curStyle = applyFontSwitch(swM[1], curStyle, baseSize);
      i += swM[0].length;
      if (src[i] === ' ') i++;
      continue;
    }

    const imgM = src.slice(i).match(/^\\includegraphics(?:\[([^\]]*)\])?\{([^}]+)\}/);
    if (imgM) {
      flushPlain(false);
      const imgPath = resolveProjectImage(ctx.projDir, imgM[2]);
      if (imgPath) {
        try {
          const buf = fs.readFileSync(imgPath);
          const dim = readImageDimensions(buf);
          let targetW = 140;
          const opt = imgM[1] || '';
          const wm = opt.match(/width\s*=\s*([\d.]+)\s*(in|cm|mm|pt|\\textwidth|\\linewidth)/i);
          if (wm) {
            const v = parseFloat(wm[1]), u = wm[2].toLowerCase();
            if (u === 'in') targetW = Math.round(v * 96);
            else if (u === 'cm') targetW = Math.round(v * 37.8);
            else if (u === 'mm') targetW = Math.round(v * 3.78);
            else if (u === 'pt') targetW = Math.round(v * 1.33);
            else targetW = Math.round(v * 580);
          }
          targetW = Math.max(40, Math.min(560, targetW));
          const targetH = Math.max(30, Math.round(targetW * (dim.h / Math.max(1, dim.w))));
          out.push(new ImageRun({ type: dim.type, data: buf, transformation: { width: targetW, height: targetH } }));
        } catch {}
      }
      i += imgM[0].length;
      continue;
    }

    plainBuf += src[i];
    i++;
  }
  flushPlain(true);
  return out.length ? out : [new TextRun({ text: '', ...curStyle })];
}

function buildStyledTable(rowsData, ctx, opts = {}) {
  const cleanRows = rowsData.filter(r => Array.isArray(r) && r.some(c => String(c || '').trim().length > 0));
  if (!cleanRows.length) return null;
  const colCount = Math.max(...cleanRows.map(r => r.length), 1);
  const colPct = Math.floor(100 / colCount);
  const centered = Boolean(opts.centered);
  const isNotationsHdr = !centered && cleanRows.length > 1 && /^Notation|Symbol/i.test((cleanRows[0][0] || '').trim());

  const tableBorders = opts.ruled
    ? {
        top: { style: BorderStyle.SINGLE, size: 8, color: INK },
        bottom: { style: BorderStyle.SINGLE, size: 8, color: INK },
        left: NONE_B, right: NONE_B,
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
        insideVertical: NONE_B
      }
    : NO_BORDERS;

  const rows = cleanRows.map((cols, rIdx) => {
    const isHdr = rIdx === 0 && isNotationsHdr;
    return new TableRow({
      tableHeader: isHdr,
      cantSplit: true,
      children: Array.from({ length: colCount }, (_, cIdx) => {
        const cellText = (cols[cIdx] || '').trim();
        const widthPct = (!centered && colCount === 2) ? (cIdx === 0 ? 26 : 74) : colPct;
        return new TableCell({
          borders: tableBorders,
          width: { size: widthPct, type: WidthType.PERCENTAGE },
          margins: { top: isHdr ? 20 : 35, bottom: isHdr ? 95 : 35, left: 40, right: 40 },
          children: [new Paragraph({
            alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { before: 0, after: 0, line: 260 },
            children: parseRichInlineNodes(cellText, ctx, {
              size: opts.fontSize || ctx.fontSize,
              color: INK,
              bold: isHdr && Boolean(opts.boldHeader),
              trimEdges: true
            })
          })]
        });
      })
    });
  });
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: tableBorders, rows });
}

function parseHeadingLine(trim) {
  const m = trim.match(/^\\(part|chapter|section|subsection|subsubsection)(\*?)\s*/);
  if (!m) return null;
  let pos = m[0].length;
  if (trim[pos] === '[') {
    const opt = readBalanced(trim, pos, '[', ']');
    if (opt) pos = opt.end;
  }
  while (pos < trim.length && /\s/.test(trim[pos])) pos++;
  if (trim[pos] !== '{') return null;
  const blk = readBalanced(trim, pos, '{', '}');
  if (!blk) return null;
  return { level: m[1], star: m[2] === '*', title: blk.content.trim(), rest: trim.slice(blk.end).trim() };
}

function makeBookmarkWrap(bmId, children) {
  if (!bmId || typeof Bookmark !== 'function') return children;
  try { return [new Bookmark({ id: bmId, children })]; }
  catch { return children; }
}

function makePageRefField(bmId, cachedText, fontFamily, fontSize, isBold = false) {
  const cached = String(cachedText || '').trim();
  try {
    if (typeof SimpleField === 'function') {
      return new SimpleField(`PAGEREF ${bmId} \\h`, cached || undefined);
    }
  } catch {}
  return new TextRun({ text: cached, font: fontFamily, size: fontSize, bold: isBold, color: INK });
}

function readDiskTocPageMap(projDir, fallbackTitle) {
  const byTitle = new Map();
  const byNum = new Map();
  try {
    const tocPath = path.join(projDir, fallbackTitle + '.toc');
    if (!fs.existsSync(tocPath)) return { byTitle, byNum };
    const raw = fs.readFileSync(tocPath, 'utf8');
    const re = /\\contentsline\s*\{[^}]+\}\{([\s\S]*?)\}\{([^}]+)\}/g;
    let m;
    while ((m = re.exec(raw))) {
      const nlM = m[1].match(/\\numberline\s*\{([^}]*)\}/);
      const pg = m[2].trim();
      if (nlM && nlM[1].trim()) byNum.set(nlM[1].trim(), pg);
      const titleClean = m[1]
        .replace(/\\numberline\s*\{[^}]*\}/g, '')
        .replace(/\\[a-zA-Z]+\*?/g, '')
        .replace(/[{}]/g, '')
        .replace(/\s+/g, ' ').trim().toUpperCase();
      if (titleClean) byTitle.set(titleClean, pg);
    }
  } catch {}
  return { byTitle, byNum };
}

async function buildHighFidelityEditableDocx(flattenedTex, fallbackTitle, projDir, listFilesRecursive, opts = {}) {
  const cleanAll = stripTexComments(flattenedTex);
  const beginDocIdx = cleanAll.indexOf('\\begin{document}');
  const endDocIdx = cleanAll.lastIndexOf('\\end{document}');
  const preamble = beginDocIdx !== -1 ? cleanAll.slice(0, beginDocIdx) : '';
  const rawBody = beginDocIdx !== -1
    ? cleanAll.slice(beginDocIdx + 16, endDocIdx !== -1 ? endDocIdx : cleanAll.length)
    : cleanAll;

  const preMac = extractAndStripMacros(preamble, false);
  const bodyMac = extractAndStripMacros(rawBody, true);
  const allZero = new Map([...preMac.zeroArg, ...bodyMac.zeroArg]);
  const allOne = new Map([...preMac.oneArg, ...bodyMac.oneArg]);

  const { pageSize, margins } = parsePageGeometry(preamble);
  const contentWidthTwips = Math.max(5000, pageSize.width - (margins.left || 1440) - (margins.right || 1440));
  const thmSpecs = parseTheoremSpecs(preamble);
  const fontFamily = detectDocumentFont(preamble, opts.fontFamily);
  const hasIndentFirst = /\\usepackage(?:\[[^\]]*\])?\{[^}]*\bindentfirst\b/.test(preamble);

  let pageNumPos = opts.pageNumPos || 'auto';
  if (pageNumPos === 'auto') {
    const explicitFooter = /\\pagestyle\{plain\}|\\cfoot\{[^}]*\\thepage|\\fancyfoot\[[^\]]*C[^\]]*\]\{[^}]*\\thepage/.test(cleanAll);
    const explicitTopRight = /\\pagestyle\{(?:myheadings|headings)\}|\\rhead\{[^}]*\\thepage|\\fancyhead\[[^\]]*R[^\]]*\]\{[^}]*\\thepage/.test(cleanAll);
    pageNumPos = explicitTopRight ? 'top-right' : (explicitFooter ? 'bottom-center' : (/\\chapter\b/.test(cleanAll) ? 'top-right' : 'bottom-center'));
  }

  const fontPtM = preamble.match(/\\documentclass\s*\[[^\]]*\b(10|11|12)pt\b[^\]]*\]/);
  const fontSize = fontPtM ? parseInt(fontPtM[1], 10) * 2 : 24;
  const isDoubleSpaced = /\\doublespacing|\\baselineskip\s*=\s*2\\baselineskip|\\linespread\{(?:1\.6|2)\}/.test(cleanAll);
  const bodyLineSpacing = isDoubleSpaced ? 480 : 300;

  let body = expandMacros(bodyMac.cleaned, { zeroArg: allZero, oneArg: allOne });
  body = resolveTexorpdfstring(body);
  body = convertTocDirectivesToMarkers(body);
  body = stripCommandWithArgs(body, 'addtocontents', 2);
  body = stripCommandWithArgs(body, 'bibliographystyle', 1);
  body = stripCommandWithArgs(body, 'setlength', 2);
  body = stripCommandWithArgs(body, 'setcounter', 2);
  body = stripCommandWithArgs(body, 'linespread', 1);
  body = stripCommandWithArgs(body, 'setstretch', 1);
  body = stripCommandWithArgs(body, 'numberwithin', 2);

  // Build cached TOC page number maps (disk .toc + browser PDF TOC hints — keyed by BOTH section number & title!)
  const { byTitle: tocPageMap, byNum: tocNumMap } = readDiskTocPageMap(projDir, fallbackTitle);
  if (opts.tocPageHints && typeof opts.tocPageHints === 'object') {
    const hints = opts.tocPageHints;
    if (hints.byNum && typeof hints.byNum === 'object') {
      for (const [k, v] of Object.entries(hints.byNum)) if (k && v) tocNumMap.set(String(k).trim(), String(v).trim());
    }
    const titleObj = (hints.byTitle && typeof hints.byTitle === 'object') ? hints.byTitle : hints;
    for (const [k, v] of Object.entries(titleObj)) {
      if (k !== 'byNum' && k !== 'byTitle' && k && typeof v === 'string' && v) {
        tocPageMap.set(String(k).toUpperCase().trim(), v.trim());
      }
    }
  }

  const normKey = (s) => String(s || '')
    .replace(/\\(?:mathbb|mathcal|mathscr|mathbf|mathrm|text|textbf|textit|emph)\{([^}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+\*?/g, '')
    .replace(/[{}$]/g, '')
    .replace(/\s+/g, ' ').trim().toUpperCase();

  const alphaOnly = (s) => normKey(s).replace(/[^A-Z0-9]/g, '');

  const lookupCachedPage = (title, num) => {
    if (num && tocNumMap.has(String(num).trim())) return tocNumMap.get(String(num).trim());
    const nk = normKey(title);
    if (tocPageMap.has(nk)) return tocPageMap.get(nk);
    const ak = alphaOnly(title);
    for (const [k, v] of tocPageMap.entries()) {
      const kak = k.replace(/[^A-Z0-9]/g, '');
      if (ak.length >= 5 && kak.length >= 5 && (kak.includes(ak.slice(0, 12)) || ak.includes(kak.slice(0, 12)))) return v;
    }
    return '';
  };

  const citeMap = buildCitationNumberMap(body, projDir, listFilesRecursive);
  const refMap = new Map();
  const tocEntries = [];
  const headingBookmarks = new Map();
  const seenTocTitles = new Set();
  let bmSeq = 1;

  let preCh = 0, preSec = 0, preSub = 0;
  for (const ln of body.split(/\r?\n/)) {
    const t = ln.trim();
    const tm = t.match(/^@@TOC_MARK:(\d):(.+)@@$/);
    if (tm) {
      const lv = parseInt(tm[1], 10);
      const title = tm[2].trim();
      const nk = normKey(title);
      if (nk && !seenTocTitles.has(nk)) {
        seenTocTitles.add(nk);
        const bmId = `toc_bm_${bmSeq++}`;
        headingBookmarks.set(nk, bmId);
        tocEntries.push({ level: lv, num: '', title, bmId });
      }
      continue;
    }
    const h = parseHeadingLine(t);
    if (h) {
      let lv = 0, num = '';
      if (h.level === 'chapter') {
        if (!h.star) { preCh++; preSec = 0; preSub = 0; num = String(preCh); }
        lv = 0;
      } else if (h.level === 'section') {
        if (!h.star) { preSec++; preSub = 0; num = preCh ? `${preCh}.${preSec}` : String(preSec); }
        lv = 1;
      } else if (h.level === 'subsection') {
        if (!h.star) { preSub++; num = preCh ? `${preCh}.${preSec}.${preSub}` : `${preSec}.${preSub}`; }
        lv = 2;
      } else continue;

      const nk = normKey(h.title);
      if (!seenTocTitles.has(nk) || !h.star) {
        if (!headingBookmarks.has(nk)) {
          const bmId = `toc_bm_${bmSeq++}`;
          headingBookmarks.set(nk, bmId);
          seenTocTitles.add(nk);
          tocEntries.push({ level: lv, num, title: h.title, bmId });
        } else if (num) {
          const ex = tocEntries.find(e => e.bmId === headingBookmarks.get(nk));
          if (ex && !ex.num) ex.num = num;
        }
      }
    }
    if (/^\\begin\{thebibliography\}/.test(t)) {
      const nk = 'BIBLIOGRAPHY';
      if (!seenTocTitles.has(nk)) {
        seenTocTitles.add(nk);
        const bmId = `toc_bm_${bmSeq++}`;
        headingBookmarks.set(nk, bmId);
        tocEntries.push({ level: 0, num: '', title: 'BIBLIOGRAPHY', bmId });
      }
    }
    const labM = t.match(/\\label\{([^}]+)\}/);
    if (labM && preCh && !refMap.has(labM[1])) {
      refMap.set(labM[1], preSec ? `${preCh}.${preSec}` : String(preCh));
    }
  }

  const ctx = { projDir, fontFamily, fontSize, citeMap, refMap };

  body = body
    .replace(/\{\\color\{white\}[^}]*\}/g, '\n@@VSPACE:860@@\n')
    .replace(/\\textcolor\{white\}\{[^}]*\}/g, '\n@@VSPACE:860@@\n')
    .replace(/\\vspace\*?\{([^}]+)\}/g, (_, len) => `\n@@VSPACE:${Math.min(2800, Math.max(120, parseLengthToTwips(len, 420)))}@@\n`)
    .replace(/\\vfill\b/g, '\n@@VSPACE:1100@@\n')
    .replace(/\\(?:leavevmode|phantomsection|maketitle|listoffigures|listoftables|frontmatter|mainmatter|backmatter|onehalfspacing|doublespacing|singlespacing|baselineskip=2\\baselineskip|centering|raggedright|raggedleft)\b/g, ' ')
    .replace(/\\\\\s*\[\s*-?\d+(?:\.\d+)?(?:pt|in|cm|mm|em)\s*\]/g, '\\\\');

  const specialBlocks = [];
  const stashBlock = (type, content) => {
    const id = `@@BLK_${specialBlocks.length}@@`;
    specialBlocks.push({ type, content });
    return `\n${id}\n`;
  };
  body = body.replace(/\\begin\{tabbing\}([\s\S]*?)\\end\{tabbing\}/g, (_, c) => stashBlock('tabbing', c));
  body = body.replace(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (_, c) => stashBlock('tabular', c));
  body = body.replace(/\$?\s*\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}\s*\$?/g, (_, c) => stashBlock('array', c));
  body = body.replace(/\\begin\{thebibliography\}\{[^}]*\}([\s\S]*?)\\end\{thebibliography\}/g, (_, c) => stashBlock('bib', c));

  const docSections = [];
  let curSec = { numStyle: 'roman', startNum: 1, suppressFirst: true, isFront: true, children: [] };
  let pendingPageBreak = false;
  let pendingBookmarkId = null;
  let inCenter = false;
  let inFlushRight = false;
  let justAfterHeading = false;
  let lastHeadingUpper = '';
  const placedBookmarks = new Set();

  const startNewWordSection = (numStyle, startNum = null, suppressFirst = false, isFront = null) => {
    if (curSec.children.length > 0) {
      docSections.push(curSec);
      curSec = {
        numStyle: numStyle || curSec.numStyle,
        startNum,
        suppressFirst,
        isFront: isFront !== null ? isFront : curSec.isFront,
        children: []
      };
      pendingPageBreak = false;
    } else {
      if (numStyle) curSec.numStyle = numStyle;
      if (startNum !== null) curSec.startNum = startNum;
      curSec.suppressFirst = suppressFirst;
      if (isFront !== null) curSec.isFront = isFront;
    }
  };

  const pushNode = (node) => { curSec.children.push(node); };
  const pushPara = (opts) => {
    let ch = opts.children || [];
    const bm = opts._bmId || pendingBookmarkId;
    if (bm && !placedBookmarks.has(bm)) {
      placedBookmarks.add(bm);
      ch = makeBookmarkWrap(bm, ch);
      if (bm === pendingBookmarkId) pendingBookmarkId = null;
    }
    const cleanOpts = { ...opts, children: ch };
    delete cleanOpts._bmId;
    pushNode(new Paragraph({ pageBreakBefore: pendingPageBreak, ...cleanOpts }));
    pendingPageBreak = false;
  };

  const lines = body.split(/\r?\n/);
  let paraBuf = [];
  let inDisplayMath = false;
  let mathBuf = [];
  let inList = null;
  let listIdx = 0;
  let activeEnv = null;
  let chapterCounter = 0;
  let sectionCounter = 0;
  let subsectionCounter = 0;
  const thmCounters = {};

  const resetCountersBy = (scope) => {
    for (const spec of Object.values(thmSpecs)) {
      if (spec.counter && spec.resetBy === scope) thmCounters[spec.counter] = 0;
    }
  };

  const nextTheoremLabel = (env) => {
    const spec = thmSpecs[env];
    if (!spec) return env;
    if (!spec.counter) return spec.display;
    thmCounters[spec.counter] = (thmCounters[spec.counter] || 0) + 1;
    const n = thmCounters[spec.counter];
    if (spec.resetBy === 'section') {
      return chapterCounter ? `${spec.display} ${chapterCounter}.${sectionCounter}.${n}` : `${spec.display} ${sectionCounter}.${n}`;
    }
    if (spec.resetBy === 'chapter' && chapterCounter) {
      return `${spec.display} ${chapterCounter}.${n}`;
    }
    return `${spec.display} ${n}`;
  };

  const emitDisplayMathLines = (rawMathStr) => {
    const clean = String(rawMathStr || '').trim();
    if (!clean) return;
    const hasInnerEnv = /\\begin\{(?:aligned|gathered|cases|pmatrix|bmatrix|matrix|array)\}/.test(clean);
    if (hasInnerEnv) {
      pushPara({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 100, line: 276 },
        children: [createNativeWordMath(clean, true)]
      });
      return;
    }
    const eqLines = clean.split(/\\\\/).map(s => s.replace(/&/g, ' ').trim()).filter(Boolean);
    for (const eq of eqLines) {
      pushPara({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 100, line: 276 },
        children: [createNativeWordMath(eq, true)]
      });
    }
  };

  const flushPara = () => {
    const raw = paraBuf.join('\n').trim();
    paraBuf = [];
    if (!raw) return;

    const explicitNoIndent = /^\\noindent\b/.test(raw);
    const cleanedRaw = raw.replace(/\\noindent\b/g, '').trim();
    const segs = (inCenter || inFlushRight || cleanedRaw.includes('\\\\'))
      ? cleanedRaw.split(/\\\\/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
      : [cleanedRaw.replace(/\s+/g, ' ').trim()];

    for (const seg of segs) {
      if (!seg || /^[\[\]\d.\s]+(?:in|pt|cm|mm|em)$/.test(seg) || seg === '{' || seg === '}') continue;
      const isNormalBody = !inCenter && !inFlushRight && !curSec.isFront;
      const shouldIndent = isNormalBody && !explicitNoIndent && (hasIndentFirst || !justAfterHeading);
      pushPara({
        alignment: inCenter ? AlignmentType.CENTER : (inFlushRight ? AlignmentType.RIGHT : AlignmentType.JUSTIFIED),
        spacing: inCenter
          ? { before: 0, after: 40, line: 276 }
          : { before: 0, after: 0, line: bodyLineSpacing },
        ...(shouldIndent ? { indent: { firstLine: 720 } } : {}),
        children: parseRichInlineNodes(seg, ctx, { trimEdges: true })
      });
      justAfterHeading = false;
    }
  };

  const flushEnv = () => {
    if (!activeEnv) return;
    const isProof = activeEnv.env === 'proof';
    const isItalicBody = Boolean(activeEnv.italicBody);
    const titlePart = activeEnv.title ? ` (${activeEnv.title})` : '';

    const rawBlock = activeEnv.lines.join('\n')
      .replace(/\\begin\{(itemize|enumerate)\}(?:\[[^\]]*\])?/g, '\n@@LIST_START_$1@@\n')
      .replace(/\\end\{(itemize|enumerate)\}/g, '\n@@LIST_END@@\n')
      .trim();

    const chunks = rawBlock.split(/(\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$)/g).filter(s => s && s.trim());
    const renderedBlocks = [];
    let insideSubList = null;
    let subListNum = 0;

    for (const ch of chunks) {
      const t = ch.trim();
      if (t.startsWith('\\[') || t.startsWith('$$')) {
        renderedBlocks.push({ type: 'math', text: t.slice(2, -2).trim() });
        continue;
      }
      const subLines = t.split(/\r?\n/);
      let buf = [];
      let curItemBullet = null;

      const emitBuf = () => {
        const joined = buf.join(' ').replace(/\s+/g, ' ').trim();
        buf = [];
        if (!joined) return;
        if (curItemBullet !== null) {
          renderedBlocks.push({ type: 'item', bullet: curItemBullet, text: joined });
          curItemBullet = null;
        } else {
          renderedBlocks.push({ type: 'para', text: joined });
        }
      };

      for (const sl of subLines) {
        const st = sl.trim();
        if (st === '@@LIST_START_itemize@@') { emitBuf(); insideSubList = 'bullet'; subListNum = 0; continue; }
        if (st === '@@LIST_START_enumerate@@') { emitBuf(); insideSubList = 'number'; subListNum = 0; continue; }
        if (st === '@@LIST_END@@') { emitBuf(); insideSubList = null; continue; }
        if (st.startsWith('\\item')) {
          emitBuf();
          subListNum++;
          const om = st.match(/^\\item(?:\[([^\]]*)\])?\s*(.*)$/);
          curItemBullet = (om && om[1]) ? `${om[1]} ` : (insideSubList === 'number' ? `${subListNum}. ` : '• ');
          if (om && om[2]) buf.push(om[2]);
          continue;
        }
        if (!st) { emitBuf(); continue; }
        buf.push(st);
      }
      emitBuf();
    }

    const firstTextIdx = renderedBlocks.findIndex(b => b.type !== 'math');
    let lastTextIdx = -1;
    for (let k = renderedBlocks.length - 1; k >= 0; k--) {
      if (renderedBlocks[k].type !== 'math') { lastTextIdx = k; break; }
    }

    let headingEmittedSeparately = false;
    if (firstTextIdx !== -1 && renderedBlocks[firstTextIdx].type === 'item') {
      headingEmittedSeparately = true;
      pushPara({
        alignment: AlignmentType.LEFT,
        keepNext: true,
        spacing: { before: 140, after: 0, line: bodyLineSpacing },
        children: [new TextRun({ text: `${activeEnv.label}${titlePart}.`, font: fontFamily, size: fontSize, color: INK, bold: !isProof, italics: isProof })]
      });
    }

    renderedBlocks.forEach((blk, idx) => {
      if (blk.type === 'math') {
        emitDisplayMathLines(blk.text);
        return;
      }

      const isFirst = idx === firstTextIdx && !headingEmittedSeparately;
      const isLast = idx === lastTextIdx;
      const prefixRuns = isFirst
        ? [new TextRun({ text: `${activeEnv.label}${titlePart}. `, font: fontFamily, size: fontSize, color: INK, bold: !isProof, italics: isProof })]
        : [];
      const bulletRuns = blk.type === 'item'
        ? [new TextRun({ text: blk.bullet, font: fontFamily, size: fontSize, color: INK, bold: false })]
        : [];
      const addFlushQED = isProof && isLast;
      const suffixRuns = addFlushQED
        ? [new TextRun({ text: '\t□', font: fontFamily, size: fontSize, color: INK })]
        : [];

      pushPara({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: isFirst ? 140 : 0, after: isLast ? 140 : 0, line: bodyLineSpacing },
        indent: blk.type === 'item'
          ? { left: 720, hanging: 300 }
          : (isFirst ? {} : (idx > firstTextIdx && renderedBlocks[idx - 1]?.type === 'item' ? {} : { firstLine: 720 })),
        ...(addFlushQED ? { tabStops: [{ type: TabStopType ? TabStopType.RIGHT : 'right', position: contentWidthTwips }] } : {}),
        children: [...prefixRuns, ...bulletRuns, ...parseRichInlineNodes(blk.text, ctx, { italics: isItalicBody, trimEdges: true }), ...suffixRuns]
      });
    });

    activeEnv = null;
    justAfterHeading = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const trim = lines[i].trim();

    if (activeEnv) {
      const ownEndRe = new RegExp('^\\\\end\\{' + activeEnv.env.replace(/\*/g, '\\*') + '\\}');
      if (ownEndRe.test(trim)) flushEnv();
      else activeEnv.lines.push(trim);
      continue;
    }

    const tm = trim.match(/^@@TOC_MARK:(\d):(.+)@@$/);
    if (tm) {
      const nk = normKey(tm[2]);
      const bmId = headingBookmarks.get(nk);
      if (bmId && !placedBookmarks.has(bmId)) pendingBookmarkId = bmId;
      continue;
    }

    const vsM = trim.match(/^@@VSPACE:(\d+)@@$/);
    if (vsM) {
      flushPara();
      // Skip redundant top-of-page or right-after-heading spacers so Title Page & List of Notations stay crisp!
      if (curSec.children.length === 0 || justAfterHeading) continue;
      const tw = parseInt(vsM[1], 10) || 400;
      pushPara({ spacing: { before: Math.round(tw / 2), after: Math.round(tw / 2), line: 240 }, children: [new TextRun({ text: '', font: fontFamily, size: 12, color: INK })] });
      continue;
    }

    const pnM = trim.match(/^\\pagenumbering\{(roman|Roman|arabic)\}/);
    if (pnM) {
      flushPara();
      const isRoman = pnM[1].toLowerCase() === 'roman';
      startNewWordSection(isRoman ? 'roman' : 'arabic', 1, true, isRoman);
      continue;
    }
    const thisPsM = trim.match(/^\\thispagestyle\{(empty|plain)\}/);
    if (thisPsM) {
      flushPara();
      curSec.suppressFirst = true;
      continue;
    }
    const psM = trim.match(/^\\pagestyle\{(empty|plain|headings|myheadings)\}/);
    if (psM) {
      flushPara();
      if (psM[1] === 'empty') startNewWordSection('empty', null, true, null);
      continue;
    }

    if (trim === '\\tableofcontents') {
      flushPara();
      startNewWordSection('roman', null, true, true);
      const tocBm = headingBookmarks.get('TABLE OF CONTENTS');
      pushPara({
        _bmId: tocBm,
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 120, after: 280, line: 276 },
        children: [new TextRun({ text: 'TABLE OF CONTENTS', font: fontFamily, size: fontSize + 2, bold: true, color: INK })]
      });
      for (const item of tocEntries.filter(e => normKey(e.title).length > 0)) {
        const isTop = item.level === 0;
        const rowSize = fontSize - 2;
        const cachedPg = lookupCachedPage(item.title, item.num);
        const tabSpec = isTop
          ? { type: TabStopType ? TabStopType.RIGHT : 'right', position: contentWidthTwips }
          : { type: TabStopType ? TabStopType.RIGHT : 'right', position: contentWidthTwips, leader: LeaderType ? LeaderType.DOT : 'dot' };
        pushPara({
          spacing: { before: isTop ? 90 : 20, after: 30, line: 260 },
          indent: { left: item.level * 360 },
          tabStops: [tabSpec],
          children: [
            ...(item.num ? [new TextRun({ text: `${item.num}   `, font: fontFamily, size: rowSize, bold: isTop, color: INK })] : []),
            ...parseRichInlineNodes(item.title, ctx, { size: rowSize, bold: isTop, color: INK, trimEdges: true }),
            new TextRun({ text: '\t', font: fontFamily, size: rowSize, color: INK }),
            makePageRefField(item.bmId, cachedPg, fontFamily, rowSize, isTop)
          ]
        });
      }
      pendingPageBreak = true;
      lastHeadingUpper = 'TABLE OF CONTENTS';
      continue;
    }

    const blkM = trim.match(/^@@BLK_(\d+)@@$/);
    if (blkM) {
      flushPara();
      const blk = specialBlocks[parseInt(blkM[1], 10)];
      if (blk.type === 'tabbing') {
        const rows = blk.content.split(/\\\\/).map(r => {
          if (/\\kill\b/.test(r)) return null;
          const cleanR = r.replace(/\\hspace\*?\{[^}]*\}/g, '').trim();
          if (!cleanR) return null;
          const cols = cleanR.split(/\\=|\\>/).map(c => c.trim());
          if (cols.length > 1 && !cols[0]) cols.shift();
          return cols.some(Boolean) ? cols : null;
        }).filter(Boolean);
        const tbl = buildStyledTable(rows, ctx, { centered: false, fontSize: fontSize - 2, boldHeader: false });
        if (tbl) pushNode(tbl);
      } else if (blk.type === 'tabular') {
        const rows = blk.content
          .replace(/\\(?:toprule|midrule|bottomrule|hline|cline\{[^}]*\})/g, '')
          .split(/\\\\/)
          .map(r => r.trim())
          .filter(Boolean)
          .map(r => r.split('&').map(c => c.trim()));
        const tbl = buildStyledTable(rows, ctx, { centered: false, ruled: true, fontSize: fontSize - 2, boldHeader: true });
        if (tbl) pushNode(tbl);
      } else if (blk.type === 'array') {
        const rows = blk.content
          .split(/\\\\/)
          .map(r => r.replace(/^\s*\[\s*-?\d+(?:\.\d+)?(?:pt|in|cm|mm)\s*\]/, '').trim())
          .filter(Boolean)
          .map(r => r.split('&').map(c => c.trim()));
        const tbl = buildStyledTable(rows, ctx, { centered: true, fontSize: fontSize - 2 });
        if (tbl) pushNode(tbl);
      } else if (blk.type === 'bib') {
        if (lastHeadingUpper !== 'BIBLIOGRAPHY' && lastHeadingUpper !== 'REFERENCES') {
          startNewWordSection('arabic', null, true, false);
          pushPara({
            _bmId: headingBookmarks.get('BIBLIOGRAPHY'),
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            keepNext: true,
            spacing: { before: 120, after: 280, line: 276 },
            children: [new TextRun({ text: 'BIBLIOGRAPHY', font: fontFamily, size: fontSize + 2, bold: true, color: INK })]
          });
          lastHeadingUpper = 'BIBLIOGRAPHY';
        }
        const firstBib = blk.content.search(/\\bibitem(?:\[[^\]]*\])?\{/);
        const bibBody = firstBib !== -1 ? blk.content.slice(firstBib) : '';
        const items = bibBody
          .split(/\\bibitem(?:\[[^\]]*\])?\{[^}]*\}/)
          .slice(1)
          .map(s => s.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        items.forEach((it, idx) => {
          pushPara({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 0, after: 140, line: 276 },
            indent: { left: 500, hanging: 500 },
            children: [
              new TextRun({ text: `[${idx + 1}] `, font: fontFamily, size: fontSize - 2, bold: false, color: INK }),
              ...parseRichInlineNodes(it, ctx, { size: fontSize - 2, color: INK, trimEdges: true })
            ]
          });
        });
      }
      justAfterHeading = false;
      continue;
    }

    if (inDisplayMath) {
      const endM = trim.match(/\\\]|\$\$|\\end\{(equation|align|gather|multline|flalign)\*?\}/);
      if (endM) {
        const before = trim.slice(0, endM.index);
        if (before) mathBuf.push(before);
        emitDisplayMathLines(mathBuf.join('\n'));
        inDisplayMath = false;
        mathBuf = [];
      } else {
        mathBuf.push(trim);
      }
      continue;
    }

    if (/^\\(?:clearpage|cleardoublepage|newpage)\b/.test(trim)) {
      flushPara();
      if (curSec.children.length > 0) pendingPageBreak = true;
      continue;
    }

    if (trim === '\\begin{center}') { flushPara(); inCenter = true; continue; }
    if (trim === '\\end{center}') { flushPara(); inCenter = false; continue; }
    if (trim === '\\begin{flushright}') { flushPara(); inFlushRight = true; continue; }
    if (trim === '\\end{flushright}') { flushPara(); inFlushRight = false; continue; }

    if (trim.startsWith('\\[') || trim.startsWith('$$') || /^\\begin\{(equation|align|gather|multline|flalign)\*?\}/.test(trim)) {
      flushPara();
      const single = trim.match(/^(?:\\\[|\$\$)([\s\S]+?)(?:\\\]|\$\$)$/);
      if (single) emitDisplayMathLines(single[1]);
      else {
        inDisplayMath = true;
        mathBuf = [trim.replace(/^\\\[|^\$\$|^\\begin\{[^}]+\}/, '')];
      }
      continue;
    }

    const h = parseHeadingLine(trim);
    if (h) {
      flushPara();
      const nk = normKey(h.title);
      lastHeadingUpper = nk;
      const bmId = headingBookmarks.get(nk);
      let prefix = '';

      if (h.level === 'chapter') {
        if (!h.star) {
          chapterCounter++; sectionCounter = 0; subsectionCounter = 0;
          resetCountersBy('chapter');
          resetCountersBy('section');
          startNewWordSection('arabic', chapterCounter === 1 ? 1 : null, true, false);
        } else {
          const isFrontStar = chapterCounter === 0;
          // Suppress top-right header on opening page of ALL chapters (including LIST OF NOTATIONS — pages iv, v still show!)
          startNewWordSection(isFrontStar ? 'roman' : 'arabic', null, true, isFrontStar);
        }
      } else if (h.level === 'section' && !h.star) {
        sectionCounter++; subsectionCounter = 0;
        resetCountersBy('section');
        prefix = chapterCounter ? `${chapterCounter}.${sectionCounter}  ` : `${sectionCounter}. `;
      } else if (h.level === 'subsection' && !h.star) {
        subsectionCounter++;
        prefix = chapterCounter ? `${chapterCounter}.${sectionCounter}.${subsectionCounter}  ` : `${sectionCounter}.${subsectionCounter} `;
      }

      if (h.level === 'chapter' && !h.star) {
        pushPara({
          _bmId: bmId,
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 360, after: 60, line: 276 },
          children: [new TextRun({ text: `CHAPTER ${chapterCounter}`, font: fontFamily, size: fontSize + 4, bold: true, color: INK })]
        });
        pushPara({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 0, after: 320, line: 276 },
          children: parseRichInlineNodes(h.title, ctx, { bold: true, size: fontSize + 4, color: INK, trimEdges: true })
        });
      } else {
        pushPara({
          _bmId: bmId,
          heading: (h.level === 'chapter' || h.level === 'part') ? HeadingLevel.HEADING_1 : (h.level === 'section' ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3),
          keepNext: true,
          alignment: (h.level === 'chapter' || h.level === 'part') ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { before: (h.level === 'chapter' || h.level === 'part') ? 120 : 240, after: (h.level === 'chapter' || h.level === 'part') ? 240 : 80, line: 276 },
          children: [
            ...(prefix ? [new TextRun({ text: prefix, font: fontFamily, size: fontSize + (h.level === 'chapter' ? 2 : 0), bold: true, color: INK })] : []),
            ...parseRichInlineNodes(h.title, ctx, { bold: true, size: fontSize + (h.level === 'chapter' ? 2 : 0), color: INK, trimEdges: true })
          ]
        });
      }
      justAfterHeading = true;
      continue;
    }

    const envStart = trim.match(/^\\begin\{([a-zA-Z0-9*]+)\}(?:\[([^\]]*)\])?(.*)$/);
    if (envStart) {
      const env = envStart[1];
      if (env === 'itemize' || env === 'enumerate') {
        flushPara(); inList = env === 'enumerate' ? 'number' : 'bullet'; listIdx = 0; continue;
      }
      if (thmSpecs[env]) {
        flushPara();
        const spec = thmSpecs[env];
        activeEnv = {
          env, label: nextTheoremLabel(env), italicBody: spec.italicBody,
          title: (envStart[2] || '').trim(), lines: []
        };
        if (envStart[3] && envStart[3].trim()) activeEnv.lines.push(envStart[3].trim());
        continue;
      }
      if (env === 'tikzpicture' || env === 'tikzcd') {
        flushPara();
        pushPara({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 120 },
          children: [new TextRun({ text: `[${env} diagram — export PNG from TikZ Sandbox or use Visual PDF Match]`, font: fontFamily, italics: true, color: INK, size: 22 })]
        });
        while (i < lines.length && !lines[i].includes(`\\end{${env}}`)) i++;
        continue;
      }
    }

    const envEnd = trim.match(/^\\end\{([a-zA-Z0-9*]+)\}/);
    if (envEnd) {
      const env = envEnd[1];
      if (env === 'itemize' || env === 'enumerate') { inList = null; listIdx = 0; continue; }
      continue;
    }

    if (inList && trim.startsWith('\\item')) {
      flushPara();
      listIdx++;
      const optM = trim.match(/^\\item(?:\[([^\]]*)\])?\s*(.*)$/);
      const bullet = (optM && optM[1]) ? `${optM[1]} ` : (inList === 'number' ? `${listIdx}. ` : '• ');
      const itemTxt = optM ? optM[2] : trim.slice(5);
      pushPara({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 0, line: bodyLineSpacing },
        indent: { left: 720, hanging: 280 },
        children: [
          new TextRun({ text: bullet, font: fontFamily, size: fontSize, bold: false, color: INK }),
          ...parseRichInlineNodes(itemTxt, ctx, { trimEdges: true })
        ]
      });
      continue;
    }

    if (!trim) { flushPara(); continue; }
    paraBuf.push(trim);
  }
  flushPara();
  flushEnv();
  if (curSec.children.length > 0 || !docSections.length) docSections.push(curSec);

  const builtSections = docSections.map((s) => {
    const pageProps = { size: pageSize, margin: margins };
    let headers = undefined;
    let footers = undefined;
    const useDiffFirst = Boolean(s.suppressFirst);

    if (s.numStyle === 'roman' || s.numStyle === 'arabic') {
      pageProps.pageNumbers = {
        formatType: s.numStyle === 'roman' ? NumberFormat.LOWER_ROMAN : NumberFormat.DECIMAL,
        ...(s.startNum !== null ? { start: s.startNum } : {})
      };
      const numRun = () => new TextRun({ children: [PageNumber.CURRENT], font: fontFamily, size: fontSize - 2, color: INK });

      if (pageNumPos === 'top-right') {
        headers = {
          default: new Header({
            children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [numRun()] })]
          }),
          ...(useDiffFirst ? { first: new Header({ children: [new Paragraph('')] }) } : {})
        };
        footers = useDiffFirst ? { first: new Footer({ children: [new Paragraph('')] }), default: new Footer({ children: [new Paragraph('')] }) } : undefined;
      } else {
        footers = {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [numRun()] })]
          }),
          ...(useDiffFirst ? { first: new Footer({ children: [new Paragraph('')] }) } : {})
        };
      }
    }

    return {
      properties: {
        page: pageProps,
        ...(useDiffFirst ? { titlePage: true } : {})
      },
      ...(headers ? { headers } : {}),
      ...(footers ? { footers } : {}),
      children: s.children.length ? s.children : [new Paragraph(' ')]
    };
  });

  const doc = new Document({
    features: { updateFields: true },
    styles: {
      default: {
        document: { run: { font: fontFamily, size: fontSize, color: INK } },
        heading1: { run: { font: fontFamily, size: fontSize + 4, bold: true, color: INK } },
        heading2: { run: { font: fontFamily, size: fontSize, bold: true, color: INK } },
        heading3: { run: { font: fontFamily, size: fontSize, bold: true, color: INK } }
      }
    },
    sections: builtSections
  });
  return Packer.toBuffer(doc);
}

async function buildVisualMatchDocx(pages) {
  const sections = pages.map((pg) => {
    const wPt = Number(pg.widthPt) || 612;
    const hPt = Number(pg.heightPt) || 792;
    const rawB64 = String(pg.data || '').replace(/^data:image\/[a-z]+;base64,/i, '');
    const imgBuf = Buffer.from(rawB64, 'base64');
    const imgType = pg.type === 'png' ? 'png' : 'jpg';

    return {
      properties: {
        page: {
          size: { width: Math.round(wPt * 20), height: Math.round(hPt * 20) },
          margin: { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, gutter: 0 }
        }
      },
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: imgType,
              data: imgBuf,
              transformation: {
                width: Math.max(100, Math.round(wPt * (96 / 72)) - 1),
                height: Math.max(100, Math.round(hPt * (96 / 72)) - 2)
              }
            })
          ]
        })
      ]
    };
  });
  return Packer.toBuffer(new Document({ sections }));
}

function checkPandocInstalled() {
  return new Promise((resolve) => {
    execFile('pandoc', ['--version'], { timeout: 3000 }, (err, stdout) => {
      if (err) return resolve(null);
      resolve(String(stdout || '').split(/\r?\n/)[0].trim() || 'pandoc');
    });
  });
}

// =========================================================================
// PART 2: GOOGLE-DRIVE-STYLE SCOPED SHARING STORE & SECURITY GATE
// =========================================================================
const SHARES_FILE = path.join(__dirname, 'shares.json');
const COLLAB_HIST_DIR = path.join(__dirname, 'collab-history');
fs.mkdirSync(COLLAB_HIST_DIR, { recursive: true });

const shares = new Map();
const liveClientsByShare = new Map();

function loadSharesFromDisk() {
  if (!fs.existsSync(SHARES_FILE)) return;
  try {
    const arr = JSON.parse(fs.readFileSync(SHARES_FILE, 'utf8'));
    if (Array.isArray(arr)) arr.forEach(s => { if (s && s.id) shares.set(s.id, s); });
  } catch {}
}
function saveSharesToDisk() {
  try {
    const { atomicWriteFileSync } = require('./lib/fs-safe');
    atomicWriteFileSync(SHARES_FILE, JSON.stringify([...shares.values()], null, 2), 'utf8');
  } catch {}
}
loadSharesFromDisk();

function generatePin() { return String(crypto.randomInt(100000, 999999)); }

function getLanAddresses() {
  const ifaces = os.networkInterfaces();
  const addrs = [];
  for (const [name, list] of Object.entries(ifaces)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        const prio = /^wlan|^wi-?fi|^en0/i.test(name) ? 0 : (info.address.startsWith('192.168.') ? 1 : 2);
        addrs.push({ iface: name, address: info.address, prio });
      }
    }
  }
  addrs.sort((a, b) => a.prio - b.prio);
  return addrs;
}

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function parseCookiesHeader(cookieStr) {
  const out = {};
  String(cookieStr || '').split(';').forEach(part => {
    const eq = part.indexOf('=');
    if (eq > 0) out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  });
  return out;
}

function getAuthenticatedShare(cookieStr) {
  const cookies = parseCookiesHeader(cookieStr);
  const raw = cookies.ls_share_tok || '';
  const sep = raw.indexOf(':');
  if (sep === -1) return null;
  const id = raw.slice(0, sep);
  const tok = raw.slice(sep + 1);
  const s = shares.get(id);
  if (!s || !s.active || s.token !== tok) return null;
  return s;
}

function isFileAllowedByShare(share, relPath) {
  const norm = String(relPath || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm) return false;
  if (share.scope === 'project') return true;
  if ((share.files || []).includes(norm)) return true;
  if (share.allowPdf && norm.toLowerCase().endsWith('.pdf')) return true;
  return false;
}

function renderShareJoinHtml(share, errorMsg = '') {
  const title = share
    ? (share.scope === 'project'
        ? `Project: ${share.project}`
        : (share.files.length === 1 ? share.files[0] : `${share.files.length} files in ${share.project}`))
    : 'Shared Document';
  const roleBadge = share ? (share.role === 'editor' ? 'Editor (Live Sync)' : 'Viewer (Read-Only)') : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>LoTusX Studio — Shared Access</title>
<style>
  body { margin:0; min-height:100dvh; display:grid; place-items:center; background:#0b0e14; color:#eef2ff; font-family:system-ui,-apple-system,sans-serif; padding:18px; }
  .card { width:100%; max-width:380px; background:#141824; border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:26px 24px; box-shadow:0 24px 60px rgba(0,0,0,0.6); display:flex; flex-direction:column; gap:13px; }
  .top { display:flex; align-items:center; gap:11px; }
  .logo { width:42px; height:42px; border-radius:11px; background:linear-gradient(135deg,#6366f1,#8b5cf6); display:grid; place-items:center; font-weight:800; font-size:16px; flex-shrink:0; }
  h2 { margin:0; font-size:17px; }
  .badge { display:inline-block; font-size:11px; font-weight:600; padding:3px 9px; border-radius:99px; background:rgba(99,102,241,0.2); color:#c7d2fe; width:fit-content; }
  p { margin:0; font-size:13px; color:#94a3b8; line-height:1.45; }
  label { font-size:11.5px; color:#94a3b8; margin-bottom:-7px; }
  input { height:42px; border-radius:10px; border:1px solid rgba(255,255,255,0.16); background:#0b0e14; color:#fff; font-size:15px; padding:0 12px; outline:none; }
  input.pin { font-size:20px; letter-spacing:0.26em; text-align:center; font-family:monospace; }
  input:focus { border-color:#818cf8; }
  button { height:42px; border:none; border-radius:10px; background:#6366f1; color:#fff; font-size:14px; font-weight:600; cursor:pointer; margin-top:4px; }
  button:hover { background:#4f46e5; }
  .err { color:#fca5a5; font-size:12.5px; text-align:center; }
</style>
</head>
<body>
  <form class="card" method="GET" action="${share ? '/share/' + encodeURIComponent(share.id) : '/'}">
    <div class="top">
      <div class="logo">TeX</div>
      <div>
        <h2>${title.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</h2>
        ${roleBadge ? `<span class="badge">${roleBadge}</span>` : ''}
      </div>
    </div>
    <p>Enter your name and the 6-digit PIN from the host tablet to join.</p>
    <label>Your Name (shown on live cursor, history &amp; chat)</label>
    <input name="name" maxlength="24" placeholder="e.g. Laptop or Adviser" value="Collaborator" required />
    <label>6-Digit Access PIN</label>
    <input class="pin" name="pin" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="off" autofocus required />
    ${errorMsg ? `<div class="err">${errorMsg}</div>` : ''}
    <button type="submit">Open Shared File</button>
  </form>
</body>
</html>`;
}

function createLanMiddleware() {
  return function scopedShareGate(req, res, next) {
    if (isLocalhostReq(req)) return next();

    if (req.method === 'GET' && /^\/(?:vendor\/|pack\d|ls-bus\.js|app\.js|style\.css|favicon|manifest)/.test(req.path)) {
      return next();
    }

    const joinM = req.path.match(/^\/share\/([^/]+)$/);
    if (joinM) {
      const share = shares.get(decodeURIComponent(joinM[1]));
      if (!share || !share.active) {
        return res.status(404).send('<h2>Share link expired or revoked</h2><p>Ask the host tablet to share this file again.</p>');
      }
      if (typeof req.query.pin === 'string') {
        if (req.query.pin.trim() === share.pin) {
          const guestName = String(req.query.name || 'Collaborator').trim().slice(0, 24) || 'Collaborator';
          res.setHeader('Set-Cookie', [
            `ls_share_tok=${encodeURIComponent(share.id + ':' + share.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`,
            `ls_guest_name=${encodeURIComponent(guestName)}; Path=/; SameSite=Lax; Max-Age=43200`
          ]);
          return res.redirect('/?shared=1');
        }
        return res.status(401).send(renderShareJoinHtml(share, 'Incorrect PIN. Check the host tablet.'));
      }
      return res.status(200).send(renderShareJoinHtml(share));
    }

    const share = getAuthenticatedShare(req.headers.cookie);
    if (!share) {
      if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Shared link authentication required.' });
      return res.status(403).send('<h2>Private LoTusX Studio</h2><p>Scan a specific file\'s QR Share Link from the host tablet to connect.</p>');
    }
    req.activeShare = share;

    if (/^\/api\/(?:shares|network|workspace|templates|gemini\/settings|config|ai|import|bulk-import|studio|git|book-merger|bib\/doi|home\/enrich|net-status)(?:\/|$)/.test(req.path)) {
      return res.status(403).json({ error: 'Host-only endpoint.' });
    }
    if (req.path.startsWith('/api/snippets') && req.method !== 'GET') {
      return res.status(403).json({ error: 'Host-only endpoint.' });
    }
    if (req.path === '/api/share/me' || req.path === '/api/docx/status' || (req.path === '/api/snippets' && req.method === 'GET')) {
      return next();
    }

    if (req.path === '/api/projects' && req.method === 'GET') return res.json([share.project]);
    if (req.path.startsWith('/api/projects') && !req.path.startsWith(`/api/projects/${encodeURIComponent(share.project)}`) && !req.path.startsWith(`/api/projects/${share.project}`)) {
      return res.status(403).json({ error: 'Access limited to the shared project only.' });
    }

    const filesStaticM = req.path.match(/^\/files\/([^/]+)\/(.+)$/);
    if (filesStaticM) {
      const reqProj = decodeURIComponent(filesStaticM[1]);
      const reqRel = decodeURIComponent(filesStaticM[2]);
      if (reqProj !== share.project || !isFileAllowedByShare(share, reqRel)) {
        return res.status(403).send('Access denied outside shared file.');
      }
      return next();
    }

    const projPrefix = `/api/projects/${encodeURIComponent(share.project)}`;
    const rawPrefix = `/api/projects/${share.project}`;
    const subPath = req.path.startsWith(projPrefix)
      ? req.path.slice(projPrefix.length)
      : (req.path.startsWith(rawPrefix) ? req.path.slice(rawPrefix.length) : null);

    if (subPath !== null) {
      if (subPath === '/collab-history/restore') {
        return res.status(403).json({ error: 'Only the host owner can restore versions.' });
      }
      if (/^\/(?:storage-stats|clear-caches|touch)(?:\/|$)/.test(subPath)) {
        return res.status(403).json({ error: 'Host-only endpoint.' });
      }
      if (share.role === 'viewer' && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        const viewerAllowed = /^\/(?:export-docx|export-docx-pages|synctex\/|math-analyze)$/.test(subPath);
        if (!viewerAllowed) return res.status(403).json({ error: 'Read-only Viewer permission.' });
      }
      if (share.scope !== 'project') {
        if (subPath === '/files' && req.method === 'GET') return res.json([...share.files]);
        if (subPath === '/tree' && req.method === 'GET') return res.json({ files: [...share.files], dirs: [] });
        if ((subPath === '/file' || subPath === '/file-meta' || subPath === '/collab-history' || subPath === '/download') && req.method === 'GET' && !isFileAllowedByShare(share, req.query.name || req.query.file)) {
          return res.status(403).json({ error: 'This file is not included in the shared link.' });
        }
        if ((subPath === '/file' || subPath === '/file-meta') && req.method !== 'GET' && (req.query.name || req.query.file) && !isFileAllowedByShare(share, req.query.name || req.query.file)) {
          return res.status(403).json({ error: 'This file is not included in the shared link.' });
        }
        if (/^\/(?:mkdir|rename|rmdir|duplicate-file|upload|zip|import-zip|export-zip|history|duplicate|clean|root-tex|compile\/cancel)/.test(subPath)) {
          return res.status(403).json({ error: 'Action restricted in single-file share mode.' });
        }
      }
      if (subPath === '/compile' && !share.allowPdf && share.role === 'viewer') {
        return res.status(403).json({ error: 'PDF compiling disabled for this share.' });
      }
    }

    next();
  };
}

// =========================================================================
// PART 3: CONTRIBUTOR VERSION HISTORY + LIVE WEBSOCKET COLLAB + CHAT
// =========================================================================
const PEER_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#ef4444'];
const collabRooms = new Map();

function histFilePath(project, relFile) {
  const dir = path.join(COLLAB_HIST_DIR, project.replace(/[^a-zA-Z0-9._-]/g, '_'));
  fs.mkdirSync(dir, { recursive: true });
  const hash = crypto.createHash('sha1').update(relFile).digest('hex').slice(0, 14);
  return path.join(dir, `${hash}.json`);
}

function loadCollabStore(project, relFile) {
  const fp = histFilePath(project, relFile);
  if (!fs.existsSync(fp)) return { project, file: relFile, revisions: [], chat: [] };
  try {
    const d = JSON.parse(fs.readFileSync(fp, 'utf8'));
    return {
      project, file: relFile,
      revisions: Array.isArray(d.revisions) ? d.revisions : [],
      chat: Array.isArray(d.chat) ? d.chat : []
    };
  } catch {
    return { project, file: relFile, revisions: [], chat: [] };
  }
}

function saveCollabStore(store) {
  try {
    const { atomicWriteFileSync } = require('./lib/fs-safe');
    if (store.revisions.length > 120) store.revisions = [store.revisions[0], ...store.revisions.slice(-119)];
    if (store.chat.length > 120) store.chat = store.chat.slice(-120);
    atomicWriteFileSync(histFilePath(store.project, store.file), JSON.stringify(store), 'utf8');
  } catch {}
}

function recordRevision(room, author, color, role, added, deleted, reason = 'edit', textOverride = null) {
  const txt = textOverride !== null ? textOverride : room.text;
  const last = room.store.revisions[room.store.revisions.length - 1];
  if (last && last.text === txt && reason === 'edit') return null;

  const entry = {
    id: 'rv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    ts: Date.now(), rev: room.rev,
    author: author || 'Host', color: color || '#6366f1', role: role || 'host',
    added: Math.max(0, added | 0), deleted: Math.max(0, deleted | 0),
    reason, text: txt
  };
  room.store.revisions.push(entry);
  saveCollabStore(room.store);
  return entry;
}

function posToOffset(text, pos) {
  const lines = text.split('\n');
  const ln = Math.max(0, Math.min(lines.length - 1, pos.line | 0));
  let offset = 0;
  for (let i = 0; i < ln; i++) offset += lines[i].length + 1;
  return offset + Math.max(0, Math.min(lines[ln].length, pos.ch | 0));
}

function applyCmChangesWithStats(text, changes) {
  let cur = text, added = 0, deleted = 0;
  for (const ch of changes) {
    const start = posToOffset(cur, ch.from);
    const end = posToOffset(cur, ch.to);
    const ins = Array.isArray(ch.text) ? ch.text.join('\n') : String(ch.text || '');
    deleted += Math.max(0, end - start);
    added += ins.length;
    cur = cur.slice(0, start) + ins + cur.slice(end);
  }
  return { text: cur, added, deleted };
}

function attachPack14Ws(httpServer, { PROJECTS_DIR, safeName, resolveInProject }) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    const urlObj = new URL(req.url, 'http://localhost');
    if (urlObj.pathname !== '/ws/collab') { socket.destroy(); return; }

    const isHost = isLocalhostReq(req);
    let share = null;
    if (!isHost) {
      share = getAuthenticatedShare(req.headers.cookie);
      if (!share) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); socket.destroy(); return; }
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      ws._isHost = isHost;
      ws._share = share;
      ws._ip = String(req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
      ws._guestCookieName = parseCookiesHeader(req.headers.cookie).ls_guest_name || '';
      wss.emit('connection', ws, req);
    });
  });

  function flushPendingRevision(room) {
    if (!room || !room.pendingRev) return;
    clearTimeout(room.revTimer); room.revTimer = null;
    const pr = room.pendingRev; room.pendingRev = null;
    recordRevision(room, pr.author, pr.color, pr.role, pr.added, pr.deleted, 'edit');
  }

  function flushRoomToDisk(room) {
    if (!room || !room.fullPath) return;
    clearTimeout(room.saveTimer); room.saveTimer = null;
    try {
      const { atomicWriteFileSync } = require('./lib/fs-safe');
      atomicWriteFileSync(room.fullPath, room.text, 'utf8');
      room.lastDiskMtime = fs.statSync(room.fullPath).mtimeMs;
    } catch {}
  }

  function scheduleRoomSave(room) {
    clearTimeout(room.saveTimer);
    room.saveTimer = setTimeout(() => flushRoomToDisk(room), 550);
  }

  function broadcastPresence(room) {
    const peers = [...room.clients.values()].map(c => ({
      id: c.id, name: c.name, color: c.color, role: c.role, cursor: c.cursor || null, typing: Boolean(c.typing)
    }));
    const payload = JSON.stringify({ type: 'presence', peers });
    for (const sock of room.clients.keys()) if (sock.readyState === 1) sock.send(payload);
  }

  // Called by server.js / pack4-history whenever a file is saved or restored via REST
  // Prevents stale in-memory collab room text from overwriting newer disk saves on disconnect!
  attachPack14Ws.syncFromDisk = (project, relFile, newText) => {
    const cleanRel = String(relFile || '').replace(/\\/g, '/').replace(/^\/+/, '');
    const key = `${project}::${cleanRel}`;
    const room = collabRooms.get(key);
    if (!room || typeof newText !== 'string') return;
    clearTimeout(room.saveTimer);
    room.saveTimer = null;
    if (room.text === newText) {
      try { room.lastDiskMtime = fs.statSync(room.fullPath).mtimeMs; } catch {}
      return;
    }
    flushPendingRevision(room);
    room.text = newText;
    room.rev++;
    try { room.lastDiskMtime = fs.statSync(room.fullPath).mtimeMs; } catch {}
    const syncPayload = JSON.stringify({ type: 'sync', rev: room.rev, text: room.text });
    for (const sock of room.clients.keys()) if (sock.readyState === 1) sock.send(syncPayload);
  };

  function leaveCurrentRoom(ws) {
    const room = ws._room;
    if (!room) return;
    room.clients.delete(ws);
    if (ws._share) {
      const m = liveClientsByShare.get(ws._share.id);
      if (m) m.delete(ws._clientId);
    }
    ws._room = null;
    if (room.clients.size === 0) {
      flushPendingRevision(room);
      flushRoomToDisk(room);
      collabRooms.delete(room.key);
    } else {
      broadcastPresence(room);
    }
  }

  wss.on('connection', (ws) => {
    ws._clientId = 'c_' + crypto.randomBytes(5).toString('hex');

    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(String(raw)); } catch { return; }

      if (msg.type === 'join') {
        leaveCurrentRoom(ws);
        const project = safeName(msg.project || '');
        const file = String(msg.file || '').replace(/\\/g, '/').replace(/^\/+/, '');
        if (!project || !file) return;

        if (!ws._isHost) {
          if (!ws._share || !ws._share.active || ws._share.project !== project || !isFileAllowedByShare(ws._share, file)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Access denied to this file.' }));
            return;
          }
        }

        const fullPath = resolveInProject(project, file);
        if (!fullPath || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) return;

        const key = `${project}::${file}`;
        let room = collabRooms.get(key);
        const diskMtime = fs.statSync(fullPath).mtimeMs;

        if (!room) {
          const text = fs.readFileSync(fullPath, 'utf8');
          const store = loadCollabStore(project, file);
          room = {
            key, project, file, fullPath, text,
            rev: store.revisions.length ? (store.revisions[store.revisions.length - 1].rev || 1) + 1 : 1,
            lastDiskMtime: diskMtime, saveTimer: null, revTimer: null, pendingRev: null,
            store, clients: new Map()
          };
          if (!store.revisions.length) recordRevision(room, 'Host (Baseline)', '#6366f1', 'host', 0, 0, 'initial');
          collabRooms.set(key, room);
        } else if (diskMtime > (room.lastDiskMtime || 0) + 500 && !room.saveTimer) {
          room.text = fs.readFileSync(fullPath, 'utf8');
          room.rev++;
          room.lastDiskMtime = diskMtime;
        }

        const role = ws._isHost ? 'host' : (ws._share.role || 'viewer');
        const defaultName = ws._isHost ? 'Host (Tablet)' : (ws._guestCookieName || 'Collaborator');
        const name = String(msg.name || defaultName).trim().slice(0, 24) || defaultName;
        const color = PEER_COLORS[room.clients.size % PEER_COLORS.length];

        ws._room = room;
        room.clients.set(ws, { id: ws._clientId, name, color, role, cursor: null, typing: false, ip: ws._ip });

        if (ws._share) {
          if (!liveClientsByShare.has(ws._share.id)) liveClientsByShare.set(ws._share.id, new Map());
          liveClientsByShare.get(ws._share.id).set(ws._clientId, { name, ip: ws._ip, file, lastSeen: Date.now() });
        }

        ws.send(JSON.stringify({
          type: 'init', clientId: ws._clientId, name, color, role,
          rev: room.rev, text: room.text, chat: room.store.chat.slice(-80),
          peers: [...room.clients.values()].map(c => ({ id: c.id, name: c.name, color: c.color, role: c.role, cursor: c.cursor, typing: c.typing }))
        }));
        broadcastPresence(room);
        return;
      }

      const room = ws._room;
      if (!room) return;
      const client = room.clients.get(ws);
      if (!client) return;

      if (msg.type === 'rename' && typeof msg.name === 'string') {
        client.name = msg.name.trim().slice(0, 24) || client.name;
        broadcastPresence(room);
        return;
      }

      if (msg.type === 'cursor') {
        client.cursor = msg.cursor || null;
        client.typing = Boolean(msg.typing);
        const out = JSON.stringify({
          type: 'cursor', clientId: client.id, name: client.name, color: client.color,
          cursor: client.cursor, typing: client.typing
        });
        for (const sock of room.clients.keys()) if (sock !== ws && sock.readyState === 1) sock.send(out);
        return;
      }

      if (msg.type === 'chat' && typeof msg.text === 'string') {
        const cleanTxt = msg.text.trim().slice(0, 600);
        if (!cleanTxt) return;
        const chatItem = {
          id: 'ch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          ts: Date.now(), clientId: client.id, author: client.name, color: client.color,
          role: client.role, text: cleanTxt,
          lineRef: Number.isInteger(msg.lineRef) && msg.lineRef > 0 ? msg.lineRef : null
        };
        room.store.chat.push(chatItem);
        saveCollabStore(room.store);
        const payload = JSON.stringify({ type: 'chat', message: chatItem });
        for (const sock of room.clients.keys()) if (sock.readyState === 1) sock.send(payload);
        return;
      }

      if (msg.type === 'chat-typing') {
        const payload = JSON.stringify({ type: 'chat-typing', clientId: client.id, author: client.name, typing: Boolean(msg.typing) });
        for (const sock of room.clients.keys()) if (sock !== ws && sock.readyState === 1) sock.send(payload);
        return;
      }

      if (msg.type === 'op' || msg.type === 'full') {
        if (client.role === 'viewer') { ws.send(JSON.stringify({ type: 'error', message: 'Read-only Viewer cannot edit.' })); return; }
        if (!ws._isHost && (!ws._share || !ws._share.active || ws._share.role === 'viewer')) {
          ws.send(JSON.stringify({ type: 'revoked', message: 'Edit permission revoked by host.' }));
          return;
        }

        const prevText = room.text;

        if (msg.type === 'full' && typeof msg.text === 'string') {
          flushPendingRevision(room);
          const del = Math.max(0, prevText.length - msg.text.length);
          const add = Math.max(0, msg.text.length - prevText.length);
          room.text = msg.text; room.rev++;
          scheduleRoomSave(room);
          recordRevision(room, client.name, client.color, client.role, add, del, del >= 80 ? 'large-delete' : 'edit');
          const syncPayload = JSON.stringify({ type: 'sync', rev: room.rev, text: room.text, fromId: client.id });
          for (const sock of room.clients.keys()) if (sock !== ws && sock.readyState === 1) sock.send(syncPayload);
          ws.send(JSON.stringify({ type: 'ack', rev: room.rev }));
          return;
        }

        if (!Array.isArray(msg.changes) || !msg.changes.length) return;
        const baseRev = Number(msg.baseRev) || 0;

        try {
          if (room.pendingRev && room.pendingRev.author !== client.name) flushPendingRevision(room);
          const res = applyCmChangesWithStats(room.text, msg.changes);
          room.text = res.text; room.rev++;
          scheduleRoomSave(room);

          if (res.deleted >= 80) {
            if (room.pendingRev) flushPendingRevision(room);
            else recordRevision(room, 'Auto-Safety (Pre-Delete)', '#94a3b8', 'system', 0, 0, 'pre-delete', prevText);
            recordRevision(room, client.name, client.color, client.role, res.added, res.deleted, 'large-delete');
          } else {
            if (!room.pendingRev) {
              room.pendingRev = { author: client.name, color: client.color, role: client.role, added: 0, deleted: 0, startedAt: Date.now() };
            }
            room.pendingRev.added += res.added;
            room.pendingRev.deleted += res.deleted;
            clearTimeout(room.revTimer);
            if (Date.now() - room.pendingRev.startedAt > 18000) flushPendingRevision(room);
            else room.revTimer = setTimeout(() => flushPendingRevision(room), 3500);
          }

          if (baseRev !== room.rev - 1) {
            const syncAll = JSON.stringify({ type: 'sync', rev: room.rev, text: room.text, fromId: client.id });
            for (const sock of room.clients.keys()) if (sock.readyState === 1) sock.send(syncAll);
          } else {
            const opOut = JSON.stringify({
              type: 'op', rev: room.rev, fromId: client.id, name: client.name, color: client.color,
              changes: msg.changes, expectedLen: room.text.length
            });
            for (const sock of room.clients.keys()) if (sock !== ws && sock.readyState === 1) sock.send(opOut);
            ws.send(JSON.stringify({ type: 'ack', rev: room.rev }));
          }
        } catch {
          ws.send(JSON.stringify({ type: 'sync', rev: room.rev, text: room.text }));
        }
        return;
      }

      if (msg.type === 'request-sync') ws.send(JSON.stringify({ type: 'sync', rev: room.rev, text: room.text }));
    });

    ws.on('close', () => leaveCurrentRoom(ws));
    ws.on('error', () => leaveCurrentRoom(ws));
  });

  attachPack14Ws.kickShare = (shareId) => {
    for (const room of collabRooms.values()) {
      for (const sock of [...room.clients.keys()]) {
        if (sock._share && sock._share.id === shareId) {
          try { sock.send(JSON.stringify({ type: 'revoked', message: 'Share link was revoked by host.' })); } catch {}
          try { sock.close(); } catch {}
        }
      }
    }
    liveClientsByShare.delete(shareId);
  };

  attachPack14Ws.updateShareRole = (shareId, newRole) => {
    for (const room of collabRooms.values()) {
      for (const [sock, info] of room.clients.entries()) {
        if (sock._share && sock._share.id === shareId) {
          info.role = newRole;
          try { sock.send(JSON.stringify({ type: 'role-change', role: newRole })); } catch {}
        }
      }
      broadcastPresence(room);
    }
  };

  attachPack14Ws.restoreFileVersion = (project, file, targetRevId, fullPath) => {
    const key = `${project}::${file}`;
    const room = collabRooms.get(key);
    const store = room ? room.store : loadCollabStore(project, file);
    const target = store.revisions.find(r => r.id === targetRevId);
    if (!target) return null;

    const currentText = room ? room.text : (fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '');
    if (room) flushPendingRevision(room);

    const preEntry = {
      id: 'rv_' + Date.now() + '_pre', ts: Date.now(),
      rev: room ? room.rev : store.revisions.length + 1,
      author: 'Owner (Pre-Restore)', color: '#f59e0b', role: 'host',
      added: 0, deleted: 0, reason: 'pre-restore', text: currentText
    };
    if (currentText !== target.text) store.revisions.push(preEntry);

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, target.text, 'utf8');

    const restEntry = {
      id: 'rv_' + (Date.now() + 1) + '_rst', ts: Date.now() + 1,
      rev: (room ? room.rev : store.revisions.length) + 1,
      author: 'Host (Restored)', color: '#10b981', role: 'host',
      added: 0, deleted: 0, reason: 'restore', restoredFrom: target.author, text: target.text
    };
    store.revisions.push(restEntry);
    saveCollabStore(store);

    if (room) {
      room.text = target.text;
      room.rev = restEntry.rev;
      room.lastDiskMtime = fs.statSync(fullPath).mtimeMs;
      const payload = JSON.stringify({ type: 'sync', rev: room.rev, text: room.text, notice: `Host restored version from ${target.author}` });
      for (const sock of room.clients.keys()) if (sock.readyState === 1) sock.send(payload);
    }
    return { ok: true, text: target.text, restoredAuthor: target.author };
  };
}

// =========================================================================
// PART 4: EXPRESS ROUTES (WORD EXPORT + SCOPED SHARES + COLLAB HISTORY)
// =========================================================================
function registerPack14Routes(app, { PROJECTS_DIR, safeName, resolveInProject, listFilesRecursive, PORT }) {
  app.get('/api/docx/status', async (req, res) => {
    const pandoc = await checkPandocInstalled();
    res.json({ pandoc: Boolean(pandoc), pandocVersion: pandoc || null, nativeOmml: typeof docxLib.Math === 'function' });
  });

  app.post('/api/projects/:project/export-docx-pages', express.json({ limit: '150mb' }), async (req, res) => {
    const pages = Array.isArray(req.body.pages) ? req.body.pages : [];
    if (!pages.length) return res.status(400).json({ error: 'No rendered PDF pages provided.' });
    try {
      const baseName = safeName(String(req.body.filename || req.params.project || 'document').replace(/\.docx$/i, ''));
      const buf = await buildVisualMatchDocx(pages);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}_visual.docx"`);
      res.setHeader('X-Docx-Engine', 'visual-pdf-exact');
      res.send(buf);
    } catch (err) {
      res.status(500).json({ error: 'Visual Word export failed: ' + err.message });
    }
  });

  app.post('/api/projects/:project/export-docx', async (req, res) => {
    const project = safeName(req.params.project);
    const projDir = path.join(PROJECTS_DIR, project);
    if (!fs.existsSync(projDir)) return res.status(404).json({ error: 'Project not found.' });

    let mainFile = String(req.body.mainFile || 'main.tex').replace(/\\/g, '/').replace(/^\/+/, '');
    if (resolveCompileTarget) {
      try {
        const r = resolveCompileTarget(projDir, mainFile, listFilesRecursive);
        if (r && r.targetFile) mainFile = r.targetFile;
      } catch {}
    }

    const fullMain = resolveInProject(project, mainFile);
    if (!fullMain || !fs.existsSync(fullMain)) {
      return res.status(400).json({ error: `Main file not found: ${mainFile}` });
    }

    const outBase = path.basename(mainFile, path.extname(mainFile)) || project;
    const flattened = flattenTexProject(projDir, mainFile, listFilesRecursive);
    const usePandoc = req.body.engine === 'pandoc';
    const pandocVersion = await checkPandocInstalled();

    if (pandocVersion && usePandoc) {
      const tmpIn = path.join(os.tmpdir(), `ls_docx_${Date.now()}.tex`);
      const tmpOut = path.join(os.tmpdir(), `ls_docx_${Date.now()}.docx`);
      try {
        const cleanAll = stripTexComments(flattened);
        const bd = cleanAll.indexOf('\\begin{document}');
        const pre = bd !== -1 ? cleanAll.slice(0, bd) : '';
        const preM = extractAndStripMacros(pre, false);
        const bodyPart = bd !== -1 ? cleanAll.slice(bd) : cleanAll;
        const bodyM = extractAndStripMacros(bodyPart, true);
        const expanded = expandMacros(bodyM.cleaned, { zeroArg: new Map([...preM.zeroArg, ...bodyM.zeroArg]), oneArg: new Map([...preM.oneArg, ...bodyM.oneArg]) });
        fs.writeFileSync(tmpIn, (bd !== -1 ? pre : '') + expanded, 'utf8');

        const bibFiles = listFilesRecursive(projDir).filter(f => f.toLowerCase().endsWith('.bib'));
        const args = [tmpIn, '-f', 'latex', '-t', 'docx', '-o', tmpOut, '--resource-path', projDir];
        for (const b of bibFiles) args.push('--bibliography', path.join(projDir, b));
        if (bibFiles.length) args.push('--citeproc');

        await new Promise((resolve, reject) => {
          execFile('pandoc', args, { cwd: projDir, timeout: 90000 }, (err) => err ? reject(err) : resolve());
        });

        if (fs.existsSync(tmpOut)) {
          const buf = fs.readFileSync(tmpOut);
          res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          res.setHeader('Content-Disposition', `attachment; filename="${outBase}_editable.docx"`);
          res.setHeader('X-Docx-Engine', 'pandoc');
          return res.send(buf);
        }
      } catch {} finally {
        fs.unlink(tmpIn, () => {});
        fs.unlink(tmpOut, () => {});
      }
    }

    try {
      const buf = await buildHighFidelityEditableDocx(flattened, outBase, projDir, listFilesRecursive, { fontFamily: req.body.fontFamily, pageNumPos: req.body.pageNumPos, tocPageHints: req.body.tocPageHints });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${outBase}_editable.docx"`);
      res.setHeader('X-Docx-Engine', 'native-omml-bw');
      res.send(buf);
    } catch (err) {
      res.status(500).json({ error: 'Editable Word export failed: ' + err.message });
    }
  });

  app.get('/api/projects/:project/collab-history', (req, res) => {
    const project = safeName(req.params.project);
    const file = String(req.query.file || req.query.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!file) return res.status(400).json({ error: 'File name required.' });

    const key = `${project}::${file}`;
    const room = collabRooms.get(key);
    const store = room ? room.store : loadCollabStore(project, file);
    const fullPath = resolveInProject(project, file);
    const currentText = room ? room.text : (fullPath && fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '');

    const contribMap = new Map();
    for (const r of store.revisions) {
      if (r.reason === 'initial' || r.reason === 'pre-delete' || r.reason === 'pre-restore') continue;
      const prev = contribMap.get(r.author) || { author: r.author, color: r.color, role: r.role, edits: 0, added: 0, deleted: 0 };
      prev.edits++; prev.added += r.added || 0; prev.deleted += r.deleted || 0;
      contribMap.set(r.author, prev);
    }

    res.json({
      project, file, isHost: isLocalhostReq(req), currentText,
      contributors: [...contribMap.values()],
      revisions: [...store.revisions].reverse()
    });
  });

  app.post('/api/projects/:project/collab-history/restore', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Only the host owner can restore versions.' });
    const project = safeName(req.params.project);
    const file = String(req.body.file || '').replace(/\\/g, '/').replace(/^\/+/, '');
    const revId = String(req.body.revId || '');
    const fullPath = resolveInProject(project, file);
    if (!fullPath) return res.status(400).json({ error: 'Invalid file.' });

    const out = attachPack14Ws.restoreFileVersion ? attachPack14Ws.restoreFileVersion(project, file, revId, fullPath) : null;
    if (!out) return res.status(404).json({ error: 'Revision not found.' });
    res.json(out);
  });

  app.get('/api/share/me', (req, res) => {
    if (isLocalhostReq(req)) return res.json({ isHost: true, role: 'host' });
    const share = req.activeShare || getAuthenticatedShare(req.headers.cookie);
    if (!share) return res.status(401).json({ error: 'Not authenticated' });
    const guestName = parseCookiesHeader(req.headers.cookie).ls_guest_name || 'Collaborator';
    res.json({
      isHost: false, shareId: share.id, project: share.project,
      scope: share.scope, files: share.files, role: share.role,
      allowPdf: Boolean(share.allowPdf), guestName
    });
  });

  async function serializeShare(share, port) {
    const addrs = getLanAddresses();
    const ip = addrs[0] ? addrs[0].address : null;
    const baseUrl = ip ? `http://${ip}:${port}` : null;
    const shareUrl = baseUrl ? `${baseUrl}/share/${encodeURIComponent(share.id)}` : null;
    const qrUrl = shareUrl ? `${shareUrl}?pin=${share.pin}` : null;
    const qrSvg = qrUrl
      ? await QRCode.toString(qrUrl, { type: 'svg', margin: 2, width: 190, color: { dark: '#0f172a', light: '#ffffff' } })
      : '';
    const liveMap = liveClientsByShare.get(share.id);
    const liveClients = liveMap ? [...liveMap.values()] : [];
    return { ...share, token: undefined, shareUrl, qrUrl, qrSvg, liveClients };
  }

  app.get('/api/shares', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const port = PORT || req.socket?.localPort || 3000;
    const addrs = getLanAddresses();
    const list = [];
    for (const s of shares.values()) if (s.active) list.push(await serializeShare(s, port));
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    res.json({ lanIp: addrs[0] ? addrs[0].address : null, port, shares: list });
  });

  app.post('/api/shares', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const project = safeName(req.body.project || '');
    const projDir = path.join(PROJECTS_DIR, project);
    if (!project || !fs.existsSync(projDir)) return res.status(400).json({ error: 'Project not found.' });

    const scope = ['file', 'files', 'project'].includes(req.body.scope) ? req.body.scope : 'file';
    const role = req.body.role === 'viewer' ? 'viewer' : 'editor';
    const allowPdf = req.body.allowPdf !== false;
    const files = scope === 'project'
      ? []
      : (Array.isArray(req.body.files) ? req.body.files : []).map(f => String(f).replace(/\\/g, '/').replace(/^\/+/, '')).filter(Boolean);
    if (scope !== 'project' && !files.length) return res.status(400).json({ error: 'Select at least one file to share.' });

    const id = 'shr_' + crypto.randomBytes(4).toString('hex');
    const rec = { id, project, scope, files, role, allowPdf, pin: generatePin(), token: crypto.randomBytes(18).toString('hex'), active: true, createdAt: Date.now() };
    shares.set(id, rec);
    saveSharesToDisk();
    res.json(await serializeShare(rec, PORT || req.socket?.localPort || 3000));
  });

  app.patch('/api/shares/:id', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const s = shares.get(req.params.id);
    if (!s) return res.status(404).json({ error: 'Share not found.' });
    if (req.body.role === 'editor' || req.body.role === 'viewer') {
      s.role = req.body.role;
      if (attachPack14Ws.updateShareRole) attachPack14Ws.updateShareRole(s.id, s.role);
    }
    if (typeof req.body.allowPdf === 'boolean') s.allowPdf = req.body.allowPdf;
    if (req.body.rotatePin) {
      s.pin = generatePin();
      s.token = crypto.randomBytes(18).toString('hex');
      if (attachPack14Ws.kickShare) attachPack14Ws.kickShare(s.id);
    }
    saveSharesToDisk();
    res.json(await serializeShare(s, PORT || req.socket?.localPort || 3000));
  });

  app.delete('/api/shares/:id', (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    const s = shares.get(req.params.id);
    if (s) {
      s.active = false;
      shares.delete(req.params.id);
      saveSharesToDisk();
      if (attachPack14Ws.kickShare) attachPack14Ws.kickShare(req.params.id);
    }
    res.json({ ok: true });
  });
}

module.exports = { createLanMiddleware, registerPack14Routes, attachPack14Ws };
