'use strict';

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

function isLocalhostReq(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
}

function runCmd(cmd, args, cwd, timeout = 30000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd, timeout, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({
        ok: !err,
        code: err ? (err.code || 1) : 0,
        stdout: String(stdout || '').trim(),
        stderr: String(stderr || '').trim(),
        error: err ? (String(stderr || err.message || '').trim()) : ''
      });
    });
  });
}

function prettyRemote(url) {
  const s = String(url || '').trim();
  const m = s.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/i);
  return m ? m[1] : s;
}

function fmtTimestamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function registerPack28Routes(app, opts = {}) {
  const repoDir = opts.REPO_DIR || __dirname;

  app.get('/api/git/status', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    try {
      if (!fs.existsSync(path.join(repoDir, '.git'))) {
        return res.json({ ok: true, isRepo: false, message: 'No Git repository found in ~/latex-studio.' });
      }
      const [br, rem, st, log] = await Promise.all([
        runCmd('git', ['branch', '--show-current'], repoDir, 8000),
        runCmd('git', ['remote', 'get-url', 'origin'], repoDir, 8000),
        runCmd('git', ['status', '--porcelain'], repoDir, 8000),
        runCmd('git', ['log', '-1', '--format=%h|%s|%cr'], repoDir, 8000)
      ]);

      const branch = (br.ok && br.stdout) ? br.stdout : 'main';
      const remoteUrl = rem.ok ? rem.stdout : '';
      const changedFiles = st.ok && st.stdout
        ? st.stdout.split(/\r?\n/).filter(Boolean).map(line => ({
            status: line.slice(0, 2).trim() || 'M',
            file: line.slice(3).trim()
          }))
        : [];

      let lastCommit = null;
      if (log.ok && log.stdout) {
        const parts = log.stdout.split('|');
        lastCommit = { hash: parts[0] || '', subject: parts[1] || '', relTime: parts[2] || '' };
      }

      let ahead = 0, behind = 0;
      const ab = await runCmd('git', ['rev-list', '--left-right', '--count', `origin/${branch}...HEAD`], repoDir, 8000);
      if (ab.ok && ab.stdout) {
        const nums = ab.stdout.split(/\s+/).map(n => parseInt(n, 10) || 0);
        if (nums.length >= 2) { behind = nums[0]; ahead = nums[1]; }
      }

      res.json({
        ok: true,
        isRepo: true,
        branch,
        remoteUrl,
        repoLabel: prettyRemote(remoteUrl) || 'Local Repo',
        changedFiles,
        dirtyCount: changedFiles.length,
        lastCommit,
        ahead,
        behind
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  app.post('/api/git/sync', async (req, res) => {
    if (!isLocalhostReq(req)) return res.status(403).json({ error: 'Host only' });
    try {
      if (!fs.existsSync(path.join(repoDir, '.git'))) {
        return res.status(400).json({ ok: false, error: 'Git repository not initialized.' });
      }
      const action = String(req.body?.action || 'push').toLowerCase();
      const rawMsg = String(req.body?.message || '').replace(/[\r\n]+/g, ' ').trim();
      const commitMsg = rawMsg || `Studio sync (${fmtTimestamp()})`;

      const br = await runCmd('git', ['branch', '--show-current'], repoDir, 8000);
      const branch = (br.ok && br.stdout) ? br.stdout : 'main';

      // Refresh gh git credentials quietly if gh CLI is present
      await runCmd('gh', ['auth', 'setup-git'], repoDir, 8000);

      const steps = [];
      let committed = false;
      let pulledChanges = false;

      const doCommitIfDirty = async () => {
        const st = await runCmd('git', ['status', '--porcelain'], repoDir, 8000);
        if (!st.ok || !st.stdout) return false;
        const add = await runCmd('git', ['add', '-A'], repoDir, 12000);
        if (!add.ok) throw new Error('git add failed: ' + add.error);
        const cm = await runCmd('git', ['commit', '-m', commitMsg], repoDir, 15000);
        if (!cm.ok && !/nothing to commit/i.test(cm.stdout + cm.stderr)) {
          throw new Error('git commit failed: ' + (cm.error || cm.stdout));
        }
        if (cm.ok) {
          committed = true;
          steps.push(`Committed: "${commitMsg}"`);
        }
        return committed;
      };

      if (action === 'pull') {
        const pull = await runCmd('git', ['pull', '--rebase', '--autostash', 'origin', branch], repoDir, 35000);
        if (!pull.ok) return res.status(500).json({ ok: false, error: pull.error || pull.stdout || 'Pull failed' });
        pulledChanges = !/Already up to date/i.test(pull.stdout);
        steps.push(pulledChanges ? 'Pulled latest updates from GitHub.' : 'Already up to date with GitHub.');
      } else if (action === 'sync') {
        await doCommitIfDirty();
        const pull = await runCmd('git', ['pull', '--rebase', '--autostash', 'origin', branch], repoDir, 35000);
        if (!pull.ok) return res.status(500).json({ ok: false, error: pull.error || pull.stdout || 'Pull/rebase failed' });
        pulledChanges = !/Already up to date/i.test(pull.stdout);
        const push = await runCmd('git', ['push', '-u', 'origin', branch], repoDir, 35000);
        if (!push.ok) return res.status(500).json({ ok: false, error: push.error || push.stdout || 'Push failed' });
        steps.push(`Synced with origin/${branch}.`);
      } else {
        await doCommitIfDirty();
        const push = await runCmd('git', ['push', '-u', 'origin', branch], repoDir, 35000);
        if (!push.ok) return res.status(500).json({ ok: false, error: push.error || push.stdout || 'Push failed' });
        const upToDate = /Everything up-to-date/i.test(push.stderr + push.stdout);
        steps.push(upToDate && !committed ? 'GitHub is already up to date.' : `Pushed cleanly to origin/${branch}.`);
      }

      res.json({
        ok: true,
        action,
        branch,
        committed,
        pulledChanges,
        summary: steps.join(' ')
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });
}

module.exports = { registerPack28Routes };
