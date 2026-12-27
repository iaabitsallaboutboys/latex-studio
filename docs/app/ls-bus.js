(() => {
  if (window.LSBus && window.LSBus._installed) return;

  const listeners = new Map();
  const interceptors = new Map();
  const rawFetch = window.fetch.bind(window);

  function addEntry(map, name, fn, priority = 50) {
    if (typeof fn !== 'function') return () => {};
    if (!map.has(name)) map.set(name, []);
    const list = map.get(name);
    const entry = { fn, priority: Number(priority) || 50, seq: list.length };
    list.push(entry);
    list.sort((a, b) => a.priority - b.priority || a.seq - b.seq);
    return () => removeEntry(map, name, fn);
  }

  function removeEntry(map, name, fn) {
    const list = map.get(name);
    if (!list) return;
    const idx = list.findIndex(e => e.fn === fn);
    if (idx !== -1) list.splice(idx, 1);
  }

  async function emit(event, detail) {
    const list = listeners.get(event);
    if (!list || !list.length) return;
    for (const { fn } of [...list]) {
      try {
        await fn(detail);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[LSBus]', event, err);
        }
      }
    }
  }

  async function runInterceptors(name, payload, meta) {
    const list = interceptors.get(name);
    if (!list || !list.length) return payload;
    let current = payload;
    for (const { fn } of [...list]) {
      try {
        const res = await fn(current, meta);
        if (res !== undefined) current = res;
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[LSBus]', name, err);
        }
      }
    }
    return current;
  }

  let uiReady = false;
  let readyEmitted = false;

  async function signalReady() {
    if (readyEmitted) return;
    readyEmitted = true;
    uiReady = true;
    await emit('ui-ready', {});
  }

  function onReady(fn, priority = 50) {
    if (typeof fn !== 'function') return () => {};
    if (uiReady) {
      Promise.resolve().then(() => {
        try {
          fn({});
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn('[LSBus] ui-ready', err);
          }
        }
      });
      return () => {};
    }
    return addEntry(listeners, 'ui-ready', fn, priority);
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { if (!readyEmitted) signalReady(); }, 0);
      }, { once: true });
    }
  }

  const LSBus = {
    _installed: true,
    rawFetch,
    on: (event, fn, priority = 50) => addEntry(listeners, event, fn, priority),
    off: (event, fn) => removeEntry(listeners, event, fn),
    emit,
    onReady,
    signalReady,
    intercept: (name, fn, priority = 50) => addEntry(interceptors, name, fn, priority),
    unintercept: (name, fn) => removeEntry(interceptors, name, fn),
    runInterceptors
  };

  window.LSBus = LSBus;

  // Single centralized hook for openFile
  const baseOpenFile = window.openFile;
  if (typeof baseOpenFile === 'function') {
    window.openFile = async function(name) {
      const ctx = { name, fallbackName: null, skipRedirect: false };
      await runInterceptors('before-open-file', ctx, {
        project: typeof currentProject !== 'undefined' ? currentProject : null
      });
      const targetName = ctx.name !== undefined ? ctx.name : name;
      let ok = await baseOpenFile.call(this, targetName);
      if (ok === false && ctx.fallbackName && ctx.fallbackName !== targetName) {
        ok = await baseOpenFile.call(this, ctx.fallbackName);
      }
      if (ok !== false) {
        await emit('file-opened', {
          project: typeof currentProject !== 'undefined' ? currentProject : null,
          file: typeof currentFile !== 'undefined' ? currentFile : targetName,
          requested: name
        });
      }
      return ok;
    };
  }

  // Single centralized hook for loadFiles
  const baseLoadFiles = window.loadFiles;
  if (typeof baseLoadFiles === 'function') {
    window.loadFiles = async function() {
      const proj = typeof currentProject !== 'undefined' ? currentProject : null;
      await emit('before-files-load', { project: proj });
      const res = await baseLoadFiles.apply(this, arguments);
      await emit('files-loaded', {
        project: typeof currentProject !== 'undefined' ? currentProject : proj
      });
      return res;
    };
  }

  // Single centralized hook for saveCurrentFile
  const baseSaveCurrentFile = window.saveCurrentFile;
  if (typeof baseSaveCurrentFile === 'function') {
    window.saveCurrentFile = async function() {
      const res = await baseSaveCurrentFile.apply(this, arguments);
      if (res !== false) {
        await emit('file-saved', {
          project: typeof currentProject !== 'undefined' ? currentProject : null,
          file: typeof currentFile !== 'undefined' ? currentFile : null
        });
      }
      return res;
    };
  }

  // Single centralized hook for loadProjects
  const baseLoadProjects = window.loadProjects;
  if (typeof baseLoadProjects === 'function') {
    window.loadProjects = async function(preferredProject) {
      const prevProject = typeof currentProject !== 'undefined' ? currentProject : '';
      await emit('before-projects-load', { preferredProject, prevProject });
      const res = await baseLoadProjects.apply(this, arguments);
      await emit('projects-loaded', {
        project: typeof currentProject !== 'undefined' ? currentProject : '',
        prevProject
      });
      return res;
    };
  }

  // Single centralized /compile fetch interceptor (all other requests go straight to rawFetch)
  window.fetch = async function lsBusFetch(input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const method = (init && init.method ? String(init.method) : 'GET').toUpperCase();
    const isCompile = method === 'POST' && /\/api\/projects\/[^/]+\/compile(?:\?|$)/.test(url);
    if (!isCompile) return rawFetch(input, init);

    let nextInit = init;
    if (init && typeof init.body === 'string') {
      try {
        const payload = JSON.parse(init.body);
        const modified = await runInterceptors('before-compile', payload, { url });
        nextInit = { ...init, body: JSON.stringify(modified && typeof modified === 'object' ? modified : payload) };
      } catch {}
    }

    const res = await rawFetch(input, nextInit);

    try {
      res.clone().json().then((data) => {
        emit('after-compile', { data, url, ok: res.ok });
      }).catch(() => {});
    } catch {}

    return res;
  };
})();
