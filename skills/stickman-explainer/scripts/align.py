"""Word timings for the whole video, checked against the script. The voice is the clock for every `at=`.

  python align.py <voice_dir> [--model large-v3-turbo] [--out words.json]

Works with any voice: Kokoro (narrate.py), your own recording, or a voice clone.
<voice_dir> needs ch01.txt, ch02.txt ... (the script) and either
  - chapters.json from narrate.py (each chapter's take and start time), or
  - one WAV per chapter (chNN_vXX.wav, latest take used) - chapters are then laid end to end with a 0.8 s gap, or
  - a single narration_vXX.wav for everything (then the chapter split comes from the words).
Writes <voice_dir>/words.json  [{w, s, e}] in seconds of the FINAL narration, and prints for each chapter
the words the voice skipped, changed or added (numbers are compared loosely: "1867" = "eighteen sixty-seven").
Whisper sometimes "hears" a word in silence: check the loudness there before re-recording.
Python: ~/.cache/stickman-explainer/venv/bin/python (made by setup_voice.sh)."""
import argparse, difflib, glob, json, os, re, subprocess, sys
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("dir")
ap.add_argument("--model", default="large-v3-turbo")
ap.add_argument("--lang", default="en")
ap.add_argument("--out")
a = ap.parse_args()
d = a.dir

NUMW = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion point first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth thirtieth fortieth".split())


NUMW |= {"dollar", "dollars", "percent", "ii", "iii", "iv", "vi", "vii", "viii"}  # "$7.2 million" = "seven point two million dollars", "II" = "the Second"
SAME = {"st": "saint", "kilometers": "kilometres", "meters": "metres", "color": "colour", "mr": "mister", "dr": "doctor"}


def norm(w):
    w = w.lower().replace("’", "'")
    w = re.sub(r"[^a-z0-9'%$-]", "", w).strip("-'")
    return SAME.get(w, w)


def tokens(text):
    out = []
    for w in text.split():
        for x in re.split(r"(?<=[a-z])-(?=[a-z])", norm(w)):
            if x:
                num = any(ch.isdigit() for ch in x) or x in NUMW or x.rstrip("s") in NUMW or x.rstrip("th") in NUMW
                out.append("#" if num else x)
    # collapse runs of numbers: "eighteen sixty seven" and "1867" both become one "#"
    return [t for i, t in enumerate(out) if not (t == "#" and i and out[i - 1] == "#")]


def latest(cid):
    takes = [t for t in sorted(glob.glob(os.path.join(d, f"{cid}_v*.wav"))) if re.search(rf"{cid}_v\d+\.wav$", t)]
    return takes[-1] if takes else None


def pcm(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


ids = sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(d, "ch[0-9][0-9].txt")))
if not ids:
    sys.exit(f"No ch01.txt ... in {d}")
cj = os.path.join(d, "chapters.json")
if os.path.exists(cj):
    jobs = [(c["id"], os.path.join(d, c["take"]), c["start"]) for c in json.load(open(cj))]
elif all(latest(c) for c in ids):
    jobs, t = [], 0.0
    for c in ids:
        w = latest(c)
        jobs.append((c, w, t))
        t += len(pcm(w)) / 16000 + 0.8
else:
    full = sorted(glob.glob(os.path.join(d, "narration_v*.wav")))
    if not full:
        sys.exit("No chapters.json, chapter WAVs or narration_vXX.wav found")
    jobs = [("all", full[-1], 0.0)]

from faster_whisper import WhisperModel

model = WhisperModel(a.model, device="auto", compute_type="int8")
all_words = []
for cid, wav, off in jobs:
    segs, _ = model.transcribe(pcm(wav), language=a.lang, word_timestamps=True, vad_filter=False, beam_size=5)
    words = [{"w": w.word.strip(), "s": round(w.start + off, 2), "e": round(w.end + off, 2)} for s in segs for w in s.words]
    all_words += words
    script = " ".join(open(os.path.join(d, c + ".txt")).read() for c in (ids if cid == "all" else [cid]))
    st, vt = tokens(script), []
    vidx = []
    for j, w in enumerate(words):
        for x in tokens(w["w"]):
            vt.append(x)
            vidx.append(j)
    issues = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(a=st, b=vt, autojunk=False).get_opcodes():
        at = f" at {words[vidx[min(j1, len(vidx) - 1)]]['s']:.1f}s" if vidx else ""
        if tag == "replace" and [x for x in st[i1:i2] if x not in ("#", "the")] + [x for x in vt[j1:j2] if x != "#"]:
            issues.append(f"changed: '{' '.join(st[i1:i2])}' -> '{' '.join(vt[j1:j2])}'{at}")
        elif tag == "delete" and any(x != "#" for x in st[i1:i2]):
            issues.append(f"missing: '{' '.join(st[i1:i2])}'{at}")
        elif tag == "insert" and any(x != "#" for x in vt[j1:j2]):
            issues.append(f"extra: '{' '.join(vt[j1:j2])}'{at}")
    print(f"{cid}: {len(words)} words from {off:.1f}s  " + ("matches the script" if not issues else ""))
    for x in issues:
        print("   - " + x)

out = a.out or os.path.join(d, "words.json")
json.dump(all_words, open(out, "w"), indent=0)
print(f"\n{len(all_words)} words -> {out}. Every on-screen cue takes its time from this file.")
