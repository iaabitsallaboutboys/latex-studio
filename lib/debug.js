'use strict';

function isScopeEnabled(scope) {
  const raw = String(process.env.LATEX_DEBUG || process.env.DEBUG || '').trim().toLowerCase();
  if (!raw || raw === '0' || raw === 'false' || raw === 'off') return false;
  if (raw === '1' || raw === 'true' || raw === '*' || raw === 'all' || raw === 'latex' || raw === 'latex:*') return true;
  const scopeLow = String(scope || '').trim().toLowerCase();
  const tokens = raw.split(/[\s,]+/).filter(Boolean);
  return tokens.includes(scopeLow) || tokens.includes(`latex:${scopeLow}`) || tokens.includes('*') || tokens.includes('latex:*');
}

function createLogger(scope) {
  const tag = String(scope || 'app').trim().toLowerCase();
  let lastEnv = null;
  let cachedEnabled = false;

  const checkEnabled = () => {
    const envVal = `${process.env.LATEX_DEBUG || ''}|${process.env.DEBUG || ''}`;
    if (envVal !== lastEnv) {
      lastEnv = envVal;
      cachedEnabled = isScopeEnabled(tag);
    }
    return cachedEnabled;
  };

  const dbg = function(msg, err) {
    if (!checkEnabled()) return;
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const suffix = err !== undefined && err !== null
      ? `: ${err && err.message ? err.message : String(err)}`
      : '';
    console.error(`[${ts}][latex:${tag}] ${msg}${suffix}`);
  };

  Object.defineProperty(dbg, 'enabled', {
    get: checkEnabled,
    enumerable: true
  });

  return dbg;
}

module.exports = { createLogger, isScopeEnabled };
