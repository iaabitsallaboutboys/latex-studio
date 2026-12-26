#!/usr/bin/env python3
"""
Downloads Tectonic 0.17.0 (linux-x86_64) in GitHub Actions, pre-warms the exact
TeX Live package cache for Beamer, Math, Articles, TikZ, and Books, removes
architecture-specific formats/ (so Android ARM64 builds its own native xelatex.fmt
locally in ~2s), and zips the warm cache into assets/tectonic_cache.zip.
"""
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from pathlib import Path

TECTONIC_URL_PRIMARY = (
    "https://github.com/tectonic-typesetting/tectonic/releases/download/"
    "tectonic%400.17.0/tectonic-0.17.0-x86_64-unknown-linux-gnu.tar.gz"
)

WARMUP_BEAMER = r"""
\documentclass{beamer}
\usetheme{Madrid}
\usepackage{amsmath, amssymb, amsthm, mathtools}
\usepackage{graphicx, xcolor, booktabs, enumitem}
\usepackage{tikz, tikz-cd}
\title{Warmup}
\author{LaTeX Studio}
\date{\today}
\begin{document}
\begin{frame}\titlepage\end{frame}
\begin{frame}{Math \& TikZ}
  \begin{itemize}
    \item $e^{i\pi} + 1 = 0$, $\mathbb{R} \cong \bigoplus_{i=1}^n A_i$
  \end{itemize}
  \begin{tikzcd} A \arrow[r, "f"] & B \end{tikzcd}
  \begin{tikzpicture}\draw (0,0) -- (1,0);\end{tikzpicture}
\end{frame}
\end{document}
"""

WARMUP_ARTICLE = r"""
\documentclass[12pt]{article}
\usepackage[margin=1in]{geometry}
\usepackage{amsmath, amssymb, amsthm, mathtools, bm, mathrsfs, cancel}
\usepackage{graphicx, xcolor, hyperref, setspace, fancyhdr}
\usepackage{enumitem, booktabs, array, multirow, tabularx, float}
\usepackage{caption, subcaption, pdfpages, listings, lmodern, microtype}
\usepackage[absolute,overlay]{textpos}
\usepackage{tcolorbox}
\usepackage{natbib}
\newtheorem{theorem}{Theorem}
\begin{document}
\section{Intro}
\begin{theorem}
For all $x \in \mathbb{C}$, $\mathscr{A} = \bm{x}$.
\end{theorem}
\begin{tcolorbox}Hello\end{tcolorbox}
\begin{tabularx}{\textwidth}{lX}\toprule A & B \\\midrule 1 & 2 \\\bottomrule\end{tabularx}
\end{document}
"""

def download_file(url: str, dest: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "LaTeXStudio-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        shutil.copyfileobj(r, f)

def find_tectonic_linux_url() -> str:
    try:
        req = urllib.request.Request(
            "https://api.github.com/repos/tectonic-typesetting/tectonic/releases/latest",
            headers={"User-Agent": "LaTeXStudio-Builder/1.0"}
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
        for asset in data.get("assets", []):
            name = asset.get("name", "")
            if "x86_64-unknown-linux-gnu.tar.gz" in name:
                return asset["browser_download_url"]
    except Exception as e:
        print(f"[prewarm] Latest release API fallback: {e}")
    return TECTONIC_URL_PRIMARY

def main():
    if len(sys.argv) != 2:
        print("Usage: prewarm_tectonic_cache.py <output_zip_path>")
        sys.exit(1)

    out_zip = Path(sys.argv[1]).resolve()
    out_zip.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        bin_dir = tmp_path / "bin"
        work_dir = tmp_path / "work"
        cache_home = tmp_path / "xdg_cache"
        bin_dir.mkdir()
        work_dir.mkdir()
        cache_home.mkdir()

        # 1. Download Tectonic x86_64 binary
        tgz = tmp_path / "tectonic.tar.gz"
        url = TECTONIC_URL_PRIMARY
        try:
            print(f"[prewarm] Downloading Tectonic: {url}")
            download_file(url, tgz)
        except Exception as e:
            print(f"[prewarm] Primary URL failed ({e}), querying latest release...")
            url = find_tectonic_linux_url()
            print(f"[prewarm] Downloading Tectonic: {url}")
            download_file(url, tgz)

        with tarfile.open(tgz, "r:gz") as tf:
            tf.extractall(bin_dir)

        tec_bin = None
        for p in bin_dir.rglob("tectonic"):
            if p.is_file():
                tec_bin = p
                break
        if not tec_bin:
            raise RuntimeError("Could not locate tectonic binary in tarball")
        os.chmod(tec_bin, 0o755)

        env = os.environ.copy()
        env["XDG_CACHE_HOME"] = str(cache_home)
        env["HOME"] = str(tmp_path)

        ver = subprocess.check_output([str(tec_bin), "--version"], env=env, text=True).strip()
        user_cache = Path(subprocess.check_output([str(tec_bin), "-X", "show", "user-cache-dir"], env=env, text=True).strip())
        print(f"[prewarm] Using {ver}, cache dir: {user_cache}")

        # 2. Run warmup compiles (Beamer + Article/Math/TikZ/Book)
        for fname, src in [("warmup_beamer.tex", WARMUP_BEAMER), ("warmup_article.tex", WARMUP_ARTICLE)]:
            tex_file = work_dir / fname
            tex_file.write_text(src, encoding="utf-8")
            print(f"[prewarm] Compiling {fname}...")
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
                print(res.stdout[-1500:])
                raise RuntimeError(f"Warmup compile failed for {fname} (exit {res.returncode})")

        if not user_cache.exists():
            raise RuntimeError(f"Tectonic cache directory was not created at {user_cache}")

        # 3. Remove formats/ (ARM64 will build native xelatex.fmt locally in ~2s offline)
        fmt_dir = user_cache / "formats"
        if fmt_dir.exists():
            shutil.rmtree(fmt_dir)

        # 4. Pack files/, manifests/, redirects/, urls/ into assets/tectonic_cache.zip
        file_count = 0
        with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            for p in sorted(user_cache.rglob("*")):
                if p.is_file():
                    rel = p.relative_to(user_cache).as_posix()
                    zf.write(p, rel)
                    file_count += 1

        if file_count < 30:
            raise RuntimeError(f"Pre-warmed cache unexpectedly small ({file_count} files)")

        size_mb = out_zip.stat().st_size / (1024 * 1024)
        print(f"[prewarm] Packed {file_count} TeX cache files -> {out_zip.name} ({size_mb:.1f} MB)")

if __name__ == "__main__":
    main()
