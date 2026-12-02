"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Four Hands («عقربه‌های چهارگانه»). META:                 */
/* «ساعت دیواری چهار عقربه دارد؛ کدام‌یک زمان واقعی را نشان می‌دهد؟»    */
/* Wall clock with FOUR colored hands; only one matches the digital    */
/* display «۰۳:۰۰». Mechanic: Four-Hand Digital Match (easy).          */
/* SCENE: cozy room wall. Big wall clock centered (450,190, r 150):    */
/* white face, hour ticks, cute bell ears on top. Hands mounted at     */
/* center: hand-0 red UP (12:00), hand-1 green RIGHT (3:00) = CORRECT, */
/* hand-2 orange DOWN (6:00), hand-3 teal LEFT (9:00); slightly        */
/* different lengths. Digital panel at (450,398, w 26%) glowing green  */
/* mono text + label «زمان واقعی» / "True time".                       */
/* INTERACTION: 4 invisible 64px hit circles at hand tips              */
/* (450,78)/(568,190)/(450,302)/(332,190). Tap index 1 → wrong hands   */
/* fade+droop (CSS), correct hand pulses green, panel flashes,         */
/* sfx.chime, badge «ساعت درست پیدا شد! ⏰», win sequence. Tap wrong → */
/* that hand shakes + toast «این عقربه با نمایشگر نمی‌خواند!».          */
/* hintPulse: 1→glow digital panel; 2→glow all four tip zones;         */
/* 3→glow ONLY the correct (right) tip.                                */
/* KEY LAYOUT: clock (450,190,r150); tips (450,78)/(568,190)/          */
/* (450,302)/(332,190); panel (450,398).                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ACCENT = "#6A1B9A";
const CLOCK_CX = 450;
const CLOCK_CY = 190;

/* hand lengths (px in scene space) + rotation angle (CSS deg) */
const HANDS: { len: number; ang: number; color: string; dark: string }[] = [
  { len: 120, ang: -90, color: "#E53935", dark: "#B71C1C" }, /* 0 up    */
  { len: 110, ang: 0, color: "#43A047", dark: "#1B5E20" },   /* 1 right = CORRECT */
  { len: 115, ang: 90, color: "#FB8C00", dark: "#E65100" },  /* 2 down  */
  { len: 105, ang: 180, color: "#26A69A", dark: "#00695C" }, /* 3 left  */
];
const TIPS: [number, number][] = [
  [450, 78],
  [568, 190],
  [450, 302],
  [332, 190],
];

export default function Level463({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [picked, setPicked] = useState<number | null>(solved ? 1 : null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 250));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  function tapTip(i: number) {
    if (solved || celebrate || picked !== null) return;
    if (i === 1) {
      setPicked(1);
      winSequence();
      return;
    }
    wrong({ fa: "این عقربه با نمایشگر نمی‌خواند!", en: "This hand doesn't match the display!" });
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
  }

  const frozen = solved || celebrate;
  const goodPicked = picked === 1;
  const hlPanel = hintPulse === 1 && !frozen;
  const hlAllTips = hintPulse === 2 && !frozen;
  const hlRightTip = hintPulse >= 3 && !frozen;
  const timeText = fa ? `۰${num(3, lang)}:${num(0, lang)}${num(0, lang)}` : "03:00";

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l463-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l463-shake { 0%,100% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-4px) rotate(-4deg); } 50% { transform: translateX(4px) rotate(4deg); } 75% { transform: translateX(-3px) rotate(-3deg); } }
        @keyframes l463-droop { 0% { opacity: 1; transform: rotate(0deg) translateY(0); } 100% { opacity: .3; transform: rotate(16deg) translateY(7px); } }
        @keyframes l463-good { 0%,100% { filter: drop-shadow(0 0 4px rgba(102,187,106,.5)); } 50% { filter: drop-shadow(0 0 14px #66BB6A); } }
        @keyframes l463-flash { 0%,100% { box-shadow: 0 0 4px rgba(105,240,174,.4); } 50% { box-shadow: 0 0 18px #69F0AE; } }
        @keyframes l463-tick { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
      `}</style>

      {/* scenery: cozy wall + big wall clock */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF4E6" stroke="#D9C6EA" strokeWidth="7" />
          {/* soft wall stripes */}
          {[130, 320, 700, 830].map((wx, wi) => (
            <rect key={`ws${wi}`} x={wx} y="30" width="26" height="400" rx="12" fill="#F3E7F7" opacity="0.8" />
          ))}
          {/* baseboard */}
          <rect x="6" y="420" width="888" height="34" rx="12" fill="#EADFF3" />
          <line x1="6" y1="420" x2="894" y2="420" stroke="#D9C6EA" strokeWidth="4" />
          {/* little wall shelf with plant */}
          <rect x="708" y="118" width="120" height="12" rx="6" fill="#C9A86A" />
          <rect x="748" y="92" width="18" height="26" rx="4" fill="#CE93D8" />
          <path d="M 757 92 C 748 78 752 70 757 64 C 762 70 766 78 757 92 Z" fill="#7CB56B" />
          <rect x="786" y="100" width="14" height="18" rx="3" fill="#90CAF9" />
          {/* bell ears on top of the clock */}
          <line x1="392" y1="58" x2="406" y2="86" stroke="#8D6E63" strokeWidth="9" strokeLinecap="round" />
          <line x1="508" y1="58" x2="494" y2="86" stroke="#8D6E63" strokeWidth="9" strokeLinecap="round" />
          <g style={{ transformOrigin: "450px 44px", animation: !frozen ? "l463-tick 2.4s ease-in-out infinite" : undefined }}>
            <circle cx="398" cy="44" r="20" fill="#FFD154" stroke="#C9A86A" strokeWidth="4" />
            <circle cx="502" cy="44" r="20" fill="#FFD154" stroke="#C9A86A" strokeWidth="4" />
            <circle cx="393" cy="40" r="5" fill="#FFFDF5" opacity="0.9" />
            <circle cx="497" cy="40" r="5" fill="#FFFDF5" opacity="0.9" />
          </g>
          {/* clock face */}
          <circle cx={CLOCK_CX} cy={CLOCK_CY} r="150" fill="#8D6E63" />
          <circle cx={CLOCK_CX} cy={CLOCK_CY} r="136" fill="#FFFDF5" stroke="#E0D3C8" strokeWidth="3" />
          {/* hour ticks */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const major = i % 3 === 0;
            const r1 = major ? 118 : 126;
            const r2 = 132;
            return (
              <line
                key={`tk${i}`}
                x1={CLOCK_CX + r1 * Math.sin(a)}
                y1={CLOCK_CY - r1 * Math.cos(a)}
                x2={CLOCK_CX + r2 * Math.sin(a)}
                y2={CLOCK_CY - r2 * Math.cos(a)}
                stroke={major ? "#8D6E63" : "#C9BBAE"}
                strokeWidth={major ? 7 : 4}
                strokeLinecap="round"
              />
            );
          })}
          {/* cute clock face details (blush + eyes above center) */}
          <circle cx="408" cy="146" r="7" fill="#F8BBD0" opacity="0.8" />
          <circle cx="492" cy="146" r="7" fill="#F8BBD0" opacity="0.8" />
          <circle cx="414" cy="132" r="5.5" fill="#5D4037" />
          <circle cx="486" cy="132" r="5.5" fill="#5D4037" />
          <circle cx="416" cy="130" r="2" fill="#FFFDF5" />
          <circle cx="488" cy="130" r="2" fill="#FFFDF5" />
          {/* center hub */}
          <circle cx={CLOCK_CX} cy={CLOCK_CY} r="15" fill="#6D4C41" stroke="#FFFDF5" strokeWidth="4" />
        </svg>
      </div>

      {/* the four hands — anchored at clock center, rotated about left-center */}
      {HANDS.map((h, i) => {
        const droop = goodPicked && i !== 1;
        return (
          <div
            key={`hd${i}`}
            className="absolute"
            aria-hidden
            style={{
              left: `${pctX(CLOCK_CX)}%`,
              top: `${pctY(CLOCK_CY)}%`,
              width: `${(h.len / 900) * 96}%`,
              minWidth: 46,
              aspectRatio: `${h.len} / 16`,
              transform: `translate(0, -50%) rotate(${h.ang}deg)`,
              transformOrigin: "0% 50%",
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            <svg
              viewBox={`0 0 ${h.len} 16`}
              className="block h-full w-full overflow-visible"
              aria-hidden
              style={{
                animation: droop
                  ? "l463-droop 1s ease forwards"
                  : shakeIdx === i
                    ? "l463-shake .55s ease"
                    : goodPicked && i === 1 && !solved
                      ? "l463-good 1s ease-in-out infinite"
                      : undefined,
              }}
            >
              <rect x="0" y="2" width={h.len - 16} height="12" rx="6" fill={h.color} stroke={h.dark} strokeWidth="2" />
              <polygon points={`${h.len - 16},0.5 ${h.len},8 ${h.len - 16},15.5`} fill={h.dark} />
              <circle cx={h.len - 16} cy="8" r="3" fill="#FFFDF5" opacity="0.85" />
            </svg>
          </div>
        );
      })}

      {/* center pin cap over the hands */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(CLOCK_CX)}%`,
          top: `${pctY(CLOCK_CY)}%`,
          width: 18,
          height: 18,
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          background: "#6D4C41",
          border: "3px solid #FFFDF5",
          borderRadius: 999,
        }}
      />

      {/* digital display panel */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "نمایشگر زمان واقعی" : "true time display"}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(398)}%`,
          width: "26%",
          minWidth: 200,
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          background: "#263238",
          border: "4px solid #455A64",
          borderRadius: 20,
          padding: "6px 10px 8px",
          textAlign: "center",
          animation: hlPanel ? `l463-hint 1.1s ease-in-out ${hintPulse}` : celebrate && !solved ? "l463-flash .8s ease-in-out infinite" : undefined,
        }}
      >
        <div className="text-[10px] font-black tracking-widest text-[#B0BEC5]" dir={fa ? "rtl" : "ltr"}>
          {fa ? "زمان واقعی" : "True time"}
        </div>
        <div className="font-mono text-2xl font-black leading-tight text-[#69F0AE]" style={{ textShadow: "0 0 10px rgba(105,240,174,.7)" }} dir="ltr">
          {timeText}
        </div>
      </div>

      {/* invisible tip hit zones (reveal softly when hinted) */}
      {TIPS.map(([tx, ty], i) => {
        const hinted = hlAllTips || (hlRightTip && i === 1);
        return (
          <div
            key={`tip${i}`}
            role="button"
            aria-label={fa ? `عقربهٔ ${i + 1}` : `hand ${i + 1}`}
            onClick={() => tapTip(i)}
            style={{
              left: `${pctX(tx)}%`,
              top: `${pctY(ty)}%`,
              width: 64,
              height: 64,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              position: "absolute",
              borderRadius: 999,
              cursor: frozen || picked !== null ? "default" : "pointer",
              background: hinted ? "rgba(255,209,84,.16)" : "transparent",
              border: hinted ? "3px dashed rgba(255,209,84,.8)" : "3px dashed transparent",
              animation: hinted ? `l463-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          />
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "عقربه‌ها را با نمایشگر سنجیدم؛ فقط عقربهٔ سمت راست ساعت ۳:۰۰ را نشان می‌داد."
              : "I compared the hands with the display; only the right-hand one matched 03:00."
            : fa
              ? "ساعت دیواری چهار عقربه دارد؛ کدام‌یک زمان واقعی را نشان می‌دهد؟"
              : "The wall clock has four hands; which one shows the real time?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: `3px solid ${ACCENT}`, borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ساعت درست پیدا شد! ⏰" : "Found the true hand! ⏰"}
            </span>
          </div>
          {Array.from({ length: 14 }, (_, i) => CONFETTI_COLORS[i % CONFETTI_COLORS.length]).map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 6.3}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.13}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke={ACCENT} strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
