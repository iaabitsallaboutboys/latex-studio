(() => {
  const PAIRS = { '{': '}', '[': ']', '(': ')', '$': '$' };
  const CLOSERS = { '}': 1, ']': 1, ')': 1 };

  function isEscaped(line, idx) {
    let n = 0;
    for (let i = idx - 1; i >= 0 && line[i] === '\\'; i--) n++;
    return n % 2 === 1;
  }

  let imeComposing = false;
  const inputField = typeof cm.getInputField === 'function' ? cm.getInputField() : null;
  if (inputField) {
    inputField.addEventListener('compositionstart', () => { imeComposing = true; });
    inputField.addEventListener('compositionend', () => { imeComposing = false; });
  }

  function active() {
    return window.__latexAutoPairs !== false &&
      !imeComposing &&
      !cm.isReadOnly?.() &&
      currentFile &&
      !isBinary(currentFile);
  }

  cm.on('keydown', (_, e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.keyCode === 229) return;
    const key = e.key;

    if (PAIRS[key] && cm.somethingSelected()) {
      e.preventDefault();
      const sel = cm.getSelection();
      const from = cm.getCursor('from');
      const to = cm.getCursor('to');
      cm.operation(() => {
        cm.replaceSelection(key + sel + PAIRS[key], null, '+autopair');
        cm.setSelection(
          { line: from.line, ch: from.ch + 1 },
          { line: to.line, ch: to.line === from.line ? to.ch + 1 : to.ch }
        );
      });
      return;
    }

    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const next = line[cur.ch] || '';

    if (key === 'Backspace' && !cm.somethingSelected() && cur.ch > 0) {
      const prev = line[cur.ch - 1];
      if (cur.ch >= 2 && isEscaped(line, cur.ch - 1) &&
          PAIRS[prev] && prev !== '$' &&
          line.slice(cur.ch, cur.ch + 2) === '\\' + PAIRS[prev]) {
        e.preventDefault();
        cm.replaceRange('',
          { line: cur.line, ch: cur.ch - 2 },
          { line: cur.line, ch: cur.ch + 2 }, '+delete');
        return;
      }
      if (PAIRS[prev] && next === PAIRS[prev] && !isEscaped(line, cur.ch - 1)) {
        e.preventDefault();
        cm.replaceRange('',
          { line: cur.line, ch: cur.ch - 1 },
          { line: cur.line, ch: cur.ch + 1 }, '+delete');
        return;
      }
    }
    if (CLOSERS[key] && !cm.somethingSelected() &&
        next === key && !isEscaped(line, cur.ch)) {
      e.preventDefault();
      cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
      return;
    }

    if (PAIRS[key] && !cm.somethingSelected()) {
      const esc = isEscaped(line, cur.ch);
      if (key === '$') {
        if (esc) return;
        if (next === '$') {
          e.preventDefault();
          cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
          return;
        }
        if (/[a-zA-Z0-9]/.test(next)) return;
        e.preventDefault();
        cm.operation(() => {
          cm.replaceRange('$$', cur, cur, '+input');
          cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
        });
        return;
      }
      if (/[a-zA-Z0-9]/.test(next)) return;
      e.preventDefault();
      const close = esc ? '\\' + PAIRS[key] : PAIRS[key];
      cm.operation(() => {
        cm.replaceRange(key + close, cur, cur, '+input');
        cm.setCursor({ line: cur.line, ch: cur.ch + 1 });
      });
    }
  });

  cm.on('inputRead', (_, chg) => {
    if (!active() || chg.origin !== '+input') return;
    if (chg.text.length !== 1 || chg.text[0].length !== 1) return;
    const ch = chg.text[0];
    if (!PAIRS[ch]) return;
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const next = line[cur.ch] || '';
    const esc = isEscaped(line, cur.ch - 1);
    if (ch === '$' && (esc || /[a-zA-Z0-9$]/.test(next))) return;
    if (ch !== '$' && /[a-zA-Z0-9]/.test(next)) return;
    const close = (esc && ch !== '$') ? '\\' + PAIRS[ch] : PAIRS[ch];
    cm.operation(() => {
      cm.replaceRange(close, cur, cur, '+autopair');
      cm.setCursor(cur);
    });
  });
})();
