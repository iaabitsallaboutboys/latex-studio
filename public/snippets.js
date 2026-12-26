(() => {
  const S = (label, lines) => ({
    label,
    code: Array.isArray(lines) ? lines.join('\n') : lines
  });
  const SNIPPETS = {
    Math: [
      S('$ ... $', '$$0$'),
      S('\\[ ... \\]', ['\\[', '  $0', '\\]']),
      S('align*', ['\\begin{align*}', '  $0 &= \\\\', '  &= ', '\\end{align*}']),
      S('Frac', '\\frac{$0}{}'),
      S('Sum', '\\sum_{$0}^{}'),
      S('Integral', '\\int_{$0}^{} \\,dx'),
      S('Cases', [
        '\\begin{cases}',
        '  $0 & \\text{if } \\\\',
        '  & \\text{otherwise}',
        '\\end{cases}'
      ]),
      S('Matrix', ['\\begin{pmatrix}', '  $0 & \\\\', '  & ', '\\end{pmatrix}']),
      S('mathbb', '\\mathbb{$0}'),
      S('mathcal', '\\mathcal{$0}'),
      S('xrightarrow', '\\xrightarrow{$0}'),
      S('cong', '\\cong $0'),
      S('bigoplus', '\\bigoplus_{$0}'),
      S('Set', '\\left\\{ $0 \\mid \\right\\}'),
      S('( )', '\\left( $0 \\right)')
    ],
    Theorems: [
      S('Theorem', ['\\begin{theorem}[$0]', '  ', '\\end{theorem}']),
      S('Lemma', ['\\begin{lemma}', '  $0', '\\end{lemma}']),
      S('Proposition', ['\\begin{proposition}', '  $0', '\\end{proposition}']),
      S('Corollary', ['\\begin{corollary}', '  $0', '\\end{corollary}']),
      S('Definition', ['\\begin{definition}[$0]', '  ', '\\end{definition}']),
      S('Proof', ['\\begin{proof}', '  $0', '\\end{proof}']),
      S('Remark', ['\\begin{remark}', '  $0', '\\end{remark}']),
      S('Example', ['\\begin{example}', '  $0', '\\end{example}']),
      S('+ amsthm', [
        '\\usepackage{amsthm}',
        '\\newtheorem{theorem}{Theorem}[section]',
        '\\newtheorem{lemma}[theorem]{Lemma}',
        '\\newtheorem{proposition}[theorem]{Proposition}',
        '\\newtheorem{corollary}[theorem]{Corollary}',
        '\\theoremstyle{definition}',
        '\\newtheorem{definition}[theorem]{Definition}',
        '\\newtheorem{example}[theorem]{Example}',
        '\\theoremstyle{remark}',
        '\\newtheorem{remark}[theorem]{Remark}',
        '$0'
      ])
    ],
    Beamer: [
      S('Frame', ['\\begin{frame}{$0}', '  ', '\\end{frame}']),
      S('Block', ['\\begin{block}{$0}', '  ', '\\end{block}']),
      S('Alert', ['\\begin{alertblock}{$0}', '  ', '\\end{alertblock}']),
      S('Example', ['\\begin{exampleblock}{$0}', '  ', '\\end{exampleblock}']),
      S('2 Cols', [
        '\\begin{columns}[T]',
        '  \\begin{column}{0.48\\textwidth}',
        '    $0',
        '  \\end{column}',
        '  \\begin{column}{0.48\\textwidth}',
        '    ',
        '  \\end{column}',
        '\\end{columns}'
      ]),
      S('Step List', [
        '\\begin{itemize}[<+->]',
        '  \\item $0',
        '  \\item ',
        '\\end{itemize}'
      ]),
      S('\\pause', '\\pause\n$0')
    ],
    TikZ: [
      S('+ TikZ Pkg', [
        '\\usepackage{tikz}',
        '\\usetikzlibrary{arrows.meta,positioning,calc,cd}',
        '$0'
      ]),
      S('tikzpicture', [
        '\\begin{center}',
        '\\begin{tikzpicture}[>=Stealth, thick]',
        '  $0',
        '\\end{tikzpicture}',
        '\\end{center}'
      ]),
      S('tikz-cd', [
        '\\begin{center}',
        '\\begin{tikzcd}',
        '  A \\arrow[r, "$0"] \\arrow[d, "g", swap] & B \\arrow[d, "h"] \\\\',
        '  C \\arrow[r, "k", swap] & D',
        '\\end{tikzcd}',
        '\\end{center}'
      ]),
      S('Digraph', [
        '\\begin{center}',
        '\\begin{tikzpicture}[>=Stealth, thick,',
        '  v/.style={circle, draw, minimum size=7mm}]',
        '  \\node[v] (v1) at (0,0) {$v_1$};',
        '  \\node[v] (v2) at (2.4,0) {$v_2$};',
        '  \\node[v] (v3) at (1.2,1.8) {$v_3$};',
        '  \\draw[->] (v1) edge[loop left] node {$0} (v1);',
        '  \\draw[->] (v1) -- node[below] {$e_1$} (v2);',
        '  \\draw[->] (v2) edge[bend right=20] node[right] {$e_2$} (v3);',
        '  \\draw[->] (v3) edge[bend right=20] node[left] {$e_3$} (v1);',
        '\\end{tikzpicture}',
        '\\end{center}'
      ]),
      S('Node', '\\node[draw, circle] ($0) at (0,0) {};'),
      S('Arrow', '\\draw[->, >=Stealth] ($0) -- node[above] {} ();')
    ],
    Structure: [
      S('Section', '\\section{$0}'),
      S('Subsec', '\\subsection{$0}'),
      S('Bold', '\\textbf{$0}'),
      S('Italic', '\\emph{$0}'),
      S('Figure', [
        '\\begin{figure}[htbp]',
        '  \\centering',
        '  \\includegraphics[width=0.7\\textwidth]{$0}',
        '  \\caption{}',
        '  \\label{fig:}',
        '\\end{figure}'
      ]),
      S('Table', [
        '\\begin{table}[htbp]',
        '  \\centering',
        '  \\begin{tabular}{lcc}',
        '    \\hline',
        '    $0 & Col 2 & Col 3 \\\\',
        '    \\hline',
        '    Row 1 & 1 & 2 \\\\',
        '    \\hline',
        '  \\end{tabular}',
        '  \\caption{}',
        '\\end{table}'
      ]),
      S('Label', '\\label{$0}'),
      S('Cite', '\\cite{$0}')
    ]
  };

  const style = document.createElement('style');
  style.textContent = `
    #editorPane .CodeMirror {
      flex: 1 1 0% !important; min-height: 0 !important; height: 0 !important;
    }
    .snippet-bar {
      background: var(--panel); border-bottom: 1px solid var(--border);
      display: flex; flex-direction: column; flex-shrink: 0; user-select: none;
    }
    .snippet-bar.collapsed { display: none; }
    .snippet-tabs {
      display: flex; align-items: center; gap: 4px;
      padding: 5px 8px 4px; border-bottom: 1px solid #222736; overflow-x: auto;
    }
    .snippet-tab {
      background: transparent; border: 1px solid transparent;
      color: var(--muted); font-size: 11.5px; padding: 3px 9px;
      border-radius: 5px; cursor: pointer;
    }
    .snippet-tab:hover { color: var(--text); background: var(--panel-2); }
    .snippet-tab.active { background: #23304c; color: #fff; border-color: #364b78; }
    .snippet-items {
      display: flex; align-items: center; gap: 6px; padding: 6px 8px;
      overflow-x: auto; -webkit-overflow-scrolling: touch;
    }
    .snippet-chip {
      background: var(--panel-2); border: 1px solid var(--border);
      color: var(--text); font-size: 12px; padding: 5px 9px; border-radius: 6px;
      cursor: pointer; white-space: nowrap; font-family: monospace;
    }
    .snippet-chip:hover { border-color: var(--accent); background: #242b3d; }
    button.snip-active { border-color: var(--accent); color: #93c5fd; }
  `;
  document.head.appendChild(style);
  const logsBtn = document.getElementById('logsBtn');
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'toggleSnippetsBtn';
  toggleBtn.title = 'Toggle snippet toolbar';
  toggleBtn.textContent = '\u2211 Snippets';
  logsBtn.parentNode.insertBefore(toggleBtn, logsBtn);

  const editorPane = document.getElementById('editorPane');
  const bar = document.createElement('div');
  bar.id = 'snippetBar';
  bar.className = 'snippet-bar';
  bar.innerHTML =
    '<div class="snippet-tabs" id="snippetTabs"></div>' +
    '<div class="snippet-items" id="snippetItems"></div>';
  editorPane.insertBefore(bar, editorPane.firstChild);

  const tabsEl = document.getElementById('snippetTabs');
  const itemsEl = document.getElementById('snippetItems');
  const categories = Object.keys(SNIPPETS);
  let activeCat = localStorage.getItem('latex_snip_cat') || categories[0];
  if (!SNIPPETS[activeCat]) activeCat = categories[0];

  async function insertSnippet(tpl) {
    if (!currentFile || isBinary(currentFile)) {
      return (await window.lsAlert('Open a .tex file first.'));
    }
    const sel = cm.getSelection();
    const from = cm.getCursor('from');
    const indent = ((cm.getLine(from.line) || '').match(/^\s*/) || [''])[0];
    const indented = tpl.replace(/\n/g, '\n' + indent);
    const idx = indented.indexOf('$0');
    if (idx !== -1) {
      const before = indented.slice(0, idx);
      const after = indented.slice(idx + 2);
      cm.replaceSelection(before + sel + after);
      const lines = (before + sel).split('\n');
      const ch = lines.length === 1
        ? from.ch + lines[0].length
        : lines[lines.length - 1].length;
      cm.setCursor({ line: from.line + lines.length - 1, ch });
    } else {
      cm.replaceSelection(indented);
    }
    cm.focus();
  }

  function renderTabs() {
    tabsEl.innerHTML = '';
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'snippet-tab' + (cat === activeCat ? ' active' : '');
      btn.textContent = cat;
      btn.onmousedown = (e) => e.preventDefault();
      btn.onclick = () => {
        activeCat = cat;
        localStorage.setItem('latex_snip_cat', cat);
        renderTabs();
        renderItems();
      };
      tabsEl.appendChild(btn);
    });
    const sp = document.createElement('div');
    sp.className = 'spacer';
    tabsEl.appendChild(sp);
    const hide = document.createElement('button');
    hide.className = 'snippet-tab';
    hide.textContent = '\u25B2';
    hide.title = 'Collapse';
    hide.onclick = () => setCollapsed(true);
    tabsEl.appendChild(hide);
  }

  function renderItems() {
    itemsEl.innerHTML = '';
    SNIPPETS[activeCat].forEach(item => {
      const chip = document.createElement('button');
      chip.className = 'snippet-chip';
      chip.textContent = item.label;
      chip.onmousedown = (e) => e.preventDefault();
      chip.onclick = () => insertSnippet(item.code);
      itemsEl.appendChild(chip);
    });
  }

  function setCollapsed(c) {
    bar.classList.toggle('collapsed', c);
    toggleBtn.classList.toggle('snip-active', !c);
    localStorage.setItem('latex_snip_collapsed', c ? '1' : '0');
    cm.refresh();
  }

  toggleBtn.onclick = () => setCollapsed(!bar.classList.contains('collapsed'));
  renderTabs();
  renderItems();
  setCollapsed(localStorage.getItem('latex_snip_collapsed') === '1');
})();
