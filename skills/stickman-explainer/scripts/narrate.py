"""Narrate the script with Kokoro, a free AI voice that runs on your own computer (Apache 2.0).

  python narrate.py voices                                   list the voices
  python narrate.py sample "One line of the script." --voice bm_george   -> <dir>/sample_bm_george.wav
  python narrate.py <voice_dir> [--voice am_michael] [--speed 1.05] [--gap 0.8] [--only ch03]

<voice_dir> holds one text file per chapter: ch01.txt, ch02.txt ... (a Short is just ch01.txt).
Writes chNN_vXX.wav per chapter (old takes are never overwritten), then joins the latest take of every
chapter, with --gap seconds of silence between them, into narration_vXX.wav, and writes chapters.json
({id, start, end} in seconds) for templates/LongForm.tsx and scripts/render_long.sh.

Text tips: write it the way it should be SAID ("seven point two million dollars", "Alexander the Second").
Kokoro reads years like 1867 correctly. A blank line in the text = a longer pause.
Own recording or a voice clone instead? Skip this script: save one WAV per chapter as chNN_v01.wav
(or the whole thing as narration_v01.wav), then `narrate.py <voice_dir> --join` and align.py.
Python: ~/.cache/stickman-explainer/venv/bin/python (made by setup_voice.sh)."""
import argparse, glob, json, os, re, sys

VOICES = {
    "am_michael": "US male, deep, calm storyteller",
    "am_fenrir": "US male, stronger, dramatic",
    "am_puck": "US male, lighter, upbeat (default: closest to the style)",
    "af_heart": "US female, warm",
    "af_bella": "US female, bright",
    "bm_george": "UK male, documentary",
    "bm_fable": "UK male, softer",
    "bf_emma": "UK female",
}
SR = 24000

ap = argparse.ArgumentParser()
ap.add_argument("what", nargs="+", help='"voices", sample "text", or a voice folder')
ap.add_argument("--voice", default=os.environ.get("STICK_VOICE", "am_puck"))
ap.add_argument("--speed", type=float, default=1.0)
ap.add_argument("--gap", type=float, default=0.8, help="silence between chapters (s)")
ap.add_argument("--only", help="re-narrate one chapter, e.g. ch03")
ap.add_argument("--join", action="store_true", help="only join existing chNN_vXX.wav takes (own recording; no Kokoro needed)")
ap.add_argument("--out", default=".", help="folder for sample files")
a = ap.parse_args()

if a.what[0] == "voices":
    for v, d in VOICES.items():
        print(f"  {v:11s} {d}")
    sys.exit()

import numpy as np, soundfile as sf

_pipe = None


def speak(text):
    global _pipe
    if _pipe is None:
        from kokoro import KPipeline
        _pipe = KPipeline(lang_code=a.voice[0], repo_id="hexgrad/Kokoro-82M")
    pipe = _pipe
    out = [np.zeros(int(SR * 0.15), np.float32)]
    for para in [p.strip().replace("\n", " ") for p in text.split("\n\n") if p.strip()]:
        for _, _, audio in pipe(para, voice=a.voice, speed=a.speed, split_pattern=None):
            out.append(audio.numpy() if hasattr(audio, "numpy") else np.asarray(audio))
        out.append(np.zeros(int(SR * 0.35), np.float32))
    wav = np.concatenate(out)
    return wav / max(1e-6, float(np.abs(wav).max())) * 0.89


def next_version(pattern):
    v = 1
    while os.path.exists(pattern.format(v=f"{v:02d}")):
        v += 1
    return pattern.format(v=f"{v:02d}")


def latest(d, cid):
    takes = sorted(glob.glob(os.path.join(d, f"{cid}_v*.wav")))
    takes = [t for t in takes if re.search(rf"{cid}_v\d+\.wav$", t)]
    return takes[-1] if takes else None


if a.what[0] == "sample":
    os.makedirs(a.out, exist_ok=True)
    p = os.path.join(a.out, f"sample_{a.voice}.wav")
    sf.write(p, speak(" ".join(a.what[1:])), SR)
    print(p)
    sys.exit()

d = a.what[0]
ids = sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(d, "ch[0-9][0-9].txt")))
if not ids:
    sys.exit(f"No ch01.txt, ch02.txt ... in {d}")
for cid in ids:
    if a.join or (a.only and cid != a.only):
        continue
    wav = speak(open(os.path.join(d, cid + ".txt")).read())
    out = next_version(os.path.join(d, cid + "_v{v}.wav"))
    sf.write(out, wav, SR)
    print(f"{cid}: {len(wav) / SR:5.1f}s  {a.voice} x{a.speed}  -> {os.path.basename(out)}")

# join the latest take of every chapter
parts, chapters, t = [], [], 0.0
gap = np.zeros(int(SR * a.gap), np.float32)
for i, cid in enumerate(ids):
    take = latest(d, cid)
    if not take:
        sys.exit(f"{cid} has no take yet")
    w, sr = sf.read(take, dtype="float32")
    if w.ndim > 1:
        w = w.mean(axis=1)
    if sr != SR:
        sys.exit(f"{take} is {sr} Hz; convert it to {SR} Hz mono first (ffmpeg -ar {SR} -ac 1)")
    if i:
        parts.append(gap)
        t += a.gap
    chapters.append({"id": cid, "start": round(t, 3), "end": round(t + len(w) / SR, 3), "take": os.path.basename(take)})
    parts.append(w)
    t += len(w) / SR
full = next_version(os.path.join(d, "narration_v{v}.wav"))
sf.write(full, np.concatenate(parts), SR)
json.dump(chapters, open(os.path.join(d, "chapters.json"), "w"), indent=1)
print(f"\nnarration: {t:.1f}s ({t / 60:.1f} min) -> {os.path.basename(full)}; chapter times -> chapters.json")
