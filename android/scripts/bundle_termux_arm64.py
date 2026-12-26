#!/usr/bin/env python3
"""
Fetches Termux ARM64 nodejs-lts (or nodejs), tectonic, ca-certificates & all transitive
shared-library dependencies, normalizes ELF SONAMEs/NEEDEDs via patchelf into Android-valid
lib*.so files inside jniLibs/arm64-v8a/, and verifies zero missing runtime dependencies.
"""
import gzip
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from collections import deque
from pathlib import Path

MIRRORS = [
    "https://packages-cf.termux.dev/apt/termux-main",
    "https://packages.termux.dev/apt/termux-main",
    "https://mirrors.kernel.org/termux/termux-main",
]

# Libraries provided directly by Android's /system/lib64/ (must NOT be bundled)
ANDROID_SYSTEM_LIBS = {
    "libc.so", "libm.so", "libdl.so", "liblog.so", "libstdc++.so",
    "libandroid.so", "libOpenSLES.so", "libEGL.so", "libGLESv2.so",
    "libGLESv3.so", "libjnigraphics.so", "libmediandk.so",
    "libnativewindow.so", "libvulkan.so", "libcamera2ndk.so",
    "libneuralnetworks.so", "libaaudio.so", "libamidi.so",
    "libbinder_ndk.so", "libsync.so", "libz.so",
}

def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "LaTeXStudio-APK-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()

def pick_mirror_and_index():
    last_err = None
    for mirror in MIRRORS:
        idx_url = f"{mirror}/dists/stable/main/binary-aarch64/Packages.gz"
        try:
            print(f"[termux] Downloading index: {idx_url}")
            raw = gzip.decompress(fetch_bytes(idx_url)).decode("utf-8", errors="replace")
            return mirror, raw
        except Exception as e:
            print(f"[termux] Mirror failed ({mirror}): {e}")
            last_err = e
    raise RuntimeError(f"All Termux mirrors failed: {last_err}")

def parse_packages(text: str):
    pkgs = {}
    provides = {}
    for block in text.strip().split("\n\n"):
        entry = {}
        cur_k = None
        for line in block.splitlines():
            if not line:
                continue
            if line[0].isspace() and cur_k:
                entry[cur_k] += " " + line.strip()
            elif ":" in line:
                k, v = line.split(":", 1)
                cur_k = k.strip()
                entry[cur_k] = v.strip()
        name = entry.get("Package")
        if not name:
            continue
        pkgs[name] = entry
        for p in entry.get("Provides", "").split(","):
            pname = p.strip().split()[0] if p.strip() else ""
            if pname:
                provides.setdefault(pname, name)
    return pkgs, provides

def parse_dep_names(dep_str: str):
    out = []
    if not dep_str:
        return out
    for part in dep_str.split(","):
        alt = part.split("|")[0].strip()
        if not alt:
            continue
        name = re.split(r"[\s(:]", alt, maxsplit=1)[0].strip()
        if name:
            out.append(name)
    return out

def resolve_deps(roots, pkgs, provides):
    resolved = []
    seen = set()
    q = deque(roots)
    while q:
        req = q.popleft()
        real = req if req in pkgs else provides.get(req)
        if not real or real in seen:
            continue
        seen.add(real)
        resolved.append(real)
        info = pkgs[real]
        for field in ("Pre-Depends", "Depends"):
            for dep in parse_dep_names(info.get(field, "")):
                if dep not in seen:
                    q.append(dep)
    return resolved

def download_and_extract(mirror, pkg_names, pkgs, stage_dir: Path, dl_cache: Path):
    usr_root = stage_dir / "data/data/com.termux/files/usr"
    for name in pkg_names:
        rel_deb = pkgs[name]["Filename"]
        deb_file = dl_cache / Path(rel_deb).name
        if not deb_file.exists():
            url = f"{mirror}/{rel_deb}"
            print(f"  [deb] {name} <- {Path(rel_deb).name}")
            deb_file.write_bytes(fetch_bytes(url))
        subprocess.run(["dpkg-deb", "-x", str(deb_file), str(stage_dir)], check=True)
    return usr_root

def read_needed(elf_path: Path):
    out = subprocess.check_output(["readelf", "-d", str(elf_path)], text=True, stderr=subprocess.DEVNULL)
    needed = []
    for m in re.finditer(r"\(NEEDED\)\s+Shared library:\s+\[([^\]]+)\]", out):
        needed.append(m.group(1))
    return needed

def to_android_so_name(lib_name: str) -> str:
    # Already valid lib*.so without trailing version digits
    if re.fullmatch(r"lib[A-Za-z0-9_+.-]+\.so", lib_name):
        return lib_name
    base = lib_name if lib_name.startswith("lib") else ("lib" + lib_name)
    if ".so." in base:
        stem, ver = base.split(".so.", 1)
        clean_ver = re.sub(r"[^A-Za-z0-9]+", "_", ver).strip("_")
        return f"{stem}_so_{clean_ver}.so"
    if not base.endswith(".so"):
        return base + ".so"
    return base

def find_lib_in_usr(lib_name: str, usr_root: Path):
    lib_dir = usr_root / "lib"
    cand = lib_dir / lib_name
    if cand.exists() or cand.is_symlink():
        real = cand.resolve()
        if real.exists() and real.is_file():
            return real
    # Search subdirectories inside usr/lib if needed
    for p in lib_dir.rglob(lib_name):
        real = p.resolve()
        if real.exists() and real.is_file():
            return real
    return None

def main():
    if len(sys.argv) != 3:
        print("Usage: bundle_termux_arm64.py <jniLibs/arm64-v8a dir> <assets dir>")
        sys.exit(1)

    jni_dir = Path(sys.argv[1]).resolve()
    assets_dir = Path(sys.argv[2]).resolve()
    jni_dir.mkdir(parents=True, exist_ok=True)
    (assets_dir / "ssl").mkdir(parents=True, exist_ok=True)

    mirror, idx_text = pick_mirror_and_index()
    pkgs, provides = parse_packages(idx_text)

    node_pkg = "nodejs-lts" if "nodejs-lts" in pkgs else "nodejs"
    root_pkgs = [node_pkg, "tectonic", "ca-certificates", "fontconfig", "libc++"]
    needed_pkgs = resolve_deps(root_pkgs, pkgs, provides)
    print(f"[termux] Resolved {len(needed_pkgs)} packages for {root_pkgs}")

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        stage = tmp_path / "stage"
        dl_cache = tmp_path / "debs"
        stage.mkdir()
        dl_cache.mkdir()

        usr_root = download_and_extract(mirror, needed_pkgs, pkgs, stage, dl_cache)

        node_src = (usr_root / "bin/node").resolve()
        tec_src = (usr_root / "bin/tectonic").resolve()
        if not node_src.exists() or not tec_src.exists():
            raise RuntimeError(f"Missing binaries! node={node_src.exists()} tectonic={tec_src.exists()}")

        # Copy SSL CA bundle (handle Termux symlinks + Ubuntu fallback)
        cert_dst = assets_dir / "ssl/cert.pem"
        cert_candidates = [
            usr_root / "etc/tls/cert.pem",
            Path("/etc/ssl/certs/ca-certificates.crt"),
        ]
        copied_cert = False
        for c in cert_candidates:
            try:
                if c.is_file() and c.stat().st_size > 20000:
                    shutil.copy2(c, cert_dst)
                    print(f"[bundle] Copied CA bundle ({c.stat().st_size // 1024} KB) <- {c}")
                    copied_cert = True
                    break
            except Exception:
                pass
        if not copied_cert:
            raise RuntimeError("Failed to bundle SSL CA certificate (cert.pem)")

        # Copy main executables
        node_dst = jni_dir / "libnode_bin.so"
        tec_dst = jni_dir / "libtectonic_bin.so"
        shutil.copy2(node_src, node_dst)
        shutil.copy2(tec_src, tec_dst)
        os.chmod(node_dst, 0o755)
        os.chmod(tec_dst, 0o755)

        # BFS all NEEDED shared libraries starting from node and tectonic
        rename_map = {}   # original NEEDED name -> Android lib*.so name
        copied_files = [node_dst, tec_dst]
        visited_needed = set()
        queue = deque(read_needed(node_dst) + read_needed(tec_dst))

        while queue:
            lib_name = queue.popleft()
            if lib_name in ANDROID_SYSTEM_LIBS or lib_name in visited_needed:
                continue
            visited_needed.add(lib_name)

            real_src = find_lib_in_usr(lib_name, usr_root)
            if not real_src:
                # Auto-heal: try guessing package name from libfoo.so.X
                guess_base = lib_name.split(".so")[0]
                for guess in (guess_base, guess_base.replace("lib", "", 1)):
                    if guess in pkgs or guess in provides:
                        extra = resolve_deps([guess], pkgs, provides)
                        download_and_extract(mirror, extra, pkgs, stage, dl_cache)
                        real_src = find_lib_in_usr(lib_name, usr_root)
                        if real_src:
                            break
            if not real_src:
                raise RuntimeError(f"Missing non-system shared library: {lib_name}")

            android_name = to_android_so_name(lib_name)
            rename_map[lib_name] = android_name
            dst = jni_dir / android_name
            if not dst.exists():
                shutil.copy2(real_src, dst)
                os.chmod(dst, 0o755)
                copied_files.append(dst)
                for sub_dep in read_needed(dst):
                    if sub_dep not in ANDROID_SYSTEM_LIBS and sub_dep not in visited_needed:
                        queue.append(sub_dep)

        print(f"[patchelf] Normalizing {len(copied_files)} ELF files...")
        for f in copied_files:
            # 1. Strip Termux RPATH/RUNPATH so Android linker uses LD_LIBRARY_PATH cleanly
            subprocess.run(["patchelf", "--remove-rpath", str(f)], check=True)
            # 2. Update SONAME on shared libraries
            if f not in (node_dst, tec_dst):
                subprocess.run(["patchelf", "--set-soname", f.name, str(f)], check=True)
            # 3. Rewrite every renamed NEEDED entry
            for old_need in read_needed(f):
                new_need = rename_map.get(old_need)
                if new_need and new_need != old_need:
                    subprocess.run(["patchelf", "--replace-needed", old_need, new_need, str(f)], check=True)

        # Final verification gate: confirm every single NEEDED is satisfied
        bundled_names = {p.name for p in jni_dir.glob("*.so")}
        missing = []
        for f in copied_files:
            for need in read_needed(f):
                if need not in ANDROID_SYSTEM_LIBS and need not in bundled_names:
                    missing.append((f.name, need))
        if missing:
            raise RuntimeError(f"Unresolved ELF dependencies after patching: {missing}")

        total_mb = sum(p.stat().st_size for p in copied_files) / (1024 * 1024)
        print(f"[ok] Verified {len(copied_files)} ARM64 ELF binaries/libs ({total_mb:.1f} MB total) — 0 unresolved deps!")

if __name__ == "__main__":
    main()
