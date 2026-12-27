(() => {
  const C = (label, insert, hint) => ({ label, insert, hint });
  const SIMPLE = (hint, list) =>
    list.split(' ').map(w => C('\\' + w, '\\' + w + '$0', hint));
  const ARG1 = (hint, list) =>
    list.split(' ').map(w => C('\\' + w + '{}', '\\' + w + '{$0}', hint));

  const CMDS = [
    C('\\begin{...}', '\\begin{$0}', 'Env'),
    C('\\frac{}{}', '\\frac{$0}{}', 'Math'),
    C('\\dfrac{}{}', '\\dfrac{$0}{}', 'Math'),
    C('\\binom{}{}', '\\binom{$0}{}', 'Math'),
    C('\\sqrt{}', '\\sqrt{$0}', 'Math'),
    C('\\sum_{}^{}', '\\sum_{$0}^{}', 'Math'),
    C('\\prod_{}^{}', '\\prod_{$0}^{}', 'Math'),
    C('\\int_{}^{}', '\\int_{$0}^{} \\,dx', 'Math'),
    C('\\lim_{}', '\\lim_{$0}', 'Math'),
    C('\\bigoplus_{}', '\\bigoplus_{$0}', 'Math'),
    C('\\bigcup_{}', '\\bigcup_{$0}', 'Math'),
    C('\\bigcap_{}', '\\bigcap_{$0}', 'Math'),
    C('\\left( \\right)', '\\left( $0 \\right)', 'Delim'),
    C('\\left[ \\right]', '\\left[ $0 \\right]', 'Delim'),
    C('\\left\\{ \\right\\}', '\\left\\{ $0 \\right\\}', 'Delim'),
    C('\\xrightarrow{}', '\\xrightarrow{$0}', 'Arrow'),
    C('\\overset{}{}', '\\overset{$0}{}', 'Math'),
    C('\\underset{}{}', '\\underset{$0}{}', 'Math'),
    C('\\includegraphics', '\\includegraphics[width=0.7\\textwidth]{$0}', 'Img'),
    C('\\newcommand', '\\newcommand{\\$0}{}', 'Macro'),
    C('\\newtheorem', '\\newtheorem{$0}{}', 'Thm'),
    C('\\textcolor{}{}', '\\textcolor{$0}{}', 'Color'),
    C('\\node', '\\node[draw, circle] ($0) at (0,0) {};', 'TikZ'),
    C('\\draw', '\\draw[->, >=Stealth] ($0) -- ();', 'TikZ'),
    C('\\arrow', '\\arrow[r, "$0"]', 'tikz-cd'),
    ...ARG1('Font', 'mathbb mathcal mathfrak mathrm mathbf text textbf emph texttt underline operatorname'),
    ...ARG1('Accent', 'overline hat widehat tilde widetilde vec dot bar'),
    ...ARG1('Doc', 'section subsection subsubsection frametitle title author date usepackage usetheme usetikzlibrary label ref eqref cite caption footnote hspace vspace'),
    ...SIMPLE('Doc', 'item pause maketitle titlepage tableofcontents centering hline qed'),
    ...SIMPLE('Logic', 'forall exists nexists neg land lor implies iff'),
    ...SIMPLE('Set', 'in notin subset subseteq supset supseteq cup cap setminus emptyset varnothing'),
    ...SIMPLE('Arrow', 'to mapsto hookrightarrow twoheadrightarrow leftarrow leftrightarrow Rightarrow Leftrightarrow'),
    ...SIMPLE('Rel', 'leq geq neq approx equiv cong simeq sim propto perp parallel mid'),
    ...SIMPLE('Op', 'cdot cdots ldots vdots ddots times otimes oplus circ bullet pm mp infty partial nabla'),
    ...SIMPLE('Greek', 'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega')
  ];

  const ENVS = [
    'frame', 'block', 'alertblock', 'exampleblock', 'columns', 'column',
    'theorem', 'lemma', 'proposition', 'corollary', 'definition', 'proof',
    'remark', 'example', 'align*', 'align', 'equation', 'equation*',
    'gather*', 'cases', 'pmatrix', 'bmatrix', 'itemize', 'enumerate',
    'center', 'figure', 'table', 'tabular', 'tikzpicture', 'tikzcd',
    'abstract', 'document'
  ];
  const style = document.createElement('style');
  style.textContent = `
    .ac-popup {
      position: fixed; z-index: 999; width: 290px; max-height: 230px;
      overflow-y: auto; background: #161b26; border: 1px solid #334155;
      border-radius: 8px; box-shadow: 0 10px 28px rgba(0,0,0,0.55);
      display: none; padding: 4px; font-family: monospace; font-size: 13px;
    }
    .ac-popup.open { display: block; }
    .ac-item {
      display: flex; align-items: center; justify-content: space-between;
      gap: 8px; padding: 6px 9px; border-radius: 5px; cursor: pointer;
      color: #e2e8f0;
    }
    .ac-item.active, .ac-item:hover { background: #2563eb; color: #fff; }
    .ac-hint { font-size: 11px; color: #94a3b8; font-family: sans-serif; }
    .ac-item.active .ac-hint, .ac-item:hover .ac-hint { color: #dbeafe; }
  `;
  document.head.appendChild(style);

  const popup = document.createElement('div');
  popup.className = 'ac-popup';
  document.body.appendChild(popup);

  let items = [];
  let selected = 0;
  let range = null;

  function envTemplate(name) {
    if (['frame', 'block', 'alertblock', 'exampleblock'].includes(name)) {
      return '\\begin{' + name + '}{$0}\n  \n\\end{' + name + '}';
    }
    if (name === 'column') {
      return '\\begin{column}{0.48\\textwidth}\n  $0\n\\end{column}';
    }
    if (name === 'itemize' || name === 'enumerate') {
      return '\\begin{' + name + '}\n  \\item $0\n\\end{' + name + '}';
    }
    return '\\begin{' + name + '}\n  $0\n\\end{' + name + '}';
  }

  let docScanCache = { doc: null, gen: null, data: null };
  function scanDoc() {
    const curDoc = cm.getDoc();
    const gen = curDoc ? curDoc.changeGeneration() : null;
    if (docScanCache.doc === curDoc && docScanCache.gen === gen && docScanCache.data) {
      return docScanCache.data;
    }
    const text = cm.getValue();
    const labels = new Set(), customEnvs = new Set(), customCmds = new Set();
    let m;
    const rLab = /\\label\{([^}]+)\}/g;
    while ((m = rLab.exec(text))) labels.add(m[1]);
    const rEnv = /\\newtheorem\*?\{([^}]+)\}/g;
    while ((m = rEnv.exec(text))) customEnvs.add(m[1]);
    const rCmd = /\\(?:newcommand|DeclareMathOperator)\*?\{\\([a-zA-Z]+)\}/g;
    while ((m = rCmd.exec(text))) customCmds.add(m[1]);
    const data = {
      labels: [...labels],
      customEnvs: [...customEnvs],
      customCmds: [...customCmds]
    };
    docScanCache = { doc: curDoc, gen, data };
    return data;
  }
  function getMatches(force) {
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    const before = line.slice(0, cur.ch);

    // Fast exit before scanning the full document on normal prose typing
    let m = before.match(/\\begin\{([a-zA-Z0-9*]*)$/);
    if (m) {
      const doc = scanDoc();
      const q = m[1].toLowerCase();
      const all = [...new Set([...doc.customEnvs, ...ENVS])];
      const list = all.filter(e => e.toLowerCase().includes(q))
        .sort((a, b) =>
          (b.toLowerCase().startsWith(q) ? 1 : 0) -
          (a.toLowerCase().startsWith(q) ? 1 : 0))
        .slice(0, 14)
        .map(e => C(e, envTemplate(e), 'Env'));
      return { list, from: cur.ch - m[0].length, consumeCloseBrace: true };
    }

    m = before.match(/\\(?:eq|page|auto|c|C)?ref\{([^}]*)$/);
    if (m) {
      const doc = scanDoc();
      const q = m[1].toLowerCase();
      const list = doc.labels.filter(l => l.toLowerCase().includes(q))
        .slice(0, 14)
        .map(l => C(l, l + '}$0', 'Label'));
      return { list, from: cur.ch - m[1].length, consumeCloseBrace: true };
    }

    m = before.match(/\\([a-zA-Z*]*)$/);
    if (m && (m[1].length >= 1 || force)) {
      const doc = scanDoc();
      const q = m[1].toLowerCase();
      const extras = doc.customCmds.map(w => C('\\' + w, '\\' + w + '$0', 'Custom'));
      const all = [...extras, ...CMDS];
      const seen = new Set();
      const list = all.filter(it => {
        const name = it.label.slice(1).toLowerCase();
        if (!name.includes(q) || seen.has(it.label)) return false;
        seen.add(it.label);
        return true;
      }).sort((a, b) => {
        const sa = a.label.slice(1).toLowerCase().startsWith(q) ? 0 : 1;
        const sb = b.label.slice(1).toLowerCase().startsWith(q) ? 0 : 1;
        return sa - sb || a.label.length - b.label.length;
      }).slice(0, 14);
      return { list, from: cur.ch - m[0].length, consumeCloseBrace: false };
    }
    return null;
  }

  function hide() {
    popup.classList.remove('open');
    items = [];
    range = null;
  }
  function apply(idx) {
    if (cm.isReadOnly?.()) return hide();
    const item = items[idx];
    if (!item || !range) return;
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || '';
    let endCh = cur.ch;
    if (range.consumeCloseBrace && line[endCh] === '}') endCh++;
    const indent = (line.match(/^\s*/) || [''])[0];
    const text = item.insert.replace(/\n/g, '\n' + indent);
    const pos = text.indexOf('$0');
    const clean = pos === -1 ? text : text.slice(0, pos) + text.slice(pos + 2);
    const fromPos = { line: cur.line, ch: range.from };
    cm.operation(() => {
      cm.replaceRange(clean, fromPos, { line: cur.line, ch: endCh }, '+autocomplete');
      if (pos !== -1) {
        const before = text.slice(0, pos).split('\n');
        const ch = before.length === 1
          ? fromPos.ch + before[0].length
          : before[before.length - 1].length;
        cm.setCursor({ line: fromPos.line + before.length - 1, ch });
      }
    });
    const chainEnv = item.insert === '\\begin{$0}';
    hide();
    cm.focus();
    if (chainEnv) setTimeout(() => update(true), 0);
  }

  function render() {
    popup.innerHTML = '';
    items.forEach((it, i) => {
      const el = document.createElement('div');
      el.className = 'ac-item' + (i === selected ? ' active' : '');
      const s1 = document.createElement('span'); s1.textContent = it.label;
      const s2 = document.createElement('span'); s2.className = 'ac-hint'; s2.textContent = it.hint;
      el.append(s1, s2);
      el.onmousedown = (e) => e.preventDefault();
      el.onclick = () => apply(i);
      popup.appendChild(el);
    });
    const act = popup.children[selected];
    if (act) act.scrollIntoView({ block: 'nearest' });
  }

  function update(force) {
    if (!currentFile || isBinary(currentFile) || cm.isReadOnly?.()) return hide();
    const res = getMatches(force);
    if (!res || !res.list.length) return hide();
    items = res.list;
    selected = 0;
    range = res;
    render();
    const c = cm.cursorCoords(true, 'window');
    popup.classList.add('open');
    const pw = popup.offsetWidth || 290;
    const ph = popup.offsetHeight || 200;
    const left = Math.max(8, Math.min(c.left, window.innerWidth - pw - 8));
    const top = (c.bottom + ph + 10 > window.innerHeight)
      ? Math.max(8, c.top - ph - 4) : c.bottom + 4;
    popup.style.left = left + 'px';
    popup.style.top = top + 'px';
  }

  cm.on('change', (_, chg) => {
    if (chg.origin === '+input' || chg.origin === '+delete') update(false);
    else hide();
  });

  cm.on('keydown', (_, e) => {
    if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); return update(true); }
    if (!popup.classList.contains('open')) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); selected = (selected + 1) % items.length; render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selected = (selected - 1 + items.length) % items.length; render(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); apply(selected); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });

  cm.on('swapDoc', () => { docScanCache = { doc: null, gen: null, data: null }; hide(); });
  cm.on('blur', () => setTimeout(hide, 150));
  cm.on('scroll', hide);
})();
