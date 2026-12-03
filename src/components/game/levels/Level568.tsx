"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 568 — The Square Steps («خانه‌های مربعی»). DOCX (568):          */
/* «کدام عدد در جای خالی قرار می‌گیرد؟ ۱، ۴، ۹، ۱۶، ۲۵، ؟»               */
/* answer: 36 — perfect squares 1×1 … 6×6.                              */
/* Mechanic: Square-Dot-Array Sequence Entry (medium).                  */
/* SCENE: grassy meadow (sky band, sun, clouds); six stone tablets in a */
/* row (centers x=115+124i, y≈190). Tablets 1-5 show an n×n copper dot  */
/* array (n=1..5) plus the number below (۱،۴،۹،۱۶،۲۵); tablet 6 shows   */
/* a big «؟». A stone keypad at the bottom center: digits ۱..۹, ۰ and a */
/* left-arrow backspace icon; the typed value appears big on tablet 6.  */
/* INTERACTION: tap digits → value builds (sfx.tick). When it equals 36 */
/* the tablet fills with a staggered 6×6 dot array (30ms per dot),      */
/* glows gold and «۳۶» locks in below → win. Any other 2-digit value    */
/* (or > 36) shakes the tablet, clears it and calls wrong. Tapping      */
/* tablets 1-5 pulses their dot array (affordance, no sound).           */
/* hintPulse: tablet 6 (l568-glow, SVG drop-shadow variant).            */
/* DIFFERS from L540 (2,5,10,17,26 → 37 keypad) and L521 squaring       */
/* machine: the pattern is visualized as square DOT ARRAYS with a      */
/* staggered reveal animation of the full 6×6 array.                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#B87333", "#D89A5B", "#FFD154", "#8C5A2B"];

const TABLET_X = [115, 239, 363, 487, 611, 735];
const TABLET_Y = 190;
const KEYPAD_ROW1 = [1, 2, 3, 4, 5];
const KEYPAD_ROW2 = [6, 7, 8, 9, 0];
const KP_X = [192, 321, 450, 579, 708];
const KP_Y = [374, 426];
const NOT_SQUARE = {
  fa: "این مربع کامل نیست؛ به نقطه‌ها نگاه کن!",
  en: "That is not a perfect square; look at the dot arrays!",
};

function dotGrid(n: number, cx: number, cy: number) {
  const s = n === 1 ? 0 : Math.min(88 / (n - 1), 30);
  const r = [10, 9, 8, 7, 6][n - 1];
  const dots: Array<{ x: number; y: number }> = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      dots.push({ x: cx - ((n - 1) * s) / 2 + i * s, y: cy - ((n - 1) * s) / 2 + j * s });
    }
  }
  return { dots, r };
}

export default function Level568({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [revealed, setRevealed] = useState(() => solved);
  const [typed, setTyped] = useState("");
  const [shakeTick, setShakeTick] = useState(0);
  const [pulseIdx, setPulseIdx] = useState(-1);
  const [pulseTick, setPulseTick] = useState(0);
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

  function pressDigit(d: number) {
    if (solved || celebrate || revealed) return;
    const nv = typed + String(d);
    if (nv === "36") {
      sfx.pop();
      setTyped(nv);
      setRevealed(true);
      timers.current.push(window.setTimeout(() => win(), 900));
      return;
    }
    if (nv.length >= 2 || Number(nv) > 36) {
      setShakeTick((t) => t + 1);
      setTyped("");
      wrong(NOT_SQUARE);
      return;
    }
    sfx.tick();
    setTyped(nv);
  }

  function erase() {
    if (solved || celebrate || revealed) return;
    sfx.tick();
    setTyped((t) => t.slice(0, -1));
  }

  function tapTablet(i: number) {
    if (solved || celebrate) return;
    setPulseIdx(i);
    setPulseTick((t) => t + 1);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#DFEBD3">
      <style>{`
        @keyframes l568-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l568-pulse { 0% { transform: scale(1); } 40% { transform: scale(1.12); } 100% { transform: scale(1); } }
        @keyframes l568-dot { 0% { transform: scale(0); } 70% { transform: scale(1.35); } 100% { transform: scale(1); } }
        @keyframes l568-shake { 0%,100% { transform: translate(-50%, -50%); } 20%,60% { transform: translate(-50%, -50%) translateX(-7px); } 40%,80% { transform: translate(-50%, -50%) translateX(7px); } }
      `}</style>

      {/* meadow scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5F9EE" stroke="#B87333" strokeWidth="7" />
          {/* sky band */}
          <rect x="12" y="12" width="876" height="212" rx="24" fill="#DDEDF5" />
          <circle cx="100" cy="72" r="24" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line key={`sr${i}`} x1={100 + Math.cos(a) * 32} y1={72 + Math.sin(a) * 32} x2={100 + Math.cos(a) * 41} y2={72 + Math.sin(a) * 41} stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
            );
          })}
          <g fill="#FFFFFF" stroke="#B9C8D8" strokeWidth="3">
            <ellipse cx="620" cy="82" rx="44" ry="16" />
            <ellipse cx="654" cy="72" rx="28" ry="12" />
            <ellipse cx="320" cy="62" rx="34" ry="13" />
          </g>
          {/* ground */}
          <rect x="12" y="224" width="876" height="224" rx="24" fill="#EAF4DC" />
          <path d="M 60 300 q 6 -10 12 0 M 500 292 q 6 -10 12 0 M 700 336 q 6 -10 12 0 M 160 356 q 6 -10 12 0 M 820 292 q 6 -10 12 0" stroke="#9DBB7A" strokeWidth="4" strokeLinecap="round" fill="none" />
          {[70, 842].map((x) => (
            <g key={`fl${x}`}>
              <line x1={x} y1="418" x2={x} y2="400" stroke="#7CB342" strokeWidth="4" strokeLinecap="round" />
              <circle cx={x} cy="394" r="8" fill="#B39DDB" stroke="#7E57C2" strokeWidth="3" />
              <circle cx={x} cy="394" r="3" fill="#FFD154" />
            </g>
          ))}
          {/* tablet shadows */}
          {TABLET_X.map((x) => (
            <ellipse key={`sh${x}`} cx={x} cy="252" rx="56" ry="8" fill="#CFDCA8" opacity="0.85" />
          ))}
          {/* the six stone tablets */}
          {TABLET_X.map((cx) => (
            <g key={`tb${cx}`}>
              <rect x={cx - 62.5} y={TABLET_Y - 57.5} width="125" height="115" rx="16" fill="#EFE6D2" stroke="#8C5A2B" strokeWidth="5" />
              <rect x={cx - 53} y={TABLET_Y - 48} width="106" height="96" rx="11" fill="#F7F0E0" stroke="#D8CFC4" strokeWidth="2.5" />
            </g>
          ))}
          {/* dot arrays on tablets 1-5 (pulse on tap) */}
          {TABLET_X.slice(0, 5).map((cx, i) => {
            const { dots, r } = dotGrid(i + 1, cx, TABLET_Y - 6);
            return (
              <g
                key={`dots${i}-${pulseIdx === i ? pulseTick : 0}`}
                style={pulseIdx === i && pulseTick > 0 ? { transformBox: "fill-box", transformOrigin: "center", animation: "l568-pulse .5s ease" } : undefined}
              >
                {dots.map((d, k) => (
                  <circle key={`d${k}`} cx={d.x} cy={d.y} r={r} fill="#B87333" stroke="#8C5A2B" strokeWidth="2" />
                ))}
              </g>
            );
          })}
          {/* numbers below tablets 1-5 */}
          {TABLET_X.slice(0, 5).map((cx, i) => (
            <text key={`nb${i}`} x={cx} y="282" textAnchor="middle" fontSize="26" fontWeight="900" fill="#6B4A2B">
              {num([1, 4, 9, 16, 25][i], fa ? "fa" : "en")}
            </text>
          ))}
          {/* tablet 6 — glows on hint and on success */}
          <rect
            x={TABLET_X[5] - 62.5}
            y={TABLET_Y - 57.5}
            width="125"
            height="115"
            rx="16"
            fill={revealed ? "#FFF3CD" : "#EFE6D2"}
            stroke={revealed ? "#C9A227" : "#8C5A2B"}
            strokeWidth="5"
            style={revealed || hl ? { animation: "l568-glow 1.2s ease-in-out infinite" } : undefined}
          />
          <rect x={TABLET_X[5] - 53} y={TABLET_Y - 48} width="106" height="96" rx="11" fill="#F7F0E0" stroke="#D8CFC4" strokeWidth="2.5" />
          {revealed && (
            <text x={TABLET_X[5]} y="282" textAnchor="middle" fontSize="26" fontWeight="900" fill="#B87333">
              {num(36, fa ? "fa" : "en")}
            </text>
          )}
        </svg>
      </div>

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(34)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #B87333", color: "#6d5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام عدد در جای خالی می‌نشیند؟ ۱، ۴، ۹، ۱۶، ۲۵، ؟" : "Which number fits the gap? 1, 4, 9, 16, 25, ?"}
        </span>
      </div>

      {/* tap targets for tablets 1-5 (pulse affordance) */}
      {TABLET_X.slice(0, 5).map((cx, i) => (
        <button
          type="button"
          key={`tapt${i}`}
          onClick={() => tapTablet(i)}
          disabled={frozen}
          aria-label={fa ? `لوح ${num(i + 1, "fa")}` : `Tablet ${i + 1}`}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(cx)}%`, top: `${pctY(TABLET_Y)}%`, width: "13.5%", height: "26%", transform: "translate(-50%, -50%)", zIndex: 18, cursor: frozen ? "default" : "pointer" }}
        />
      ))}

      {/* typed value / «؟» on tablet 6 */}
      {!revealed && (
        <div
          key={`tv${shakeTick}`}
          className="pointer-events-none absolute flex items-center justify-center"
          style={{
            left: `${pctX(TABLET_X[5])}%`,
            top: `${pctY(TABLET_Y - 6)}%`,
            transform: "translate(-50%, -50%)",
            width: "13%",
            height: "23%",
            zIndex: 20,
            color: "#B87333",
            fontWeight: 900,
            fontSize: typed ? 32 : 42,
            animation: shakeTick > 0 ? "l568-shake .45s ease" : undefined,
          }}
          role="status"
        >
          <span dir={fa ? "rtl" : "ltr"}>{typed ? num(Number(typed), fa ? "fa" : "en") : "؟"}</span>
        </div>
      )}

      {/* success: 6×6 dot array pops in on tablet 6 */}
      {revealed && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(TABLET_X[5])}%`, top: `${pctY(TABLET_Y - 6)}%`, transform: "translate(-50%, -50%)", width: 96, height: 92, zIndex: 20 }}>
          {Array.from({ length: 36 }, (_, k) => {
            const i = k % 6;
            const j = Math.floor(k / 6);
            return (
              <span
                key={`wd${k}`}
                style={{
                  position: "absolute",
                  left: 6 + i * 15,
                  top: 4 + j * 15,
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  background: "#B87333",
                  border: "1.5px solid #8C5A2B",
                  animation: `l568-dot .28s ${k * 30}ms both`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* keypad */}
      {KEYPAD_ROW1.map((d, i) => (
        <button
          type="button"
          key={`k1${d}`}
          onClick={() => pressDigit(d)}
          disabled={frozen || revealed}
          aria-label={fa ? num(d, "fa") : String(d)}
          className="absolute block transition-transform active:scale-105"
          style={{
            left: `${pctX(KP_X[i])}%`,
            top: `${pctY(KP_Y[0])}%`,
            transform: "translate(-50%, -50%)",
            width: 44,
            height: 44,
            borderRadius: 14,
            background: "radial-gradient(circle at 34% 30%, #F2E7D4, #D8CFC4 78%)",
            border: "3px solid #8C5A2B",
            boxShadow: "0 3px 0 #9c8f7e",
            color: "#6B4A2B",
            fontWeight: 900,
            fontSize: 17,
            zIndex: 24,
            cursor: frozen || revealed ? "default" : "pointer",
          }}
        >
          <span dir={fa ? "rtl" : "ltr"}>{num(d, "fa")}</span>
        </button>
      ))}
      {KEYPAD_ROW2.map((d, i) => (
        <button
          type="button"
          key={`k2${d}`}
          onClick={() => pressDigit(d)}
          disabled={frozen || revealed}
          aria-label={fa ? num(d, "fa") : String(d)}
          className="absolute block transition-transform active:scale-105"
          style={{
            left: `${pctX(KP_X[i])}%`,
            top: `${pctY(KP_Y[1])}%`,
            transform: "translate(-50%, -50%)",
            width: 44,
            height: 44,
            borderRadius: 14,
            background: "radial-gradient(circle at 34% 30%, #F2E7D4, #D8CFC4 78%)",
            border: "3px solid #8C5A2B",
            boxShadow: "0 3px 0 #9c8f7e",
            color: "#6B4A2B",
            fontWeight: 900,
            fontSize: 17,
            zIndex: 24,
            cursor: frozen || revealed ? "default" : "pointer",
          }}
        >
          <span dir={fa ? "rtl" : "ltr"}>{num(d, "fa")}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={erase}
        disabled={frozen || revealed}
        aria-label={fa ? "پاک کردن رقم آخر" : "Erase last digit"}
        className="absolute block transition-transform active:scale-105"
        style={{
          left: `${pctX(837)}%`,
          top: `${pctY(426)}%`,
          transform: "translate(-50%, -50%)",
          width: 44,
          height: 44,
          borderRadius: 14,
          background: "radial-gradient(circle at 34% 30%, #F2E7D4, #D8CFC4 78%)",
          border: "3px solid #8C5A2B",
          boxShadow: "0 3px 0 #9c8f7e",
          zIndex: 24,
          cursor: frozen || revealed ? "default" : "pointer",
        }}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" style={{ margin: "0 auto", display: "block" }} aria-hidden>
          <path d="M9 5 L21 5 L21 19 L9 19 L3 12 Z" fill="none" stroke="#8C5A2B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M12 9.5 L17 14.5 M17 9.5 L12 14.5" stroke="#8C5A2B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "93.5%", width: "30%" }} aria-hidden>
        <p className="text-right text-xs font-black text-[#6B4A2B]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "شش ضرب در شش می‌شود سی‌وشش! مربع‌ها کامل شدند."
              : "Six by six makes 36 — the squares are complete!"
            : fa
              ? "به نقطه‌های هر لوح نگاه کن و مربع بعدی را بنویس."
              : "Look at the dots on each tablet and type the next square."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جواب: ۳۶!" : "Answer: 36!"}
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
