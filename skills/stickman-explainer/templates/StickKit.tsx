/**
 * StickKit: the whole "stickman finance explainer" look in Remotion code.
 * White page, a big-headed stick-figure narrator, flat doodle props with thick black outlines,
 * real source screenshots with an animated highlighter, red hand-drawn marks, hard cuts every ~2.5 s.
 *
 * Everything is in seconds (`at`, `dur`) so times can be copied straight from words.json.
 * Canvas: 1920x1080 at 30 fps (24 also works). Read references/style-guide.md first.
 */
import React from "react";
import {
  AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import { loadFont as loadHand } from "@remotion/google-fonts/PatrickHand";
import { loadFont as loadMarker } from "@remotion/google-fonts/GochiHand";

export const HAND = loadHand().fontFamily;      // calm handwriting: chalkboards, bubbles, labels
export const MARKER = loadMarker().fontFamily;  // punchier marker: red callouts, big words

// ---------------------------------------------------------------- palette
export const C = {
  page: "#FFFFFF",
  ink: "#111111",
  skin: "#F8D3B4",
  skinDark: "#C68E6A",
  hair: "#111111",
  red: "#E0201B",          // marks, arrows, callouts, "down"
  green: "#3DBE3A",        // "up", money text
  money: "#6FA56A",        // bills, bags
  moneyDark: "#3F7A40",
  gold: "#F4DC3A",
  goldDark: "#C9A923",
  orange: "#E9813A",       // the % coin
  slate: "#6E8486",        // towers
  slateDark: "#4C5B5D",
  beige: "#EFE3C8",
  pink: "#E9A3B4",
  teal: "#9CCFD0",
  brown: "#7A4A2A",        // pointer, desk, frames
  board: "#3F8A4A",        // chalkboard green
  paper: "#FBF6EA",
  hlYellow: "#FFF23A",
  hlGreen: "#3CF03C",
  hlCyan: "#38E6F2",
  hlPink: "#F28CF0",
  cardBlue: "#86B2F2",     // definition card
  docNavy: "#1E2F4A",
};
export const STROKE = 7; // outline width at 1080p for props and the narrator

// ---------------------------------------------------------------- time helpers
export const useSec = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};
/** 0→1 progress between at and at+dur (seconds, local to the Sequence). */
export const useProg = (at: number, dur: number, ease = Easing.out(Easing.cubic)) => {
  const t = useSec();
  return interpolate(t, [at, at + Math.max(dur, 0.001)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
};

type Word = { w: string; s: number; e: number };
/** at(words)("mortgage", 12.0) → start time (s) of the first "mortgage" spoken at/after 12.0 s. */
export const makeAt = (words: Word[]) => (word: string, after = 0, nth = 0) => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%$']/g, "");
  let n = 0;
  for (const x of words) if (x.s >= after - 0.05 && norm(x.w) === norm(word) && n++ === nth) return x.s;
  throw new Error(`word "${word}" not found after ${after}s`);
};

// ---------------------------------------------------------------- beats = hard cuts
export type Beat = { at: number; el: React.ReactNode; bg?: string };
/**
 * The spine of the style: one full-screen picture per beat, HARD CUT to the next.
 * Inside a beat, time is local (0 = the cut). Median beat in the reference videos: 2.4-2.6 s.
 */
export const Beats: React.FC<{ beats: Beat[]; end: number }> = ({ beats, end }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {beats.map((b, i) => {
        const from = Math.round(b.at * fps);
        const to = Math.round((beats[i + 1]?.at ?? end) * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            <AbsoluteFill style={{ background: b.bg ?? C.page }}>{b.el}</AbsoluteFill>
          </Sequence>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- placement + motion
type Pos = { x: number; y: number; w?: number; rot?: number; z?: number };
/** Place a child centred on (x, y) with width w. */
export const Place: React.FC<Pos & { children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, rot = 0, z, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) rotate(${rot}deg)`, zIndex: z, ...style }}>{children}</div>
);

/**
 * Pop-in: the default entrance for every prop. Fast (≈0.25 s) spring with a small overshoot.
 * from: "scale" (default) | "left" | "right" | "top" | "bottom" (slides in from off-screen, also springy).
 * out: seconds (local) when it leaves again (quick scale-out), optional.
 */
export const Pop: React.FC<Pos & { at?: number; from?: "scale" | "left" | "right" | "top" | "bottom" | "none"; out?: number; children: React.ReactNode }> = ({ at = 0, from = "scale", out, children, ...p }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = spring({ frame: f - at * fps, fps, config: { damping: 11, stiffness: 220, mass: 0.6 } });
  if (f < at * fps) return null;
  const o = out !== undefined ? interpolate(f, [out * fps, out * fps + 5], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  if (o <= 0) return null;
  let tf = "";
  if (from === "scale") tf = `scale(${s * o})`;
  if (from === "left") tf = `translateX(${(1 - s) * -(p.x + 600)}px)`;
  if (from === "right") tf = `translateX(${(1 - s) * (width - p.x + 600)}px)`;
  if (from === "top") tf = `translateY(${(1 - s) * -(p.y + 600)}px)`;
  if (from === "bottom") tf = `translateY(${(1 - s) * (height - p.y + 700)}px)`;
  return (
    <Place {...p}>
      <div style={{ transform: tf, transformOrigin: "50% 60%", opacity: from === "scale" ? 1 : o }}>{children}</div>
    </Place>
  );
};

/** Tiny idle life: a 1-2 px float so held frames don't look frozen. Use sparingly. */
export const Bob: React.FC<{ amp?: number; speed?: number; children: React.ReactNode }> = ({ amp = 3, speed = 1, children }) => {
  const t = useSec();
  return <div style={{ transform: `translateY(${Math.sin(t * 2.2 * speed) * amp}px)` }}>{children}</div>;
};

/** Throw something across the frame (newspaper, coin): arc + spin, then gone. */
export const Fling: React.FC<{ at: number; dur?: number; from: [number, number]; to: [number, number]; w: number; spin?: number; children: React.ReactNode }> = ({ at, dur = 0.5, from, to, w, spin = 540, children }) => {
  const p = useProg(at, dur, Easing.in(Easing.quad));
  const t = useSec();
  if (t < at || p >= 1) return null;
  const x = from[0] + (to[0] - from[0]) * p;
  const y = from[1] + (to[1] - from[1]) * p - Math.sin(p * Math.PI) * 220;
  return <Place x={x} y={y} w={w} rot={spin * p}>{children}</Place>;
};

/** Slow push-in on a held picture (documents, charts). 3-5 % per beat is the reference amount. */
export const Push: React.FC<{ from?: number; to?: number; dur: number; ox?: string; children: React.ReactNode }> = ({ from = 1, to = 1.05, dur, ox = "50% 50%", children }) => {
  const p = useProg(0, dur, Easing.inOut(Easing.sin));
  return <AbsoluteFill style={{ transform: `scale(${from + (to - from) * p})`, transformOrigin: ox }}>{children}</AbsoluteFill>;
};

// ---------------------------------------------------------------- the narrator
export type Mood = "neutral" | "smile" | "grin" | "frown" | "worried" | "shocked" | "skeptic" | "angry" | "sad" | "smug";
export type Pose = "stand" | "point" | "raise" | "shrug" | "read" | "hips" | "think" | "cheer" | "phone";
export type Hair = "spiky" | "long" | "curly" | "bun" | "bald" | "short";

const ell = (deg: number, rx: number, ry: number, cx = 200, cy = 190) => [cx + rx * Math.cos((deg * Math.PI) / 180), cy + ry * Math.sin((deg * Math.PI) / 180)];
const rnd = (i: number, seed: number) => { const s = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); };

const HairShape: React.FC<{ kind: Hair; color: string; seed: number }> = ({ kind, color, seed }) => {
  if (kind === "bald") return null;
  if (kind === "spiky" || kind === "short") {
    // messy scribble crown: spikes along the top of the head
    const pts: string[] = [];
    const n = kind === "spiky" ? 21 : 24;
    for (let i = 0; i <= n; i++) {
      const a = 186 + (150 * i) / n;
      const len = kind === "spiky" ? 8 + rnd(i, seed) * 20 + (i < n * 0.4 ? 6 : 0) : 6 + rnd(i, seed) * 8;
      const [ox, oy] = ell(a + (rnd(i + 9, seed) - 0.5) * 6, 150 + len, 165 + len);
      const [ix, iy] = ell(a + 150 / n / 2, 150 + 2, 165 + 2);
      pts.push(`${ox.toFixed(1)},${oy.toFixed(1)}`, `${ix.toFixed(1)},${iy.toFixed(1)}`);
    }
    for (let i = n; i >= 0; i--) {
      const a = 186 + (150 * i) / n;
      const [x, y] = ell(a, 124 - (kind === "short" ? 10 : 0) - Math.sin((i / n) * Math.PI) * 6, 120);
      pts.push(`${x.toFixed(1)},${(y + 8).toFixed(1)}`);
    }
    return <polygon points={pts.join(" ")} fill={color} stroke={color} strokeWidth={4} strokeLinejoin="round" />;
  }
  if (kind === "long") {
    return <path d="M60 230 C 30 120 90 20 200 20 C 315 20 375 120 342 240 C 360 330 350 400 330 430 L 300 300 C 300 200 260 120 200 110 C 140 120 100 200 100 300 L 70 430 C 50 400 40 330 60 230 Z" fill={color} stroke={C.ink} strokeWidth={STROKE} strokeLinejoin="round" />;
  }
  if (kind === "curly") {
    const circles = [];
    for (let i = 0; i < 15; i++) {
      const a = 170 + (200 * i) / 14;
      const [x, y] = ell(a, 150, 160);
      circles.push(<circle key={i} cx={x} cy={y} r={38 + rnd(i, seed) * 12} fill={color} stroke={C.ink} strokeWidth={5} />);
    }
    return <g>{circles}</g>;
  }
  // bun
  return (
    <g>
      <circle cx={200} cy={10} r={50} fill={color} stroke={C.ink} strokeWidth={STROKE} />
      <path d="M52 190 C 50 90 110 28 200 28 C 290 28 350 90 348 190 C 300 120 250 100 200 100 C 150 100 100 120 52 190 Z" fill={color} stroke={C.ink} strokeWidth={STROKE} strokeLinejoin="round" />
    </g>
  );
};

const Face: React.FC<{ mood: Mood; look: number; glasses: boolean; blink: boolean }> = ({ mood, look, glasses, blink }) => {
  const ex = look * 14;
  const L = [158 + ex, 205], R = [248 + ex, 205];
  const brow = (x: number, y: number, a: number, len = 46) => {
    const dx = (Math.cos((a * Math.PI) / 180) * len) / 2, dy = (Math.sin((a * Math.PI) / 180) * len) / 2;
    return <line x1={x - dx} y1={y - dy} x2={x + dx} y2={y + dy} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />;
  };
  const brows: Record<Mood, React.ReactNode> = {
    neutral: null, smile: null, grin: null, sad: <>{brow(L[0], 165, -18)}{brow(R[0], 165, 18)}</>,
    frown: <>{brow(L[0], 168, 12)}{brow(R[0], 168, -12)}</>,
    worried: <>{brow(L[0], 162, -22)}{brow(R[0], 162, 22)}</>,
    shocked: <>{brow(L[0], 150, -8)}{brow(R[0], 150, 8)}</>,
    skeptic: <>{brow(L[0], 172, 4)}<path d={`M${R[0] - 26} 158 Q ${R[0]} 136 ${R[0] + 26} 154`} stroke={C.ink} strokeWidth={7} fill="none" strokeLinecap="round" /></>,
    angry: <>{brow(L[0], 172, 25)}{brow(R[0], 172, -25)}</>,
    smug: <>{brow(L[0], 170, -6)}{brow(R[0], 160, -14)}</>,
  };
  const mx = 205 + ex * 0.6;
  const mouths: Record<Mood, React.ReactNode> = {
    neutral: <line x1={mx - 45} y1={282} x2={mx + 45} y2={280} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />,
    smile: <path d={`M${mx - 55} 268 Q ${mx} 312 ${mx + 55} 262`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />,
    grin: <path d={`M${mx - 60} 262 Q ${mx} 262 ${mx + 60} 258 Q ${mx + 40} 330 ${mx - 2} 330 Q ${mx - 45} 330 ${mx - 60} 262 Z`} fill="#7A1E1E" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />,
    frown: <path d={`M${mx - 45} 294 Q ${mx} 262 ${mx + 45} 292`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />,
    sad: <path d={`M${mx - 40} 296 Q ${mx} 270 ${mx + 40} 296`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />,
    worried: <path d={`M${mx - 50} 285 q 12 -14 25 0 q 12 14 25 0 q 12 -14 25 0 q 12 14 25 0`} stroke={C.ink} strokeWidth={7} fill="none" strokeLinecap="round" />,
    shocked: <ellipse cx={mx} cy={292} rx={24} ry={30} fill="#7A1E1E" stroke={C.ink} strokeWidth={7} />,
    skeptic: <line x1={mx - 50} y1={290} x2={mx + 40} y2={278} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />,
    angry: <path d={`M${mx - 45} 292 Q ${mx} 276 ${mx + 45} 292`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />,
    smug: <path d={`M${mx - 50} 280 Q ${mx + 10} 300 ${mx + 55} 266`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />,
  };
  const eyeR = mood === "shocked" ? 11 : 10;
  return (
    <g>
      {brows[mood]}
      {blink
        ? <>{[L, R].map(([x, y], i) => <line key={i} x1={x - 11} y1={y} x2={x + 11} y2={y} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />)}</>
        : <>{[L, R].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={eyeR} fill={C.ink} />)}</>}
      {mood === "worried" && <path d="M330 150 q 10 20 0 32 q -10 -12 0 -32 Z" fill="#7FD0F2" stroke={C.ink} strokeWidth={3} />}
      {mood === "sad" && <path d={`M${L[0] + 4} 222 q 8 18 0 28 q -8 -10 0 -28 Z`} fill="#7FD0F2" stroke={C.ink} strokeWidth={3} />}
      {mouths[mood]}
      {glasses && (
        <g fill="none" stroke={C.ink} strokeWidth={5}>
          <circle cx={L[0]} cy={L[1]} r={30} /><circle cx={R[0]} cy={R[1]} r={30} />
          <line x1={L[0] + 30} y1={L[1]} x2={R[0] - 30} y2={R[1]} />
        </g>
      )}
    </g>
  );
};

/** Arms in local coords (shoulder at 200,430). Returns lines + any held prop. */
const Arms: React.FC<{ pose: Pose; holdColor: string }> = ({ pose, holdColor }) => {
  const l = (pts: number[][]) => <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={C.ink} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />;
  const S = [200, 430];
  switch (pose) {
    case "point": return <>{l([S, [140, 540]])}{l([S, [290, 450], [330, 400]])}<line x1={318} y1={412} x2={470} y2={300} stroke={C.brown} strokeWidth={9} strokeLinecap="round" /></>;
    case "raise": return <>{l([S, [140, 540]])}{l([S, [290, 450], [300, 340]])}</>;
    case "shrug": return <>{l([S, [110, 450], [90, 380]])}{l([S, [290, 450], [310, 380]])}</>;
    case "hips": return <>{l([S, [120, 480], [190, 540]])}{l([S, [280, 480], [210, 540]])}</>;
    case "think": return <>{l([S, [140, 540]])}{l([S, [290, 440], [250, 340]])}</>;
    case "cheer": return <>{l([S, [100, 380], [80, 300]])}{l([S, [300, 380], [320, 300]])}</>;
    case "phone": return <>{l([S, [140, 540]])}{l([S, [290, 450], [300, 360]])}<rect x={278} y={300} width={44} height={78} rx={8} fill="#333" stroke={C.ink} strokeWidth={5} /></>;
    case "read": return (
      <>
        <rect x={100} y={420} width={200} height={150} rx={6} fill={holdColor} stroke={C.ink} strokeWidth={STROKE} />
        <line x1={200} y1={420} x2={200} y2={570} stroke={C.ink} strokeWidth={5} />
        {l([S, [130, 470], [110, 500]])}{l([S, [270, 470], [290, 500]])}
      </>
    );
    default: return <>{l([S, [135, 545]])}{l([S, [265, 545]])}</>;
  }
};

/**
 * The narrator (or any other character). Drawn at 400x760 local units; `w` sets the on-screen width.
 * crop: "full" | "bust" (head + shoulders, for big reaction shots) | "head".
 * The reference channel shows the narrator in ~60 % of all beats: centre-left at bust size for reactions,
 * full body beside a prop, pointing with a stick at a document, or peeking from a corner.
 */
export const Narrator: React.FC<{
  mood?: Mood; pose?: Pose; look?: number; glasses?: boolean; hair?: Hair; hairColor?: string; skin?: string;
  holdColor?: string; flip?: boolean; crop?: "full" | "bust" | "head"; w?: number; seed?: number; blinkAt?: number[]; talk?: boolean;
}> = ({ mood = "neutral", pose = "stand", look = 0, glasses = false, hair = "spiky", hairColor = C.hair, skin = C.skin, holdColor = "#B0405E", flip = false, crop = "full", w = 420, seed = 3, blinkAt = [], talk = false }) => {
  const t = useSec();
  const blink = blinkAt.some((b) => t >= b && t < b + 0.12);
  const talkMood: Mood = talk && Math.floor(t * 7) % 3 === 0 && mood === "smile" ? "grin" : mood;
  const vb = crop === "full" ? "-40 -40 520 820" : crop === "bust" ? "-30 -40 460 600" : "-10 -40 420 420";
  const ar = crop === "full" ? 820 / 520 : crop === "bust" ? 600 / 460 : 1;
  return (
    <svg viewBox={vb} width={w} height={w * ar} style={{ overflow: "visible", transform: flip ? "scaleX(-1)" : undefined, display: "block" }}>
      {crop !== "head" && (
        <g>
          <line x1={200} y1={350} x2={200} y2={580} stroke={C.ink} strokeWidth={STROKE} strokeLinecap="round" />
          {crop === "full" && <polyline points="150,740 200,580 250,740" fill="none" stroke={C.ink} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />}
          <Arms pose={pose} holdColor={holdColor} />
        </g>
      )}
      {hair === "long" && <HairShape kind="long" color={hairColor} seed={seed} />}
      <path d="M200 24 C 322 24 358 112 354 200 C 350 300 286 356 200 356 C 114 356 50 300 46 200 C 42 112 78 24 200 24 Z" fill={skin} stroke={C.ink} strokeWidth={STROKE} />
      {hair !== "long" && <HairShape kind={hair} color={hairColor} seed={seed} />}
      <Face mood={talkMood} look={flip ? -look : look} glasses={glasses} blink={blink} />
    </svg>
  );
};

/** Narrator peeking in from a frame edge over a document (the channel's signature "co-host" shot). */
export const Peek: React.FC<{ at?: number; side?: "bl" | "br" | "r"; mood?: Mood; pose?: Pose; glasses?: boolean; w?: number }> = ({ at = 0, side = "br", mood = "neutral", pose = "point", glasses, w = 360 }) => {
  const { width, height } = useVideoConfig();
  const x = side === "bl" ? w * 0.42 : width - w * 0.42;
  const y = side === "r" ? height * 0.55 : height - w * 0.35;
  return (
    <Pop at={at} x={x} y={y} w={w} from={side === "r" ? "right" : "bottom"}>
      <Narrator crop="bust" mood={mood} pose={pose} glasses={glasses} flip={side !== "bl"} w={w} />
    </Pop>
  );
};

/** Narrator at a desk with a laptop (the "researching" shot). `mark` = 2 letters on the lid (your channel initials). */
export const DeskShot: React.FC<{ mood?: Mood; mark?: string; glasses?: boolean; x?: number; w?: number }> = ({ mood = "smile", mark = "ME", glasses = true, x = 1350, w = 900 }) => (
  <Place x={x} y={760} w={w}>
    <div style={{ position: "relative", width: w, height: w * 0.7 }}>
      <div style={{ position: "absolute", left: w * 0.02, top: -w * 0.12 }}>
        <Narrator crop="bust" mood={mood} glasses={glasses} w={w * 0.42} />
      </div>
      <svg viewBox="0 0 900 630" width={w} height={w * 0.7} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d="M440 120 L 760 60 L 800 330 L 470 360 Z" fill="#5E6266" stroke={C.ink} strokeWidth={STROKE} strokeLinejoin="round" />
        <text x={625} y={230} fontFamily={HAND} fontSize={64} fill="#E9E9E9" textAnchor="middle" transform="rotate(-8 625 230)">{mark}</text>
        <path d="M400 360 L 820 330 L 880 380 L 440 410 Z" fill="#7A7E82" stroke={C.ink} strokeWidth={STROKE} strokeLinejoin="round" />
        <rect x={120} y={395} width={780} height={56} fill={C.brown} stroke={C.ink} strokeWidth={STROKE} />
        <rect x={150} y={450} width={46} height={200} fill={C.brown} stroke={C.ink} strokeWidth={STROKE} />
        <rect x={820} y={450} width={46} height={200} fill={C.brown} stroke={C.ink} strokeWidth={STROKE} />
      </svg>
    </div>
  </Place>
);

// ---------------------------------------------------------------- doodle props (flat fill + thick outline)
type PropP = { w?: number; eyes?: boolean; label?: string; color?: string };
const Svg: React.FC<{ vb: string; w: number; children: React.ReactNode }> = ({ vb, w, children }) => {
  const [, , vw, vh] = vb.split(" ").map(Number);
  return <svg viewBox={vb} width={w} height={(w * vh) / vw} style={{ overflow: "visible", display: "block" }} strokeLinejoin="round" strokeLinecap="round">{children}</svg>;
};
const o = { stroke: C.ink, strokeWidth: STROKE };

/** Googly eyes: put on any institution (bank, central bank, map, building) to make it a character. */
export const Eyes: React.FC<{ look?: number; size?: number }> = ({ look = 0.3, size = 1 }) => (
  <g transform={`scale(${size})`}>
    {[-34, 34].map((dx, i) => (
      <g key={i}>
        <ellipse cx={dx} cy={0} rx={30} ry={38} fill="#fff" {...o} strokeWidth={5} />
        <circle cx={dx + look * 14} cy={6} r={13} fill={C.ink} />
      </g>
    ))}
  </g>
);

export const House: React.FC<PropP> = ({ w = 160, color = C.beige }) => (
  <Svg vb="0 0 200 190" w={w}>
    <rect x={30} y={80} width={140} height={100} fill={color} {...o} />
    <path d="M14 88 L 100 18 L 186 88 Z" fill="#C8372D" {...o} />
    <rect x={88} y={124} width={30} height={56} fill="#B5683A" {...o} strokeWidth={5} />
    <rect x={46} y={104} width={30} height={28} fill="#9CD8E6" {...o} strokeWidth={5} />
    <rect x={128} y={104} width={30} height={28} fill="#9CD8E6" {...o} strokeWidth={5} />
  </Svg>
);

export const Tower: React.FC<PropP> = ({ w = 140, color = C.slate, label }) => (
  <Svg vb="0 0 160 300" w={w}>
    <rect x={20} y={20} width={120} height={270} fill={color} {...o} />
    {Array.from({ length: 7 }).map((_, r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={36 + c * 34} y={40 + r * 34} width={22} height={20} fill="#BFE3EA" stroke={C.ink} strokeWidth={4} />))}
    {label && <text x={80} y={8} fontFamily={MARKER} fontSize={34} fill={C.red} textAnchor="middle" stroke={C.ink} strokeWidth={1.5}>{label}</text>}
  </Svg>
);

/** Classic bank: pediment + columns. eyes = googly-eyed institution. */
export const Bank: React.FC<PropP> = ({ w = 260, eyes = false, label, color = "#D9D7CF" }) => (
  <Svg vb="0 0 300 260" w={w}>
    <path d="M20 82 L 150 14 L 280 82 Z" fill={color} {...o} />
    <rect x={30} y={82} width={240} height={26} fill={color} {...o} />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={48 + i * 58} y={108} width={30} height={108} fill="#EDEBE4" {...o} strokeWidth={6} />)}
    <rect x={18} y={216} width={264} height={34} fill={color} {...o} />
    {label && <text x={150} y={102} fontFamily={HAND} fontSize={20} textAnchor="middle" fill={C.ink}>{label}</text>}
    {eyes && <g transform="translate(150 162)"><Eyes look={0.2} size={0.85} /></g>}
  </Svg>
);

export const Bill: React.FC<PropP> = ({ w = 200, color = C.money }) => (
  <Svg vb="0 0 240 120" w={w}>
    <rect x={10} y={10} width={220} height={100} rx={8} fill={color} {...o} />
    <rect x={24} y={22} width={192} height={76} rx={4} fill="none" stroke={C.moneyDark} strokeWidth={4} />
    <ellipse cx={120} cy={60} rx={30} ry={34} fill="#A8CF9F" {...o} strokeWidth={5} />
    <text x={120} y={78} fontFamily={MARKER} fontSize={52} textAnchor="middle" fill={C.moneyDark}>$</text>
  </Svg>
);

export const MoneyBag: React.FC<PropP> = ({ w = 160, color = C.money }) => (
  <Svg vb="0 0 200 230" w={w}>
    <path d="M70 60 Q 100 80 130 60 L 140 30 Q 100 44 60 30 Z" fill={color} {...o} />
    <path d="M70 66 C 10 110 10 220 100 220 C 190 220 190 110 130 66 Z" fill={color} {...o} />
    <path d="M64 66 Q 100 82 136 66" fill="none" {...o} />
    <text x={100} y={180} fontFamily={MARKER} fontSize={90} textAnchor="middle" fill={C.moneyDark} stroke={C.ink} strokeWidth={2}>$</text>
  </Svg>
);

export const GoldBar: React.FC<PropP> = ({ w = 220 }) => (
  <Svg vb="0 0 260 140" w={w}>
    <path d="M20 110 L 60 40 L 240 30 L 210 100 Z" fill={C.gold} {...o} />
    <path d="M20 110 L 210 100 L 210 124 L 22 132 Z" fill={C.goldDark} {...o} />
    <path d="M210 100 L 240 30 L 244 56 L 210 124 Z" fill={C.goldDark} {...o} />
    <line x1={80} y1={58} x2={150} y2={54} stroke="#FFF9C8" strokeWidth={8} />
  </Svg>
);

/** The orange "%" coin = interest rates. */
export const RateCoin: React.FC<PropP> = ({ w = 120, color = C.orange }) => (
  <Svg vb="0 0 140 140" w={w}>
    <circle cx={70} cy={70} r={60} fill={color} {...o} />
    <circle cx={50} cy={48} r={11} fill="none" stroke="#FFE7CF" strokeWidth={8} />
    <circle cx={90} cy={92} r={11} fill="none" stroke="#FFE7CF" strokeWidth={8} />
    <line x1={92} y1={38} x2={48} y2={102} stroke="#FFE7CF" strokeWidth={9} />
  </Svg>
);

/** A paper with a red title ("LOAN", "DEBT", "MORTGAGE", "TREASURY") and scribble lines. */
export const Doc: React.FC<PropP> = ({ w = 170, label = "LOAN", color = "#FBE3DC" }) => (
  <Svg vb="0 0 200 250" w={w}>
    <path d="M20 14 L 180 14 L 180 236 L 20 236 Z" fill={color} {...o} />
    <text x={100} y={74} fontFamily={MARKER} fontSize={label.length > 5 ? 34 : 52} textAnchor="middle" fill={C.red}>{label}</text>
    {[110, 140, 170].map((y, i) => <path key={i} d={`M42 ${y} q 15 -12 30 0 t 30 0 t 30 0 t 30 0`} fill="none" stroke={C.ink} strokeWidth={4} />)}
    <path d="M110 206 q 10 -16 20 0 t 20 0" fill="none" stroke={C.ink} strokeWidth={4} />
  </Svg>
);

export const Briefcase: React.FC<PropP> = ({ w = 200, color = "#6E4A2E" }) => (
  <Svg vb="0 0 240 190" w={w}>
    <path d="M90 40 L 90 20 L 150 20 L 150 40" fill="none" {...o} />
    <rect x={14} y={40} width={212} height={140} rx={14} fill={color} {...o} />
    <line x1={14} y1={96} x2={226} y2={96} {...o} strokeWidth={5} />
    <rect x={104} y={86} width={32} height={22} fill={C.gold} {...o} strokeWidth={4} />
  </Svg>
);

export const PriceTag: React.FC<PropP> = ({ w = 160, label = "$$$", color = C.gold }) => (
  <Svg vb="0 0 220 120" w={w}>
    <path d="M60 14 L 206 14 L 206 106 L 60 106 L 14 60 Z" fill={color} {...o} />
    <circle cx={48} cy={60} r={9} fill="#fff" {...o} strokeWidth={4} />
    <text x={136} y={80} fontFamily={MARKER} fontSize={56} textAnchor="middle" fill={C.red}>{label}</text>
  </Svg>
);

export const Newspaper: React.FC<PropP> = ({ w = 220, label = "NEWS" }) => (
  <Svg vb="0 0 240 180" w={w}>
    <path d="M14 20 L 226 10 L 230 166 L 18 172 Z" fill={C.paper} {...o} />
    <text x={150} y={70} fontFamily={MARKER} fontSize={46} textAnchor="middle" fill={C.ink} transform="rotate(-3 150 70)">{label}</text>
    <rect x={36} y={40} width={60} height={50} fill="#D9D3C2" {...o} strokeWidth={4} />
    {[106, 126, 146].map((y, i) => <path key={i} d={`M36 ${y} q 12 -8 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0`} fill="none" stroke={C.ink} strokeWidth={3.5} />)}
  </Svg>
);

export const Chain: React.FC<PropP & { ball?: boolean }> = ({ w = 260, ball = true, label = "%" }) => (
  <Svg vb="0 0 300 140" w={w}>
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={150 + i * 34} cy={70} rx={22} ry={12} fill="none" stroke="#777" strokeWidth={9} />)}
    {ball && <><circle cx={70} cy={70} r={60} fill={C.orange} {...o} /><text x={70} y={92} fontFamily={MARKER} fontSize={66} textAnchor="middle" fill="#FFE7CF">{label}</text></>}
  </Svg>
);

/** Green pie chart (e.g. share of something). pct 0-100, animated by p (0-1). */
export const Pie: React.FC<PropP & { pct: number; p?: number; a?: string; b?: string }> = ({ w = 380, pct, p = 1, a = C.green, b = "#E8E63A" }) => {
  const ang = (pct / 100) * 360 * p;
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const x = 150 + 130 * Math.cos(rad(ang)), y = 150 + 130 * Math.sin(rad(ang));
  return (
    <Svg vb="0 0 300 300" w={w}>
      <circle cx={150} cy={150} r={130} fill={b} />
      {ang > 0.5 && <path d={`M150 150 L 150 20 A 130 130 0 ${ang > 180 ? 1 : 0} 1 ${x} ${y} Z`} fill={a} />}
    </Svg>
  );
};

/** Green chalkboard with a brown frame and handwritten white text (writes on from left). */
export const Chalkboard: React.FC<{ w?: number; text?: string; at?: number; dur?: number; size?: number }> = ({ w = 820, text = "", at = 0.1, dur = 0.6, size = 84 }) => {
  const p = useProg(at, dur, Easing.linear);
  return (
    <div style={{ width: w, height: w * 0.62, background: C.board, border: `${w * 0.035}px solid ${C.brown}`, outline: `${STROKE}px solid ${C.ink}`, boxShadow: `inset 0 0 0 ${STROKE - 2}px ${C.ink}`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
      <div style={{ fontFamily: HAND, fontSize: size, color: "#F4F4EE", clipPath: `inset(-20% ${100 - p * 100}% -20% 0)`, textAlign: "center", lineHeight: 1.1, padding: 30 }}>{text}</div>
    </div>
  );
};

/** Plain whiteboard with red marker text: "60 / 40", "2/3", formulas. */
export const Whiteboard: React.FC<{ w?: number; text?: string; at?: number; color?: string; size?: number }> = ({ w = 700, text = "", at = 0.1, color = C.red, size = 120 }) => {
  const p = useProg(at, 0.5, Easing.linear);
  return (
    <div style={{ width: w, height: w * 0.68, background: "#fff", border: `${STROKE}px solid ${C.ink}`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
      <div style={{ fontFamily: MARKER, fontSize: size, color, clipPath: `inset(-20% ${100 - p * 100}% -20% 0)` }}>{text}</div>
      <div style={{ position: "absolute", bottom: 14, right: 40, width: 110, height: 16, background: "#3B5BA9", borderRadius: 8, border: `3px solid ${C.ink}` }} />
    </div>
  );
};

/** Speech / thought bubble with hand lettering. tail: where the tail points (bl, br, b, l, r). */
export const Bubble: React.FC<{ text: string; w?: number; tail?: "bl" | "br" | "l" | "r"; size?: number; font?: string }> = ({ text, w = 360, tail = "bl", size = 46, font = HAND }) => {
  const tails: Record<string, string> = { bl: "M80 150 L 30 230 L 140 160", br: "M220 150 L 270 230 L 160 160", l: "M30 80 L -40 120 L 40 110", r: "M270 80 L 340 120 L 260 110" };
  return (
    <div style={{ position: "relative", width: w }}>
      <svg viewBox="-50 -10 400 260" width={w} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <ellipse cx={150} cy={90} rx={150} ry={85} fill="#fff" {...o} strokeWidth={5} />
        <path d={tails[tail]} fill="#fff" {...o} strokeWidth={5} />
        <ellipse cx={150} cy={90} rx={146} ry={81} fill="#fff" />
      </svg>
      <div style={{ position: "relative", height: w * 0.6, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: font, fontSize: size, lineHeight: 1.05, padding: "0 12%", color: C.ink }}>{text}</div>
    </div>
  );
};

// ---------------------------------------------------------------- marks: arrows, boxes, circles, hand text
/** Hand-drawn trend arrow (zigzag) that draws itself. up = green-ish rise, down = red fall. */
export const TrendArrow: React.FC<{ at?: number; dur?: number; dir?: "up" | "down"; color?: string; w?: number; jag?: number }> = ({ at = 0, dur = 0.6, dir = "up", color, w = 700, jag = 4 }) => {
  const p = useProg(at, dur);
  const col = color ?? (dir === "up" ? C.green : C.red);
  const pts: number[][] = [];
  for (let i = 0; i <= jag; i++) {
    const t = i / jag;
    const x = 20 + t * 560;
    const yb = dir === "up" ? 380 - t * 330 : 50 + t * 330;
    pts.push([x, yb + (i % 2 === 1 && i < jag ? (dir === "up" ? 45 : -45) : 0)]);
  }
  const d = "M" + pts.map((q) => q.join(" ")).join(" L ");
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  const ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
  const head = (s: number) => `M${last[0] - 70 * Math.cos(ang - s)} ${last[1] - 70 * Math.sin(ang - s)} L ${last[0]} ${last[1]} L ${last[0] - 70 * Math.cos(ang + s)} ${last[1] - 70 * Math.sin(ang + s)}`;
  return (
    <Svg vb="0 0 620 430" w={w}>
      <path d={d} fill="none" stroke={col} strokeWidth={16} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      {p > 0.97 && <path d={head(0.5)} fill="none" stroke={col} strokeWidth={16} />}
    </Svg>
  );
};

/** Straight hand-drawn arrow from (x1,y1) to (x2,y2) in frame pixels, draws on. Slight curve for the hand feel. */
export const PenArrow: React.FC<{ from: [number, number]; to: [number, number]; at?: number; dur?: number; color?: string; width?: number; bend?: number }> = ({ from, to, at = 0, dur = 0.35, color = C.red, width = 10, bend = 0.12 }) => {
  const p = useProg(at, dur);
  const [x1, y1] = from, [x2, y2] = to;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const ang = Math.atan2(y2 - my, x2 - mx);
  const hl = 26 + width * 2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="100%" height="100%" style={{ overflow: "visible" }}>
        <path d={`M${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {p > 0.95 && <path d={`M${x2 - hl * Math.cos(ang - 0.5)} ${y2 - hl * Math.sin(ang - 0.5)} L ${x2} ${y2} L ${x2 - hl * Math.cos(ang + 0.5)} ${y2 - hl * Math.sin(ang + 0.5)}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </AbsoluteFill>
  );
};

/** Thin red rectangle around a number/cell (frame px). Draws on clockwise. */
export const RedBox: React.FC<{ x: number; y: number; w: number; h: number; at?: number; color?: string; width?: number }> = ({ x, y, w, h, at = 0, color = C.red, width = 4 }) => {
  const p = useProg(at, 0.25);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="100%" height="100%"><rect x={x} y={y} width={w} height={h} fill="none" stroke={color} strokeWidth={width} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /></svg>
    </AbsoluteFill>
  );
};

/** Hand-drawn ellipse around something (frame px). */
export const RedCircle: React.FC<{ cx: number; cy: number; rx: number; ry: number; at?: number; color?: string; width?: number }> = ({ cx, cy, rx, ry, at = 0, color = C.red, width = 5 }) => {
  const p = useProg(at, 0.35);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="100%" height="100%"><path d={`M${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx * 0.95} ${cy - ry * 0.25}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} transform={`rotate(-8 ${cx} ${cy})`} /></svg>
    </AbsoluteFill>
  );
};

/**
 * Handwritten words that write on left→right: red callouts ("$3.10 for every $1"), labels ("*some bank*"),
 * green money text ("$200 bonus"), titles. font: MARKER (punchy) or HAND (calm).
 */
export const HandText: React.FC<{ text: string; at?: number; dur?: number; color?: string; size?: number; font?: string; rot?: number; align?: "left" | "center"; outline?: boolean }> = ({ text, at = 0, dur, color = C.red, size = 72, font = MARKER, rot = 0, align = "left", outline = false }) => {
  const d = dur ?? Math.min(0.9, 0.15 + text.length * 0.025);
  const p = useProg(at, d, Easing.linear);
  const t = useSec();
  if (t < at) return null;
  return (
    <div style={{ fontFamily: font, fontSize: size, color, transform: `rotate(${rot}deg)`, whiteSpace: "pre", lineHeight: 1.05, textAlign: align, clipPath: `inset(-30% ${100 - p * 100}% -30% -5%)`, WebkitTextStroke: outline ? `2px ${C.ink}` : undefined }}>{text}</div>
  );
};

// ---------------------------------------------------------------- source documents
export type Rect = [number, number, number, number]; // x, y, w, h in IMAGE pixels
export type Mark =
  | { kind: "hl"; rect: Rect; at: number; dur?: number; color?: string }       // highlighter wipe
  | { kind: "box"; rect: Rect; at: number; color?: string }                    // red box
  | { kind: "circle"; rect: Rect; at: number; color?: string }                 // red ellipse
  | { kind: "arrow"; to: [number, number]; from: [number, number]; at: number; color?: string } // image px
  | { kind: "text"; text: string; x: number; y: number; at: number; color?: string; size?: number }; // image px

/**
 * A real screenshot (article, report, PDF table, chart, central-bank page) on the white page.
 * The camera frames `focus` (image px) and pushes in slowly; marks are in image px so they stay glued to the text.
 * Highlights use multiply blending, so the text stays readable through the colour, exactly like a real highlighter.
 * boxes.json from scripts/shoot_page.mjs gives you the rects of any phrase on a web page.
 */
export const DocShot: React.FC<{
  src: string; imgW: number; imgH: number; focus?: Rect; push?: number; dur?: number; marks?: Mark[];
  shadow?: boolean; scroll?: number; children?: React.ReactNode;
}> = ({ src, imgW, imgH, focus = [0, 0, imgW, imgH], push = 0.05, dur = 3, marks = [], shadow = false, scroll = 0, children }) => {
  const { width, height } = useVideoConfig();
  const p = useProg(0, dur, Easing.inOut(Easing.sin));
  const [fx, fy, fw, fh] = focus;
  const base = Math.min((width * 0.86) / fw, (height * 0.86) / fh);
  const s = base * (1 + push * p);
  const cx = fx + fw / 2, cy = fy + fh / 2 + scroll * p;
  const tx = width / 2 - cx * s, ty = height / 2 - cy * s;
  return (
    <AbsoluteFill style={{ background: C.page, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: imgW, height: imgH, transform: `translate(${tx}px,${ty}px) scale(${s})`, transformOrigin: "0 0", boxShadow: shadow ? "0 6px 30px rgba(0,0,0,0.18)" : undefined }}>
        <Img src={src.startsWith("http") ? src : staticFile(src)} style={{ width: imgW, height: imgH, display: "block" }} />
        <svg width={imgW} height={imgH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {marks.map((m, i) => <DocMark key={i} m={m} s={s} />)}
        </svg>
      </div>
      {children}
    </AbsoluteFill>
  );
};

const DocMark: React.FC<{ m: Mark; s: number }> = ({ m, s }) => {
  const dur = m.kind === "hl" ? m.dur ?? 0.45 : m.kind === "arrow" ? 0.35 : 0.3;
  const p = useProg(m.at, dur, m.kind === "hl" ? Easing.linear : Easing.out(Easing.cubic));
  const t = useSec();
  if (t < m.at) return null;
  const sw = (px: number) => px / s; // keep marks the same thickness on screen whatever the zoom
  if (m.kind === "hl") {
    const [x, y, w, h] = m.rect;
    return <rect x={x - 2} y={y - h * 0.08} width={(w + 4) * p} height={h * 1.16} fill={m.color ?? C.hlYellow} style={{ mixBlendMode: "multiply" }} />;
  }
  if (m.kind === "box") {
    const [x, y, w, h] = m.rect;
    return <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} fill="none" stroke={m.color ?? C.red} strokeWidth={sw(4)} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
  }
  if (m.kind === "circle") {
    const [x, y, w, h] = m.rect;
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2 + 16, ry = h / 2 + 12;
    return <path d={`M${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx * 0.95} ${cy - ry * 0.3}`} fill="none" stroke={m.color ?? C.red} strokeWidth={sw(5)} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
  }
  if (m.kind === "arrow") {
    const [x1, y1] = m.from, [x2, y2] = m.to;
    const ang = Math.atan2(y2 - y1, x2 - x1), hl = sw(40);
    return (
      <g stroke={m.color ?? C.red} strokeWidth={sw(10)} strokeLinecap="round" fill="none">
        <path d={`M${x1} ${y1} L ${x2} ${y2}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {p > 0.95 && <path d={`M${x2 - hl * Math.cos(ang - 0.5)} ${y2 - hl * Math.sin(ang - 0.5)} L ${x2} ${y2} L ${x2 - hl * Math.cos(ang + 0.5)} ${y2 - hl * Math.sin(ang + 0.5)}`} />}
      </g>
    );
  }
  return (
    <foreignObject x={m.x} y={m.y} width={4000} height={1000} style={{ overflow: "visible" }}>
      <div style={{ fontFamily: MARKER, fontSize: sw(m.size ?? 64), color: m.color ?? C.red, whiteSpace: "pre", clipPath: `inset(-30% ${100 - Math.min(1, p * 1.2) * 100}% -30% 0)` }}>{m.text}</div>
    </foreignObject>
  );
};

/** Dark news-search card (headline + source line + thumbnail), stacked 2-4 at once = "everyone is talking about it". */
export const NewsCard: React.FC<{ source: string; title: string; sub?: string; ago?: string; thumb?: string; w?: number }> = ({ source, title, sub, ago = "2 hours ago", thumb, w = 760 }) => (
  <div style={{ width: w, background: "#1F2125", color: "#E8EAED", borderRadius: 14, padding: "22px 26px", display: "flex", gap: 22, fontFamily: "Arial, Helvetica, sans-serif", boxShadow: "0 6px 20px rgba(0,0,0,0.25)" }}>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 22, color: "#BDC1C6", marginBottom: 8 }}>{source}</div>
      <div style={{ fontSize: 32, color: "#8AB4F8", lineHeight: 1.2 }}>{title}</div>
      {sub && <div style={{ fontSize: 22, color: "#BDC1C6", marginTop: 10, lineHeight: 1.3 }}>{sub}</div>}
      <div style={{ fontSize: 20, color: "#9AA0A6", marginTop: 10 }}>{ago}</div>
    </div>
    {thumb && <Img src={staticFile(thumb)} style={{ width: 150, height: 150, objectFit: "cover", borderRadius: 10 }} />}
  </div>
);

/** Definition card: term, pronunciation, plain-English meaning, doodle on the left. Your own design, no third-party logo. */
export const DefinitionCard: React.FC<{ term: string; say?: string; meaning: string; icon?: React.ReactNode; w?: number; color?: string }> = ({ term, say, meaning, icon, w = 820, color = C.cardBlue }) => (
  <div style={{ width: w, height: w * 0.62, background: color, display: "flex", alignItems: "center", padding: 40, gap: 30, boxSizing: "border-box", fontFamily: "Arial, Helvetica, sans-serif", color: "#0E1A2B" }}>
    <div style={{ width: "38%", display: "flex", justifyContent: "center" }}>{icon}</div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: w * 0.062, fontWeight: 700 }}>{term}</div>
      {say && <div style={{ fontSize: w * 0.03, fontStyle: "italic", margin: "6px 0 18px" }}>[{say}]</div>}
      <div style={{ fontSize: w * 0.037, lineHeight: 1.3 }}>{meaning}</div>
    </div>
  </div>
);

/**
 * Reaction insert: a short clip or still in a box with a bold white caption (outlined), the way the channel
 * drops a 1-2 s movie/meme moment beside the narrator. Only use footage you have the rights to.
 */
export const ReactionCard: React.FC<{ src: string; caption?: string; w?: number; video?: boolean; startFrom?: number }> = ({ src, caption, w = 640, video = false, startFrom = 0 }) => (
  <div style={{ position: "relative", width: w, height: w * 0.5625, background: "#000", overflow: "hidden" }}>
    {video ? <OffthreadVideo src={staticFile(src)} startFrom={startFrom} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
    {caption && <div style={{ position: "absolute", bottom: 18, width: "100%", textAlign: "center", fontFamily: "Impact, Arial Black, sans-serif", fontSize: w * 0.055, color: "#fff", WebkitTextStroke: "2px #000" }}>{caption}</div>}
  </div>
);

/** Sponsor read: a yellow progress bar along the bottom edge for the whole segment (viewers can see how long it lasts). */
export const SponsorBar: React.FC<{ start: number; end: number; color?: string; h?: number }> = ({ start, end, color = "#E8E52E", h = 14 }) => {
  const t = useSec();
  if (t < start || t > end) return null;
  const p = (t - start) / (end - start);
  return <div style={{ position: "absolute", left: 0, bottom: 0, height: h, width: `${p * 100}%`, background: color }} />;
};

/** End screen: hand-drawn subscribe circle + video slot + a list of supporters (members/patrons) in hand lettering. */
export const EndScreen: React.FC<{ channel: string; names?: string[]; clubName?: string }> = ({ channel, names = [], clubName = "the inner circle" }) => (
  <AbsoluteFill style={{ background: C.page }}>
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      <circle cx={240} cy={240} r={150} fill="none" stroke={C.ink} strokeWidth={5} />
      <rect x={110} y={470} width={760} height={420} fill="none" stroke={C.ink} strokeWidth={5} />
    </svg>
    <div style={{ position: "absolute", left: 430, top: 150, fontFamily: HAND, fontSize: 60 }}>Subscribe for more</div>
    <div style={{ position: "absolute", left: 430, top: 225, fontFamily: HAND, fontSize: 84, fontWeight: 700 }}>{channel}</div>
    {names.length > 0 && (
      <div style={{ position: "absolute", left: 1150, top: 300, fontFamily: HAND, fontSize: 46, lineHeight: 1.25 }}>
        <div style={{ fontSize: 56, marginBottom: 14 }}>{clubName}</div>
        {names.map((n) => <div key={n}>{n}</div>)}
      </div>
    )}
  </AbsoluteFill>
);

/** Photo of a real person/place, cut out or framed, with a tiny "Source: ..." credit underneath (the channel credits every photo). */
export const PhotoCredit: React.FC<{ src: string; w: number; credit?: string; round?: boolean }> = ({ src, w, credit, round }) => (
  <div style={{ width: w }}>
    <Img src={staticFile(src)} style={{ width: w, borderRadius: round ? "50%" : 0, display: "block" }} />
    {credit && <div style={{ fontFamily: "Arial, sans-serif", fontSize: 16, color: "#555", marginTop: 4 }}>Source: {credit}</div>}
  </div>
);

/** Flat image prop (AI-generated or drawn doodle PNG with transparent or white background). */
export const Sticker: React.FC<{ src: string; w: number }> = ({ src, w }) => <Img src={staticFile(src)} style={{ width: w, display: "block" }} />;
