/**
 * 15-second worked demo of the stickman explainer look. Silent (no narration needed to run it),
 * but every beat time is written as if it came from words.json: replace with at("word") in real projects.
 * Assets: copy templates/demo-assets/* to public/stick/.
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import {
  Bank, Beats, Bubble, C, Chain, Chalkboard, DefinitionCard, DocShot, Doc, Eyes, HandText, House, MoneyBag,
  Narrator, Peek, Place, Pop, RateCoin, Tower, TrendArrow, Bill, DeskShot, SponsorBar, HAND,
} from "./StickKit";
import boxes from "./demo-assets/sample_report.boxes.json";

export const STICK_FPS = 30;
export const STICK_DURATION = 15 * STICK_FPS;
const B = boxes.boxes as unknown as Record<string, [number, number, number, number]>;

export const StickDemo: React.FC = () => (
  <AbsoluteFill style={{ background: C.page }}>
    <Beats
      end={15}
      beats={[
        // 1. narrator + chalkboard (the "teacher" beat)
        {
          at: 0,
          el: (
            <>
              <Place x={360} y={560} w={560}><Narrator pose="point" mood="smile" blinkAt={[1.3]} w={560} /></Place>
              <Pop at={0.15} x={1250} y={420} w={1000}><Chalkboard w={1000} text="Math ain't mathing." at={0.35} size={130} /></Pop>
            </>
          ),
        },
        // 2. skeptical bust + props popping in one by one, each on its word
        {
          at: 2.4,
          el: (
            <>
              <Place x={520} y={600} w={760}><Narrator crop="bust" pose="raise" mood="skeptic" w={760} /></Place>
              <Pop at={0.2} x={1080} y={280} w={250}><House w={250} /></Pop>
              <Pop at={0.45} x={1360} y={290} w={230}><Tower w={230} /></Pop>
              <Pop at={0.7} x={1170} y={680} w={240}><House w={240} color={C.pink} /></Pop>
              <Pop at={0.95} x={1620} y={640} w={200}><Tower w={200} color="#C9C2B0" /></Pop>
            </>
          ),
        },
        // 3. real document + highlighter + red trend arrow + props (the "receipts" beat)
        {
          at: 4.8,
          el: (
            <DocShot
              src="stick/sample_report.png" imgW={boxes.w} imgH={boxes.h} focus={[40, 90, 1000, 360]} push={0.06} dur={2.6}
              marks={[
                { kind: "hl", rect: B.line1, at: 0.3, dur: 0.6 },
                { kind: "hl", rect: B.line2, at: 0.9, dur: 0.35 },
                { kind: "box", rect: B.price, at: 1.4 },
              ]}
            >
              <Place x={1420} y={700} w={700}><TrendArrow at={0.4} dir="up" color={C.red} w={700} /></Place>
              <Pop at={0.9} x={1260} y={900} w={170}><MoneyBag w={170} /></Pop>
              <Pop at={1.1} x={1470} y={920} w={190}><House w={190} /></Pop>
            </DocShot>
          ),
        },
        // 4. googly-eyed institution + hand label + speech bubble (the "character" beat)
        {
          at: 7.4,
          el: (
            <>
              <Pop at={0} x={760} y={560} w={560}><Bank w={560} eyes /></Pop>
              <Place x={1180} y={300}><HandText text="*some bank*" at={0.2} color={C.ink} font={HAND} size={70} /></Place>
              <Pop at={0.8} x={1360} y={560} w={420}><Bubble text="Shhh..." w={420} size={80} tail="l" /></Pop>
            </>
          ),
        },
        // 5. definition card + doodle (the "jargon" beat)
        {
          at: 9.6,
          el: (
            <>
              <Pop at={0} x={1220} y={540} w={1060}>
                <DefinitionCard w={1060} term="Bank Capital" say="bangk kap-i-tl" meaning="The bank's own money: the cushion that absorbs losses before your deposits do." icon={<Bank w={260} />} />
              </Pop>
              <Pop at={0.3} x={330} y={440} w={380}><Bill w={380} /></Pop>
              <Pop at={0.5} x={360} y={680} w={320}><Bill w={320} color="#7CB476" /></Pop>
            </>
          ),
        },
        // 6. worried narrator, chained rate coin, red crash arrow, callout + sponsor-bar sample
        {
          at: 12.0,
          el: (
            <>
              <Place x={420} y={560} w={560}><Narrator mood="worried" pose="shrug" w={560} /></Place>
              <Pop at={0.2} x={1060} y={300} w={520}><Chain w={520} /></Pop>
              <Place x={1350} y={600} w={700}><TrendArrow at={0.4} dir="down" w={700} /></Place>
              <Place x={1180} y={900}><HandText text="$3.10 for every $1" at={0.9} size={100} /></Place>
              <SponsorBar start={0} end={3} />
            </>
          ),
        },
      ]}
    />
  </AbsoluteFill>
);

/** Spare beats you can try in the studio: desk shot, peek over a document, googly eyes on anything. */
export const StickExtras: React.FC = () => (
  <AbsoluteFill style={{ background: C.page }}>
    <Beats
      end={6}
      beats={[
        { at: 0, el: <><DeskShot mark="MR" /><Pop at={0.2} x={480} y={420} w={640}><Doc w={260} label="DEBT" /></Pop></> },
        {
          at: 3,
          el: (
            <DocShot src="stick/sample_report.png" imgW={boxes.w} imgH={boxes.h} focus={[40, 160, 1100, 300]} dur={3} marks={[{ kind: "hl", rect: B.line1, at: 0.2, color: C.hlGreen }]}>
              <Peek at={0.6} side="br" mood="shocked" pose="point" />
              <Pop at={1} x={200} y={960} w={140}><RateCoin w={140} /></Pop>
              <Place x={160} y={160}><svg width={200} height={120} style={{ overflow: "visible" }}><g transform="translate(100 60)"><Eyes /></g></svg></Place>
            </DocShot>
          ),
        },
      ]}
    />
  </AbsoluteFill>
);
