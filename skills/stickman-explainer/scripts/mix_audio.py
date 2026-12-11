"""Mix narration + SFX cues (+ an optional quiet music bed) into one track with ffmpeg.

Usage:
  python3 mix_audio.py <narration.wav> <cues.json> <sfx_dir> <out.wav> [duration_s] [--music bed.mp3] [--music-db -24]

cues.json: [{"at": 12.3, "src": "pop", "vol": 0.25}, ...]  (src = <sfx_dir>/<src>.wav); [] for none.
--music: a looping bed under the whole video (the reference style keeps it ~20-24 dB under the voice,
         ducked further while the narrator speaks). Use only music you have the rights to.
Loudness: two-pass loudnorm to -14 LUFS / -1.5 dBTP (YouTube level).
"""
import argparse
import json
import subprocess

ap = argparse.ArgumentParser()
ap.add_argument("narr"); ap.add_argument("cues"); ap.add_argument("sfx_dir"); ap.add_argument("out")
ap.add_argument("dur", nargs="?", type=float)
ap.add_argument("--music"); ap.add_argument("--music-db", type=float, default=-24.0)
a = ap.parse_args()
cues = json.load(open(a.cues)) if a.cues and a.cues != "-" else []

inputs = ["-i", a.narr]
parts = ["[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[n][sc]"]
labels = ["[n]"]
for i, c in enumerate(cues, start=1):
    inputs += ["-i", f"{a.sfx_dir}/{c['src']}.wav"]
    ms = int(round(c["at"] * 1000))
    parts.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={c.get('vol', 0.25)},adelay={ms}|{ms}[s{i}]")
    labels.append(f"[s{i}]")
if a.music:
    k = len(cues) + 1
    inputs += ["-stream_loop", "-1", "-i", a.music]
    gain = 10 ** (a.music_db / 20)
    parts.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={gain:.4f}[mraw]")
    parts.append("[mraw][sc]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=400[m]")
    labels.append("[m]")
else:
    parts.append("[sc]anullsink")
pad = f",apad=whole_dur={a.dur}" if a.dur else ""
trim = f",atrim=0:{a.dur}" if a.dur else ""
parts.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0:duration=first{pad}{trim}[mix]")

fc = ";".join(parts) + ";[mix]loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[o]"
r = subprocess.run(["ffmpeg", "-hide_banner", "-y", *inputs, "-filter_complex", fc, "-map", "[o]", "-f", "null", "-"], capture_output=True, text=True)
txt = r.stderr
m = json.loads(txt[txt.rindex("{"): txt.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
fc2 = ";".join(parts) + f";[mix]{ln},aresample=48000[o]"
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc2, "-map", "[o]", "-c:a", "pcm_s16le", a.out], check=True)
print("wrote", a.out, f"({len(cues)} cues{', music bed' if a.music else ''})")
