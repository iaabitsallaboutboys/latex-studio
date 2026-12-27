(() => {
  if (window.__pack30Installed) return;
  window.__pack30Installed = true;

  const style = document.createElement('style');
  style.id = 'pack30Styles';
  style.textContent = `
    /* Clean inline ? button — sits natively inside headers, never floats or overlaps */
    .p30-help-btn {
      width: 26px !important;
      height: 26px !important;
      min-width: 26px !important;
      padding: 0 !important;
      border-radius: 999px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--panel-2) !important;
      color: var(--muted) !important;
      font-size: 12.5px !important;
      font-weight: 700 !important;
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0 !important;
      transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .p30-help-btn:hover {
      background: var(--accent-soft) !important;
      border-color: var(--accent) !important;
      color: var(--accent-hover) !important;
    }
    [data-theme="light"] .p30-help-btn:hover { color: var(--accent-dark) !important; }

    .p30-help-pill {
      display: inline-flex !important;
      align-items: center;
      gap: 4px;
      height: 24px !important;
      padding: 0 8px !important;
      margin-top: 5px;
      border-radius: 999px !important;
      border: 1px solid rgba(var(--accent-rgb), 0.35) !important;
      background: rgba(var(--accent-rgb), 0.12) !important;
      color: var(--accent-hover) !important;
      font-size: 11px !important;
      font-weight: 600;
      cursor: pointer;
      width: fit-content;
    }
    [data-theme="light"] .p30-help-pill {
      background: rgba(var(--accent-rgb), 0.09) !important;
      color: var(--accent-dark) !important;
    }

    /* Centered Frosted Help Modal (sits cleanly above all other modals) */
    #p30HelpModal {
      position: fixed;
      inset: 0;
      z-index: 320;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(8, 11, 18, 0.7);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    [data-theme="light"] #p30HelpModal { background: rgba(15, 23, 42, 0.4); }
    #p30HelpModal.open { display: flex; }

    .p30-card {
      width: 490px;
      max-width: 100%;
      max-height: 88vh;
      border-radius: 18px;
      background: rgba(16, 20, 32, 0.98);
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
      color: var(--text);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: lsMenuUnfurl 0.16s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    [data-theme="light"] .p30-card {
      background: rgba(255, 255, 255, 0.99);
      border-color: rgba(15, 23, 42, 0.12);
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2);
    }
    .p30-head {
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .p30-head h3 {
      margin: 0;
      font-size: 15px;
      display: flex;
      align-items: center;
      gap: 9px;
    }
    .p30-q-badge {
      width: 24px;
      height: 24px;
      border-radius: 8px;
      background: linear-gradient(135deg, var(--accent), var(--accent));
      color: #fff;
      font-size: 13px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .p30-body {
      padding: 15px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 11px;
      font-size: 12.6px;
      line-height: 1.52;
      color: var(--muted);
    }
    .p30-section {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--bg);
      padding: 11px 13px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .p30-section b.p30-st {
      color: var(--text);
      font-size: 12.8px;
    }
    .p30-steps {
      margin: 2px 0 0 18px;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .p30-steps li { padding-left: 2px; }
    .p30-tip {
      padding: 9px 12px;
      border-radius: 10px;
      background: rgba(var(--accent-rgb), 0.11);
      border: 1px solid rgba(var(--accent-rgb), 0.28);
      color: var(--text);
      font-size: 12px;
    }
    [data-theme="light"] .p30-tip {
      background: rgba(var(--accent-rgb), 0.07);
      border-color: rgba(var(--accent-rgb), 0.22);
    }
    .p30-link-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 9px;
      background: linear-gradient(135deg, var(--accent), var(--accent));
      color: #fff !important;
      text-decoration: none;
      font-weight: 600;
      font-size: 12px;
      width: fit-content;
      margin-top: 4px;
    }
    .p30-foot {
      padding: 11px 18px;
      border-top: 1px solid var(--border);
      background: var(--panel);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
  `;
  document.head.appendChild(style);

  const HELP_GUIDES = {
    tikz: {
      title: 'TikZ Visual Studio Guide',
      html: `
        <div class="p30-section">
          <b class="p30-st">1. Directed Graph &amp; Node Builder</b>
          <ol class="p30-steps">
            <li><b>Add vertices:</b> Tap anywhere on the canvas to place a node, then edit its math label (like <code>v_1</code> or <code>A</code>).</li>
            <li><b>Connect arrows:</b> Switch to Edge mode, tap a source node, then tap a target node (tap the same node for a self-loop).</li>
            <li><b>Move &amp; curve:</b> Drag nodes to reposition them cleanly; LaTeX coordinates update automatically.</li>
          </ol>
        </div>
        <div class="p30-section">
          <b class="p30-st">2. Commutative Diagrams (tikz-cd)</b>
          <ol class="p30-steps">
            <li>Click any grid cell to type objects (e.g., <code>A</code>, <code>B</code>, <code>A/I</code>).</li>
            <li>Add arrows between cells with labels like <code>f</code>, <code>\\cong</code>, or dashed/hook styles.</li>
          </ol>
        </div>
        <div class="p30-section">
          <b class="p30-st">3. Preview &amp; Insert</b>
          <div>Tap <b>Render Preview</b> to compile just the diagram into a crisp PDF preview, then tap <b>Insert at Cursor</b> (or <b>Copy Code</b>) to drop it straight into your <code>.tex</code> file.</div>
        </div>
        <div class="p30-tip"><b>Tip:</b> Make sure your preamble includes <code>\\usepackage{tikz}</code> (and <code>\\usepackage{tikz-cd}</code> for commutative diagrams).</div>
      `
    },
    math: {
      title: 'Math Research Tools Guide',
      html: `
        <div class="p30-section">
          <b class="p30-st">Proof &amp; Theorem Graph</b>
          <div>Scans your project's <code>theorem</code>, <code>lemma</code>, <code>proposition</code>, and <code>corollary</code> environments and maps every <code>\\ref{}</code> link so you can spot circular or broken proof references instantly.</div>
        </div>
        <div class="p30-section">
          <b class="p30-st">Notation &amp; List of Symbols</b>
          <div>Automatically extracts your custom <code>\\newcommand</code> macros and mathematical symbols. Tap <b>Copy</b> or <b>Insert List of Symbols</b> to generate a clean thesis notation table.</div>
        </div>
        <div class="p30-section">
          <b class="p30-st">Smart Math Linter</b>
          <div>Flags common academic LaTeX slips (like <code>sin</code> instead of <code>\\sin</code>, mismatched delimiters, or missing labels) and lets you apply <b>Auto-Fix</b> in one tap.</div>
        </div>
      `
    },
    ai: {
      title: 'How to Set Up Your Free Gemini AI Key',
      html: `
        <div class="p30-section">
          <b class="p30-st">Get a Free Google Gemini API Key (2 Minutes)</b>
          <ol class="p30-steps">
            <li>Open <b>Google AI Studio</b> using the button below and sign in with any Google account.</li>
            <li>Tap <b>Create API key</b> (choose a new or existing Google Cloud project if prompted).</li>
            <li>Copy the key that starts with <code>AIza...</code>.</li>
            <li>In <b>LoTusX Studio</b>, open <b>Settings &rarr; AI Model</b> (or the gear icon in AI Helper), paste your key, and tap <b>Save</b>.</li>
            <li>Tap <b>Test Key</b> to verify—you're ready to fix LaTeX errors, generate equations, and rewrite proofs!</li>
          </ol>
          <a class="p30-link-btn" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Open Google AI Studio &rarr;</a>
        </div>
        <div class="p30-section">
          <b class="p30-st">How to Use AI Helper</b>
          <div>When a compile error appears, open <b>AI Helper</b> and tap <b>Fix Last Error</b>—it automatically reads your active file and error log, then gives you a 1-tap <b>Apply</b> code card.</div>
        </div>
        <div class="p30-tip"><b>Privacy:</b> Your API key is stored locally on your own device only and is never shared with anyone else.</div>
      `
    },
    merger: {
      title: 'Book PDF Merger Guide',
      html: `
        <div class="p30-section">
          <b class="p30-st">Combine Multiple PDFs Into One Book</b>
          <ol class="p30-steps">
            <li>Check the PDFs you want to combine (switch to <b>All Projects</b> if your chapters live in different folders).</li>
            <li>Use the <b>&uarr; / &darr;</b> arrows to arrange the exact page order.</li>
            <li>Enter an output filename (e.g., <code>Final_Book.pdf</code>) and tap <b>Merge PDFs</b>.</li>
          </ol>
        </div>
        <div class="p30-tip"><b>Tip:</b> Merging runs locally on your device in ~1 second—no internet or re-compiling required!</div>
      `
    },
    home: {
      title: 'Quick Start — LoTusX Studio',
      html: `
        <div class="p30-section">
          <b class="p30-st">Getting Started</b>
          <ol class="p30-steps">
            <li><b>Create or Import:</b> Tap <b>New Project</b> to start from an Article, Thesis, or Beamer template—or import an existing <code>.zip</code> project.</li>
            <li><b>Compile:</b> Tap <b>Compile</b> (or press <code>Ctrl + Enter</code>) to build your PDF completely offline.</li>
            <li><b>Jump Between Code &amp; PDF:</b> Double-tap any word in the PDF preview to jump straight to its exact LaTeX line.</li>
          </ol>
        </div>
        <div class="p30-section">
          <b class="p30-st">Helpful Built-In Tools</b>
          <ol class="p30-steps">
            <li><b>Screen Zoom:</b> Press <code>Ctrl +</code> / <code>Ctrl &minus;</code> or adjust <b>Interface Scale</b> in <b>Settings &rarr; Appearance</b>.</li>
            <li><b>Live Color Swatches:</b> Tap any tiny color square beside <code>\\definecolor</code> in the editor to tweak colors visually.</li>
            <li><b>Free AI Helper:</b> Add your own free Google Gemini API key under <b>Settings &rarr; AI Model</b>.</li>
          </ol>
        </div>
      `
    }
  };

  const helpModal = document.createElement('div');
  helpModal.id = 'p30HelpModal';
  helpModal.innerHTML = `
    <div class="p30-card">
      <div class="p30-head">
        <h3>
          <span class="p30-q-badge">?</span>
          <span id="p30HelpTitle">Guide</span>
        </h3>
        <button id="p30HelpCloseBtn" type="button" class="ghost-btn" style="height:28px;padding:0 9px;">&#10005;</button>
      </div>
      <div id="p30HelpBody" class="p30-body"></div>
      <div class="p30-foot">
        <button id="p30HelpOkBtn" type="button" class="primary" style="height:31px;padding:0 16px;">Got it</button>
      </div>
    </div>
  `;
  document.body.appendChild(helpModal);

  const helpTitleEl = document.getElementById('p30HelpTitle');
  const helpBodyEl = document.getElementById('p30HelpBody');

  function openHelpGuide(key) {
    const g = HELP_GUIDES[key] || HELP_GUIDES.home;
    helpTitleEl.textContent = g.title;
    helpBodyEl.innerHTML = g.html;
    helpModal.classList.add('open');
  }
  window.openStudioHelp = openHelpGuide;

  const closeHelp = () => helpModal.classList.remove('open');
  document.getElementById('p30HelpCloseBtn').onclick = closeHelp;
  document.getElementById('p30HelpOkBtn').onclick = closeHelp;
  helpModal.onclick = (e) => { if (e.target === helpModal) closeHelp(); };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && helpModal.classList.contains('open')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeHelp();
    }
  }, true);

  function makeQBtn(id, guideKey, title) {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.className = 'p30-help-btn';
    b.title = title;
    b.textContent = '?';
    b.onclick = (e) => {
      e.stopPropagation();
      openHelpGuide(guideKey);
    };
    return b;
  }

  function mountHelpButtons() {
    // 1. TikZ Visual Studio modal header (right before close button)
    const tzClose = document.getElementById('tzCloseBtn');
    if (tzClose && tzClose.parentNode && !document.getElementById('p30TikzHelpBtn')) {
      tzClose.parentNode.insertBefore(makeQBtn('p30TikzHelpBtn', 'tikz', 'How to use TikZ Visual Studio'), tzClose);
    }

    // 2. Math Research Tools modal header (find h3 "Math Research Tools" -> insert before its close button)
    if (!document.getElementById('p30MathHelpBtn')) {
      const h3 = [...document.querySelectorAll('h3')].find(el => /Math Research Tools/i.test(el.textContent || ''));
      const head = h3?.parentElement;
      if (head) {
        const closeBtn = head.querySelector('button[title*="Close"], button:last-of-type');
        if (closeBtn) head.insertBefore(makeQBtn('p30MathHelpBtn', 'math', 'How to use Math Research Tools'), closeBtn);
      }
    }

    // 3. AI Helper Sidebar header (right before Clear Chat button)
    const clearAiBtn = document.getElementById('clearAiBtn');
    if (clearAiBtn && clearAiBtn.parentNode && !document.getElementById('p30AiSideHelpBtn')) {
      clearAiBtn.parentNode.insertBefore(makeQBtn('p30AiSideHelpBtn', 'ai', 'How to set up & use AI Helper'), clearAiBtn);
    }

    // 4. Settings -> AI Model pane (friendly pill right under the Gemini API Key label)
    const apiInput = document.getElementById('gsetApiKey');
    const apiRow = apiInput?.closest('.gset-item');
    const apiLabel = apiRow?.querySelector('.gset-label');
    if (apiLabel && !document.getElementById('p30ApiKeyHelpPill')) {
      const pill = document.createElement('button');
      pill.id = 'p30ApiKeyHelpPill';
      pill.type = 'button';
      pill.className = 'p30-help-pill';
      pill.innerHTML = '<span>?</span><span>How to get a free Gemini API key</span>';
      pill.onclick = (e) => {
        e.preventDefault();
        openHelpGuide('ai');
      };
      apiLabel.appendChild(pill);
    }

    // 5. Book PDF Merger modal header (right before close button)
    const bmClose = document.getElementById('bmCloseBtn');
    if (bmClose && bmClose.parentNode && !document.getElementById('p30MergerHelpBtn')) {
      bmClose.parentNode.insertBefore(makeQBtn('p30MergerHelpBtn', 'merger', 'How to use Book PDF Merger'), bmClose);
    }

    // 6. Home Dashboard topbar (clean ? Quick Start icon right before Settings)
    const homeSet = document.getElementById('homeSettingsBtn');
    if (homeSet && homeSet.parentNode && !document.getElementById('p30HomeHelpBtn')) {
      homeSet.parentNode.insertBefore(makeQBtn('p30HomeHelpBtn', 'home', 'Quick Start Guide'), homeSet);
    }
  }

  if (window.LSBus && typeof window.LSBus.onReady === 'function') {
    window.LSBus.onReady(() => setTimeout(mountHelpButtons, 220), 100);
  } else {
    setTimeout(mountHelpButtons, 650);
  }
})();
