# Stickman finance explainer: the style, measured

Measured from three 13-16 minute finance explainers in this genre (1920x1080, 24 fps, ~44 min in total):
cut detection on every frame, contact sheets every 6 s (430+ frames), dense 3 fps strips for motion,
full transcripts with word timings, and loudness analysis of the audio.
Use this as the spec. The kit (`templates/StickKit.tsx`) already implements it.

---

## 1. The idea in one line

A deadpan stick-figure narrator walks you through **real documents** (Fed pages, research papers, bank
data tables, news articles), highlighting the exact sentence that proves each claim, and cuts to
**cute flat doodles** to make every abstract number concrete and funny. Receipts + doodles + jokes.

## 2. Canvas and finish

| Thing | Value |
|---|---|
| Frame | 1920x1080, 24 or 30 fps |
| Background | pure white `#FFFFFF`, always. No texture, no grain, no vignette, no paper. |
| Look | flat. No gradients, no drop shadows on doodles, no 3D, no blur. |
| Outline | solid black `#111`, ~7 px at 1080p on props and the narrator, round joins |
| Fills | flat, slightly muted: skin `#F8D3B4`, money green `#6FA56A`, slate towers `#6E8486`, beige `#EFE3C8`, dusty pink `#E9A3B4`, teal `#9CCFD0`, brick red roofs `#C8372D`, gold `#F4DC3A`, orange % coin `#E9813A`, brown wood `#7A4A2A` |
| Marks | red `#E0201B` (arrows, boxes, handwritten callouts, down-trends), bright green `#3DBE3A` (up-trends, money text) |
| Highlighter | yellow `#FFF23A` (default), green `#3CF03C`, cyan `#38E6F2`, pink `#F28CF0`, multiply-blended so text stays readable |

## 3. Pacing (the most important number)

| Measure | Video A | Video B | Video C |
|---|---|---|---|
| Length | 15:36 | 13:49 | 14:16 |
| Visual changes (cuts + big pop-ins) | 287 | 233 | 233 |
| Median time between changes | **2.4 s** | **2.6 s** | **2.6 s** |
| Mean | 3.2 s | 3.5 s | 3.6 s |
| Changes in the first 60 s | 29 | 20 | 34 |

- A new picture roughly every **6-9 spoken words**. The first minute is the fastest.
- **Hard cuts** between beats. No crossfades, no wipes, no transitions at all.
- Inside a beat, things **pop in one by one on their word** (fast springy scale, ~0.25 s, small overshoot).
  A held beat of 4+ s always gets a second or third element popping in, a highlight wiping, or a slow push-in.
- Documents: slow push-in of ~3-6 % over the beat, sometimes a slow scroll down the page.

## 4. Narration

| Measure | Value |
|---|---|
| Speed | **195-205 words per minute** (fast, conversational, one take feel) |
| Pauses | tight-cut: only ~5 pauses over 0.4 s per minute, none over 1 s |
| Voice | young adult male, US, dry/deadpan, close mic, no reverb |
| Music | a quiet bed ~20 dB under the voice (voice median -21 dBFS, gaps -40 dBFS) |
| SFX | minimal; a pop or whoosh now and then, never on every element |

Word budget: 10 min ≈ 2,000 words, 15 min ≈ 3,000 words.

## 5. Beat types (frequency from the sampled frames, approximate)

1. **Narrator + doodles (~40 %)** - the narrator (full body or bust) on one side, 1-5 doodle props popping
   in on the other, each on its word. Moods change beat to beat: neutral, smile, skeptical (one raised brow),
   worried (wavy mouth, sweat drop), shocked (open mouth), frown.
2. **Source document (~35 %)** - a real screenshot (central-bank page, research PDF, data table, news article,
   chart from FRED or a bank report) centred on white, filling 70-90 % of the frame, often with:
   - an animated highlighter wiping across the exact sentence being read,
   - a thin red box around one number or table cell,
   - a red hand-drawn arrow pointing at a value,
   - doodle props or a red trend arrow drawn **on top of** the document,
   - the narrator **peeking** from the bottom corner with a pointer stick, or sitting at a desk with a laptop.
   Photos of named people (economists, officials) appear as their real headshot with a tiny "Source: ..." credit.
3. **Doodle-only gag (~10 %)** - institutions as characters: a bank or the central bank with **googly eyes**,
   a country map with eyes saying "wtf bro calm down", a turtle carrying a loan, a % ball-and-chain,
   a pillow full of cash. Speech bubbles in hand lettering.
4. **Charts and tables (~10 %)** - real charts (line chart drawn left to right), data tables with
   highlighted rows, a red circle on the latest point, a simple green/yellow pie, a big red fraction ("2/3")
   or number next to a doodle.
5. **Inserts (~5 %)** - a 1-2 s reaction clip or meme still in a box beside the narrator with a bold white
   outlined caption; a dark "news search" card stack (3-4 headlines at once = "everyone is reporting this");
   a blue definition card (term, pronunciation, plain meaning, doodle).

## 6. The narrator

- Big egg-shaped head (≈45 % of the figure's height), peach skin, black outline, messy scribbled black hair.
- Dot eyes, no nose, no ears. Mouth = one line or curve. Brows only when the mood needs them.
- Stick body: one line, stick arms and legs, no hands or feet.
- Props he holds: a brown pointer stick (pointing at boards and documents), a red book (reading research),
  a phone, a newspaper he throws away, a laptop at a brown desk with round glasses on (the "research" shot).
- Other people use the same construction with different hair (long, curly, bun, bald) and skin tones:
  a "financial advisor" with glasses and tie, a "cousin", a news anchor, an investor.

## 7. Typography

| Use | Font (kit) | Look |
|---|---|---|
| Red callouts on top of documents ("$3.10 or more in / for every $1 of") | Gochi Hand (`MARKER`) | red, 60-100 px, written on left to right |
| Chalkboard / whiteboard / bubbles / labels ("*some bank*", "Panik", "Shhh...") | Patrick Hand (`HAND`) | black or white, 40-130 px |
| Sponsor offers ("$200 bonus", "5% cashback") | Patrick Hand | bright green, big, with a small black subline |
| Big marquee word ("BANK", "BIG BUSINESS") | marker caps | red or orange with black outline |
| Definition / UI cards | Arial / system sans | like a real web card |

Never full sentences as on-screen text. Text on screen = a number, a label, a punchline, or the
highlighted sentence inside a real document.

## 8. Motion catalogue (what moves, and how)

| Element | Motion | Kit |
|---|---|---|
| Any prop | springy pop-in from scale 0 on its word, ~0.25 s | `Pop` |
| Narrator entering | slides in from bottom/side (peek), or simply there at the cut | `Peek`, `Pop from="left"` |
| Highlighter | wipes left→right over ~0.4-0.6 s, line by line | `DocShot` mark `hl` |
| Red box / circle / arrow | draws on in ~0.3 s | `RedBox`, `RedCircle`, `PenArrow`, marks `box`/`circle`/`arrow` |
| Trend arrow | zigzag line draws on, head appears at the end | `TrendArrow` |
| Handwriting | reveals left→right at writing speed | `HandText`, `Chalkboard` |
| Document | slow push-in 3-6 %, optional slow scroll | `DocShot push/scroll` |
| Thrown object | arcs and spins off-screen | `Fling` |
| Chart line | draws left→right (use a real chart screenshot revealed with a clip, or code it) | `useProg` + clip |
| Sponsor segment | thin yellow progress bar along the bottom edge | `SponsorBar` |

## 9. Video structure (from the transcripts)

1. **Cold open, 0:00-0:45** - 3 hard numbers in the first 15 seconds ("Mortgage rates are back above 7 %...",
   "close to half of all government debt was AAA..."), then a relatable joke ("my 29-year-old cousin still
   sleeps in a twin bed..."), then the twist: "everybody's watching X, but there's another crisis
   nobody outside Wall Street is talking about." End the open on a question.
2. **Plain-English setup** - define the one or two terms everything depends on (a definition card), with a
   simple doodle metaphor ("capital is the bank's cushion").
3. **The evidence** - document after document: "Earlier this year, three economists published a paper..." -
   show the paper, highlight the sentence, pop the number in red.
4. **The contradiction** - "So something isn't adding up." Two numbers that can't both be true.
5. **Sponsor read, ~2:30-4:00** - announced in the first sentence ("This video is sponsored by..."),
   bridged with a line that connects to the topic, own visual style (logo on a chalkboard, green offer text,
   QR code), yellow progress bar along the bottom, then "Now back to..." with a joke.
6. **Deep dive** - mechanism, history, how it plays out; a running gag or callback.
7. **The stakes** - what happens next, with the newest data.
8. **Ending** - callback to the title phrase, one-line reframe ("It's not where's the safe place, it's safe
   from what?"), subscribe ask woven into the story, end screen with supporters' names.

Voice of the script: casual, sarcastic, short sentences, second person ("your deposit"), jokes every
20-40 s, numbers always made concrete ("38 cents of every dollar"), every claim sourced on screen.

## 10. Do and don't

- Do show the source for every number (screenshot + highlight). That is the trust engine of the style.
- Do keep one idea per beat and cut on the word.
- Do make institutions characters (googly eyes) - it's the main joke device.
- Don't add texture, grain, gradients, vignettes or camera shake. The page is clean white.
- Don't put long text on screen; the narrator says it, the screen proves it.
- Don't copy any existing channel's character, name, logo or end-screen branding. Give your narrator
  your own hair, colour, glasses or accessory, and put your own initials on the laptop.
