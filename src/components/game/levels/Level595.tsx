"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 595 — The Master's Secret («راز استاد»). DOCX (595):          */
/* «استاد می‌گوید: «اگر مرا داشته باشی، می‌خواهی به اشتراک بگذاری؛      */
/* اگر به اشتراک بگذاری، دیگر مرا نداری.» چیست؟»                       */
/* solution: «راز را انتخاب کن.»                                       */
/* Mechanic: Riddle Bubble Demo Pick (easy).                           */
/* SCENE: warm study room (#241A2E) — rug ellipse on the floor, book   */
/* shelf silhouette at the left wall. The MASTER (x≈250, feet y≈420)   */
/* is a flat wizard: plum robe #9A2C69, tall pointed hat with a gold   */
/* star, white beard, tiny round glasses, one arm raised toward the    */
/* bubbles. A speech bubble beside him carries the SHORT riddle text.  */
/* Three thought bubbles float on the right column (x≈640, y           */
/* 120/220/320): gold coin stack + «سکه», orange megaphone + «خبر»,    */
/* and the CORRECT gold padlock + «راز».                               */
/* Tap a wrong bubble → it pops and shows a mini demo panel inside     */
/* (coin: two coins + arrow «تقسیم می‌شود ولی می‌ماند!»; news:          */
/* megaphone + waves «پخش می‌شود ولی از دست نمی‌رود!») for 1600ms then  */
/* regrows, plus mistake toast. Tap the secret → the padlock shackle   */
/* swings open, the bubble shines gold, the master nods, sparkle →     */
/* win after 1000ms. First tap → onProgress(0.5).                      */
/* hintPulse: pulse bubble 3 (l595-hint).                              */
/* DIFFERS from L588 Divide-To-Grow static card pick: paradox riddle   */
/* with pop-open demo thought bubbles.                                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#9A2C69", "#FFD154", "#E0A62B", "#7FD8CF"];

type BubbleKey = "coins" | "news" | "secret";

const BUBBLES: Array<{ key: BubbleKey; y: number; fa: string; en: string }> = [
  { key: "coins", y: 120, fa: "سکه", en: "Coins" },
  { key: "news", y: 220, fa: "خبر", en: "News" },
  { key: "secret", y: 320, fa: "راز", en: "A secret" },
];
const CORRECT_KEY: BubbleKey = "secret";

const RIDDLE_TOAST = { fa: "این با معمای استاد جور نمی‌شود!", en: "That doesn't fit the master's riddle!" };

function CoinStackSvg() {
  return (
    <svg viewBox="0 0 40 34" width="34" height="30" aria-hidden>
      <ellipse cx="20" cy="26" rx="13" ry="5.5" fill="#E0A62B" stroke="#C9A227" strokeWidth="2.5" />
      <ellipse cx="20" cy="18" rx="13" ry="5.5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <ellipse cx="20" cy="10" rx="13" ry="5.5" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" />
      <ellipse cx="16" cy="9" rx="5" ry="2" fill="#FFF3C2" opacity="0.85" />
    </svg>
  );
}

function MegaphoneSvg({ waves }: { waves?: boolean }) {
  return (
    <svg viewBox="0 0 52 34" width="38" height="28" aria-hidden>
      <path d="M4,12 L28,4 L28,30 L4,22 Z" fill="#F29B38" stroke="#C97B1D" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="28" y="11" width="7" height="12" rx="3" fill="#E0A62B" stroke="#C97B1D" strokeWidth="2" />
      {waves && (
        <g fill="none" stroke="#C97B1D" strokeLinecap="round">
          <path d="M39,10 Q45,17 39,24" strokeWidth="2.5" />
          <path d="M44,7 Q52,17 44,27" strokeWidth="2" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}

function PadlockSvg({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 36 42" width="30" height="36" aria-hidden>
      <g
        style={open ? { animation: "l595-open .5s ease forwards", transformBox: "fill-box", transformOrigin: "18% 100%" } : undefined}
      >
        <path d="M11,20 v-8 a7,7 0 0 1 14,0 v8" fill="none" stroke="#C9A227" strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <rect x="5" y="20" width="26" height="18" rx="5" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
      <circle cx="18" cy="28" r="3" fill="#8C5A2B" />
      <rect x="16.6" y="28" width="2.8" height="5" rx="1.4" fill="#8C5A2B" />
    </svg>
  );
}

export default function Level595({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [winOpen, setWinOpen] = useState(() => solved);
  const [demo, setDemo] = useState<BubbleKey | null>(null);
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
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapBubble(key: BubbleKey) {
    if (solved || celebrate || winOpen || demo) return;
    if (!everTappedRef.current) {
      everTappedRef.current = true;
      onProgress(0.5);
    }
    if (key === CORRECT_KEY) {
      sfx.sparkle();
      setWinOpen(true);
      timers.current.push(window.setTimeout(() => win(), 1000));
    } else {
      sfx.pop();
      setDemo(key);
      timers.current.push(window.setTimeout(() => setDemo(null), 1600));
      wrong(RIDDLE_TOAST);
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#241A2E">
      <style>{`
        @keyframes l595-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 20px #FFD154; } }
        @keyframes l595-regrow { 0% { transform: scale(.2); opacity: 0; } 70% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l595-open { 0% { transform: rotate(0deg); } 100% { transform: rotate(-42deg); } }
        @keyframes l595-nod { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(3.5deg); } }
      `}</style>

      {/* study-room backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E2038" stroke="#191224" strokeWidth="7" />
          {/* faint wall panels */}
          <rect x="40" y="40" width="180" height="200" rx="12" fill="#372A44" opacity="0.55" />
          <rect x="690" y="60" width="170" height="180" rx="12" fill="#372A44" opacity="0.55" />
          {/* floor + rug */}
          <rect x="8" y="398" width="884" height="56" fill="#2A1D33" />
          <ellipse cx="450" cy="428" rx="380" ry="24" fill="#6E2C4E" stroke="#94486B" strokeWidth="4" />
          <ellipse cx="450" cy="428" rx="330" ry="17" fill="none" stroke="#94486B" strokeWidth="3" strokeDasharray="14 10" opacity="0.8" />
          {/* shelf silhouette with little books */}
          <rect x="44" y="146" width="88" height="9" rx="3" fill="#4E3A5C" />
          <rect x="44" y="212" width="88" height="9" rx="3" fill="#4E3A5C" />
          <rect x="44" y="278" width="88" height="9" rx="3" fill="#4E3A5C" />
          {[[52, 120, 12, 26, "#55415F"], [68, 126, 10, 20, "#6E4A62"], [82, 118, 13, 28, "#4E3A5C"], [100, 124, 11, 22, "#7A3A5C"], [58, 188, 12, 24, "#6E4A62"], [76, 192, 10, 20, "#55415F"], [94, 186, 13, 26, "#7A3A5C"], [60, 254, 12, 24, "#55415F"], [80, 250, 11, 28, "#6E4A62"], [100, 256, 10, 22, "#4E3A5C"]].map(([bx, by, bw, bh, bc], k) => (
            <rect key={`sb${k}`} x={bx as number} y={by as number} width={bw as number} height={bh as number} rx="2" fill={bc as string} />
          ))}
          {/* the master wizard (nods when the secret is found) */}
          <g style={winOpen ? { animation: "l595-nod .8s ease-in-out 2", transformBox: "fill-box", transformOrigin: "50% 100%" } : undefined}>
            {/* robe */}
            <path d="M214,420 L228,318 Q250,300 272,318 L286,420 Z" fill="#9A2C69" stroke="#6B1C49" strokeWidth="4" strokeLinejoin="round" />
            {/* raised arm toward the bubbles */}
            <path d="M268,332 Q300,312 322,292" fill="none" stroke="#9A2C69" strokeWidth="11" strokeLinecap="round" />
            <circle cx="324" cy="290" r="8" fill="#F2C9A0" stroke="#C98D5A" strokeWidth="2.5" />
            {/* head */}
            <circle cx="250" cy="280" r="20" fill="#F2C9A0" stroke="#C98D5A" strokeWidth="3" />
            {/* beard */}
            <path d="M233,284 Q250,316 267,284 Q262,296 250,296 Q238,296 233,284 Z" fill="#EFE8DC" stroke="#D8CFC0" strokeWidth="2.5" strokeLinejoin="round" />
            {/* tiny glasses */}
            <circle cx="243" cy="276" r="5.5" fill="none" stroke="#5E3A1C" strokeWidth="2" />
            <circle cx="257" cy="276" r="5.5" fill="none" stroke="#5E3A1C" strokeWidth="2" />
            <line x1="248.5" y1="276" x2="251.5" y2="276" stroke="#5E3A1C" strokeWidth="2" />
            <circle cx="243" cy="276" r="1.8" fill="#3E2A1E" />
            <circle cx="257" cy="276" r="1.8" fill="#3E2A1E" />
            {/* tall pointed hat + gold star */}
            <path d="M227,258 L250,192 L273,258 Z" fill="#7A2C55" stroke="#4E1A38" strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="220" y="256" width="60" height="11" rx="5.5" fill="#9A2C69" stroke="#4E1A38" strokeWidth="3" />
            <path d="M250,214 L252.6,221.6 L260.6,221.9 L254.3,226.8 L256.4,234.5 L250,230 L243.6,234.5 L245.7,226.8 L239.4,221.9 L247.4,221.6 Z" fill="#FFD154" />
            {/* feet */}
            <ellipse cx="238" cy="420" rx="10" ry="5" fill="#4E1A38" />
            <ellipse cx="262" cy="420" rx="10" ry="5" fill="#4E1A38" />
          </g>
        </svg>
      </div>

      {/* the master's speech bubble with the riddle */}
      <div className="absolute" style={{ left: `${pctX(452)}%`, top: `${pctY(104)}%`, width: "36%", transform: "translate(-50%, -50%)", zIndex: 20 }} dir={fa ? "rtl" : "ltr"}>
        <div className="relative rounded-2xl px-3 py-2" style={{ background: "#FFF8E1", border: "3px solid #C9A227", boxShadow: "0 3px 0 rgba(0,0,0,.3)" }}>
          <span
            className="absolute"
            style={fa ? { right: -9, top: 18, width: 14, height: 14, background: "#FFF8E1", borderLeft: "3px solid #C9A227", borderBottom: "3px solid #C9A227", transform: "rotate(45deg)" } : { left: -9, top: 18, width: 14, height: 14, background: "#FFF8E1", borderRight: "3px solid #C9A227", borderBottom: "3px solid #C9A227", transform: "rotate(45deg)" }}
            aria-hidden
          />
          <p className="text-[10.5px] font-black leading-snug text-[#6B3A1E]">
            {fa
              ? "اگر مرا داشته باشی، می‌خواهی به اشتراک بگذاری؛ اگر به اشتراک بگذاری، دیگر مرا نداری!"
              : "If you have me, you want to share me; once you share me, you no longer have me!"}
          </p>
        </div>
      </div>

      {/* three thought bubbles */}
      {BUBBLES.map((b) => {
        const popped = demo === b.key;
        const shining = b.key === CORRECT_KEY && winOpen;
        return (
          <div
            key={`bb${b.key}`}
            className="absolute"
            style={{
              left: `${pctX(640)}%`,
              top: `${pctY(b.y)}%`,
              width: "18%",
              transform: "translate(-50%, -50%)",
              zIndex: 22,
              borderRadius: 26,
              animation: hl && b.key === CORRECT_KEY ? "l595-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <button
              type="button"
              onClick={() => tapBubble(b.key)}
              disabled={frozen || winOpen || popped}
              aria-label={fa ? `حباب ${b.fa}` : `bubble ${b.en}`}
              className="relative block w-full border-0 p-0"
              style={{
                background: shining ? "#FFE9AE" : "#FFF8E1",
                border: "3px solid #C9A227",
                borderRadius: "42px 50px 44px 54px",
                boxShadow: shining ? "0 0 24px #FFD154" : "0 3px 0 rgba(0,0,0,.3)",
                cursor: frozen || winOpen || popped ? "default" : "pointer",
              }}
            >
              {/* trailing bubbles toward the master */}
              <span className="absolute rounded-full" style={{ left: -14, bottom: -2, width: 13, height: 13, background: "#FFF8E1", border: "2.5px solid #C9A227" }} aria-hidden />
              <span className="absolute rounded-full" style={{ left: -27, bottom: -14, width: 8, height: 8, background: "#FFF8E1", border: "2px solid #C9A227" }} aria-hidden />

              <div className="flex flex-col items-center gap-1 px-2 py-2.5" style={popped ? { animation: "l595-regrow .35s ease both" } : undefined}>
                {popped ? (
                  b.key === "coins" ? (
                    <>
                      <span className="flex items-center gap-1" dir="ltr">
                        <CoinStackSvg />
                        <svg viewBox="0 0 20 14" width="18" height="13" aria-hidden>
                          <path d="M2,7 H15 M11,3 L15,7 L11,11" fill="none" stroke="#C97B1D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <CoinStackSvg />
                      </span>
                      <span className="text-center text-[8.5px] font-black leading-tight text-[#A3492F]" dir={fa ? "rtl" : "ltr"}>
                        {fa ? "تقسیم می‌شود ولی می‌ماند!" : "Shared — yet it stays!"}
                      </span>
                    </>
                  ) : (
                    <>
                      <MegaphoneSvg waves />
                      <span className="text-center text-[8.5px] font-black leading-tight text-[#A3492F]" dir={fa ? "rtl" : "ltr"}>
                        {fa ? "پخش می‌شود ولی از دست نمی‌رود!" : "It spreads — you keep it!"}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    {b.key === "coins" && <CoinStackSvg />}
                    {b.key === "news" && <MegaphoneSvg />}
                    {b.key === "secret" && <PadlockSvg open={shining} />}
                    <span className="text-[11px] font-black text-[#6B3A1E]" dir={fa ? "rtl" : "ltr"}>
                      {fa ? b.fa : b.en}
                    </span>
                  </>
                )}
              </div>
            </button>
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "پاسخ استاد «راز» بود!"
              : "The master's answer: a secret!"
            : fa
              ? "حباب‌ها را امتحان کن؛ چیزی را پیدا کن که با گفتن از دست می‌رود."
              : "Test the bubbles; find what vanishes the moment you share it."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #9A2C69", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پاسخ: راز!" : "Answer: a secret!"}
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
