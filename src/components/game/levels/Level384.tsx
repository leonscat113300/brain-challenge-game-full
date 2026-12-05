"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 384 — The Magic Stone. DOCX: «کدام سنگ قدرت جادویی بیشتری      */
/* دارد؟» / راه‌حل: «سنگی را انتخاب کن که درخشش آن با الگوی روی کتاب     */
/* مطابقت دارد.» Mechanic: Glow Ray Pattern Book Match Pick (easy).    */
/* Cozy workshop: LEFT — an old open book on a wooden desk shows ONE   */
/* glowing pattern: 6 rays around a circle with exactly 2 LONG rays    */
/* (up-left & down-right) and 4 SHORT rays, softly pulsing. RIGHT —    */
/* three identical gray-lavender boulders on wooden stools, each with  */
/* its own radiating ray pattern: stone A = 3 long rays, stone B = the */
/* book's exact pattern (2 long at the same angles + 4 short), stone   */
/* C = 4 long rays (plus-shape). Patterns differ clearly in long-ray   */
/* count + angles so there is no ambiguity. Tapping the matching stone */
/* lifts it, floods it with gold light, sparkles burst and the wizard- */
/* cat apprentice celebrates (sfx.fanfare) → onSolved(). Wrong taps:   */
/* sfx.fail + stone shake + onMistake. Differs from L379/L380 (drag    */
/* placement): this is a pure visual-pattern PICK. hintPulse glows the */
/* correct stone.                                                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

const RAY_R0 = 22;
const RAY_LONG = 38;
const RAY_SHORT = 20;

/* stone 1 (B, correct) uses the SAME angles as the book pattern */
const STONE_LONG: number[][] = [
  [-90, 30, 150],
  [-135, 45],
  [0, 90, 180, 270],
];
const STONE_SHORT: number[][] = [
  [],
  [-75, -15, 105, 165],
  [],
];
const BOOK_LONG = [-135, 45];
const BOOK_SHORT = [-75, -15, 105, 165];
const STONE_X = [500, 670, 840];
const PENNANTS = [
  { x: 60, y: 48 }, { x: 140, y: 60 }, { x: 220, y: 68 }, { x: 300, y: 70 },
  { x: 380, y: 64 }, { x: 460, y: 56 }, { x: 540, y: 62 }, { x: 620, y: 70 },
  { x: 700, y: 68 }, { x: 780, y: 58 }, { x: 840, y: 48 },
];
const STONE_NAMES_FA = ["سنگ اول", "سنگ دوم", "سنگ سوم"];
const STONE_NAMES_EN = ["first stone", "second stone", "third stone"];

export default function Level384({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [wrongT, setWrongT] = useState(0);
  const [wrongIdx, setWrongIdx] = useState(-1);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlStone = (i: number) => hintPulse > 0 && i === 1 && picked === null && !done && !solved;

  function wrong(msgFa: string, msgEn: string, idx: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    setWrongT(Date.now());
    setWrongIdx(idx);
    onMistake({ fa: msgFa, en: msgEn });
  }

  function pickStone(i: number) {
    if (solved || doneRef.current || picked !== null) return;
    if (i === 1) {
      doneRef.current = true;
      setPicked(1);
      onProgress(0.5);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 300));
      timers.current.push(setTimeout(() => sfx.cheer(), 650));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else {
      wrong("درخشش این سنگ با کتاب جور نیست!", "This stone's glow doesn't match the book!", i);
    }
  }

  return (
    <Scene bg="#F3E8F7">
      {/* bunting garland */}
      <svg viewBox="0 0 900 110" preserveAspectRatio="none" className="pointer-events-none absolute" style={{ left: 0, right: 0, top: 0, width: "100%", height: "22%" }} aria-hidden>
        <path d="M 20 44 Q 225 86 450 52 Q 675 86 880 44" stroke="#8E7FAB" strokeWidth="3" fill="none" />
        {PENNANTS.map((p, i) => (
          <path key={i} d={`M ${p.x - 11} ${p.y} L ${p.x + 11} ${p.y} L ${p.x} ${p.y + 22} Z`} fill={["#AB47BC", "#FFD54F", "#66BB6A"][i % 3]} stroke={["#7B1FA2", "#C9A227", "#4E9455"][i % 3]} strokeWidth="2" />
        ))}
      </svg>

      {/* workshop scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* wooden floor */}
          <rect x="0" y="400" width="900" height="60" fill="#C9A87E" />
          <rect x="0" y="400" width="900" height="6" fill="#B08F62" />
          {[120, 300, 480, 660, 840].map((x) => (
            <line key={x} x1={x - 60} y1="430" x2={x + 60} y2="430" stroke="#B08F62" strokeWidth="3" opacity="0.6" />
          ))}
          {/* desk */}
          <rect x="48" y="330" width="18" height="108" rx="6" fill="#7A5B4E" stroke="#5D4037" strokeWidth="3" />
          <rect x="354" y="330" width="18" height="108" rx="6" fill="#7A5B4E" stroke="#5D4037" strokeWidth="3" />
          <rect x="58" y="340" width="304" height="88" rx="8" fill="#A17D62" stroke="#5D4037" strokeWidth="3" />
          <circle cx="210" cy="382" r="9" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
          <rect x="30" y="312" width="370" height="18" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          {/* the old open book on the desk */}
          <path d="M 92 312 L 92 244 L 200 258 L 200 318 Z" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          <path d="M 308 312 L 308 244 L 200 258 L 200 318 Z" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
          <path d="M 100 304 L 100 250 L 197 262 L 197 312 Z" fill="#FFF6DF" stroke="#D9C08A" strokeWidth="3" />
          <path d="M 300 304 L 300 250 L 203 262 L 203 312 Z" fill="#FFF6DF" stroke="#D9C08A" strokeWidth="3" />
          <path d="M 112 262 L 184 272 M 112 276 L 184 286 M 216 272 L 288 262 M 216 286 L 288 276" stroke="#E3D3A6" strokeWidth="2.5" strokeLinecap="round" />
          {/* glow + pattern on the book */}
          <circle cx="200" cy="280" r="58" fill="#FFE082" opacity="0.18" style={{ animation: "breathe 2.4s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          <g transform="translate(200 280)">
            <RaySet long={BOOK_LONG} short={BOOK_SHORT} scale={1} bright={false} idPrefix="book" />
          </g>
          {/* stools */}
          {STONE_X.map((x, i) => (
            <g key={i}>
              <line x1={x - 28} y1="354" x2={x - 40} y2="438" stroke="#6D4C41" strokeWidth="8" strokeLinecap="round" />
              <line x1={x} y1="354" x2={x} y2="438" stroke="#6D4C41" strokeWidth="8" strokeLinecap="round" />
              <line x1={x + 28} y1="354" x2={x + 40} y2="438" stroke="#6D4C41" strokeWidth="8" strokeLinecap="round" />
              <line x1={x - 32} y1="392" x2={x + 32} y2="392" stroke="#6D4C41" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx={x} cy="352" rx="46" ry="13" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
              <ellipse cx={x} cy="440" rx="40" ry="7" fill="#B08F62" opacity="0.55" />
            </g>
          ))}
        </svg>
      </div>
      {/* floor strip continuation below the svg band */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: 0, height: "16%", background: "#C9A87E" }} aria-hidden />

      {/* inert book button */}
      <button
        type="button"
        aria-label={fa ? "کتاب قدیمی جادویی" : "old magic book"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(200)}%`, top: `${pctY(282)}%`, width: "24%", minWidth: 170, aspectRatio: "220 / 90", transform: "translate(-50%, -50%)", zIndex: 8, cursor: "default" }}
      />

      {/* stones on stools (stone 1 = correct) */}
      {STONE_X.map((x, i) => (
        <button
          key={i}
          type="button"
          aria-label={fa ? STONE_NAMES_FA[i] : STONE_NAMES_EN[i]}
          disabled={solved || done || picked !== null}
          onClick={() => pickStone(i)}
          className="absolute border-none bg-transparent p-0"
          style={{
            left: `${pctX(x)}%`,
            top: `${pctY(288)}%`,
            width: "17%",
            minWidth: 104,
            transform: `translate(-50%, -50%) translateY(${picked === 1 && i === 1 ? -10 : 0}px)`,
            transition: "transform .45s cubic-bezier(.3,1.4,.5,1)",
            zIndex: picked === 1 && i === 1 ? 24 : 18,
            cursor: solved || done || picked !== null ? "default" : "pointer",
            filter: hlStone(i) || (picked === 1 && i === 1) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <span key={wrongIdx === i ? wrongT : 0} className="block" style={wrongIdx === i && wrongT ? { animation: "shake-hard .5s ease-in-out" } : undefined}>
            <StoneArt idx={i} lifted={picked === 1 && i === 1} />
          </span>
        </button>
      ))}

      {/* wizard-cat apprentice on the desk */}
      <button
        type="button"
        aria-label={fa ? "گربهٔ جادوگر" : "wizard cat"}
        onClick={() => sfx.laugh()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(352)}%`, top: `${pctY(276)}%`, width: "12%", minWidth: 74, transform: "translate(-50%, -50%)", zIndex: 14, cursor: "pointer" }}
      >
        <svg viewBox="-12 0 100 84" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.15))", animation: picked === 1 ? "bob .8s ease-in-out 3" : undefined }} aria-hidden>
          <CatArt happy={picked === 1} />
        </svg>
      </button>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span dir={fa ? "rtl" : "ltr"} className="text-sm font-black">
              {fa ? "جادو بازگشت! 🪄✨" : "Magic is back! 🪄✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* one radial ray: soft underlay + bright core */
function RayLine({ deg, len, bright }: { deg: number; len: number; bright: boolean }) {
  const rad = (deg * Math.PI) / 180;
  const x1 = RAY_R0 * Math.cos(rad);
  const y1 = RAY_R0 * Math.sin(rad);
  const x2 = (RAY_R0 + len) * Math.cos(rad);
  const y2 = (RAY_R0 + len) * Math.sin(rad);
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFE082" strokeWidth="11" strokeLinecap="round" opacity="0.4" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={bright ? "#FFE082" : "#FFD154"} strokeWidth={bright ? 9 : 7} strokeLinecap="round" />
    </g>
  );
}

/* circle + rays pattern: long and short ray angles */
function RaySet({ long, short, scale, bright, idPrefix }: { long: number[]; short: number[]; scale: number; bright: boolean; idPrefix: string }) {
  return (
    <g transform={`scale(${scale})`}>
      <circle r={RAY_R0 - 5} fill="none" stroke="#FFE082" strokeWidth="3.5" opacity="0.9" />
      {short.map((a) => (
        <RayLine key={`${idPrefix}s${a}`} deg={a} len={RAY_SHORT} bright={bright} />
      ))}
      {long.map((a) => (
        <RayLine key={`${idPrefix}l${a}`} deg={a} len={RAY_LONG} bright={bright} />
      ))}
    </g>
  );
}

/* gray-lavender boulder with its own glow pattern */
function StoneArt({ idx, lifted }: { idx: number; lifted: boolean }) {
  return (
    <svg viewBox="0 0 150 132" className="block w-full" aria-hidden>
      {lifted && <circle cx="75" cy="66" r="54" fill="#FFD154" opacity="0.3" />}
      <g transform="translate(75 66)" style={{ animation: "breathe 2.2s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }}>
        <RaySet long={STONE_LONG[idx]} short={STONE_SHORT[idx]} scale={1} bright={lifted} idPrefix={`st${idx}`} />
      </g>
      {/* boulder body */}
      <path d="M 40 110 Q 29 76 46 60 Q 60 46 84 50 Q 109 54 115 76 Q 120 95 106 110 Z" fill="#B3A8C9" stroke="#8E7FAB" strokeWidth="4" />
      <path d="M 52 66 Q 66 55 88 60" stroke="#CFC4E0" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="95" cy="90" r="5" fill="#CFC4E0" opacity="0.8" />
      {lifted &&
        [
          { x: 18, y: 20 }, { x: 132, y: 26 }, { x: 14, y: 96 }, { x: 136, y: 92 },
        ].map((p, i) => (
          <path
            key={i}
            d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z"
            transform={`translate(${p.x} ${p.y})`}
            fill="#FFE082"
            style={{ animation: `star-pop .5s ${i * 0.12}s ease both` }}
          />
        ))}
    </svg>
  );
}

/* small kawaii cat apprentice with a tiny wizard hat */
function CatArt({ happy }: { happy: boolean }) {
  return (
    <g>
      {/* curled tail (outlined, behind the body) */}
      <path d="M 24 70 Q 4 76 2 58 Q 2 46 13 48" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M 24 70 Q 4 76 2 58 Q 2 46 13 48" fill="none" stroke="#F6E7D8" strokeWidth="5" strokeLinecap="round" />
      {/* body */}
      <ellipse cx="44" cy="66" rx="24" ry="16" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="44" cy="69" rx="13" ry="9" fill="#FFF6EA" />
      {/* front paws */}
      <ellipse cx="35" cy="79" rx="6.5" ry="4" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="2.5" />
      <ellipse cx="53" cy="79" rx="6.5" ry="4" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="2.5" />
      {/* ears with inner pink */}
      <path d="M 27 25 L 22 3 L 43 13 Z" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 29 20 L 26.5 8 L 38.5 13.5 Z" fill="#F8BBD0" />
      <path d="M 61 25 L 66 3 L 45 13 Z" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 59 20 L 61.5 8 L 49.5 13.5 Z" fill="#F8BBD0" />
      {/* head */}
      <circle cx="44" cy="32" r="20" fill="#F6E7D8" stroke="#3B2E5A" strokeWidth="3" />
      {/* tiny wizard hat between the ears */}
      <path d="M 31 15 Q 47 -9 63 15 Z" fill="#7B1FA2" stroke="#5E35B1" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="47" cy="7" r="3.2" fill="#FFD154" />
      {/* face */}
      {happy ? (
        <>
          <path d="M 33 31 Q 37 26.5 41 31" stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M 47 31 Q 51 26.5 55 31" stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="37" cy="30" r="2.8" fill="#3B2E5A" />
          <circle cx="51" cy="30" r="2.8" fill="#3B2E5A" />
          <circle cx="38" cy="29" r="1" fill="#FFFFFF" />
          <circle cx="52" cy="29" r="1" fill="#FFFFFF" />
        </>
      )}
      <path d="M 42.5 35.5 L 45.5 35.5 L 44 38 Z" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M 40 40.5 Q 42 42.8 44 40.5 Q 46 42.8 48 40.5" stroke="#3B2E5A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="37" r="3.2" fill="#F8BBD0" opacity="0.8" />
      <circle cx="58" cy="37" r="3.2" fill="#F8BBD0" opacity="0.8" />
      {/* whiskers */}
      <path d="M 25 31 L 13 28.5 M 25 35 L 12.5 35.5 M 63 31 L 75 28.5 M 63 35 L 75.5 35.5" stroke="#B9906B" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}
