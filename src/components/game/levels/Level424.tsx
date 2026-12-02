"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 424 — The Lost Wallet («کیف پول گمشده»). DOCX:                 */
/* «کیف پول گمشده کجاست؟» — «کیف پول در جیب داخلی کت آویزان پشت در      */
/* بود.»                                                               */
/* Mechanic: Pocket Tap Search (easy). Cozy cream room (#F3E9DC): DOOR */
/* on the right (750, tall, static), a cute brown COAT hanging on a    */
/* hook at (640,225) with FOUR pockets rendered as tap buttons: inner- */
/* left (622,218) = WALLET (answer), inner-right (660,218) = old       */
/* RECEIPT (flavor), two lower side pockets (615/668, 265) = EMPTY.    */
/* Tapping a pocket flips its flap open (CSS rotateX on the SVG flap): */
/* side pockets show a «خالی است…» tooltip, inner-right pops a receipt */
/* paper, inner-left pops the WALLET with a spring → success flow      */
/* (sfx.sparkle→chime→fanfare, onSolved ~1.4s, onProgress 1). Decoy    */
/* taps fire rate-limited mistakes: umbrella stand (150,300), shoe     */
/* rack (300,340), keys tray (430,150) each with a helpful bilingual   */
/* message + shake. First pocket opened → onProgress(.4).              */
/* hintPulse: the whole coat pulses until the first pocket opens;      */
/* after ≥2 pockets opened the left-inner (wallet) pocket pulses.      */
/* KEY SVG COORDS: coat (640,225) 18% wide; door (750,200); pockets    */
/* (622,218)(660,218)(615,265)(668,265); decoys (150,300)(300,340)     */
/* (430,150).                                                          */
/* DIFFERS from L415 (drag bouquet to reveal key): pure tap-and-inspect*/
/* search across four pockets with content variety, no dragging.       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };

const POCKETS = [
  { x: 596, y: 205, kind: "wallet" as const },
  { x: 664, y: 205, kind: "receipt" as const },
  { x: 592, y: 300, kind: "empty" as const },
  { x: 676, y: 300, kind: "empty" as const },
];
const POCKET_Z = [22, 21, 20, 20];
const DECOY_MSGS = [
  { fa: "چتر بی‌ربط است؛ جیب‌های کت را بگرد.", en: "The umbrella is irrelevant; search the coat's pockets." },
  { fa: "کفش‌ها فقط گردوخاک دارند؛ کت را بگرد.", en: "The shoes are just dusty; search the coat." },
  { fa: "این کلیدها مال در خانه‌اند؛ کیف پول در کت است.", en: "These keys are for the house door; the wallet is in the coat." },
];
const WIN_SPARKS = [
  { x: 588, y: 196, d: 0 },
  { x: 662, y: 190, d: 0.12 },
  { x: 604, y: 246, d: 0.24 },
  { x: 664, y: 250, d: 0.36 },
  { x: 630, y: 172, d: 0.48 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function CoatArt() {
  return (
    <svg viewBox="0 0 180 260" className="block w-full" aria-hidden>
      {/* hook plate */}
      <rect x="76" y="4" width="28" height="12" rx="4" fill="#90A4AE" stroke="#607D8B" strokeWidth="2.5" />
      <path d="M 90 16 q 0 12 10 13" fill="none" stroke="#607D8B" strokeWidth="5" strokeLinecap="round" />
      {/* coat body */}
      <path d="M 40 74 Q 40 48 68 42 L 112 42 Q 140 48 140 74 L 140 240 Q 140 250 130 250 L 50 250 Q 40 250 40 240 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" strokeLinejoin="round" />
      {/* sleeves */}
      <path d="M 40 74 Q 30 96 32 160 L 46 158 Q 44 106 50 76 Z" fill="#7A5C50" stroke="#5D4037" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 140 74 Q 150 96 148 160 L 134 158 Q 136 106 130 76 Z" fill="#7A5C50" stroke="#5D4037" strokeWidth="3.5" strokeLinejoin="round" />
      {/* collar + cute face */}
      <path d="M 68 42 L 90 66 L 112 42 L 104 40 L 90 54 L 76 40 Z" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="82" cy="60" r="2.8" fill="#3E2723" />
      <circle cx="98" cy="60" r="2.8" fill="#3E2723" />
      <path d="M 84 67 Q 90 72 96 67" stroke="#3E2723" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="76" cy="66" r="3.4" fill="#F8BBD0" opacity="0.7" />
      <circle cx="104" cy="66" r="3.4" fill="#F8BBD0" opacity="0.7" />
      {/* buttons */}
      <circle cx="90" cy="96" r="4" fill="#5D4037" />
      <circle cx="90" cy="126" r="4" fill="#5D4037" />
      <circle cx="90" cy="156" r="4" fill="#5D4037" />
      <line x1="90" y1="70" x2="90" y2="246" stroke="#5D4037" strokeWidth="2.5" opacity="0.5" />
    </svg>
  );
}

function PocketArt({ kind, open }: { kind: "wallet" | "receipt" | "empty"; open: boolean }) {
  const inner = kind !== "empty";
  return (
    <svg viewBox="0 0 70 70" className="block w-full" aria-hidden>
      {inner ? (
        <>
          <rect x="10" y="30" width="50" height="11" rx="4" fill="#4E342E" opacity={open ? 0.85 : 0.25} />
          <rect
            x="10"
            y="25"
            width="50"
            height="13"
            rx="4"
            fill="#8D6E63"
            stroke="#5D4037"
            strokeWidth="3"
            style={{ transformBox: "fill-box", transformOrigin: "center top", transform: open ? "rotateX(112deg)" : undefined, transition: "transform .35s ease" }}
          />
        </>
      ) : (
        <>
          <path d="M 13 24 L 57 24 L 53 62 Q 35 68 17 62 Z" fill="#7A5C50" stroke="#5D4037" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="14" y="20" width="42" height="10" rx="4" fill="#4E342E" opacity={open ? 0.9 : 0} />
          <rect
            x="12"
            y="12"
            width="46"
            height="15"
            rx="5"
            fill="#7A5C50"
            stroke="#5D4037"
            strokeWidth="3"
            style={{ transformBox: "fill-box", transformOrigin: "center top", transform: open ? "rotateX(115deg)" : undefined, transition: "transform .35s ease" }}
          />
        </>
      )}
    </svg>
  );
}

function WalletArt() {
  return (
    <svg viewBox="0 0 90 64" className="block w-full" aria-hidden>
      <rect x="6" y="8" width="78" height="48" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
      <path d="M 6 22 Q 45 30 84 22" fill="none" stroke="#5D4037" strokeWidth="2.5" />
      <rect x="8" y="10" width="74" height="5" rx="2.5" fill="#A1887F" opacity="0.7" />
      <circle cx="70" cy="34" r="5.5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <circle cx="34" cy="38" r="2.4" fill="#3E2723" />
      <circle cx="46" cy="38" r="2.4" fill="#3E2723" />
      <path d="M 35 44 Q 40 48 45 44" stroke="#3E2723" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ReceiptArt() {
  return (
    <svg viewBox="0 0 60 80" className="block w-full" aria-hidden>
      <rect x="4" y="4" width="52" height="72" rx="4" fill="#FFFDF5" stroke="#D9C6A6" strokeWidth="2.5" />
      <line x1="12" y1="18" x2="48" y2="18" stroke="#B08968" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="12" y1="30" x2="44" y2="30" stroke="#D9C6A6" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="12" y1="40" x2="48" y2="40" stroke="#D9C6A6" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="12" y1="50" x2="40" y2="50" stroke="#D9C6A6" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="41" cy="63" r="7" fill="none" stroke="#E57373" strokeWidth="2" opacity="0.8" />
    </svg>
  );
}

function UmbrellaArt() {
  return (
    <svg viewBox="0 0 120 170" className="block w-full" aria-hidden>
      <path d="M 52 132 L 84 36" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 58 40 Q 86 4 114 40 Q 106 33 98 40 Q 90 33 82 40 Q 74 33 66 40 Q 61 34 58 40 Z" fill="#E57373" stroke="#C62828" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="84" cy="26" r="2.4" fill="#7A2B2B" />
      <path d="M 80 31 Q 84 34 88 31" stroke="#7A2B2B" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 84 36 q 3 6 -1 10" fill="none" stroke="#37474F" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="30" y="124" width="60" height="42" rx="9" fill="#607D8B" stroke="#455A64" strokeWidth="3.5" />
      <ellipse cx="60" cy="126" rx="30" ry="7" fill="#78909C" stroke="#455A64" strokeWidth="3" />
      <circle cx="48" cy="146" r="2.4" fill="#37474F" />
      <circle cx="72" cy="146" r="2.4" fill="#37474F" />
      <path d="M 52 152 Q 60 157 68 152" stroke="#37474F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ShoesArt() {
  return (
    <svg viewBox="0 0 160 110" className="block w-full" aria-hidden>
      <rect x="8" y="10" width="144" height="12" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <rect x="16" y="88" width="128" height="12" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <rect x="24" y="22" width="9" height="66" fill="#6D4C41" />
      <rect x="127" y="22" width="9" height="66" fill="#6D4C41" />
      <path d="M 30 86 Q 30 68 46 66 L 62 66 Q 78 70 84 80 L 84 86 Z" fill="#90A4AE" stroke="#607D8B" strokeWidth="3" strokeLinejoin="round" />
      <rect x="28" y="84" width="58" height="7" rx="3.5" fill="#546E7A" />
      <path d="M 52 70 L 60 78 M 60 70 L 52 78" stroke="#ECEFF1" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 82 86 Q 82 72 98 70 L 112 70 Q 126 73 132 82 L 132 86 Z" fill="#F48FB1" stroke="#D77A9E" strokeWidth="3" strokeLinejoin="round" />
      <rect x="80" y="84" width="54" height="7" rx="3.5" fill="#D77A9E" />
      <circle cx="102" cy="77" r="2.2" fill="#8E3B60" />
      <path d="M 98 81 Q 102 84 106 81" stroke="#8E3B60" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function KeysTrayArt() {
  return (
    <svg viewBox="0 0 170 110" className="block w-full" aria-hidden>
      <rect x="10" y="54" width="150" height="14" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
      <path d="M 26 68 L 26 96 L 40 96 L 40 68" fill="#6D4C41" />
      <path d="M 144 68 L 144 96 L 130 96 L 130 68" fill="#6D4C41" />
      <rect x="30" y="36" width="110" height="20" rx="10" fill="#FFB74D" stroke="#E8960C" strokeWidth="3" />
      <rect x="36" y="41" width="98" height="10" rx="5" fill="#FFE0B2" />
      <g transform="rotate(-14 60 46)">
        <circle cx="52" cy="46" r="5" fill="none" stroke="#C9A227" strokeWidth="3" />
        <rect x="56" y="43.5" width="22" height="5" rx="2.5" fill="#C9A227" />
        <rect x="72" y="48" width="4" height="6" rx="2" fill="#C9A227" />
      </g>
      <g transform="rotate(10 110 47)">
        <circle cx="102" cy="47" r="5" fill="none" stroke="#C9A227" strokeWidth="3" />
        <rect x="106" y="44.5" width="20" height="5" rx="2.5" fill="#C9A227" />
        <rect x="120" y="49" width="4" height="5" rx="2" fill="#C9A227" />
      </g>
    </svg>
  );
}

export default function Level424({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [opened, setOpened] = useState<boolean[]>(() => POCKETS.map(() => false));
  const [walletOut, setWalletOut] = useState(false);
  const [msgIdx, setMsgIdx] = useState<number | null>(null);
  const [decoyShake, setDecoyShake] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const msgSeqRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function flashMsg(i: number) {
    const seq = ++msgSeqRef.current;
    setMsgIdx(i);
    timers.current.push(
      window.setTimeout(() => {
        if (msgSeqRef.current === seq) setMsgIdx(null);
      }, 2200)
    );
  }

  function tapPocket(i: number) {
    if (solved || doneRef.current || opened[i]) return;
    const next = [...opened];
    next[i] = true;
    setOpened(next);
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.4);
    }
    if (POCKETS[i].kind === "wallet") {
      doneRef.current = true;
      setWalletOut(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1400)
      );
      return;
    }
    sfx.tick();
    flashMsg(i);
  }

  function tapDecoy(i: number) {
    if (solved || doneRef.current) return;
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setDecoyShake(i);
    timers.current.push(window.setTimeout(() => setDecoyShake(null), 650));
    onMistake(DECOY_MSGS[i]);
  }

  const openedCount = opened.filter(Boolean).length;
  const hlCoat = hintPulse > 0 && openedCount === 0 && !done && !solved;
  const hlWalletPocket = hintPulse > 0 && openedCount >= 2 && !opened[0] && !done && !solved;

  return (
    <Scene bg="#F3E9DC">
      <style>{`
        @keyframes l424-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l424-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-5deg); } 60% { transform: rotate(5deg); } }
        @keyframes l424-spring { 0% { transform: scale(0) translateY(12px); opacity: 0; } 55% { transform: scale(1.22) translateY(-6px); opacity: 1; } 100% { transform: scale(1) translateY(0); opacity: 1; } }
        @keyframes l424-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* cozy room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#F8F0E3" stroke="#E3D3BC" strokeWidth="5" />
          {/* wall picture */}
          <rect x="70" y="90" width="90" height="72" rx="8" fill="#FFFDF5" stroke="#C9A87C" strokeWidth="4" />
          <circle cx="102" cy="118" r="12" fill="#FFD154" />
          <path d="M 88 150 L 108 128 L 126 150 Z" fill="#7CB56B" />
          {/* wooden floor */}
          <rect x="25" y="300" width="850" height="135" rx="18" fill="#D9B98C" />
          <rect x="25" y="296" width="850" height="10" fill="#C9A87C" />
          {[150, 330, 510, 690, 830].map((x) => (
            <line key={x} x1={x} y1="310" x2={x} y2="430" stroke="#C9A87C" strokeWidth="3" opacity="0.9" />
          ))}
          {/* rug */}
          <ellipse cx="420" cy="404" rx="150" ry="22" fill="#F48FB1" opacity="0.35" />
          <ellipse cx="420" cy="404" rx="118" ry="15" fill="none" stroke="#FFF8E1" strokeWidth="3" opacity="0.6" />
          {/* door (static, behind the coat) */}
          <rect x="696" y="82" width="110" height="236" rx="12" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
          <rect x="706" y="94" width="90" height="212" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="718" y="112" width="66" height="86" rx="8" fill="none" stroke="#7A5C50" strokeWidth="3" opacity="0.85" />
          <rect x="718" y="212" width="66" height="80" rx="8" fill="none" stroke="#7A5C50" strokeWidth="3" opacity="0.85" />
          <circle cx="712" cy="206" r="5" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
          {/* coat hook base */}
          <rect x="616" y="76" width="48" height="12" rx="5" fill="#90A4AE" stroke="#607D8B" strokeWidth="2.5" />
        </svg>
      </div>

      {/* the coat (pulses as a whole until the first pocket is opened) */}
      <div className="absolute" style={{ left: `${pctX(640)}%`, top: `${pctY(225)}%`, width: "18%", minWidth: 140, aspectRatio: "180 / 260", transform: "translate(-50%, -50%)", zIndex: 14 }}>
        <div style={{ animation: hlCoat ? `l424-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: hlCoat ? undefined : "drop-shadow(0 4px 6px rgba(0,0,0,.12))" }}>
          <CoatArt />
        </div>
      </div>

      {/* the four pockets (tap to open their flap) */}
      {POCKETS.map((p, i) => (
        <div key={`pk${i}`} className="absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "6%", minWidth: 46, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: POCKET_Z[i] }}>
          <button
            type="button"
            aria-label={
              i === 0
                ? fa ? "جیب داخلی چپ کت" : "coat's left inner pocket"
                : i === 1
                  ? fa ? "جیب داخلی راست کت" : "coat's right inner pocket"
                  : fa ? "جیب کناری کت" : "coat's side pocket"
            }
            onClick={() => tapPocket(i)}
            disabled={solved || done || opened[i]}
            className="block w-full border-none bg-transparent p-0"
            style={{ cursor: solved || done || opened[i] ? "default" : "pointer", animation: hlWalletPocket && i === 0 ? `l424-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
          >
            <PocketArt kind={POCKETS[i].kind} open={opened[i]} />
          </button>
          {/* wallet pops out of the inner-left pocket */}
          {i === 0 && walletOut && (
            <div className="pointer-events-none absolute" style={{ left: "50%", top: "58%", width: "120%", transform: "translateX(-50%)", animation: "l424-spring .6s ease both", filter: "drop-shadow(0 3px 4px rgba(0,0,0,.2))" }} aria-hidden>
              <WalletArt />
            </div>
          )}
          {/* receipt slips out of the inner-right pocket */}
          {i === 1 && opened[1] && (
            <div className="pointer-events-none absolute" style={{ left: "50%", top: "52%", width: "84%", transform: "translateX(-50%) rotate(8deg)", animation: "pop-in .4s ease both" }} aria-hidden>
              <ReceiptArt />
            </div>
          )}
        </div>
      ))}

      {/* content tooltip near the tapped pocket */}
      {msgIdx !== null && (
        <div
          className="pointer-events-none absolute z-30"
          style={{ left: `${pctX(POCKETS[msgIdx].x)}%`, top: `${pctY(POCKETS[msgIdx].y + 44)}%`, transform: "translate(-50%, 0)", background: "#FFF8E1", border: "3px solid #C9A227", borderRadius: 999, padding: "3px 10px", animation: "pop-in .3s ease both", whiteSpace: "nowrap" }}
          role="status"
        >
          <span className="text-xs font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
            {POCKETS[msgIdx].kind === "receipt"
              ? fa ? "فقط یک رسید قدیمی است…" : "Just an old receipt…"
              : fa ? "خالی است…" : "Empty…"}
          </span>
        </div>
      )}

      {/* decoys */}
      <div className="absolute" style={{ left: `${pctX(90)}%`, top: `${pctY(300)}%`, width: "11%", minWidth: 80, aspectRatio: "120 / 170", transform: "translate(-50%, -50%)", zIndex: 12, animation: decoyShake === 0 ? "l424-no .55s ease both" : undefined }}>
        <button
          type="button"
          aria-label={fa ? "گلدان چتر" : "umbrella stand"}
          onClick={() => tapDecoy(0)}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.1))" }}
        >
          <UmbrellaArt />
        </button>
      </div>
      <div className="absolute" style={{ left: `${pctX(320)}%`, top: `${pctY(340)}%`, width: "14%", minWidth: 108, aspectRatio: "160 / 110", transform: "translate(-50%, -50%)", zIndex: 12, animation: decoyShake === 1 ? "l424-no .55s ease both" : undefined }}>
        <button
          type="button"
          aria-label={fa ? "جای کفش‌ها" : "shoe rack"}
          onClick={() => tapDecoy(1)}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.1))" }}
        >
          <ShoesArt />
        </button>
      </div>
      <div className="absolute" style={{ left: `${pctX(430)}%`, top: `${pctY(150)}%`, width: "17%", minWidth: 128, aspectRatio: "170 / 110", transform: "translate(-50%, -50%)", zIndex: 12, animation: decoyShake === 2 ? "l424-no .55s ease both" : undefined }}>
        <button
          type="button"
          aria-label={fa ? "سینی کلیدها" : "keys tray"}
          onClick={() => tapDecoy(2)}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{ cursor: solved || done ? "default" : "pointer", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.1))" }}
        >
          <KeysTrayArt />
        </button>
      </div>

      {/* sparkle burst around the wallet */}
      {walletOut &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l424-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "کیف پول در جیب داخلی کت بود! 👛"
              : "The wallet was in the coat's inner pocket! 👛"
            : openedCount > 0
              ? fa
                ? "ادامه بده! جیب‌های دیگر را هم بگرد، حتی جیب‌های داخلی."
                : "Keep going! Search the other pockets, even the inner ones."
              : fa
                ? "کیف پول گم شده! شاید در جیب‌های کتِ آویزان کنار در باشد…"
                : "The wallet is lost! Maybe in the pockets of the coat hanging by the door…"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کیف پول پیدا شد! 👛✨" : "The wallet is found! 👛✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
