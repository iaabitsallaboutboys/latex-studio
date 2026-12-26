'use strict';

function splitLineComment(line) {
  const s = String(line || '');
  let esc = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') { esc = !esc; continue; }
    if (s[i] === '%' && !esc) return [s.slice(0, i), s.slice(i)];
    esc = false;
  }
  return [s, ''];
}

function stripLineComment(line) {
  return splitLineComment(line)[0];
}

function stripComments(src) {
  return String(src || '')
    .split(/\r?\n/)
    .map(stripLineComment)
    .join('\n');
}

function stripTexComments(src, opts = {}) {
  const cleaned = stripComments(src);
  if (opts && opts.stripCommentEnv) {
    return cleaned
      .replace(/\\begin\{comment\}[\s\S]*?\\end\{comment\}/g, '')
      .replace(/\\iffalse\b[\s\S]*?\\fi\b/g, '');
  }
  return cleaned;
}

function readBalanced(str, startIdx, openCh = '{', closeCh = '}') {
  if (!str || str[startIdx] !== openCh) return null;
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

module.exports = {
  splitLineComment,
  stripLineComment,
  stripComments,
  stripTexComments,
  readBalanced
};
