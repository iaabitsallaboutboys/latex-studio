#!/usr/bin/env python3
"""
Pre-warms the offline Tectonic TeX Live cache in GitHub Actions using the EXACT
default bundle URL embedded in the bundled Android ARM64 libtectonic_bin.so,
so Android reuses 100% of the pre-warmed packages with zero re-downloads.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from pathlib import Path

WARMUP_BEAMER = r"""
\documentclass{beamer}
\usetheme{Madrid}
\usepackage{amsmath, amssymb}
\title{Presentation Title}
\author{LaTeX Studio}
\date{\today}
\begin{document}
\begin{frame}\titlepage\end{frame}
\begin{frame}{First Slide}
  \begin{itemize}
    \item Write your Beamer slides here.
    \item Press \textbf{Ctrl+Enter} or tap \textbf{Compile}.
  \end{itemize}
  \[ e^{i\pi} + 1 = 0 \]
\end{frame}
\end{document}
"""

WARMUP_MATH = r"""
\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath, amssymb, amsthm, mathtools, bm, mathrsfs, cancel}
\usepackage{graphicx, xcolor, booktabs, enumitem, array, multirow, tabularx, float}
\usepackage{tikz, tikz-cd}
\usepackage{lmodern, setspace, fancyhdr}
\usepackage{hyperref}
\newtheorem{theorem}{Theorem}
\begin{document}
\section{Math}
\begin{theorem}
For $x \in \mathbb{C}$, $\mathscr{A} = \bm{x}$ and $\mathbb{R} \cong \bigoplus_{i=1}^n A_i$.
\end{theorem}
\[
\begin{tikzcd} A \arrow[r, "f"] & B \end{tikzcd}
\]
\begin{tikzpicture}\draw (0,0) -- (1,0);\end{tikzpicture}
\begin{tabularx}{\textwidth}{lX}\toprule A & B \\\midrule 1 & 2 \\\bottomrule\end{tabularx}
\end{document}
"""

WARMUP_BOOK = r"""
\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{pdfpages, listings, caption, subcaption, natbib, tcolorbox}
\usepackage[absolute,overlay]{textpos}
\begin{document}
\begin{tcolorbox}Colloquium Book Ready\end{tcolorbox}
\end{document}
"""

def extract_arm64_bundle_url(arm64_bin: Path):
    if not arm64_bin or not arm64_bin.is_file():
        return None
    try:
        data = arm64_bin.read_bytes()
        matches = re.findall(rb"https://[A-Za-z0-9./_-]+default_bundle[A-Za-z0-9./_-]*\.tar", data)
        if matches:
            url = matches[0].decode("ascii", errors="ignore")
            print(f"[prewarm] Matched ARM64 Tectonic bundle URL: {url}")
            return url
    except Exception as e:
        print(f"[prewarm] Bundle URL scan note: {e}")
    return None

def download_file(url: str, dest: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "LaTeXStudio-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        shutil.copyfileobj(r, f)

def candidate_tectonic_urls():
    urls = []
    try:
        req = urllib.request.Request(
            "https://api.github.com/repos/tectonic-typesetting/tectonic/releases/latest",
            headers={"User-Agent": "LaTeXStudio-Builder/1.0"}
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
        assets = data.get("assets", [])
        for pat in ("x86_64-unknown-linux-musl.tar.gz", "x86_64-unknown-linux-gnu.tar.gz"):
            for a in assets:
                if pat in a.get("name", ""):
                    urls.append(a["browser_download_url"])
    except Exception as e:
        print(f"[prewarm] Release API note: {e}")

    urls.extend([
        "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.15.0/tectonic-0.15.0-x86_64-unknown-linux-musl.tar.gz",
        "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.15.0/tectonic-0.15.0-x86_64-unknown-linux-gnu.tar.gz",
    ])
    return urls

def main():
    if len(sys.argv) < 2:
        print("Usage: prewarm_tectonic_cache.py <output_zip_path> [arm64_libtectonic_bin.so]")
        sys.exit(1)

    out_zip = Path(sys.argv[1]).resolve()
    arm64_bin = Path(sys.argv[2]).resolve() if len(sys.argv) >= 3 else None
    out_zip.parent.mkdir(parents=True, exist_ok=True)
    target_bundle_url = extract_arm64_bundle_url(arm64_bin)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        work_dir = tmp_path / "work"
        cache_home = tmp_path / "xdg_cache"
        work_dir.mkdir()
        cache_home.mkdir()

        env = os.environ.copy()
        env["XDG_CACHE_HOME"] = str(cache_home)
        env["HOME"] = str(tmp_path)

        tec_bin = None
        last_err = None
        for idx, url in enumerate(candidate_tectonic_urls()):
            try:
                tgz = tmp_path / f"tectonic_{idx}.tar.gz"
                bdir = tmp_path / f"bin_{idx}"
                bdir.mkdir(exist_ok=True)
                print(f"[prewarm] Trying Tectonic: {url}")
                download_file(url, tgz)
                with tarfile.open(tgz, "r:gz") as tf:
                    tf.extractall(bdir)
                found = next((p for p in bdir.rglob("tectonic") if p.is_file()), None)
                if not found:
                    continue
                os.chmod(found, 0o755)
                ver = subprocess.check_output([str(found), "--version"], env=env, text=True).strip()
                print(f"[prewarm] Running {ver}")
                tec_bin = found
                break
            except Exception as e:
                print(f"[prewarm] Candidate failed: {e}")
                last_err = e

        if not tec_bin:
            raise RuntimeError(f"Could not obtain working Tectonic binary: {last_err}")

        user_cache = Path(
            subprocess.check_output([str(tec_bin), "-X", "show", "user-cache-dir"], env=env, text=True).strip()
        )
        print(f"[prewarm] Cache dir: {user_cache}")

        bundle_args = ["-b", target_bundle_url] if target_bundle_url else []
        warmups = [
            ("warmup_beamer.tex", WARMUP_BEAMER, True),
            ("warmup_math.tex", WARMUP_MATH, True),
            ("warmup_book.tex", WARMUP_BOOK, False),
        ]
        for fname, src, required in warmups:
            tex_file = work_dir / fname
            tex_file.write_text(src, encoding="utf-8")
            print(f"[prewarm] Compiling {fname} (bundle={target_bundle_url or 'default'})...")
            res = subprocess.run(
                [str(tec_bin), *bundle_args, "--reruns", "0", str(tex_file)],
                cwd=str(work_dir),
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                timeout=300
            )
            if res.returncode != 0 and bundle_args:
                print(f"[prewarm] Retrying {fname} with default bundle...")
                res = subprocess.run(
                    [str(tec_bin), "--reruns", "0", str(tex_file)],
                    cwd=str(work_dir),
                    env=env,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    timeout=300
                )
            if res.returncode != 0:
                print(f"[prewarm] Output for {fname}:\n{res.stdout[-2000:]}")
                if required:
                    raise RuntimeError(f"Required warmup failed for {fname} (exit {res.returncode})")
                print(f"[prewarm] Optional warmup {fname} skipped; continuing.")

        if not user_cache.exists():
            raise RuntimeError(f"Tectonic cache directory was not created at {user_cache}")

        # Remove x86_64 formats so ARM64 generates its own native xelatex.fmt cleanly
        fmt_dir = user_cache / "formats"
        if fmt_dir.exists():
            shutil.rmtree(fmt_dir)

        file_count = 0
        with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            for p in sorted(user_cache.rglob("*")):
                if p.is_file():
                    zf.write(p, p.relative_to(user_cache).as_posix())
                    file_count += 1

        size_mb = out_zip.stat().st_size / (1024 * 1024)
        print(f"[prewarm] Packed {file_count} TeX cache files -> {out_zip.name} ({size_mb:.1f} MB)")

if __name__ == "__main__":
    main()
