"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Calendar Code («رمز تقویم»). DOCX:                      */
/* «رمز گاوصندوق از روی تقویم به دست می‌آید؛ روزهای علامت‌دار کدام‌اند؟» */
/* Solution: enter the marked days 3, 7, 12 in ascending order.        */
/* Mechanic: Calendar Day-Order Code (medium).                         */
/* SCENE: warm wall; big cute calendar page pinned top-center (header  */
/* «تقویم», 6x5 grid of 30 day cells with num() digits); days 3, 7, 12 */
/* carry a hand-drawn red X (two strokes). A cute flat safe bottom-    */
/* center: round door with dial ring, 3 slot chips on top showing the  */
/* entered days ("?" when empty), small circular reset button (↺).     */
/* INTERACTION: tapping a marked day appends its number to the slots   */
/* (pop + sfx.click, onProgress(n/3)); tapping an UNmarked day →       */
/* rate-limited mistake «این روز علامت ندارد!». Reset clears entries.  */
/* At 3 entries → 600ms auto-check: [3,7,12] → sfx.unlock, dial spins, */
/* door swings open (rotateY), golden glow + badge «گاوصندوق باز شد!»  */
/* + confetti → onSolved ~1.9s. Wrong order → mistake «ترتیب روزها     */
/* درست نیست!» + slots clear automatically.                            */
/* hintPulse: the three X-marked days pulse until all found, then the  */
/* safe pulses.                                                        */
/* KEY LAYOUT: calendar center (450,166) w 56%; safe (450,362) w 27%;  */
/* slot chips row y 296; reset button (592,330).                       */
/* DIFFERS from L442 (two-phase evidence tap): sequential code entry   */
/* on a safe with automatic order checking.                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];
const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);
const MARKED = [3, 7, 12];

function XMark() {
  return (
    <svg viewBox="0 0 40 40" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <g stroke="#E05A4E" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" fill="none">
        <path d="M 9 10 Q 20 20 31 30" />
        <path d="M 30 9 Q 20 21 10 31" />
      </g>
    </svg>
  );
}

export default function Level443({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [entered, setEntered] = useState<number[]>(() => (solved ? [3, 7, 12] : []));
  const [opened, setOpened] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [checking, setChecking] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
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

  function crackSafe() {
    setOpened(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.sparkle(), 300));
    timers.current.push(window.setTimeout(() => sfx.chime(), 650));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1000));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  function tapDay(d: number) {
    if (frozen || checking) return;
    if (!MARKED.includes(d)) {
      wrong({ fa: "این روز علامت ندارد!", en: "That day has no mark!" });
      return;
    }
    if (entered.includes(d)) return;
    const next = [...entered, d];
    setEntered(next);
    sfx.click();
    onProgress(next.length / 3);
    if (next.length === 3) {
      setChecking(true);
      timers.current.push(
        window.setTimeout(() => {
          if (next[0] === 3 && next[1] === 7 && next[2] === 12) {
            crackSafe();
          } else {
            wrong({ fa: "ترتیب روزها درست نیست!", en: "The day order is wrong!" });
            setEntered([]);
            setChecking(false);
          }
        }, 600)
      );
    }
  }

  function resetEntries() {
    if (frozen || checking || entered.length === 0) return;
    setEntered([]);
    sfx.tick();
  }

  const allFound = entered.length === 3;
  const hlDay = (n: number) => hintPulse > 0 && !frozen && !allFound && MARKED.includes(n) && !entered.includes(n);
  const hlSafe = hintPulse > 0 && !frozen && allFound;

  return (
    <Scene bg="#F5EBD8">
      <style>{`
        @keyframes l443-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l443-spin { to { transform: rotate(720deg); } }
        @keyframes l443-twinkle { 0%,100% { opacity: .25; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* wall + floor scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBF3E4" stroke="#D8C6A4" strokeWidth="7" />
          <rect x="14" y="384" width="872" height="62" rx="14" fill="#EADCC2" stroke="#DBCBA6" strokeWidth="4" />
          <line x1="20" y1="404" x2="880" y2="404" stroke="#E2D3B0" strokeWidth="3" />
          {/* little wall picture */}
          <rect x="120" y="60" width="90" height="70" rx="10" fill="#FFFDF5" stroke="#C9B896" strokeWidth="4" />
          <circle cx="152" cy="92" r="12" fill="#7CB56B" />
          <path d="M 170 108 L 196 84" stroke="#E0A25C" strokeWidth="5" strokeLinecap="round" fill="none" />
          <rect x="700" y="70" width="76" height="56" rx="9" fill="#FFFDF5" stroke="#C9B896" strokeWidth="4" />
          <path d="M 712 112 L 730 92 L 744 104 L 762 86" stroke="#E0A25C" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* calendar page */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(164)}%`, width: "56%", minWidth: 300, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <div className="relative" style={{ background: "#FFFDF5", border: "4px solid #C9B896", borderRadius: 18, padding: "8px 10px 10px", boxShadow: "0 4px 10px rgba(0,0,0,.08)", animation: "pop-in .4s ease both" }} aria-hidden={false}>
          <div className="absolute" style={{ left: "50%", top: -11, width: 22, height: 22, marginLeft: -11, borderRadius: "50%", background: "#E05A4E", border: "3px solid #B23B31", boxShadow: "0 2px 3px rgba(0,0,0,.2)" }} aria-hidden />
          <div style={{ background: "#E57373", borderRadius: 12, padding: "3px 10px", marginBottom: 8, textAlign: "center" }}>
            <span className="text-sm font-black text-[#FFF8E1]" dir={fa ? "rtl" : "ltr"}>
              {fa ? "تقویم" : "Calendar"}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 5 }}>
            {DAYS.map((n) => (
              <div key={`day${n}`} className="relative" style={{ aspectRatio: "1 / 0.9" }}>
                <button
                  type="button"
                  aria-label={fa ? `روز ${num(n, lang)}` : `day ${num(n, lang)}`}
                  aria-pressed={entered.includes(n)}
                  onClick={() => tapDay(n)}
                  disabled={frozen || checking}
                  className="block h-full w-full border-0 bg-transparent p-0"
                  style={{ cursor: frozen || checking ? "default" : "pointer" }}
                >
                  <span
                    className="flex h-full w-full items-center justify-center rounded-lg text-[12px] font-black"
                    style={{
                      background: entered.includes(n) ? "#FFE9A8" : MARKED.includes(n) ? "#FFE9E0" : "#FFF8E1",
                      border: "2px solid",
                      borderColor: entered.includes(n) ? "#DBA93B" : MARKED.includes(n) ? "#EFA8A0" : "#E9DCBE",
                      color: "#6D4C41",
                      animation: hlDay(n) ? `l443-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                    }}
                    dir={fa ? "rtl" : "ltr"}
                  >
                    {num(n, lang)}
                  </span>
                </button>
                {MARKED.includes(n) && <XMark />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* safe slot chips (entered days) */}
      <div className="absolute flex" style={{ left: `${pctX(450)}%`, top: `${pctY(296)}%`, transform: "translate(-50%, -50%)", gap: 8, zIndex: 13 }}>
        {[0, 1, 2].map((k) => (
          <span
            key={`slot${k}-${entered[k] ?? "x"}`}
            className="flex items-center justify-center rounded-xl text-[16px] font-black"
            style={{
              width: 38,
              height: 32,
              background: entered[k] !== undefined ? "#FFE9A8" : "#FFFDF5",
              border: "2.5px solid",
              borderColor: entered[k] !== undefined ? "#DBA93B" : "#C9A227",
              color: entered[k] !== undefined ? "#8C5A10" : "#C0B49A",
              animation: entered[k] !== undefined ? "pop-in .3s ease both" : undefined,
            }}
            aria-label={entered[k] !== undefined ? (fa ? `خانهٔ ${num(k + 1, lang)}: روز ${num(entered[k], lang)}` : `slot ${k + 1}: day ${entered[k]}`) : fa ? `خانهٔ ${num(k + 1, lang)} خالی` : `slot ${k + 1} empty`}
            dir={fa ? "rtl" : "ltr"}
          >
            {entered[k] !== undefined ? num(entered[k], lang) : "?"}
          </span>
        ))}
      </div>

      {/* the safe */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(362)}%`, width: "27%", minWidth: 190, aspectRatio: "260 / 175", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlSafe ? `l443-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <svg viewBox="0 0 260 175" className="block h-full w-full" aria-hidden>
          <rect x="10" y="8" width="240" height="150" rx="18" fill="#A1887F" stroke="#6D4C41" strokeWidth="6" />
          <rect x="10" y="150" width="46" height="16" rx="6" fill="#6D4C41" />
          <rect x="204" y="150" width="46" height="16" rx="6" fill="#6D4C41" />
          <rect x="22" y="20" width="14" height="126" rx="6" fill="#8D6E63" />
          <circle cx="240" cy="24" r="4" fill="#5D4037" />
          <circle cx="240" cy="142" r="4" fill="#5D4037" />
          {/* dark interior behind the round door */}
          <circle cx="130" cy="84" r="56" fill="#3E3226" />
        </svg>
        {/* golden glowing interior (above the door once it swings open) */}
        <div
          className="pointer-events-none absolute flex items-center justify-center"
          style={{ left: "20%", top: "14%", width: "60%", aspectRatio: "1 / 1", opacity: opened ? 1 : 0, transition: "opacity .6s ease .8s" }}
          aria-hidden
        >
          <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(closest-side, #FFE9A8 0%, rgba(255,233,168,0) 78%)" }} />
          {[0, 1, 2].map((s) => (
            <svg key={`tw${s}`} viewBox="0 0 20 20" className="absolute" style={{ width: "18%", left: `${18 + s * 26}%`, top: `${18 + ((s * 37) % 48)}%`, animation: opened ? `l443-twinkle 1s ${s * 0.25}s ease-in-out infinite` : undefined }}>
              <path d="M 10 1 L 12 8 L 19 10 L 12 12 L 10 19 L 8 12 L 1 10 L 8 8 Z" fill="#FFD154" />
            </svg>
          ))}
        </div>
        {/* round safe door (swings open on its left hinge) */}
        <div
          className="absolute"
          style={{
            left: "20%",
            top: "14%",
            width: "60%",
            aspectRatio: "1 / 1",
            transform: opened ? "perspective(520px) rotateY(-112deg)" : "rotateY(0deg)",
            transformOrigin: "left center",
            transition: "transform .95s cubic-bezier(.5,.1,.3,1) .25s",
          }}
          aria-hidden
        >
          <svg viewBox="0 0 120 120" className="block h-full w-full">
            <circle cx="60" cy="60" r="56" fill="#B7A08C" stroke="#6D4C41" strokeWidth="6" />
            <circle cx="60" cy="60" r="44" fill="#A18B76" stroke="#6D4C41" strokeWidth="3" />
            <g style={{ transformOrigin: "60px 60px", animation: opened ? "l443-spin 1.1s ease-in-out forwards" : undefined }}>
              <circle cx="60" cy="60" r="26" fill="none" stroke="#6D4C41" strokeWidth="4" strokeDasharray="7 6" />
              <line x1="60" y1="34" x2="60" y2="86" stroke="#C9A227" strokeWidth="7" strokeLinecap="round" />
              <line x1="34" y1="60" x2="86" y2="60" stroke="#C9A227" strokeWidth="7" strokeLinecap="round" />
              <circle cx="60" cy="60" r="11" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
            </g>
            <circle cx="18" cy="26" r="3.5" fill="#6D4C41" />
            <circle cx="102" cy="26" r="3.5" fill="#6D4C41" />
            <circle cx="18" cy="94" r="3.5" fill="#6D4C41" />
            <circle cx="102" cy="94" r="3.5" fill="#6D4C41" />
          </svg>
        </div>
      </div>

      {/* reset button next to the safe */}
      <div className="absolute" style={{ left: `${pctX(592)}%`, top: `${pctY(330)}%`, width: "5.5%", minWidth: 40, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 13 }}>
        <button
          type="button"
          aria-label={fa ? "پاک کردن روزها" : "clear entries"}
          onClick={resetEntries}
          disabled={frozen || checking}
          className="block h-full w-full border-0 bg-transparent p-0"
          style={{ cursor: frozen || checking ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 40 40" className="block h-full w-full" aria-hidden>
            <circle cx="20" cy="20" r="18" fill="#FFFDF5" stroke="#C9B896" strokeWidth="3" />
            <path d="M 29 23 A 10 10 0 1 1 20 10" fill="none" stroke="#8D6E63" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 20 4 L 20 15 L 28 10 Z" fill="#8D6E63" />
          </svg>
        </button>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "26%", top: "92%", width: "48%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? `روزهای ${num(3, lang)}، ${num(7, lang)} و ${num(12, lang)} رمز گاوصندوق بودند! 🔓`
              : `Days ${num(3, lang)}, ${num(7, lang)} and ${num(12, lang)} were the safe code! 🔓`
            : fa
              ? "رمز گاوصندوق از روی تقویم به دست می‌آید؛ روزهای علامت‌دار کدام‌اند؟"
              : "The safe code hides in the calendar; which marked days are they?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "13%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "گاوصندوق باز شد! 🔓✨" : "Safe cracked! 🔓✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
