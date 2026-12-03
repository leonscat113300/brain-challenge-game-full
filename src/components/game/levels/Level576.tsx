"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 576 — One Draw, Three Truths («یک برداشت، سه نتیجه»). DOCX:     */
/* «سه جعبه داریم؛ یکی طلا، یکی نقره و یکی خالی است. تمام برچسب‌ها      */
/* اشتباه‌اند. جعبه طلا را پیدا کن.» Solution: draw ONE object from the */
/* crate tagged «طلا و نقره» — its true content is exposed by the draw, */
/* and the two leftover contents then have exactly ONE label-consistent */
/* placement across the other two crates, deducing the whole layout.    */
/* Mechanic: One-Draw Inference Cascade (special).                      */
/* SCENE: wooden vault room (#2B2318 outer, #3A2E1F inner frame with    */
/* gold #E0A62B stroke). Three 160×140 wooden crates at x 200/450/700   */
/* (y center 225) stand on a shelf plank (y=310), each wearing a FALSE  */
/* label plate: «طلا» (gold border), «نقره» (silver border), «طلا و     */
/* نقره» (two-tone dual gradient border). Flickering wall torches       */
/* (l576-flame), wall sparkles, crate shadows, and a reveal pedestal at */
/* (450,395) where the drawn object lands. Contents are a RANDOM        */
/* permutation of {gold, silver, empty} honoring the lies (crate0≠gold, */
/* crate1≠silver; the «طلا و نقره» tag can never equal one content) —   */
/* regenerated on every ambiguous outcome, never hardcoded.             */
/* INTERACTION: ONE draw per shuffle — tap a crate → it shakes          */
/* (l576-shake) + whoosh, and its object flies to the pedestal          */
/* (l576-fly .7s): a gold/silver coin with star emblem, or a gray dust  */
/* puff + «خالی بود!» when empty. The inference engine then enumerates  */
/* both assignments of the two leftover contents: if both are           */
/* label-valid → ambiguous (mistake toast «از این جعبه فقط یک احتمال    */
/* حذف می‌شود…» + auto reshuffle after 1400ms with l576-shuffle blur);  */
/* if exactly one survives → cascade: golden connector lines draw from  */
/* the pedestal to the other crates (l576-draw, pathLength=1) and every */
/* false plate flips (l576-flipOut/flipIn) into its color-coded TRUE    */
/* chip (gold/silver/empty) with a green check, sfx.pop per flip        */
/* (stagger 500ms). The prompt chip switches to «حالا جعبهٔ طلا را لمس   */
/* کن» and tapping the true gold crate fires gold rays (l576-rays) +    */
/* win; a wrong crate there → «این جعبه طلا نیست!». Drawing the «طلا و  */
/* نقره» crate ALWAYS determines; crates 0/1 may be ambiguous depending */
/* on the shuffle — the check is fully generic. Taps during the fly/    */
/* cascade/reshuffle windows are silently ignored.                      */
/* onProgress(.5) on first draw, .8 when the cascade completes.         */
/* hintPulse: the third crate («طلا و نقره») (l576-hint).               */
/* DIFFERS from L506 (world 53) mislabeled boxes with per-box peeks and */
/* draggable label chips: NO chip dragging here — a single strategic    */
/* draw triggers an automatic inference cascade that flips all three    */
/* labels to the truth (one draw → three truths).                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#2A5C5A", "#E0A62B", "#FFD154", "#B0BEC5"];

type Content = "gold" | "silver" | "empty";
/** false → lying plate ; "out" → plate flipping away ; "anim"/"static" → true chip */
type Plate = false | "out" | "anim" | "static";
type Lines = "none" | "anim" | "static";

const ALL_CONTENTS: Content[] = ["gold", "silver", "empty"];
const CRATE_X = [200, 450, 700];
const CRATE_Y = 225; // crate centers
const TRAY = { x: 450, y: 372 }; // where the drawn object rests (pedestal top)
const SOLVED_CONTENTS: Content[] = ["silver", "empty", "gold"];

const LABELS: Array<{ fa: string; en: string; border: string; fs: number; fsEn: number }> = [
  { fa: "طلا", en: "Gold", border: "#E0A62B", fs: 24, fsEn: 24 },
  { fa: "نقره", en: "Silver", border: "#B0BEC5", fs: 24, fsEn: 24 },
  { fa: "طلا و نقره", en: "Gold & Silver", border: "url(#l576-dual)", fs: 16, fsEn: 14 },
];
const CONTENT_FA: Record<Content, string> = { gold: "طلا", silver: "نقره", empty: "خالی" };
const CONTENT_EN: Record<Content, string> = { gold: "Gold", silver: "Silver", empty: "Empty" };
const CHIP: Record<Content, { bg: string; color: string; stroke: string }> = {
  gold: { bg: "#FFE792", color: "#8a6d00", stroke: "#C9A227" },
  silver: { bg: "#ECEFF1", color: "#37474f", stroke: "#90A4AE" },
  empty: { bg: "#EFEBE9", color: "#5d4037", stroke: "#8D6E63" },
};

const NOT_GOLD = { fa: "این جعبه طلا نیست!", en: "That's not the gold box!" };
const AMBIGUOUS = {
  fa: "از این جعبه فقط یک احتمال حذف می‌شود؛ برچسب «طلا و نقره» را امتحان کن!",
  en: "That draw only rules out one option; try the 'gold & silver' box!",
};

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

/** Label lies: crate 0 is NOT gold, crate 1 is NOT silver; the «طلا و نقره»
 *  tag can never equal a single content, so crate 2 is never violated. */
function violates(i: number, c: Content): boolean {
  return (i === 0 && c === "gold") || (i === 1 && c === "silver");
}

/** Random permutation of {gold, silver, empty} satisfying both lies
 *  (retry loop); `prev` forces a genuinely different reshuffle. */
function randomContents(prev?: Content[]): Content[] {
  for (;;) {
    const arr = [...ALL_CONTENTS];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (violates(0, arr[0]) || violates(1, arr[1])) continue;
    if (prev && arr.every((c, i) => c === prev[i])) continue;
    return arr;
  }
}

/** After drawing `box` and revealing `r`, the two remaining contents must be
 *  placed on the two remaining crates — try both orders, keep only orders
 *  that break no label. Exactly one survivor → the layout is deduced. */
function inferAfterDraw(box: number, r: Content): { determined: boolean; truth: (Content | null)[] } {
  const rest = ALL_CONTENTS.filter((c) => c !== r);
  const rem = [0, 1, 2].filter((i) => i !== box);
  const optA: Record<number, Content> = { [rem[0]]: rest[0], [rem[1]]: rest[1] };
  const optB: Record<number, Content> = { [rem[0]]: rest[1], [rem[1]]: rest[0] };
  const okA = !violates(rem[0], optA[rem[0]]) && !violates(rem[1], optA[rem[1]]);
  const okB = !violates(rem[0], optB[rem[0]]) && !violates(rem[1], optB[rem[1]]);
  if (okA === okB) return { determined: false, truth: [null, null, null] };
  const pick = okA ? optA : optB;
  return { determined: true, truth: [0, 1, 2].map((i) => (i === box ? r : pick[i])) };
}

export default function Level576({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [contents, setContents] = useState<Content[]>(() => (solved ? SOLVED_CONTENTS : randomContents()));
  const contentsRef = useRef<Content[]>(contents);
  const [drawnBox, setDrawnBox] = useState<number | null>(() => (solved ? 2 : null));
  const drawnBoxRef = useRef<number | null>(drawnBox);
  const [reveal, setReveal] = useState<Content | null>(() => (solved ? "gold" : null));
  const startedSolvedRef = useRef(solved);
  const [shaking, setShaking] = useState<number | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const [lines, setLines] = useState<Lines>(() => (solved ? "static" : "none"));
  const [plateShown, setPlateShown] = useState<Plate[]>(() =>
    solved ? ["static", "static", "static"] : [false, false, false]
  );
  const [identify, setIdentify] = useState(() => solved);
  const [goldBurst, setGoldBurst] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everDrawnRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  /** One label plate flips away, then the true chip pops in + sfx.pop. */
  function flipPlate(i: number) {
    setPlateShown((p) => p.map((v, idx) => (idx === i && v === false ? "out" : v)));
    timers.current.push(
      window.setTimeout(() => {
        setPlateShown((p) => p.map((v, idx) => (idx === i ? "anim" : v)));
        sfx.pop();
      }, 300)
    );
  }

  /** Determined path: connector lines draw, all three truth plates flip. */
  function startCascade(box: number) {
    const rem = [0, 1, 2].filter((i) => i !== box);
    setLines("anim");
    flipPlate(box); // the drawn crate's truth is known directly
    timers.current.push(window.setTimeout(() => flipPlate(rem[0]), 500));
    timers.current.push(window.setTimeout(() => flipPlate(rem[1]), 1000));
    timers.current.push(
      window.setTimeout(() => {
        onProgress(0.8);
        setIdentify(true);
      }, 1500)
    );
  }

  /** Ambiguous draw → fresh layout, everything reset, draw allowed again. */
  function reshuffle() {
    const next = randomContents(contentsRef.current);
    contentsRef.current = next;
    setContents(next);
    drawnBoxRef.current = null;
    setDrawnBox(null);
    setReveal(null);
    setLines("none");
    setPlateShown([false, false, false]);
    setShuffling(true);
    sfx.tick();
    timers.current.push(window.setTimeout(() => setShuffling(false), 700));
  }

  function drawFrom(k: number) {
    if (!everDrawnRef.current) {
      everDrawnRef.current = true;
      onProgress(0.5);
    }
    drawnBoxRef.current = k;
    setDrawnBox(k);
    setShaking(k);
    sfx.whoosh();
    timers.current.push(
      window.setTimeout(() => {
        setShaking(null);
        const r = contentsRef.current[k];
        setReveal(r);
        const inf = inferAfterDraw(k, r);
        if (inf.determined) {
          timers.current.push(window.setTimeout(() => startCascade(k), 700)); // after l576-fly
        } else {
          timers.current.push(window.setTimeout(() => wrong(AMBIGUOUS), 700));
          timers.current.push(window.setTimeout(() => reshuffle(), 2100)); // 1400ms after the mistake
        }
      }, 380)
    );
  }

  function tapCrate(k: number) {
    if (solved || celebrate) return;
    if (shuffling) return; // silent guard while the crates blur-reshuffle
    if (drawnBoxRef.current === null) {
      drawFrom(k); // the single strategic draw
      return;
    }
    if (!identify) return; // flying / cascading / ambiguous-pending → ignore silently
    if (contentsRef.current[k] === "gold") {
      setGoldBurst(true);
      win();
    } else {
      wrong(NOT_GOLD);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const goldIdx = contents.indexOf("gold");
  const remBoxes = [0, 1, 2].filter((i) => i !== drawnBox);
  const coinFx = drawnBox !== null ? CRATE_X[drawnBox] - TRAY.x : 0;
  const coinFy = CRATE_Y - 78 - TRAY.y;
  const chipText = identify
    ? fa
      ? "حالا جعبهٔ طلا را لمس کن"
      : "Now tap the gold box"
    : fa
      ? "همهٔ برچسب‌ها اشتباه‌اند؛ فقط یک برداشت داری. جعبهٔ طلا را پیدا کن"
      : "All labels are wrong; you may draw only once. Find the gold box";

  return (
    <Scene bg="#2B2318">
      <style>{`
        @keyframes l576-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l576-flame { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(1.2); } }
        @keyframes l576-deco { 0%,100% { opacity: .18; } 50% { opacity: .6; } }
        @keyframes l576-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(7px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(5px); } }
        @keyframes l576-fly { 0% { transform: translate(var(--fx, 0px), var(--fy, 0px)) scale(.5); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(0, 0) scale(1); opacity: 1; } }
        @keyframes l576-dust { 0% { opacity: 0; transform: translateY(6px) scale(.6); } 30% { opacity: .85; } 100% { opacity: 0; transform: translateY(-14px) scale(1.15); } }
        @keyframes l576-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes l576-flipOut { from { transform: scaleY(1); } to { transform: scaleY(0); } }
        @keyframes l576-flipIn { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        @keyframes l576-rays { 0% { transform: scale(.4); opacity: 0; } 35% { opacity: .95; } 100% { transform: scale(1.25); opacity: .55; } }
        @keyframes l576-glow { 0%,100% { opacity: .45; } 50% { opacity: .9; } }
        @keyframes l576-shuffle { 0%,100% { filter: blur(0); opacity: 1; transform: translateX(0); } 30% { filter: blur(4px); opacity: .35; transform: translateX(-9px); } 55% { filter: blur(5px); opacity: .3; transform: translateX(9px); } 80% { filter: blur(2px); opacity: .7; transform: translateX(-4px); } }
      `}</style>

      {/* wooden vault room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="l576-dual" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0.5" stopColor="#E0A62B" />
              <stop offset="0.5" stopColor="#B0BEC5" />
            </linearGradient>
            <filter id="l576-lineGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#FFD154" floodOpacity="0.8" />
            </filter>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3A2E1F" stroke="#E0A62B" strokeWidth="7" />

          {/* wall sparkles */}
          {[
            [150, 78],
            [340, 62],
            [560, 62],
            [752, 80],
          ].map(([sx, sy], i) => (
            <path
              key={`sp${i}`}
              d={`M ${sx} ${sy - 7} L ${sx + 5} ${sy} L ${sx} ${sy + 7} L ${sx - 5} ${sy} Z`}
              fill="#E0A62B"
              opacity="0.5"
              style={{ animation: `l576-deco ${2.1 + i * 0.35}s ease-in-out infinite` }}
            />
          ))}

          {/* wall torches */}
          {[62, 838].map((tx, i) => (
            <g key={`torch${i}`}>
              <circle cx={tx} cy={148} r={17} fill="rgba(255,183,77,.22)" />
              <rect x={tx - 7} y={150} width={14} height={22} rx={4} fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="2.5" />
              <path
                d={`M ${tx} 128 C ${tx + 9} 138 ${tx + 11} 147 ${tx} 154 C ${tx - 11} 147 ${tx - 9} 138 ${tx} 128 Z`}
                fill="#FFB74D"
                stroke="#E8935C"
                strokeWidth="3"
                style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: `l576-flame ${1 + i * 0.17}s ease-in-out infinite` }}
              />
              <path d={`M ${tx} 140 C ${tx + 5} 145 ${tx + 6} 149 ${tx} 152 C ${tx - 6} 149 ${tx - 5} 145 ${tx} 140 Z`} fill="#FFE082" />
            </g>
          ))}

          {/* shelf plank + brackets */}
          <rect x="30" y="305" width="840" height="13" rx="6" fill="#6B4A2B" stroke="#4E3620" strokeWidth="2.5" />
          {[100, 800].map((bx) => (
            <path key={`br${bx}`} d={`M ${bx - 9} 318 L ${bx + 9} 318 L ${bx + 3} 338 L ${bx - 3} 338 Z`} fill="#5A3E22" stroke="#4E3620" strokeWidth="2" />
          ))}

          {/* reveal pedestal */}
          <rect x="390" y="379" width="120" height="34" rx="10" fill="#6B4A2B" stroke="#4E3620" strokeWidth="3" />
          <rect x="398" y="383" width="104" height="8" rx="4" fill="#8C5A2B" opacity="0.85" />

          {/* crate shadows */}
          {CRATE_X.map((cx) => (
            <ellipse key={`sh${cx}`} cx={cx} cy="312" rx="76" ry="8" fill="rgba(0,0,0,.28)" />
          ))}

          {/* gold rays behind the true gold crate (win burst / solved glow) */}
          {frozen && goldIdx >= 0 && (
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: goldBurst ? "l576-rays .8s ease-out both" : "l576-glow 2.2s ease-in-out infinite" }}>
              <circle cx={CRATE_X[goldIdx]} cy={CRATE_Y} r="94" fill="#FFD154" opacity="0.22" />
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i * Math.PI) / 4 - Math.PI / 8;
                const gx = CRATE_X[goldIdx];
                const r1 = 86;
                const r2 = 128;
                const w = 0.16;
                return (
                  <path
                    key={`ray${i}`}
                    d={`M ${gx + Math.cos(a - w) * r1} ${CRATE_Y + Math.sin(a - w) * r1} L ${gx + Math.cos(a) * r2} ${CRATE_Y + Math.sin(a) * r2} L ${gx + Math.cos(a + w) * r1} ${CRATE_Y + Math.sin(a + w) * r1} Z`}
                    fill="#FFD154"
                    opacity="0.85"
                  />
                );
              })}
            </g>
          )}

          {/* the three mislabeled crates */}
          {CRATE_X.map((cx, i) => {
            const anim = shaking === i ? "l576-shake .38s ease-in-out" : shuffling ? "l576-shuffle .65s ease-in-out" : undefined;
            return (
              <g key={`crate${i}`}>
                <g style={anim ? { transformBox: "fill-box", transformOrigin: "center", animation: anim } : undefined}>
                  <rect x={cx - 80} y={CRATE_Y - 70} width="160" height="140" rx="10" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="5" />
                  {[-35, 0, 35].map((dy) => (
                    <line key={`pl${i}-${dy}`} x1={cx - 76} y1={CRATE_Y + dy} x2={cx + 76} y2={CRATE_Y + dy} stroke="#6B4A2B" strokeWidth="3" opacity="0.7" />
                  ))}
                  <line x1={cx - 72} y1={CRATE_Y - 62} x2={cx + 72} y2={CRATE_Y + 62} stroke="#6B4A2B" strokeWidth="7" opacity="0.45" />
                  <line x1={cx + 72} y1={CRATE_Y - 62} x2={cx - 72} y2={CRATE_Y + 62} stroke="#6B4A2B" strokeWidth="7" opacity="0.45" />
                  <rect x={cx - 80} y={CRATE_Y - 70} width="18" height="140" rx="8" fill="#7A4E24" stroke="#6B4A2B" strokeWidth="3" />
                  <rect x={cx + 62} y={CRATE_Y - 70} width="18" height="140" rx="8" fill="#7A4E24" stroke="#6B4A2B" strokeWidth="3" />
                  <rect x={cx - 80} y={CRATE_Y - 70} width="160" height="18" rx="8" fill="#A9703A" stroke="#6B4A2B" strokeWidth="3" />

                  {/* lying label plate */}
                  {(plateShown[i] === false || plateShown[i] === "out") && (
                    <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: plateShown[i] === "out" ? "l576-flipOut .3s ease-in both" : undefined }}>
                      <rect x={cx - 60} y={CRATE_Y - 24} width="120" height="48" rx="9" fill="#F5E9D4" stroke={LABELS[i].border} strokeWidth="4" />
                      <text x={cx} y={CRATE_Y + 2} textAnchor="middle" dominantBaseline="central" fontSize={fa ? LABELS[i].fs : LABELS[i].fsEn} fontWeight={900} fill="#171310">
                        {fa ? LABELS[i].fa : LABELS[i].en}
                      </text>
                    </g>
                  )}

                  {/* flipped true-content chip */}
                  {(plateShown[i] === "anim" || plateShown[i] === "static") && (
                    <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: plateShown[i] === "anim" ? "l576-flipIn .3s ease-out both" : undefined }}>
                      <rect x={cx - 60} y={CRATE_Y - 24} width="120" height="48" rx="9" fill={CHIP[contents[i]].bg} stroke={CHIP[contents[i]].stroke} strokeWidth="4" />
                      <text x={cx - 9} y={CRATE_Y + 2} textAnchor="middle" dominantBaseline="central" fontSize={fa ? 19 : 14} fontWeight={900} fill={CHIP[contents[i]].color}>
                        {fa ? CONTENT_FA[contents[i]] : CONTENT_EN[contents[i]]}
                      </text>
                      <circle cx={cx + 38} cy={CRATE_Y} r="12" fill="#2E7D32" stroke="#1B5E20" strokeWidth="2" />
                      <path d={`M ${cx + 32} ${CRATE_Y} l 4.5 5 l 8 -9`} fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  )}
                </g>
              </g>
            );
          })}

          {/* inference connector lines (pedestal → deduced crates) */}
          {lines !== "none" &&
            remBoxes.map((i) => (
              <path
                key={`cn${i}`}
                d={`M ${TRAY.x} ${TRAY.y - 8} L ${CRATE_X[i]} ${CRATE_Y + 73}`}
                pathLength={1}
                fill="none"
                stroke="#FFD154"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.95"
                filter="url(#l576-lineGlow)"
                strokeDasharray={lines === "anim" ? 1 : undefined}
                strokeDashoffset={lines === "anim" ? 1 : undefined}
                style={lines === "anim" ? { animation: "l576-draw .5s ease-out both" } : undefined}
              />
            ))}

          {/* the drawn object resting on the pedestal */}
          {reveal !== null && (
            <g transform={`translate(${TRAY.x} ${TRAY.y})`}>
              {reveal === "empty"
                ? [
                    [-15, 4, 9],
                    [0, -5, 11],
                    [15, 5, 8],
                  ].map(([dx, dy, r], j) => (
                    <circle
                      key={`dust${j}`}
                      cx={dx}
                      cy={dy}
                      r={r}
                      fill="#B0BEC5"
                      style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l576-dust 1.1s ${j * 130}ms ease-out both` }}
                    />
                  ))
              : (
                  <g
                    style={
                      {
                        transformBox: "fill-box",
                        transformOrigin: "center",
                        "--fx": `${coinFx}px`,
                        "--fy": `${coinFy}px`,
                        animation: startedSolvedRef.current ? undefined : "l576-fly .7s cubic-bezier(.35,.1,.35,1) both",
                      } as React.CSSProperties
                    }
                  >
                    {reveal === "gold" ? (
                      <>
                        <circle r="23" fill="#E0A62B" stroke="#8a6d00" strokeWidth="4" />
                        <circle r="16" fill="none" stroke="#FFE792" strokeWidth="2.5" strokeDasharray="4 3" />
                        <path d={star(0, 0, 10)} fill="#FFE792" stroke="#C9A227" strokeWidth="2" />
                      </>
                    ) : (
                      <>
                        <circle r="23" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" />
                        <circle r="16" fill="none" stroke="#ECEFF1" strokeWidth="2.5" strokeDasharray="4 3" />
                        <path d={star(0, 0, 10)} fill="#ECEFF1" stroke="#90A4AE" strokeWidth="2" />
                      </>
                    )}
                  </g>
                )}
            </g>
          )}
        </svg>
      </div>

      {/* riddle / identify chip */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span key={identify ? "id" : "rd"} className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #E0A62B", color: "#6d5200", animation: "pop-in .35s ease both" }} dir={fa ? "rtl" : "ltr"}>
            {chipText}
          </span>
        </div>
      )}

      {/* «خالی بود!» tag under the tray */}
      {reveal === "empty" && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(430)}%`, margin: "0 auto", width: "fit-content", zIndex: 18 }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#EFEBE9", border: "2.5px solid #8D6E63", color: "#5d4037", animation: "pop-in .35s ease both" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "خالی بود!" : "It was empty!"}
          </span>
        </div>
      )}

      {/* crate tap targets */}
      {CRATE_X.map((cx, i) => (
        <button
          key={`cb${i}`}
          type="button"
          onClick={() => tapCrate(i)}
          disabled={frozen}
          aria-label={fa ? `جعبهٔ ${num(i + 1, "fa")}` : `Crate ${i + 1}`}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(cx)}%`,
            top: `${pctY(CRATE_Y)}%`,
            width: `${(160 / 900) * 96}%`,
            height: `${(140 / 460) * 82}%`,
            minWidth: 48,
            minHeight: 48,
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            borderRadius: 14,
            cursor: frozen ? "default" : "pointer",
            animation: hl && i === 2 ? "l576-hint 1.1s ease-in-out infinite" : undefined,
          }}
        />
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F2E3C4]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "یک برداشت، سه نتیجه — استنتاج کامل شد!"
              : "One draw, three truths — fully deduced!"
            : reveal
              ? fa
                ? "حالا جعبهٔ طلا را لمس کن."
                : "Now tap the gold box."
              : fa
                ? "از یکی از جعبه‌ها برداشت کن."
                : "Draw one object from one of the crates."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جعبهٔ طلا پیدا شد!" : "The gold box is found!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
