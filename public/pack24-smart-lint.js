(() => {
  window.__PACK24_SMART_LINT__ = true;

  const STRICT_KEY = 'latex_smart_lint_strict_v1';
  let strictStyle = localStorage.getItem(STRICT_KEY) === '1';
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const style = document.createElement('style');
  style.textContent = `
    .p24-legacy-hidden { display: none !important; }

    #smartLintPill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 8px;
      border-radius: 99px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      background: rgba(16, 185, 129, 0.14);
      color: #10b981;
      white-space: nowrap;
      transition: background-color 0.15s ease, transform 0.14s cubic-bezier(0.34,1.56,0.64,1);
    }
    #smartLintPill:hover { transform: translateY(-0.5px); filter: brightness(1.06); }
    #smartLintPill.warn { background: rgba(245, 158, 11, 0.16); color: #d97706; border-color: rgba(245, 158, 11, 0.32); }
    #smartLintPill.err { background: rgba(239, 68, 68, 0.16); color: #ef4444; border-color: rgba(239, 68, 68, 0.35); }
    [data-theme="dark"] #smartLintPill.warn { color: #fbbf24; }
    [data-theme="dark"] #smartLintPill.err { color: #f87171; }

    .cm-p24-err { border-bottom: 2px wavy #ef4444; }
    .cm-p24-warn { border-bottom: 1.5px dashed #f59e0b; }

    #smartLintPop {
      position: fixed;
      z-index: 160;
      width: 380px;
      max-width: 94vw;
      max-height: 440px;
      border-radius: 13px;
      background: rgba(16, 20, 30, 0.97);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border-strong);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.58);
      display: none;
      flex-direction: column;
      overflow: hidden;
      color: var(--text);
      font-size: 12px;
    }
    [data-theme="light"] #smartLintPop {
      background: rgba(255, 255, 255, 0.98);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 18px 44px rgba(15, 23, 42, 0.16);
    }
    #smartLintPop.open {
      display: flex;
      animation: lsMenuUnfurl 0.17s cubic-bezier(0.34,1.56,0.64,1) both;
    }
    .sl-head {
      padding: 10px 13px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .sl-bar {
      padding: 7px 13px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--bg);
      font-size: 11.3px;
      color: var(--muted);
    }
    .sl-list {
      flex: 1;
      overflow-y: auto;
      padding: 7px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .sl-item {
      padding: 7px 9px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }
    .sl-item:hover { border-color: var(--accent); background: var(--accent-soft); }
    .sl-sev {
      font-size: 9.5px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 99px;
      text-transform: uppercase;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .sl-sev.err { background: rgba(239,68,68,0.18); color: #ef4444; }
    .sl-sev.warn { background: rgba(245,158,11,0.18); color: #d97706; }
    .sl-sev.style { background: rgba(var(--accent-rgb), 0.16); color: var(--accent); }
    .sl-sev.info { background: rgba(16,185,129,0.16); color: #10b981; }
    .sl-foot {
      padding: 8px 12px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--panel);
    }
  `;
  document.head.appendChild(style);

  let projCtx = { project: '', files: [], labels: new Set(), cites: new Set(), tcbEnvs: {}, flattenedIncludes: [] };
  let lastIssues = [];
  let hiddenStyleCount = 0;
  let activeMarks = [];
  let lintTimer = null;

  function clearMarks() {
    for (const m of activeMarks) { try { m.clear(); } catch {} }
    activeMarks = [];
  }

  function readBalanced(str, startIdx, openCh = '{', closeCh = '}') {
    if (str[startIdx] !== openCh) return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === '\\') { i++; continue; }
      if (str[i] === openCh) depth++;
      else if (str[i] === closeCh) { depth--; if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 }; }
    }
    return null;
  }

  function stripLineComment(line) {
    let esc = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '\\') { esc = !esc; continue; }
      if (line[i] === '%' && !esc) return line.slice(0, i);
      esc = false;
    }
    return line;
  }

  async function refreshProjectLintContext(force = false) {
    if (typeof currentProject === 'undefined' || !currentProject) return;
    if (!force && projCtx.project === currentProject) return;
    try {
      const r = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/lint-context`);
      if (r.ok) {
        const d = await r.json();
        projCtx = {
          project: currentProject,
          files: d.files || [],
          labels: new Set(d.labels || []),
          cites: new Set(d.cites || []),
          tcbEnvs: d.tcbEnvs || {},
          flattenedIncludes: d.flattenedIncludes || []
        };
      }
    } catch {}
  }

  function analyzeCurrentFile(text) {
    const lines = String(text || '').split(/\r?\n/);
    const realIssues = [];
    const styleHints = [];

    // Collect local labels + local tcolorbox labels in real time (so newly typed labels clear warnings instantly)
    const localLabels = new Set(projCtx.labels);
    const seenLabelsInFile = new Map();
    const tcbEnvs = projCtx.tcbEnvs || {};

    const fullClean = lines.map(stripLineComment).join('\n');
    let m;
    const labScan = /\\label\s*\{([^}]+)\}/g;
    while ((m = labScan.exec(fullClean))) localLabels.add(m[1].trim());
    for (const [envName, prefix] of Object.entries(tcbEnvs)) {
      const envEsc = envName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const eRe = new RegExp(`\\\\begin\\{${envEsc}\\}\\s*\\{`, 'g');
      while ((m = eRe.exec(fullClean))) {
        const tb = readBalanced(fullClean, m.index + m[0].length - 1, '{', '}');
        if (!tb) continue;
        let pos = tb.end;
        while (pos < fullClean.length && /\s/.test(fullClean[pos])) pos++;
        let key = '';
        if (fullClean[pos] === '[') { const kb = readBalanced(fullClean, pos, '[', ']'); if (kb) key = kb.content.trim(); }
        else if (fullClean[pos] === '{') { const kb = readBalanced(fullClean, pos, '{', '}'); if (kb) key = kb.content.trim(); }
        if (key) {
          localLabels.add(prefix ? `${prefix}:${key}` : key);
          localLabels.add(key);
        }
      }
    }

    const envStack = [];
    let braceBalance = 0;
    let inVerbatim = false;
    let inDisplayDollar = false;
    const filesLower = new Set((projCtx.files || []).map(f => f.toLowerCase()));
    const VERB_ENVS = new Set(['verbatim', 'Verbatim', 'lstlisting', 'minted']);
    const AMP_ENVS = new Set(['align', 'align*', 'aligned', 'tabular', 'tabular*', 'longtable', 'array', 'matrix', 'pmatrix', 'bmatrix', 'vmatrix', 'Bmatrix', 'Vmatrix', 'cases', 'dcases', 'tikzcd', 'eqnarray', 'eqnarray*', 'flalign', 'flalign*', 'alignat', 'alignat*', 'split', 'tabbing']);

    lines.forEach((rawLine, idx) => {
      const ln = idx + 1;
      const code = stripLineComment(rawLine);
      if (!code.trim()) return;

      // Track verbatim blocks
      if (inVerbatim) {
        if (/\\end\{(?:verbatim|Verbatim|lstlisting|minted)\}/.test(code)) inVerbatim = false;
        return;
      }

      // Strip \verb|...| before scanning
      const noVerb = code.replace(/\\verb\*?(.)(?:(?!\1).)*\1/g, '');

      // 1. Environments \begin / \end
      const envRe = /\\(begin|end)\{([^}]+)\}/g;
      while ((m = envRe.exec(noVerb))) {
        const kind = m[1], env = m[2].trim();
        if (kind === 'begin') {
          if (VERB_ENVS.has(env)) { inVerbatim = true; break; }
          envStack.push({ env, line: ln });
          // Check tcolorbox optional label for whitespace (e.g. [prop 2])
          if (env in tcbEnvs) {
            const after = noVerb.slice(envRe.lastIndex);
            const tb = after.trimStart().startsWith('{') ? readBalanced(after, after.indexOf('{'), '{', '}') : null;
            if (tb) {
              const rest = after.slice(tb.end).trimStart();
              if (rest.startsWith('[')) {
                const kb = readBalanced(rest, 0, '[', ']');
                if (kb && /\s/.test(kb.content.trim())) {
                  realIssues.push({ line: ln, sev: 'warn', msg: `Label "${kb.content.trim()}" contains a space — use an underscore instead.` });
                }
              }
            }
          }
        } else {
          if (!envStack.length) {
            realIssues.push({ line: ln, sev: 'err', msg: `Unexpected \\end{${env}} with no matching \\begin{${env}}.` });
          } else if (envStack[envStack.length - 1].env !== env) {
            const top = envStack[envStack.length - 1];
            realIssues.push({ line: ln, sev: 'err', msg: `Mismatched \\end{${env}} (expected \\end{${top.env}} opened on line ${top.line}).` });
          } else {
            envStack.pop();
          }
        }
      }
      if (inVerbatim) return;

      // 2. Brace balance on line
      for (let i = 0; i < noVerb.length; i++) {
        if (noVerb[i] === '\\') { i++; continue; }
        if (noVerb[i] === '{') braceBalance++;
        else if (noVerb[i] === '}') {
          braceBalance--;
          if (braceBalance < 0) {
            realIssues.push({ line: ln, sev: 'err', msg: 'Extra closing brace "}" with no matching "{".' });
            braceBalance = 0;
          }
        }
      }

      // 3. Dollar math tracking (handles $$ cleanly as optional style hint, flags genuine odd single $)
      let singleDollars = 0;
      for (let i = 0; i < noVerb.length; i++) {
        if (noVerb[i] === '\\') { i++; continue; }
        if (noVerb[i] === '$') {
          if (noVerb[i + 1] === '$') {
            if (!inDisplayDollar) {
              styleHints.push({ line: ln, sev: 'style', kind: 'ddollar', msg: 'Uses $$...$$ display math (style tip: \\[...\\] is preferred in LaTeX).' });
            }
            inDisplayDollar = !inDisplayDollar;
            i++;
          } else {
            singleDollars++;
          }
        }
      }
      if (singleDollars % 2 === 1) {
        realIssues.push({ line: ln, sev: 'err', msg: 'Unclosed inline math "$" on this line.' });
      }

      // 4. Duplicate \label{...} & spaces in \label{...}
      const lRe = /\\label\s*\{([^}]+)\}/g;
      while ((m = lRe.exec(noVerb))) {
        const k = m[1].trim();
        if (/\s/.test(k)) realIssues.push({ line: ln, sev: 'warn', msg: `Label "${k}" contains whitespace.` });
        if (seenLabelsInFile.has(k)) {
          realIssues.push({ line: ln, sev: 'warn', msg: `Duplicate \\label{${k}} (first defined on line ${seenLabelsInFile.get(k)}).` });
        } else {
          seenLabelsInFile.set(k, ln);
        }
      }

      // 5. Undefined \ref / \eqref (Project-wide + tcolorbox-aware!)
      const rRe = /\\(?:eq|auto|page|c|C)?ref\s*\{([^}]+)\}/g;
      while ((m = rRe.exec(noVerb))) {
        const k = m[1].trim();
        if (localLabels.size > 0 && !localLabels.has(k)) {
          realIssues.push({ line: ln, sev: 'warn', msg: `Undefined reference \\ref{${k}} (not found in project labels or tcolorbox theorems).` });
        }
        const beforeChar = m.index > 0 ? noVerb[m.index - 1] : '';
        if (beforeChar === ' ') {
          styleHints.push({ line: ln, sev: 'style', kind: 'tilde', msg: `Style tip: use ~\\ref{${k}} to prevent an orphan line break.` });
        }
      }

      // 6. Missing \include / \input check (Prism-flattened aware!)
      const incRe = /\\(include|input|subfile)\s*\{([^}]+)\}/g;
      while ((m = incRe.exec(noVerb))) {
        const target = m[2].trim().replace(/\\/g, '/').replace(/^\.\//, '');
        if (!target || !filesLower.size) continue;
        const exactHit = filesLower.has(target.toLowerCase()) || filesLower.has((target + '.tex').toLowerCase());
        if (!exactHit) {
          const flatDash = target.replace(/\//g, '-').toLowerCase();
          const flatHit = filesLower.has(flatDash) || filesLower.has(flatDash + '.tex');
          if (!flatHit) {
            realIssues.push({ line: ln, sev: 'warn', msg: `Included file "${target}" was not found in this project.` });
          }
        }
      }

      // 7. Unescaped & outside alignment/table/include contexts
      const inAmpEnv = envStack.some(e => AMP_ENVS.has(e.env));
      if (!inAmpEnv && !/\\(?:include|input|subfile|url|href|path)\s*\{/.test(noVerb)) {
        if (/(^|[^\\])&/.test(noVerb)) {
          realIssues.push({ line: ln, sev: 'warn', msg: 'Unescaped "&" outside a table/align environment — did you mean "\\&"?' });
        }
      }

      // 8. Optional straight quotes style hint
      if (/(^|[^\\])"/.test(noVerb) && !/\\(?:usepackage|includegraphics|input|include)/.test(noVerb)) {
        styleHints.push({ line: ln, sev: 'style', kind: 'quotes', msg: "Straight quote (\") — LaTeX prefers ``...''." });
      }
    });

    if (envStack.length) {
      const top = envStack[envStack.length - 1];
      realIssues.push({ line: top.line, sev: 'err', msg: `Unclosed \\begin{${top.env}} (missing \\end{${top.env}}).` });
    }
    if (braceBalance > 0) {
      realIssues.push({ line: lines.length, sev: 'err', msg: `${braceBalance} unclosed "{" brace(s) in file.` });
    }

    return { realIssues, styleHints };
  }

  // Mount Smart Lint Pill (replaces legacy Lint pill cleanly)
  const pill = document.createElement('button');
  pill.id = 'smartLintPill';
  pill.type = 'button';
  pill.title = 'Smart LaTeX Linter (project-wide labels & tcolorbox aware)';
  pill.textContent = 'Lint: OK';

  const pop = document.createElement('div');
  pop.id = 'smartLintPop';
  document.body.appendChild(pop);

  function mountSmartLintPill() {
    if (document.getElementById('smartLintPill')) return;
    // Find legacy Lint: status element and mount right beside it, hiding legacy one
    const candidates = [...document.querySelectorAll('footer *, .status-bar *, #statusBar *, [class*="status"] *')];
    const legacy = candidates.find(el => el !== pill && el.children.length === 0 && /^Lint:/i.test((el.textContent || '').trim()));
    if (legacy && legacy.parentNode) {
      legacy.classList.add('p24-legacy-hidden');
      legacy.parentNode.insertBefore(pill, legacy);
      return;
    }
    const bar = document.querySelector('#statusBar, .status-bar, footer');
    if (bar) bar.appendChild(pill);
  }

  function renderLintPop() {
    const visible = lastIssues;
    const flatCount = (projCtx.flattenedIncludes || []).length;
    const flatBanner = flatCount
      ? `<div style="padding:7px 11px;background:rgba(16,185,129,0.12);border-bottom:1px solid var(--border);font-size:11.2px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
           <span>&#10024; <b>${flatCount} Prism flattened path${flatCount === 1 ? '' : 's'}</b> auto-resolved on compile.</span>
           <button id="slRepairPathsBtn" type="button" class="ghost-btn" style="height:24px;font-size:10.5px;padding:0 8px;">Move to Folder</button>
         </div>`
      : '';

    const itemsHtml = visible.length
      ? visible.slice(0, 80).map(it => `
          <div class="sl-item" data-ln="${it.line}">
            <span class="sl-sev ${it.sev}">${it.sev === 'err' ? 'Error' : (it.sev === 'style' ? 'Style' : 'Warn')}</span>
            <div style="flex:1;min-width:0;line-height:1.4;">
              <b style="font-family:monospace;font-size:11px;color:var(--muted);">Line ${it.line}</b>
              <div style="font-size:11.8px;color:var(--text);">${esc(it.msg)}</div>
            </div>
          </div>
        `).join('')
      : `<div style="padding:22px 14px;text-align:center;color:var(--success);font-size:12.5px;">
           <b>&#10003; Clean LaTeX!</b>
           <div style="font-size:11.2px;color:var(--muted);margin-top:4px;">Zero syntax errors or broken project references${hiddenStyleCount ? ` (${hiddenStyleCount} optional style hints muted)` : ''}.</div>
         </div>`;

    pop.innerHTML = `
      <div class="sl-head">
        <b style="font-size:12.8px;">Smart LaTeX Linter</b>
        <span style="font-size:11px;color:var(--muted);">${projCtx.labels.size} project labels indexed</span>
      </div>
      ${flatBanner}
      <div class="sl-bar">
        <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
          <input id="slStrictChk" type="checkbox" ${strictStyle ? 'checked' : ''} style="accent-color:var(--accent);" />
          Strict style hints (<code>$$</code>, <code>~\\ref</code>, <code>"..."</code>)${hiddenStyleCount && !strictStyle ? ` · ${hiddenStyleCount} hidden` : ''}
        </label>
      </div>
      <div class="sl-list">${itemsHtml}</div>
      <div class="sl-foot">
        <span style="font-size:10.8px;color:var(--muted);">Click any item to jump</span>
        <button id="slAutoFixBtn" type="button" class="ghost-btn" style="height:26px;font-size:11px;" title="Convert $$...$$ to \\[...\\] and add ~ before \\ref in current file">&#10024; Clean Style in File</button>
      </div>
    `;

    document.getElementById('slStrictChk').onchange = (e) => {
      strictStyle = e.target.checked;
      localStorage.setItem(STRICT_KEY, strictStyle ? '1' : '0');
      runSmartLint();
      renderLintPop();
    };

    const repBtn = document.getElementById('slRepairPathsBtn');
    if (repBtn) {
      repBtn.onclick = async () => {
        const res = await fetch(`/api/projects/${encodeURIComponent(currentProject)}/repair-prism-paths`, { method: 'POST' });
        const d = await res.json().catch(() => ({}));
        if (res.ok && d.ok) {
          pop.classList.remove('open');
          if (typeof loadFiles === 'function') await loadFiles();
          await refreshProjectLintContext(true);
          runSmartLint();
          if (typeof setStatus === 'function') setStatus(`Moved ${d.moved?.length || 0} file(s) into folders`, 'ok');
        }
      };
    }

    document.getElementById('slAutoFixBtn').onclick = async () => {
      if (typeof cm === 'undefined' || !currentFile || (typeof isBinary === 'function' && isBinary(currentFile)) || cm.isReadOnly?.()) return;
      const ok = typeof window.lsConfirm === 'function'
        ? await window.lsConfirm('Convert $$...$$ display math to \\[...\\] and insert ~ before \\ref{} in the current file?', { title: 'Clean LaTeX Style', okText: 'Apply Style Clean' })
        : true;
      if (!ok) return;
      const orig = cm.getValue();
      let val = orig;
      // Convert $$...$$ pairs to \[...\]
      let open = true;
      val = val.replace(/\$\$/g, () => { const rep = open ? '\\[' : '\\]'; open = !open; return rep; });
      // Add non-breaking space before \ref when preceded by a single space
      val = val.replace(/([^\s~]) \\((?:eq|auto|page|c|C)?ref\{)/g, '$1~\\$2');
      if (val === orig) {
        pop.classList.remove('open');
        if (typeof setStatus === 'function') setStatus('Style already clean', 'ok');
        return;
      }
      const cur = cm.getCursor(), sc = cm.getScrollInfo();
      const lastLn = cm.lastLine();
      const lastCh = (cm.getLine(lastLn) || '').length;
      cm.operation(() => {
        cm.replaceRange(val, { line: 0, ch: 0 }, { line: lastLn, ch: lastCh }, '+smartlint');
        cm.setCursor(cur);
        cm.scrollTo(sc.left, sc.top);
      });
      pop.classList.remove('open');
      runSmartLint();
      if (typeof setStatus === 'function') setStatus('Cleaned style in file (Ctrl+Z to undo)', 'ok');
    };

    pop.querySelectorAll('.sl-item').forEach(row => {
      row.onclick = () => {
        const ln = Math.max(0, (parseInt(row.dataset.ln, 10) || 1) - 1);
        pop.classList.remove('open');
        if (typeof cm !== 'undefined') {
          cm.setCursor({ line: Math.min(cm.lineCount() - 1, ln), ch: 0 });
          cm.scrollIntoView({ line: ln, ch: 0 }, 130);
          cm.focus();
        }
      };
    });
  }

  function runSmartLint() {
    mountSmartLintPill();
    clearMarks();

    // Clear any stale legacy marks that might have run before Pack 24 loaded
    if (typeof cm !== 'undefined') {
      cm.getAllMarks().forEach(mk => {
        const cn = mk.className || '';
        if (/lint/i.test(cn)) { try { mk.clear(); } catch {} }
      });
    }

    if (typeof cm === 'undefined' || typeof currentFile === 'undefined' || !currentFile || !currentFile.toLowerCase().endsWith('.tex')) {
      pill.textContent = 'Lint: OK';
      pill.className = '';
      lastIssues = [];
      hiddenStyleCount = 0;
      return;
    }

    const { realIssues, styleHints } = analyzeCurrentFile(cm.getValue());
    hiddenStyleCount = styleHints.length;
    const shown = strictStyle ? [...realIssues, ...styleHints].sort((a, b) => a.line - b.line) : realIssues;
    lastIssues = shown;

    const errCnt = shown.filter(x => x.sev === 'err').length;
    const warnCnt = shown.length - errCnt;

    if (!shown.length) {
      pill.textContent = 'Lint: OK';
      pill.className = '';
    } else if (errCnt > 0) {
      pill.textContent = `Lint: ${errCnt} err${warnCnt ? `, ${warnCnt} warn` : ''}`;
      pill.className = 'err';
    } else {
      pill.textContent = `Lint: ${warnCnt} warn`;
      pill.className = 'warn';
    }

    // Highlight real errors/warnings gently in editor (cap at 25 marks to keep typing silky fast)
    shown.slice(0, 25).forEach(it => {
      const ln = Math.max(0, Math.min(cm.lineCount() - 1, it.line - 1));
      const lineStr = cm.getLine(ln) || '';
      const startCh = lineStr.search(/\S/);
      if (startCh === -1) return;
      activeMarks.push(cm.markText(
        { line: ln, ch: startCh },
        { line: ln, ch: lineStr.length },
        { className: it.sev === 'err' ? 'cm-p24-err' : 'cm-p24-warn', title: it.msg }
      ));
    });
  }

  function scheduleSmartLint() {
    clearTimeout(lintTimer);
    lintTimer = setTimeout(runSmartLint, 380);
  }

  pill.onclick = async (e) => {
    e.stopPropagation();
    if (pop.classList.contains('open')) { pop.classList.remove('open'); return; }
    await refreshProjectLintContext(false);
    runSmartLint();
    renderLintPop();
    const r = pill.getBoundingClientRect();
    pop.classList.add('open');
    const pw = pop.offsetWidth || 380;
    const ph = pop.offsetHeight || 280;
    pop.style.left = Math.max(8, Math.min(r.right - pw, window.innerWidth - pw - 10)) + 'px';
    pop.style.top = Math.max(8, r.top - ph - 8) + 'px';
  };

  document.addEventListener('click', (e) => {
    if (pop.classList.contains('open') && !pop.contains(e.target) && e.target !== pill) pop.classList.remove('open');
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.classList.remove('open'); }, true);

  if (window.LSBus) {
    const resetSmartLint = () => {
      clearTimeout(lintTimer);
      clearMarks();
      pop.classList.remove('open');
      projCtx = { project: null, files: [], labels: new Set(), cites: new Set(), tcbEnvs: {}, flattenedIncludes: [] };
      lastIssues = [];
      hiddenStyleCount = 0;
      pill.textContent = 'Lint: OK';
      pill.className = '';
    };
    window.LSBus.on('workspace-reset', resetSmartLint, 20);
    window.LSBus.on('project-switched', resetSmartLint, 20);
    window.LSBus.on('file-opened', async () => {
      await refreshProjectLintContext(false);
      runSmartLint();
    }, 50);
    window.LSBus.on('file-saved', async () => {
      await refreshProjectLintContext(true);
      runSmartLint();
    }, 40);
  }

  const runPack24Init = async () => {
    mountSmartLintPill();
    if (typeof cm !== 'undefined') cm.on('change', scheduleSmartLint);
    await refreshProjectLintContext(true);
    runSmartLint();
  };
  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(runPack24Init, 50);
  } else {
    setTimeout(runPack24Init, 320);
  }
})();
