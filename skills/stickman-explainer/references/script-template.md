# Script template (10-15 min finance explainer)

Speed: write for ~200 words per minute. 10 min ≈ 2,000 words · 12 min ≈ 2,400 · 15 min ≈ 3,000.
A Short (60 s) ≈ 190 words: use only parts 1, 3 and 8.

Every factual sentence needs a source you will **show on screen** (a screenshot you highlight).
Keep a `sources.md` next to the script: claim → URL → the exact sentence to highlight.

---

## 1. Cold open (0:00-0:45, ~150 words)
- Sentence 1: the freshest hard number, stated flatly. ("Mortgage rates just crossed 7 % again.")
- Two more numbers that stack the problem.
- "But you've probably heard this before." + one relatable, slightly absurd joke about a person
  (a cousin, a roommate, a coworker - invented, harmless).
- The twist: "Everyone is looking at A. Almost nobody is looking at B."
- End on the question the video answers.

## 2. Sponsor hook-in (optional, one line in the first 10 s)
"This video is sponsored by ___." Said once, early, then the story continues.

## 3. Plain-English setup (~250 words)
- Define the one or two terms the whole story depends on. One definition card each.
- Give each a doodle metaphor ("capital is the cushion between bad loans and your deposit").
- State the rule or threshold that matters ("$3 of loans for every $1 of capital").

## 4. Evidence run (~400 words)
- "Earlier this year, three economists published a paper..." → show paper, highlight, red number.
- Make every number concrete: per dollar, per person, "one in six", "twice the target".
- Escalate: each number a bit worse than the last.

## 5. The contradiction (~150 words)
- "So something isn't adding up." Two official numbers that can't both be honest.
- "Either ___, or these numbers aren't telling you the full story."

## 6. Sponsor read (60-90 s, at ~2:30-4:00)
- Bridge: a short personal story or a line that links the topic to the product.
- What it is, who it's for, one concrete benefit, the offer, the link. Thank them.
- Back to the story with a joke: "Now back to the sketchy thing happening in ___."

## 7. Deep dive (~900 words)
- How the mechanism works (one doodle metaphor per step).
- What history says (the last time this happened).
- A running gag you call back 2-3 times (the turtle, the snooze button, the cousin).
- One "here's the part nobody reports" moment, with the document that proves it.

## 8. Stakes + ending (~250 words)
- The newest data point: what happens next and when.
- Subscribe ask woven in: "I'll keep reading these filings as they come out, so if you want to follow
  this story, subscribe."
- Callback to the title phrase and a one-line reframe that lands as the last sentence.

---

## Voice rules
- Short sentences. One idea each. Contractions. Second person ("your deposit", "your paycheck").
- Deadpan sarcasm, never mean to real people. Jokes every 20-40 s.
- Say numbers the way people say them; round when the source allows ("about a fifth").
- Name sources out loud ("the St. Louis Fed counted it").
- No hype words ("insane", "shocking"); the numbers do the work.
- Not financial advice: add one neutral line in the description, not in the video.

## Beat sheet (after the script is approved)

One line per beat, ~2.5 s, cut on the first word of the beat:

`start-word | type | picture | pop-ins (word → element) | marks | asset`

Types: `N` narrator + doodles · `D` document · `G` doodle gag · `C` chart/table · `I` insert · `S` sponsor.

Example:
```
"Mortgage"  | D | FRED 30-yr mortgage chart       | "7%" → RateCoin, Doc"MORTGAGE"  | red circle on last point | fred_mortgage.png
"Home"      | D | sales report, prices paragraph  | "39" → TrendArrow up red        | hl line "Prices increased..." | report.png
"cousin"    | N | narrator bust, skeptic          | "twin" → bed doodle             | -                         | -
"another"   | G | Bank with googly eyes           | "nobody" → Bubble "Shhh..."     | -                         | -
```
