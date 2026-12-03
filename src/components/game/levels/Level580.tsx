"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 580 — Second From the Right («نفر دوم از راست»). DOCX (580):    */
/* «چهار شخصیت در یک ردیف ایستاده‌اند. نفر دوم از سمت راست کدام است؟»     */
/* solution: «از سمت راست بشمار و شخصیت دوم را لمس کن.» → the FROG.     */
/* Mechanic: Second-From-Right Row Tap (easy).                          */
/* SCENE: little theater stage (#26201A outer, #33291F wall, gold       */
/* frame) with a scalloped red-brown valance + gold tassels, side       */
/* curtains, two soft spotlights shining down and a wooden plank floor. */
/* FOUR flat-cute characters face the viewer at fixed left→right x =    */
/* 190, 363, 537, 711 (RTL does NOT reverse the row — «راست» is the     */
/* viewer's right edge): hedgehog, owl, FROG (correct, second from      */
/* right), rabbit. Feet on floor line y=350, staggered idle bob.        */
/* Each character is one big tappable <button> (≥64px) with its own SVG */
/* art inside; aria-labels carry the names (no name tags on stage).     */
/* INTERACTION: first character tap ever → onProgress(.5). Tapping the  */
/* frog → it leaps (l580-jump), a gold crown pops above its head        */
/* (l580-pop), the other three clap-bob faster (l580-clap) → win().     */
/* Any other tap → that character wobbles (l580-shake) + wrong toast    */
/* «از سمت راست بشمار!». A decorative gold «سمت راست» arrow pill marks  */
/* the viewer's right edge near the floor.                              */
/* hintPulse: the FROG (second from the right, l580-hint).              */
/* DIFFERS from L560's row-of-creatures key-drag and from every         */
/* pick-by-name level: ordinal position counting from the right edge.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#2A5C5A", "#7CB56B", "#FFD154", "#E8A8B8"];

/** Fixed left→right visual order — do NOT reverse for RTL. */
const ROW_X = [190, 363, 537, 711];
const CORRECT = 2; // frog: 3rd from left = SECOND FROM RIGHT

const CAST = [
  { x: 190, fa: "خارپشت", en: "Hedgehog", delay: "0s" },
  { x: 363, fa: "جغد", en: "Owl", delay: ".35s" },
  { x: 537, fa: "قورباغه", en: "Frog", delay: ".7s" },
  { x: 711, fa: "خرگوش", en: "Rabbit", delay: "1.05s" },
];

const COUNT_RIGHT = {
  fa: "از سمت راست بشمار! دوباره تلاش کن.",
  en: "Count from the right side! Try again.",
};

/** Flat-cute SVG art per row character (viewBox 0 0 108 148, feet at the bottom). */
function charArt(i: number): React.ReactNode {
  if (i === 0) {
    // Hedgehog — brown body, spike burst, round nose
    return (
      <g>
        <path d="M16,88 L6,70 L22,64 L14,46 L32,48 L32,28 L46,38 L52,18 L60,36 L74,24 L78,44 L94,38 L88,56 L102,64 L90,74 L96,90 Z" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="3.5" strokeLinejoin="round" />
        <ellipse cx="54" cy="86" rx="36" ry="36" fill="#B98A5E" stroke="#5E3A1C" strokeWidth="4" />
        <ellipse cx="54" cy="98" rx="23" ry="18" fill="#E8C9A8" />
        <circle cx="42" cy="76" r="5.5" fill="#2E1A12" />
        <circle cx="66" cy="76" r="5.5" fill="#2E1A12" />
        <circle cx="44" cy="74" r="1.8" fill="#FFFFFF" />
        <circle cx="68" cy="74" r="1.8" fill="#FFFFFF" />
        <circle cx="34" cy="92" r="4.5" fill="#D89A6A" opacity="0.8" />
        <circle cx="74" cy="92" r="4.5" fill="#D89A6A" opacity="0.8" />
        <circle cx="54" cy="90" r="8" fill="#5D4037" stroke="#3E2A1E" strokeWidth="2.5" />
        <circle cx="51.5" cy="87.5" r="2" fill="#8D6E63" />
        <path d="M46,102 Q54,108 62,102" fill="none" stroke="#5E3A1C" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="42" cy="139" rx="10" ry="7" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="3" />
        <ellipse cx="66" cy="139" rx="10" ry="7" fill="#8C5A2B" stroke="#5E3A1C" strokeWidth="3" />
      </g>
    );
  }
  if (i === 1) {
    // Owl — violet, big round eyes, small gold beak
    return (
      <g>
        <path d="M28,40 L34,14 L46,34 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M80,40 L74,14 L62,34 Z" fill="#9575CD" stroke="#4A2C6D" strokeWidth="3.5" strokeLinejoin="round" />
        <ellipse cx="54" cy="84" rx="34" ry="47" fill="#9575CD" stroke="#4A2C6D" strokeWidth="4" />
        <ellipse cx="54" cy="102" rx="20" ry="24" fill="#D1C4E9" />
        <path d="M24,78 Q14,96 26,110" fill="none" stroke="#4A2C6D" strokeWidth="4" strokeLinecap="round" />
        <path d="M84,78 Q94,96 82,110" fill="none" stroke="#4A2C6D" strokeWidth="4" strokeLinecap="round" />
        <circle cx="40" cy="64" r="13" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
        <circle cx="68" cy="64" r="13" fill="#FFFDF5" stroke="#4A2C6D" strokeWidth="3" />
        <circle cx="40" cy="64" r="5.5" fill="#2E1A47" />
        <circle cx="68" cy="64" r="5.5" fill="#2E1A47" />
        <circle cx="42" cy="62" r="2" fill="#FFFFFF" />
        <circle cx="70" cy="62" r="2" fill="#FFFFFF" />
        <path d="M54,74 L47,84 L61,84 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="44" cy="135" rx="8" ry="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
        <ellipse cx="64" cy="135" rx="8" ry="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      </g>
    );
  }
  if (i === 2) {
    // Frog — green, two eye bumps, wide smile (THE ANSWER)
    return (
      <g>
        <circle cx="38" cy="34" r="14" fill="#7CB56B" stroke="#4A6B3A" strokeWidth="4" />
        <circle cx="70" cy="34" r="14" fill="#7CB56B" stroke="#4A6B3A" strokeWidth="4" />
        <circle cx="38" cy="34" r="7" fill="#FFFDF5" />
        <circle cx="70" cy="34" r="7" fill="#FFFDF5" />
        <circle cx="38" cy="35" r="3.5" fill="#2E1A12" />
        <circle cx="70" cy="35" r="3.5" fill="#2E1A12" />
        <ellipse cx="54" cy="90" rx="38" ry="42" fill="#7CB56B" stroke="#4A6B3A" strokeWidth="4" />
        <ellipse cx="54" cy="110" rx="24" ry="24" fill="#D7E8C0" />
        <circle cx="30" cy="102" r="5" fill="#E8A8B8" opacity="0.85" />
        <circle cx="78" cy="102" r="5" fill="#E8A8B8" opacity="0.85" />
        <circle cx="47" cy="82" r="2.2" fill="#3E5530" />
        <circle cx="61" cy="82" r="2.2" fill="#3E5530" />
        <path d="M28,96 Q54,120 80,96" fill="none" stroke="#3E5530" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="40" cy="139" rx="11" ry="7" fill="#7CB56B" stroke="#4A6B3A" strokeWidth="3" />
        <ellipse cx="68" cy="139" rx="11" ry="7" fill="#7CB56B" stroke="#4A6B3A" strokeWidth="3" />
      </g>
    );
  }
  // Rabbit — pink, long ears
  return (
    <g>
      <ellipse cx="38" cy="30" rx="11" ry="28" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="4" />
      <ellipse cx="70" cy="30" rx="11" ry="28" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="4" />
      <ellipse cx="38" cy="30" rx="4.5" ry="18" fill="#F7D4DC" />
      <ellipse cx="70" cy="30" rx="4.5" ry="18" fill="#F7D4DC" />
      <ellipse cx="54" cy="114" rx="27" ry="26" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="4" />
      <ellipse cx="54" cy="121" rx="15" ry="13" fill="#F7D4DC" />
      <circle cx="54" cy="82" r="30" fill="#E8A8B8" stroke="#B06A7E" strokeWidth="4" />
      <circle cx="33" cy="90" r="4.5" fill="#F2B8C6" />
      <circle cx="75" cy="90" r="4.5" fill="#F2B8C6" />
      <circle cx="43" cy="78" r="5" fill="#3E2A1E" />
      <circle cx="65" cy="78" r="5" fill="#3E2A1E" />
      <circle cx="45" cy="76" r="1.7" fill="#FFFFFF" />
      <circle cx="67" cy="76" r="1.7" fill="#FFFFFF" />
      <circle cx="54" cy="90" r="4" fill="#B06A7E" />
      <path d="M48,98 Q54,102 60,98" fill="none" stroke="#B06A7E" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="42" cy="141" rx="10" ry="6" fill="#F7D4DC" stroke="#B06A7E" strokeWidth="3" />
      <ellipse cx="66" cy="141" rx="10" ry="6" fill="#F7D4DC" stroke="#B06A7E" strokeWidth="3" />
    </g>
  );
}

/** Small gold crown that pops above the frog's head. */
function CrownSvg() {
  return (
    <svg viewBox="0 0 42 30" width="42" height="30" aria-hidden>
      <path d="M5,26 L3,10 L12,16 L21,3 L30,16 L39,10 L37,26 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="5" y="24" width="32" height="4" rx="2" fill="#E0A62B" stroke="#C9A227" strokeWidth="1.5" />
      <circle cx="21" cy="20" r="2.5" fill="#E57373" />
      <circle cx="12" cy="21" r="2" fill="#7CB56B" />
      <circle cx="30" cy="21" r="2" fill="#9575CD" />
    </svg>
  );
}

export default function Level580({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [jumped, setJumped] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everTappedRef = useRef(false);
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

  function tapChar(i: number) {
    if (solved || celebrate) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (i === CORRECT) {
      sfx.pop();
      setJumped(true);
      win();
    } else {
      setWrongIdx(i);
      timers.current.push(window.setTimeout(() => setWrongIdx(null), 700));
      wrong(COUNT_RIGHT);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#26201A">
      <style>{`
        @keyframes l580-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l580-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes l580-clap { 0%,100% { transform: translateY(0) rotate(0deg); } 30% { transform: translateY(-9px) rotate(-4deg); } 70% { transform: translateY(-9px) rotate(4deg); } }
        @keyframes l580-jump { 0% { transform: translateY(0) scale(1,1); } 30% { transform: translateY(-26px) scale(1.05,.95); } 55% { transform: translateY(-26px) scale(1,1); } 75% { transform: translateY(0) scale(.96,1.06); } 100% { transform: translateY(0) scale(1,1); } }
        @keyframes l580-pop { 0% { transform: scale(0) rotate(-25deg); } 70% { transform: scale(1.3) rotate(8deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes l580-shake { 0%,100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-7px) rotate(-3deg); } 40% { transform: translateX(6px) rotate(3deg); } 60% { transform: translateX(-5px) rotate(-2deg); } 80% { transform: translateX(4px) rotate(2deg); } }
        @keyframes l580-spot { 0%,100% { opacity: .12; } 50% { opacity: .2; } }
        @keyframes l580-deco { 0%,100% { opacity: .3; } 50% { opacity: .85; } }
      `}</style>

      {/* theater stage scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#33291F" stroke="#E0A62B" strokeWidth="7" />

          {/* two soft spotlights shining down */}
          <g fill="#FFE082" opacity="0.15">
            <path d="M262,92 L192,346 L352,346 Z" style={{ animation: "l580-spot 3.2s ease-in-out infinite" }} />
            <path d="M638,92 L568,346 L728,346 Z" style={{ animation: "l580-spot 3.2s 1.1s ease-in-out infinite" }} />
          </g>

          {/* side curtains */}
          <path d="M10,12 L66,12 L58,352 L10,352 Z" fill="#7A3026" />
          <path d="M30,16 Q38,180 28,348" stroke="#5E241B" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M50,16 Q58,180 46,348" stroke="#5E241B" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M890,12 L834,12 L842,352 L890,352 Z" fill="#7A3026" />
          <path d="M870,16 Q862,180 872,348" stroke="#5E241B" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M850,16 Q842,180 854,348" stroke="#5E241B" strokeWidth="3" fill="none" opacity="0.7" />

          {/* wooden stage floor with planks */}
          <rect x="28" y="350" width="844" height="90" fill="#8C5A2B" />
          <rect x="28" y="350" width="844" height="6" fill="#A9713B" />
          {[374, 398, 420].map((y) => (
            <line key={`pl${y}`} x1="28" y1={y} x2="872" y2={y} stroke="#6B431F" strokeWidth="3" />
          ))}
          {[
            [140, 352, 372],
            [400, 352, 372],
            [660, 352, 372],
            [270, 376, 396],
            [530, 376, 396],
            [790, 376, 396],
            [90, 400, 418],
            [350, 400, 418],
            [610, 400, 418],
            [210, 422, 438],
            [470, 422, 438],
            [730, 422, 438],
          ].map(([x, y1, y2], i) => (
            <line key={`ps${i}`} x1={x} y1={y1} x2={x} y2={y2} stroke="#6B431F" strokeWidth="2.5" opacity="0.8" />
          ))}

          {/* spotlight pools on the floor */}
          <ellipse cx="272" cy="354" rx="88" ry="9" fill="#FFE082" opacity="0.15" />
          <ellipse cx="638" cy="354" rx="88" ry="9" fill="#FFE082" opacity="0.15" />

          {/* character ground shadows */}
          {ROW_X.map((x) => (
            <ellipse key={`sh${x}`} cx={x} cy="356" rx="48" ry="8.5" fill="rgba(20,12,6,0.35)" />
          ))}

          {/* scalloped curtain valance */}
          <path
            d="M6,6 L894,6 L894,56 Q857,96 820,56 Q783,96 746,56 Q709,96 672,56 Q635,96 598,56 Q561,96 524,56 Q487,96 450,56 Q413,96 376,56 Q339,96 302,56 Q265,96 228,56 Q191,96 154,56 Q117,96 80,56 Q43,96 6,56 Z"
            fill="#8C3A2E"
            stroke="#5E241B"
            strokeWidth="4"
          />
          {/* gold tassels */}
          {Array.from({ length: 12 }, (_, k) => (
            <circle
              key={`ts${k}`}
              cx={43 + k * 74}
              cy="84"
              r="4.5"
              fill="#E0A62B"
              style={{ animation: `l580-deco 2.2s ${k * 0.15}s ease-in-out infinite` }}
            />
          ))}
        </svg>
      </div>

      {/* riddle chip (top center) */}
      {!celebrate && (
        <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #E0A62B", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "نفر دوم از سمت راست کدام است؟" : "Who is second from the right?"}
          </span>
        </div>
      )}

      {/* decorative right-edge marker: «سمت راست» + arrow pointing right */}
      <div className="pointer-events-none absolute flex justify-end" style={{ left: "84%", right: "1.5%", top: `${pctY(398)}%`, zIndex: 16 }} aria-hidden>
        <span className="flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-black" style={{ background: "#E0A62B", color: "#3A2A12", border: "2px solid #8C5A2B", boxShadow: "0 2px 0 rgba(0,0,0,.25)", whiteSpace: "nowrap" }}>
          <span dir={fa ? "rtl" : "ltr"}>{fa ? "سمت راست" : "right side"}</span>
          <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden>
            <path d="M1,1 L9,5 L1,9 Z" fill="#3A2A12" />
          </svg>
        </span>
      </div>

      {/* the four characters — one big tappable button each, art inside */}
      {CAST.map((c, i) => {
        const shaking = wrongIdx === i;
        const jumping = i === CORRECT && jumped;
        const clapping = celebrate && i !== CORRECT;
        const anim = shaking
          ? "l580-shake .55s ease both"
          : jumping
            ? "l580-jump .95s ease both"
            : clapping
              ? "l580-clap .6s ease-in-out infinite"
              : "l580-bob 2.8s ease-in-out infinite";
        const delay = shaking || jumping ? undefined : c.delay;
        return (
          <button
            type="button"
            key={c.en}
            onClick={() => tapChar(i)}
            disabled={frozen}
            aria-label={fa ? c.fa : c.en}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(c.x)}%`,
              top: `${pctY(352)}%`,
              width: "19%",
              height: "36%",
              transform: "translate(-50%, -100%)",
              zIndex: 22,
              borderRadius: 18,
              cursor: frozen ? "default" : "pointer",
              animation: hl && i === CORRECT ? "l580-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <span className="relative block h-full w-full" style={{ animation: delay ? anim.replace(/^(\S+ \d*\.?\d+s)/, "$1 " + delay) : anim }}>
              <svg viewBox="0 0 108 148" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" style={{ display: "block", overflow: "visible" }} aria-hidden>
                {charArt(i)}
              </svg>
              {i === CORRECT && (celebrate || jumped) && (
                <span
                  style={{
                    position: "absolute",
                    top: -18,
                    left: "50%",
                    marginLeft: -21,
                    width: 42,
                    height: 30,
                    zIndex: 2,
                    animation: jumped ? "l580-pop .55s ease both" : undefined,
                  }}
                >
                  <CrownSvg />
                </span>
              )}
            </span>
          </button>
        );
      })}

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
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "شمارش از راست، قورباغه را نشان داد."
              : "Counting from the right pointed to the frog!"
            : fa
              ? `به ${num(4, fa ? "fa" : "en")} دوست روی صحنه نگاه کن و با دقت از لبهٔ راست بشمار.`
              : `Watch the ${num(4, fa ? "fa" : "en")} friends on stage and count carefully from the right edge.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قورباغه، نفر دوم از راست!" : "The frog — second from the right!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
