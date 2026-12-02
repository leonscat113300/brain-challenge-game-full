"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 532 — The Logic Machines («ماشین‌های منطق»). DOCX:            */
/* «کدام عبارت از نظر منطقی با بقیه متفاوت است؟» — pick the option     */
/* whose conclusion does not follow its premise.                      */
/* Mechanic: Ball-Trace Premise Check (special). Mind Lab.            */
/* SCENE: four if-then machine cards in a 2×2 grid at (250,140),       */
/* (450,140), (250,310), (450,310) — each card (w 21%) holds the      */
/* statement text and a «بررسی» button. Running Check sends a ball    */
/* through a pipe into a basket: valid machines land the ball in the  */
/* green basket; machine 3 (index 2) is the broken one — «حامد خندید  */
/* ⇒ غزل آواز خواند» (affirming the consequent) — its ball falls into */
/* a red trap.                                                        */
/* INTERACTION: tap Check on machines to test them (ball animation),  */
/* then TAP the broken machine to accuse it → win. Accusing a valid   */
/* machine → mistake. Accusing before any check → gentle guidance.    */
/* hintPulse: Check buttons until the broken one is revealed, then    */
/* the broken machine.                                                */
/* DIFFERS from L470/L471 (spot pairs) and L512 (guards): pipe-trace  */
/* ball testing of if-then statements — new mechanism.                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const MACHINES = [
  { x: 250, y: 140, text: "باران بارید ⇒ زمین خیس است", valid: true },
  { x: 450, y: 140, text: "زنگ خورد ⇒ کلاس تمام است", valid: true },
  { x: 250, y: 310, text: "حامد خندید ⇒ غزل آواز خواند", valid: false },
  { x: 450, y: 310, text: "ماه شب است ⇒ جغد بیدار است", valid: true },
];
const BROKEN = 2;

export default function Level532({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [checked, setChecked] = useState<number[]>(() => (solved ? [0, 1, 2, 3] : []));
  const [ballAnim, setBallAnim] = useState<{ i: number; k: number } | null>(null);
  const [accused, setAccused] = useState<number | null>(null);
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

  function win() {
    setAccused(BROKEN);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function runCheck(i: number) {
    if (solved || celebrate || ballAnim) return;
    setBallAnim({ i, k: Date.now() });
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => setBallAnim(null), 1400));
    setChecked((c) => (c.includes(i) ? c : [...c, i]));
    if (!solved && checked.length === 0) onProgress(0.5);
  }

  function accuse(i: number) {
    if (solved || celebrate || accused !== null) return;
    if (checked.length === 0) {
      sfx.pop();
      setToast({ fa: "اول با «بررسی» ماشین‌ها را امتحان کن!", en: "Test the machines with Check first!" });
      timers.current.push(window.setTimeout(() => setToast(null), 2000));
      return;
    }
    if (i === BROKEN) {
      win();
      return;
    }
    wrong({ fa: "این ماشین سالم است؛ توپ درست فرود آمد!", en: "This machine is fine; the ball landed right!" });
  }

  const frozen = solved || celebrate;
  const brokenExposed = checked.includes(BROKEN);
  const hlChecks = hintPulse > 0 && !frozen && checked.length === 0;
  const hlBroken = hintPulse > 0 && !frozen && brokenExposed;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l532-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l532-ball-ok { 0% { offset-distance: 0%; opacity: 1; } 100% { offset-distance: 100%; opacity: 1; } }
        @keyframes l532-glow { 0%,100% { filter: drop-shadow(0 0 5px #E57373); } 50% { filter: drop-shadow(0 0 14px #E57373); } }
        @keyframes l532-shake { 0%,100% { transform: translate(-50%, -50%); } 30% { transform: translate(calc(-50% - 6px), -50%); } 70% { transform: translate(calc(-50% + 6px), -50%); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
        </svg>
      </div>

      {/* machine cards */}
      {MACHINES.map((m, i) => {
        const isBroken = i === BROKEN;
        const exposed = brokenExposed && isBroken;
        const ballRunning = ballAnim?.i === i;
        return (
          <div key={`m${i}`} className="absolute" style={{ left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 20 }}>
            <div
              role="button"
              aria-label={fa ? `ماشین ${num(i + 1, "fa")}` : `machine ${i + 1}`}
              onClick={() => accuse(i)}
              className="absolute"
              style={{
                left: `${pctX(m.x)}%`,
                top: `${pctY(m.y)}%`,
                width: "24%",
                minWidth: 92,
                aspectRatio: "1 / 0.86",
                transform: "translate(-50%, -50%)",
                zIndex: 20,
                cursor: frozen || accused !== null ? "default" : "pointer",
                pointerEvents: "auto",
                background: "#FFFDF5",
                border: exposed ? "4px solid #E57373" : "4px solid #9C6B8E",
                borderRadius: 16,
                boxShadow: "0 4px 9px rgba(0,0,0,.14)",
                animation: exposed ? (hlBroken ? `l532-glow 1.2s ease-in-out ${hintPulse}` : undefined) : undefined,
              }}
            >
              <p className="px-2 pt-1.5 text-center text-[10px] font-black leading-snug text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
                {m.text}
              </p>
              {/* verdict strip */}
              <div className="mx-2 mt-1 flex items-center justify-center rounded-md" style={{ background: checked.includes(i) ? (m.valid ? "#E2F4EA" : "#FDE7E7") : "#F1E7EE", height: 24 }}>
                <span className="text-[10px] font-black" style={{ color: checked.includes(i) ? (m.valid ? "#2E7D32" : "#BF360C") : "#9C8A99" }} dir={fa ? "rtl" : "ltr"}>
                  {checked.includes(i) ? (m.valid ? (fa ? "توپ درست فرود آمد ✓" : "ball landed right ✓") : fa ? "توپ اشتباه فرود آمد ✗" : "ball went wrong ✗") : fa ? "تست نشده" : "untested"}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  runCheck(i);
                }}
                disabled={frozen || ballRunning}
                aria-label={fa ? `بررسی ماشین ${num(i + 1, "fa")}` : `check machine ${i + 1}`}
                className="absolute block rounded-full border-0"
                style={{
                  left: "50%",
                  bottom: -18,
                  transform: "translateX(-50%)",
                  width: 64,
                  height: 30,
                  background: "#FFD154",
                  border: "3px solid #C9A227",
                  color: "#4E342E",
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: frozen || ballRunning ? "default" : "pointer",
                  pointerEvents: "auto",
                  zIndex: 22,
                  animation: hlChecks ? `l532-hint 1.1s ease-in-out ${hintPulse}` : undefined,
                }}
              >
                <span dir={fa ? "rtl" : "ltr"}>{fa ? "بررسی" : "CHECK"}</span>
              </button>
              {ballRunning && (
                <svg viewBox="0 0 100 86" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                  <line x1="20" y1="14" x2="50" y2="14" stroke="#8C9BB0" strokeWidth="4" />
                  <line x1="50" y1="14" x2="50" y2="38" stroke="#8C9BB0" strokeWidth="4" />
                  <line x1="50" y1="38" x2={m.valid ? 78 : 24} y2="58" stroke={m.valid ? "#7CB56B" : "#E57373"} strokeWidth="4" />
                  <circle cx="20" cy="14" r="6" fill="#FFD154" stroke="#C9A227" strokeWidth="2.5" style={{ animation: "l532-ball-ok 1.3s linear both", offsetPath: m.valid ? 'path("M 20 14 L 50 14 L 50 38 L 78 58")' : 'path("M 20 14 L 50 14 L 50 38 L 24 58")', offsetRotate: "0deg" } as React.CSSProperties} />
                  <ellipse cx={m.valid ? 78 : 24} cy={64} rx={m.valid ? 10 : 12} ry="6" fill={m.valid ? "#7CB56B" : "#E57373"} />
                </svg>
              )}
            </div>
          </div>
        );
      })}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام ماشین نتیجه‌اش با مقدمه‌اش سازگار نیست؟" : "Which machine's conclusion breaks its premise?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "70%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ماشین شکسته را پیدا کردم؛ نتیجه‌اش با مقدمه‌اش نمی‌خواند!"
              : "I found the broken machine; its conclusion breaks its premise!"
            : fa
              ? "با «بررسی» توپ را رها کن و روی ماشین شکسته بزن."
              : "Run Check to release the ball, then tap the broken machine."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `ماشین ${num(BROKEN + 1, "fa")} شکسته بود!` : `Machine ${BROKEN + 1} was broken!`}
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
