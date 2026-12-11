# Extra doodle props with an image model

The kit draws ~20 props in code (house, tower, bank, bill, money bag, gold bar, % coin, LOAN/DEBT doc,
briefcase, price tag, newspaper, chain, pie, chalkboard, whiteboard, bubble, arrows, eyes).
Anything else (a turtle, a Christmas tree, a data center, a hard hat worker, a US map, a pillow full of cash)
can be generated so it matches. Code first; generate only what code can't draw well.

## Fixed style block (paste after every subject)

```
flat 2D doodle illustration, hand-drawn cartoon style, thick uniform black outlines (about 2% of image width),
flat solid fills with slightly muted colours, no gradients, no shading, no texture, no shadows,
simple shapes, slightly wobbly hand-drawn lines, isolated single object centred on a pure white background,
no text, no border, no frame
```

Optional extras:
- character / institution: `with two big round googly eyes looking to the side, small black pupils`
- for the narrator's world: `in the style of a simple stick-figure explainer cartoon`

## Examples

| File | Subject |
|---|---|
| `turtle_loan.png` | a cartoon green turtle carrying a pink paper document on its shell |
| `pillow_cash.png` | a white pillow case stuffed with green dollar bills, one bill sticking out |
| `datacenter.png` | a low flat grey data-center building seen from above at an angle, small rooftop units |
| `usmap_eyes.png` | a green map of the United States shaped blob with two googly eyes |
| `xmas_tree.png` | a green Christmas tree with red baubles and a string of coloured lights |

## Workflow
1. Write `prompts.md`: one block per image (`file`, `subject`, full prompt = subject + style block).
2. Generate with whatever the user has (Gemini / Nano Banana in the browser, an API, Draw Things locally),
   1:1 aspect, then save into `public/stick/img/`.
3. Cut the white background: `python3 scripts/cutout.py public/stick/img` (makes `name_cut.png`).
4. Use with `<Sticker src="stick/img/turtle_loan_cut.png" w={420} />` inside a `Pop`.

Never generate: charts, numbers, documents, logos, real people. Charts and documents are real
screenshots; numbers and labels are code.
