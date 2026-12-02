"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 420 — The Three-Digit Lock («قفل سه‌رقمی»). DOCX:              */
/* «قفل اتاق سه‌رقمی است؛ رمز را پیدا کن.» — «پنجره‌ها ۳، ساعت‌ها ۲ و    */
/* تابلوها ۴ تا هستند؛ رمز ۳۲۴ است.»                                   */
/* Mechanic: Tap Count Triple Dials (medium). Cozy night room: slate   */
/* wall #455A64 + cream wainscot + wooden floor + pink rug. LEFT: big  */
/* door (frame x76..224, y78..392) carrying the lock panel: order      */
/* plaque (mini window،clock،painting pictograms), three digit windows */
/* (0/0/0) each with ▲/▼ buttons, and a round OK button below. In the  */
/* room: THREE windows (330,110)(450,110)(570,110), TWO clocks         */
/* (400,218)(640,160), FOUR paintings (330,300)(500,270)(640,310)      */
/* (740,230).                                                          */
/* INTERACTION: tapping any object bumps its category chip (three      */
/* chips above the scene: windows n/3, clocks n/2, paintings n/4,      */
/* capped at the true totals) with sfx.tick + a brief gold glow on the */
/* tapped object. When ALL chips complete → the dials AUTO-FILL to     */
/* 3-2-4 with a click per dial (280ms apart), the OK button starts     */
/* glowing gold, onProgress(.6). OK while glowing → the door swings    */
/* open (rotateY, warm light behind) + sfx.unlock + fanfare → onSolved */
/* (onProgress 1). Wrong paths: OK with incomplete chips → onMistake   */
/* «اول همهٔ پنجره‌ها، ساعت‌ها و تابلوها را بشمار!» + panel shake; OK    */
/* with wrong dials (arrows work anytime for QA) → onMistake «رمز      */
/* درست نیست؛ دوباره بشمار!» + red dial shake. hintPulse → order       */
/* plaque until any count, then the objects+chip of the first          */
/* incomplete category.                                                */
/* KEY SVG COORDS: door center (150,235); panel on door (~150,190);    */
/* windows y110; clocks (400,218)(640,160); paintings y230..310; OK    */
/* code = 3-2-4.                                                       */
/* DIFFERS from L404/L405: counting mechanic feeding a mechanical      */
/* lock — no dragging; two failure modes (un-counted vs wrong code).   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const pctW = (w: number) => (w / 900) * 96;
const pctH = (h: number) => (h / 460) * 82;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

type Cat = "w" | "c" | "p";
const TOTALS: Record<Cat, number> = { w: 3, c: 2, p: 4 };
const CODE = [3, 2, 4];
const DIG = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const WIN_POS = [
  { x: 330, y: 110 },
  { x: 450, y: 110 },
  { x: 570, y: 110 },
];
const CLOCK_POS = [
  { x: 400, y: 218 },
  { x: 640, y: 160 },
];
const PAINT_POS = [
  { x: 330, y: 300, v: 0 },
  { x: 500, y: 270, v: 1 },
  { x: 640, y: 310, v: 2 },
  { x: 740, y: 230, v: 3 },
];
const CHIP_LABEL: Record<Cat, { fa: string; en: string }> = {
  w: { fa: "پنجره‌ها", en: "windows" },
  c: { fa: "ساعت‌ها", en: "clocks" },
  p: { fa: "تابلوها", en: "paintings" },
};
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function ChipIcon({ c }: { c: Cat }) {
  if (c === "w") {
    return (
      <svg viewBox="0 0 18 18" className="w-[14px]" aria-hidden>
        <rect x="2.5" y="2.5" width="13" height="13" rx="2" fill="none" stroke="#5D4037" strokeWidth="2" />
        <line x1="9" y1="2.5" x2="9" y2="15.5" stroke="#5D4037" strokeWidth="1.6" />
        <line x1="2.5" y1="9" x2="15.5" y2="9" stroke="#5D4037" strokeWidth="1.6" />
      </svg>
    );
  }
  if (c === "c") {
    return (
      <svg viewBox="0 0 18 18" className="w-[14px]" aria-hidden>
        <circle cx="9" cy="9" r="6.5" fill="none" stroke="#5D4037" strokeWidth="2" />
        <path d="M 9 5 L 9 9 L 12 10.5" fill="none" stroke="#5D4037" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" className="w-[14px]" aria-hidden>
      <rect x="2" y="3" width="14" height="12" rx="2" fill="none" stroke="#5D4037" strokeWidth="2" />
      <path d="M 4 13 L 8 8 L 11 11 L 14 7" fill="none" stroke="#5D4037" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WindowArt() {
  return (
    <svg viewBox="0 0 70 82" className="block w-full" aria-hidden>
      <rect x="4" y="4" width="62" height="74" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="12" y="12" width="46" height="58" rx="5" fill="#1C2431" />
      <circle cx="46" cy="28" r="9" fill="#FFF3C9" />
      <circle cx="24" cy="22" r="1.8" fill="#FFF8E1" />
      <circle cx="28" cy="48" r="1.5" fill="#FFF8E1" />
      <circle cx="44" cy="58" r="1.6" fill="#FFF8E1" />
      <line x1="35" y1="12" x2="35" y2="70" stroke="#8D6E63" strokeWidth="4" />
      <line x1="12" y1="41" x2="58" y2="41" stroke="#8D6E63" strokeWidth="4" />
    </svg>
  );
}

function ClockArt() {
  return (
    <svg viewBox="0 0 64 64" className="block w-full" aria-hidden>
      <circle cx="32" cy="32" r="26" fill="#FFF8E1" stroke="#8D6E63" strokeWidth="5" />
      <line x1="32" y1="32" x2="32" y2="16" stroke="#4E342E" strokeWidth="4" strokeLinecap="round" />
      <line x1="32" y1="32" x2="44" y2="38" stroke="#4E342E" strokeWidth="4" strokeLinecap="round" />
      <circle cx="32" cy="32" r="3" fill="#E57373" />
      <circle cx="32" cy="6" r="3.5" fill="#E57373" stroke="#C64949" strokeWidth="1.5" />
    </svg>
  );
}

function PaintingArt({ v }: { v: number }) {
  return (
    <svg viewBox="0 0 64 52" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="58" height="46" rx="6" fill="#6D4C41" stroke="#4E342E" strokeWidth="3" />
      <rect x="9" y="9" width="46" height="34" rx="3" fill={v === 0 ? "#E8F5E9" : v === 1 ? "#B3E5DC" : v === 2 ? "#FFE0B2" : "#FFF8E1"} />
      {v === 0 && (
        <g>
          <path d="M 12 40 L 24 22 L 34 40 Z" fill="#7CB56B" />
          <path d="M 28 40 L 40 26 L 52 40 Z" fill="#5E9150" />
          <circle cx="46" cy="17" r="5" fill="#FFD154" />
        </g>
      )}
      {v === 1 && (
        <g>
          <path d="M 12 34 Q 24 30 36 34 Q 46 37 52 34" fill="none" stroke="#80CBC4" strokeWidth="3" strokeLinecap="round" />
          <path d="M 26 34 L 34 34 L 30 26 Z" fill="#F48FB1" />
          <circle cx="44" cy="18" r="4" fill="#FFF3C9" />
        </g>
      )}
      {v === 2 && (
        <g>
          <circle cx="32" cy="30" r="9" fill="#E57373" />
          <path d="M 12 42 L 52 42" stroke="#E08E2E" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {v === 3 && (
        <path d="M 32 40 Q 18 30 22 20 Q 26 12 32 18 Q 38 12 42 20 Q 46 30 32 40 Z" fill="#F48FB1" stroke="#D96C92" strokeWidth="2" />
      )}
    </svg>
  );
}

export default function Level420({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [counts, setCounts] = useState<Record<Cat, number>>({ w: 0, c: 0, p: 0 });
  const countsRef = useRef<Record<Cat, number>>({ w: 0, c: 0, p: 0 });
  const [dials, setDials] = useState<number[]>([0, 0, 0]);
  const [done, setDone] = useState(false);
  const [panelShake, setPanelShake] = useState(false);
  const [dialShake, setDialShake] = useState(false);
  const [glow, setGlow] = useState<{ c: Cat; i: number; k: number } | null>(null);
  const doneRef = useRef(false);
  const autoRef = useRef(false);
  const glowKRef = useRef(0);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const cbRef = useRef(onProgress);
  useEffect(() => {
    cbRef.current = onProgress;
  });
  const fa = lang === "fa";
  const fd = (n: number) => (fa ? DIG[n] : String(n));
  const okLit = dials[0] === CODE[0] && dials[1] === CODE[1] && dials[2] === CODE[2];

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* all chips complete → auto-fill the dials to 3-2-4, click per dial
     (triggered from the tap handler itself — no effect cascade) */
  function tapObject(c: Cat, i: number) {
    if (solved || doneRef.current) return;
    sfx.tick();
    glowKRef.current += 1;
    setGlow({ c, i, k: glowKRef.current });
    timers.current.push(window.setTimeout(() => setGlow(null), 620));
    const next: Record<Cat, number> = { ...countsRef.current };
    if (next[c] < TOTALS[c]) next[c] = next[c] + 1;
    countsRef.current = next;
    setCounts(next);
    if (!autoRef.current && next.w >= TOTALS.w && next.c >= TOTALS.c && next.p >= TOTALS.p) {
      autoRef.current = true;
      cbRef.current(0.6);
      sfx.click();
      setDials([3, 0, 0]);
      timers.current.push(window.setTimeout(() => { sfx.click(); setDials([3, 2, 0]); }, 280));
      timers.current.push(window.setTimeout(() => { sfx.click(); setDials([3, 2, 4]); }, 560));
    }
  }

  function bump(i: number, d: number) {
    if (solved || doneRef.current) return;
    sfx.tick();
    setDials((v) => {
      const n = [...v];
      n[i] = (((n[i] + d) % 10) + 10) % 10;
      return n;
    });
  }

  function pressOk() {
    if (solved || doneRef.current) return;
    if (dials[0] === CODE[0] && dials[1] === CODE[1] && dials[2] === CODE[2]) {
      doneRef.current = true;
      setDone(true);
      onProgress(1);
      sfx.unlock();
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 600));
      timers.current.push(window.setTimeout(() => onSolved(), 1700));
      return;
    }
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    const complete = counts.w >= TOTALS.w && counts.c >= TOTALS.c && counts.p >= TOTALS.p;
    if (!complete) {
      sfx.fail();
      setPanelShake(true);
      timers.current.push(window.setTimeout(() => setPanelShake(false), 650));
      onMistake({
        fa: "اول همهٔ پنجره‌ها، ساعت‌ها و تابلوها را بشمار!",
        en: "First count all the windows, clocks and paintings!",
      });
    } else {
      sfx.fail();
      setDialShake(true);
      timers.current.push(window.setTimeout(() => setDialShake(false), 700));
      onMistake({
        fa: "رمز درست نیست؛ دوباره بشمار!",
        en: "That code is wrong; count again!",
      });
    }
  }

  const anyCount = counts.w > 0 || counts.c > 0 || counts.p > 0;
  const firstInc: Cat | null = counts.w < TOTALS.w ? "w" : counts.c < TOTALS.c ? "c" : counts.p < TOTALS.p ? "p" : null;
  const plaqueHint = hintPulse > 0 && !anyCount && !done && !solved;
  const catHint = (c: Cat) => hintPulse > 0 && anyCount && firstInc === c && !done && !solved;

  const artAnim = (c: Cat, i: number) => {
    if (glow && glow.c === c && glow.i === i) return `l420-tapglow .55s ease both ${glow.k}`;
    if (catHint(c)) return `l420-hint 1.1s ease-in-out ${hintPulse}`;
    return undefined;
  };

  return (
    <Scene bg="#263238">
      <style>{`
        @keyframes l420-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l420-tapglow { 0% { filter: drop-shadow(0 0 2px rgba(255,209,84,.4)); } 45% { filter: drop-shadow(0 0 14px #FFD154); } 100% { filter: drop-shadow(0 0 2px rgba(255,209,84,.4)); } }
        @keyframes l420-okglow { 0%,100% { box-shadow: 0 0 4px rgba(255,209,84,.6); transform: scale(1); } 50% { box-shadow: 0 0 18px #FFD154; transform: scale(1.07); } }
        @keyframes l420-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 45% { transform: translateX(7px); } 70% { transform: translateX(-4px); } }
        @keyframes l420-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* cozy night room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#455A64" stroke="#1C2431" strokeWidth="5" />
          {/* wainscot strip */}
          <rect x="25" y="252" width="850" height="20" fill="#E8D5B5" />
          <rect x="25" y="268" width="850" height="4" fill="#D9C6A6" />
          {/* wooden floor + rug */}
          <rect x="25" y="340" width="850" height="95" rx="20" fill="#6D4C41" />
          {[150, 320, 490, 660, 830].map((x) => (
            <line key={x} x1={x} y1="346" x2={x} y2="428" stroke="#5D4037" strokeWidth="3" />
          ))}
          <ellipse cx="460" cy="392" rx="150" ry="20" fill="#F48FB1" opacity="0.4" />
          {/* door frame + dark opening (the HTML door swings over it) */}
          <rect x="76" y="78" width="148" height="314" rx="14" fill="#5D4037" stroke="#3E2723" strokeWidth="5" />
          <rect x="84" y="86" width="132" height="298" rx="8" fill="#1C2431" />
        </svg>
      </div>

      {/* count chips */}
      <div className="absolute flex" style={{ left: "50%", top: "5.5%", transform: "translateX(-50%)", gap: 8, zIndex: 25 }}>
        {(["w", "c", "p"] as Cat[]).map((c) => {
          const complete = counts[c] >= TOTALS[c];
          const hint = catHint(c);
          return (
            <div
              key={c}
              className="flex items-center"
              style={{
                gap: 5,
                background: complete ? "#FFD154" : "#FFF8E1",
                border: `2px solid ${complete ? "#C9A227" : "#D9C6A6"}`,
                borderRadius: 999,
                padding: "3px 10px",
                boxShadow: "0 2px 4px rgba(0,0,0,.3)",
                animation: hint ? `l420-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
              aria-hidden
            >
              <ChipIcon c={c} />
              <span className="text-[11px] font-black text-[#4E342E]" dir={fa ? "rtl" : "ltr"}>
                {fa ? `${CHIP_LABEL[c].fa} ${fd(counts[c])}/${fd(TOTALS[c])}` : `${CHIP_LABEL[c].en} ${counts[c]}/${TOTALS[c]}`}
              </span>
            </div>
          );
        })}
      </div>

      {/* the door: warm light behind + swinging face + lock panel */}
      <div
        className="absolute"
        style={{ left: `${pctX(150)}%`, top: `${pctY(235)}%`, width: `${pctW(144)}%`, height: `${pctH(310)}%`, minWidth: 132, transform: "translate(-50%, -50%)", perspective: "700px", zIndex: 20 }}
      >
        <div
          className="pointer-events-none absolute"
          style={{
            inset: 6,
            borderRadius: 12,
            background: "radial-gradient(circle at 50% 45%, rgba(255,209,84,.95) 0%, rgba(255,167,38,.75) 55%, rgba(255,209,84,0) 100%)",
            opacity: done ? 1 : 0,
            transition: "opacity .9s ease .25s",
          }}
          aria-hidden
        />
        <div
          className="absolute"
          style={{
            inset: 0,
            background: "#8D6E63",
            border: "5px solid #5D4037",
            borderRadius: "8px 14px 4px 4px",
            transformOrigin: "left center",
            transform: done ? "rotateY(-78deg)" : "rotateY(0deg)",
            transition: "transform 1.2s ease-in-out",
            boxShadow: "inset 0 0 18px rgba(0,0,0,.25)",
          }}
        >
          {/* letter-slot decor */}
          <div className="absolute" style={{ left: "18%", top: "6%", width: "64%", height: "12%", border: "3px solid #6D4C41", borderRadius: 8, background: "#A1887F" }} />
          {/* knob */}
          <div className="absolute" style={{ right: "7%", top: "50%", width: 12, height: 12, borderRadius: 999, background: "#FFD154", border: "2px solid #C9A227" }} />
          {/* lock panel */}
          <div className="absolute" style={{ left: "50%", top: "26%", width: "94%", maxWidth: 150, transform: "translateX(-50%)" }}>
            <div
              style={{
                animation: panelShake ? "l420-shake .55s ease both" : undefined,
                background: "#37474F",
                border: "3px solid #263238",
                borderRadius: 12,
                padding: 6,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
              }}
            >
              {/* order plaque: window ، clock ، painting */}
              <div
                className="flex items-center"
                style={{
                  gap: 3,
                  background: "#FFF8E1",
                  borderRadius: 999,
                  padding: "2px 8px",
                  border: plaqueHint ? "2px dashed #C9A227" : "2px solid #D9C6A6",
                  animation: plaqueHint ? `l420-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                }}
              >
                <ChipIcon c="w" />
                <span className="text-[11px] font-black text-[#5D4037]">{fa ? "،" : ","}</span>
                <ChipIcon c="c" />
                <span className="text-[11px] font-black text-[#5D4037]">{fa ? "،" : ","}</span>
                <ChipIcon c="p" />
              </div>
              {/* three dials with ▲/▼ */}
              <div className="flex" style={{ gap: 8, animation: dialShake ? "l420-shake .55s ease both" : undefined }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex flex-col items-center" style={{ gap: 2 }}>
                    <button
                      type="button"
                      aria-label={fa ? "رقم بالاتر" : "digit up"}
                      onClick={() => bump(i, 1)}
                      disabled={solved || done}
                      className="border-none bg-transparent p-0 text-[13px] leading-none text-[#FFD154]"
                      style={{ cursor: solved || done ? "default" : "pointer" }}
                    >
                      ▲
                    </button>
                    <div
                      className="flex items-center justify-center"
                      style={{
                        width: 30,
                        height: 30,
                        background: "#1C2431",
                        border: `2px solid ${dialShake ? "#E57373" : "#90A4AE"}`,
                        borderRadius: 6,
                        color: "#FFD154",
                        fontWeight: 900,
                        fontSize: 18,
                      }}
                    >
                      {fd(dials[i])}
                    </div>
                    <button
                      type="button"
                      aria-label={fa ? "رقم پایین‌تر" : "digit down"}
                      onClick={() => bump(i, -1)}
                      disabled={solved || done}
                      className="border-none bg-transparent p-0 text-[13px] leading-none text-[#FFD154]"
                      style={{ cursor: solved || done ? "default" : "pointer" }}
                    >
                      ▼
                    </button>
                  </div>
                ))}
              </div>
              {/* round OK button */}
              <button
                type="button"
                aria-label={fa ? "تأیید رمز" : "confirm code"}
                onClick={pressOk}
                disabled={solved || done}
                className="border-solid font-black text-[#4E342E]"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 999,
                  borderStyle: "solid",
                  borderWidth: 3,
                  borderColor: okLit ? "#C9A227" : "#90A4AE",
                  background: okLit ? "#FFD154" : "#ECEFF1",
                  fontSize: 12,
                  cursor: solved || done ? "default" : "pointer",
                  animation: okLit ? "l420-okglow 1s ease-in-out infinite" : undefined,
                }}
              >
                {fa ? "تأیید" : "OK"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* windows (3) */}
      {WIN_POS.map((p, i) => (
        <button
          key={`w${i}`}
          type="button"
          aria-label={fa ? "پنجره" : "window"}
          onClick={() => tapObject("w", i)}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "9%", minWidth: 62, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
        >
          <div style={{ animation: artAnim("w", i), borderRadius: 10, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))" }}>
            <WindowArt />
          </div>
        </button>
      ))}

      {/* clocks (2) */}
      {CLOCK_POS.map((p, i) => (
        <button
          key={`c${i}`}
          type="button"
          aria-label={fa ? "ساعت دیواری" : "wall clock"}
          onClick={() => tapObject("c", i)}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8.5%", minWidth: 56, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
        >
          <div style={{ animation: artAnim("c", i), borderRadius: 999, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))" }}>
            <ClockArt />
          </div>
        </button>
      ))}

      {/* paintings (4) */}
      {PAINT_POS.map((p, i) => (
        <button
          key={`p${i}`}
          type="button"
          aria-label={fa ? "تابلو" : "painting"}
          onClick={() => tapObject("p", i)}
          disabled={solved || done}
          className="block absolute border-none bg-transparent p-0"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8.5%", minWidth: 58, transform: "translate(-50%, -50%)", zIndex: 15, cursor: solved || done ? "default" : "pointer" }}
        >
          <div style={{ animation: artAnim("p", i), borderRadius: 8, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))" }}>
            <PaintingArt v={p.v} />
          </div>
        </button>
      ))}

      {/* sparkle burst on solve */}
      {done &&
        [
          { x: 150, y: 120, d: 0 },
          { x: 210, y: 220, d: 0.12 },
          { x: 120, y: 300, d: 0.24 },
          { x: 200, y: 350, d: 0.36 },
        ].map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l420-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "در باز شد؛ رمز ۳۲۴ درست بود!"
              : "The door is open; code 3-2-4 was right!"
            : okLit
              ? fa
                ? "رمز آماده شد! دکمهٔ تأیید درخشان را بزن"
                : "The code is set! Press the glowing OK button"
              : fa
                ? "با ضربه زدن، اشیاء اتاق را بشمار و رمز را روی قفل در بچین"
                : "Tap the objects to count them, then set the code on the door lock"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#37474F", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "قفل سه‌رقمی باز شد! 🔐✨" : "The three-digit lock is open! 🔐✨"}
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
