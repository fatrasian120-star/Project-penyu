"""Langkah 5b — render 3D (WebGL di Chromium headless) + campur audio.

Pakai:  python -m engine.cli render3d stories/NNN-slug [dari] [sampai]
Alur:   storyboard.json -> (durasi/suara) -> web/render.js (video senyap) -> mux dengan audio -> out/NNN-slug.mp4
Butuh: node + playwright (NODE_PATH), chromium, ffmpeg.
"""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from . import render

ROOT = Path(__file__).resolve().parent.parent


def node_env():
    env = dict(os.environ)
    if not env.get("NODE_PATH"):
        for c in ("/opt/node22/lib/node_modules", "/usr/lib/node_modules", "/usr/local/lib/node_modules"):
            if os.path.isdir(c + "/playwright"): env["NODE_PATH"] = c; break
    return env


def envelope(path, hz=60):
    """Amplitudo suara per 1/60 dtk (0..1) untuk lip-sync."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    a = np.abs(np.frombuffer(raw, dtype=np.int16).astype(np.float32)); n = 8000 // hz
    a = a[: len(a) // n * n].reshape(-1, n).max(axis=1)
    k = np.ones(3) / 3; a = np.convolve(a, k, mode="same"); ref = np.percentile(a, 92) or 1.0
    return [round(float(min(1.0, v / ref)), 3) for v in a]


def render_3d(story, out=None, dari=None, sampai=None):
    story = Path(story); sbp = story / "storyboard.json"
    out = Path(out or Path("out") / (story.name + ".mp4")); out.parent.mkdir(parents=True, exist_ok=True)
    sb = render.load_sb(str(sbp)); tmp = tempfile.mkdtemp()
    try:
        voice, clips = render.ensure_durations(sb, tmp)
        wav, total = render.mix_audio(sb, tmp, voice, clips)
        sb2 = {k: v for k, v in sb.items() if k != "_dir"}
        if voice: sb2["env"] = envelope(voice)
        sbtmp = os.path.join(tmp, "sb.json"); json.dump(sb2, open(sbtmp, "w", encoding="utf-8"), ensure_ascii=False)
        silent = os.path.join(tmp, "silent.mp4")
        cmd = ["node", str(ROOT / "web" / "render.js"), "video", sbtmp, silent] + ([str(dari)] if dari else []) + ([str(sampai)] if sampai else [])
        subprocess.run(cmd, check=True, env=node_env())
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
                        "-shortest", "-movflags", "+faststart", str(out)], check=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"Selesai: {out} ({total:.1f} dtk)")
    return str(out)


# ---------------------------------------------------------------- render paralel (shard)
# rencana  -> bagi scene jadi N potongan berurutan dengan jumlah frame seimbang
# shard    -> render potongan scene [dari, sampai) jadi video senyap
# gabung   -> sambung semua potongan + campur audio (suara, musik, ambience) jadi MP4 akhir
def _siapkan(story, tmp):
    story = Path(story)
    sb = render.load_sb(str(story / "storyboard.json"))
    voice, clips = render.ensure_durations(sb, tmp)
    sb2 = {k: v for k, v in sb.items() if k != "_dir"}
    if voice: sb2["env"] = envelope(voice)
    p = os.path.join(tmp, "sb.json"); json.dump(sb2, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    return sb, voice, clips, p


def rencana(story, n):
    tmp = tempfile.mkdtemp()
    try:
        sb, _, _, _ = _siapkan(story, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return bagi([round(s["durasi"] * 30) for s in sb["scenes"]], n)


def bagi(fr, n):
    """Bagi daftar jumlah-frame per scene jadi n potongan berurutan [dari, sampai) yang seimbang."""
    n = max(1, min(int(n), len(fr))); tot = sum(fr); out, a, acc = [], 0, 0
    for i, f in enumerate(fr):
        acc += f; sisa = len(fr) - (i + 1)
        if (len(out) < n - 1 and (acc >= tot * (len(out) + 1) / n or sisa == n - len(out) - 1)) or i == len(fr) - 1:
            out.append([a, i + 1]); a = i + 1
    return out


def render_shard(story, dari, sampai, out):
    out = Path(out); out.parent.mkdir(parents=True, exist_ok=True); tmp = tempfile.mkdtemp()
    try:
        _, _, _, sbtmp = _siapkan(story, tmp)
        subprocess.run(["node", str(ROOT / "web" / "render.js"), "video", sbtmp, str(out), str(dari), str(sampai)], check=True, env=node_env())
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"Shard scene {int(dari) + 1}-{sampai}: {out}")


def gabung(story, parts, out):
    story = Path(story); out = Path(out); out.parent.mkdir(parents=True, exist_ok=True); tmp = tempfile.mkdtemp()
    try:
        sb, voice, clips, _ = _siapkan(story, tmp)
        wav, total = render.mix_audio(sb, tmp, voice, clips)
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w").write("".join(f"file '{Path(p).resolve()}'\n" for p in parts))
        silent = os.path.join(tmp, "silent.mp4")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", silent], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
                        "-shortest", "-movflags", "+faststart", str(out)], check=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"Selesai: {out} ({total:.1f} dtk)")


def main(argv):
    if not argv: print(__doc__); return 2
    render_3d(argv[0], None, *(argv[1:3]))
    return 0


def main_paralel(cmd, argv):
    if cmd == "rencana":    # rencana stories/X N  -> JSON [[dari,sampai],...]
        print(json.dumps(rencana(argv[0], argv[1] if len(argv) > 1 else 8))); return 0
    if cmd == "shard":      # shard stories/X dari sampai out.mp4
        render_shard(argv[0], argv[1], argv[2], argv[3]); return 0
    if cmd == "gabung":     # gabung stories/X out.mp4 part1.mp4 part2.mp4 ...
        gabung(argv[0], argv[2:], argv[1]); return 0
    return 2
