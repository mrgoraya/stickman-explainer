# Narration

The style wants a fast, dry, conversational read: ~200 words per minute, tight pauses, no drama.

## Option A: Kokoro (default, free, runs on your computer)

Kokoro-82M is an open-weight text-to-speech model (Apache 2.0). `install.sh` sets it up and downloads it once.
`narrate.py` reads `voice/ch01.txt, ch02.txt …` and writes `voice/chNN_vXX.wav` (old takes are never overwritten),
then joins the latest takes into `narration_vXX.wav` and writes `chapters.json`.

| Voice | Sound | For this style |
|---|---|---|
| `am_puck` | light, upbeat US male | **default**, closest to the casual explainer read |
| `am_michael` | calm, deeper US male | more serious topics |
| `am_fenrir` | stronger US male | dramatic hooks |
| `af_heart`, `af_bella` | US female | warm / bright |
| `bm_george`, `bm_fable`, `bf_emma` | British | |

Try a few first:
```
$SPY scripts/narrate.py sample "Mortgage rates just crossed seven percent again." --voice am_puck --out <project>/voice
```
Speed: `--speed 1.15` is a good start (about 175 wpm). Above 1.25 Kokoro starts to slur; if the video runs long,
cut words from the script instead of speeding up more.

### Writing text that a TTS reads well
- **Numbers as words**, the way they are said: "three point one percent", "twenty twenty-six",
  "four hundred billion dollars", "one in six". Digits can be read oddly.
- Abbreviations as spoken: "the F.D.I.C.", "the Fed", "U.S.", "S and P five hundred".
- Short sentences, one idea each. A comma is a short pause; a blank line is a longer pause.
- Jokes need a beat: put the punchline in its own sentence.
- Names: test them in a sample; respell phonetically if needed.

The script (`script.md`) keeps normal written numbers for on-screen use; `voice/chNN.txt` is the spoken version.

## Option B: your own voice (closest to the real style)

Record one file per chapter in a quiet room, phone or USB mic ~30 cm away, read fast and casual.
Save as `voice/ch01_v01.wav` … (convert: `ffmpeg -i in.m4a -ar 24000 -ac 1 voice/ch01_v01.wav`),
then `$SPY scripts/narrate.py <project>/voice --join`. One long file also works: `voice/narration_v01.wav`.
Trim long pauses: the style has almost none over 0.5 s.

## Option C: your own voice clone
Any tool. Export WAVs per chapter and treat them like Option B.

## Checking a take (`align.py`)
`align.py` transcribes with faster-whisper `large-v3-turbo`, times every word and compares it with the script.
- **missing in voice**: a skipped line → re-narrate that chapter (`narrate.py … --only ch03`) or re-record.
- **changed**: usually harmless (a name spelled differently). Listen before acting.
- **extra in voice** in silence: Whisper can invent words in quiet parts; check the loudness there before re-recording.

`$SPY` = `~/.cache/stickman-explainer/venv/bin/python` (made by install.sh).
