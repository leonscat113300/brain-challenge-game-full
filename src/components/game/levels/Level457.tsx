"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Reversed Hourglass («ساعت شنی وارونه»). DOCX:             */
/* «ساعت شنی برعکس کار می‌کند؛ شن باید پایین بریزد.» / "The hourglass   */
/* works backwards; the sand must fall down."                          */
/* Mechanic: Hold-to-Flip Hourglass (easy). Soft red-pink space scene  */
/* on #FBE7E7, world color #C62828.                                    */
/* SCENE: big cute hourglass center (450,230) w 26%: wooden frame,     */
/* glass bulbs, sand visibly flowing UPWARD (small grains rising via   */
/* CSS animation, top bulb fuller, wrong-direction arrows near the     */
/* top). A progress ring around it fills 0..100% while holding. A      */
/* label pill «وارونه!» / "Reversed!" sits on top.                     */
/* INTERACTION: press-and-HOLD the hourglass — an interval increments  */
/* the rotation 0→180 over ~1.6s and the ring fills. Release before    */
/* completion → the rotation springs back to 0 (no penalty, it just    */
/* stops); if ≥40% had been held, a gentle hint toast                  */
/* «کامل نگه دار تا بچرخد!» shows (first 2 times only), then a soft    */
/* rate-limited mistake «کمی بیشتر نگه دار!». Holding to 180° → flip   */
/* completes: rotate(180deg) transition, the rising grains become     */
/* falling (the whole glass rotates), sfx.unlock + chime,              */
/* onProgress(1), tag «درست شد! ⏳», badge + confetti → onSolved        */
/* (~1.7s).                                                            */
/* MISTAKE PATHS: (gentle) repeated early release after 2 hint toasts. */
/* hintPulse: the hourglass until it is flipped.                       */
/* KEY LAYOUT: hourglass (450,230) w 26%; progress ring (450,232)      */
/* w 34% behind it; label pill (450,66).                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const HOLD_MS = 1600;
const TICK_MS = 50;

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function HourglassArt() {
  return (
    <svg viewBox="0 0 200 250" className="block h-full w-full" aria-hidden>
      {/* wooden frame */}
      <rect x="18" y="12" width="164" height="22" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="18" y="216" width="164" height="22" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="26" y="30" width="13" height="190" rx="6.5" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" />
      <rect x="161" y="30" width="13" height="190" rx="6.5" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" />
      <rect x="38" y="238" width="18" height="9" rx="4" fill="#6D4C41" />
      <rect x="144" y="238" width="18" height="9" rx="4" fill="#6D4C41" />
      {/* glass bulbs */}
      <path d="M 52 34 Q 100 40 148 34 L 110 110 Q 100 120 90 110 Z" fill="#EAF6F8" opacity="0.85" stroke="#9FC2CC" strokeWidth="4" strokeLinejoin="round" />
      <path d="M 90 130 Q 100 140 110 130 L 148 206 Q 100 212 52 206 Z" fill="#EAF6F8" opacity="0.85" stroke="#9FC2CC" strokeWidth="4" strokeLinejoin="round" />
      {/* sand: top bulb fuller (the reversed physics tell) */}
      <path d="M 64 40 Q 100 45 136 40 L 104 98 Q 100 103 96 98 Z" fill="#E0B45C" />
      <ellipse cx="100" cy="200" rx="24" ry="7" fill="#E0B45C" />
      {/* sand grains rising — after the 180° flip they visually FALL */}
      {(
        [
          [88, 168, 4, 0],
          [112, 180, 4.5, 0.4],
          [97, 155, 3.5, 0.8],
          [107, 163, 4, 1.2],
        ] as [number, number, number, number][]
      ).map(([bx, by, br, dl], k) => (
        <circle key={`bg${k}`} cx={bx} cy={by} r={br} fill="#E0B45C" style={{ animation: `l457-rise 1.5s linear ${dl}s infinite` }} />
      ))}
      {/* neck collar (grains pass behind it) */}
      <rect x="82" y="112" width="36" height="22" rx="7" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
      {/* wrong-direction arrows (they flip with the glass) */}
      <g stroke="#E57373" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M 60 70 L 60 52 M 53 59 L 60 52 L 67 59" />
        <path d="M 140 70 L 140 52 M 133 59 L 140 52 L 147 59" />
      </g>
      {/* glass shine */}
      <path d="M 62 44 Q 74 40 86 42" stroke="#FFFFFF" strokeWidth="3" opacity="0.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level457({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [flipped, setFlipped] = useState(() => solved);
  const [hold, setHold] = useState(0);
  const [holding, setHolding] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [tagVisible, setTagVisible] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const holdIntRef = useRef<number | null>(null);
  const holdValRef = useRef(0);
  const releaseCountRef = useRef(0);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      if (holdIntRef.current) window.clearInterval(holdIntRef.current);
      holdIntRef.current = null;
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

  function completeFlip() {
    if (holdIntRef.current) {
      window.clearInterval(holdIntRef.current);
      holdIntRef.current = null;
    }
    setHolding(false);
    holdValRef.current = 1;
    setHold(1);
    if (solved || celebrate || flipped) return;
    setFlipped(true);
    setTagVisible(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => setTagVisible(false), 1500));
    timers.current.push(
      window.setTimeout(() => {
        setCelebrate(true);
        sfx.sparkle();
      }, 550)
    );
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function startHold(e: React.PointerEvent) {
    if (solved || celebrate || flipped) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    if (holdIntRef.current) return;
    sfx.tick();
    setHolding(true);
    holdIntRef.current = window.setInterval(() => {
      holdValRef.current = Math.min(1, holdValRef.current + TICK_MS / HOLD_MS);
      setHold(holdValRef.current);
      if (holdValRef.current >= 1) completeFlip();
    }, TICK_MS);
  }

  function releaseHold() {
    if (!holdIntRef.current) return; /* nothing in progress (or already completed) */
    window.clearInterval(holdIntRef.current);
    holdIntRef.current = null;
    setHolding(false);
    const h = holdValRef.current;
    holdValRef.current = 0;
    setHold(0); /* rotation springs back to 0 — no penalty, it just stops */
    if (h >= 1) return;
    if (h >= 0.4) {
      releaseCountRef.current += 1;
      if (releaseCountRef.current <= 2) {
        /* gentle hint, first two times only — no onMistake spam */
        sfx.pop();
        setToast({ fa: "کامل نگه دار تا بچرخد!", en: "Hold all the way until it turns!" });
        timers.current.push(window.setTimeout(() => setToast(null), 2000));
      } else {
        wrong({ fa: "کمی بیشتر نگه دار!", en: "Hold a little longer!" });
      }
    } else if (h > 0.05) {
      sfx.pop();
    }
  }

  const frozen = solved || celebrate;
  const rotation = flipped ? 180 : hold * 180;
  const ringP = flipped ? 1 : hold;
  const hlGlass = hintPulse > 0 && !frozen && !flipped;

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l457-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l457-rise { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: .9; } 85% { opacity: .7; } 100% { transform: translateY(-85px); opacity: 0; } }
        @keyframes l457-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* soft red-pink space scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBE7E7" stroke="#EBA9A9" strokeWidth="7" />
          {/* cute flat stars + crescent planet */}
          {[
            [140, 90],
            [260, 60],
            [640, 80],
            [760, 140],
            [180, 210],
            [820, 240],
            [520, 60],
          ].map(([sx, sy], k) => (
            <path key={`st${k}`} d={star(sx, sy, k % 2 ? 5 : 7)} fill="#F2A6A6" style={k % 2 ? { animation: `l457-twinkle 1.3s ease-in-out ${k * 0.3}s infinite alternate` } : undefined} />
          ))}
          <circle cx="120" cy="320" r="18" fill="#F4B3B3" stroke="#E08E8E" strokeWidth="4" />
          <circle cx="127" cy="314" r="14" fill="#FBE7E7" />
          <ellipse cx="790" cy="330" rx="30" ry="8" fill="none" stroke="#E7A3A3" strokeWidth="3.5" strokeDasharray="8 8" />
        </svg>
      </div>

      {/* progress ring around the hourglass (stays upright) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(232)}%`, width: "34%", minWidth: 210, aspectRatio: "200 / 210", transform: "translate(-50%, -50%)", zIndex: 19 }} aria-hidden>
        <svg viewBox="0 0 200 210" className="block h-full w-full">
          <ellipse cx="100" cy="105" rx="92" ry="98" fill="none" stroke="#F3D0D0" strokeWidth="9" />
          <ellipse
            cx="100"
            cy="105"
            rx="92"
            ry="98"
            fill="none"
            stroke={flipped ? "#7CB56B" : "#C62828"}
            strokeWidth="9"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - ringP * 100}
            transform="rotate(-90 100 105)"
            style={{ transition: "stroke-dashoffset .12s linear, stroke .3s ease" }}
          />
        </svg>
      </div>

      {/* «Reversed!» label pill */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(66)}%`, transform: "translate(-50%, -50%)", zIndex: 21, opacity: flipped ? 0 : 1, transition: "opacity .3s ease" }} aria-hidden>
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #E57373", color: "#C62828", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "وارونه!" : "Reversed!"}
        </span>
      </div>

      {/* the hold-to-flip hourglass */}
      <button
        type="button"
        aria-label={fa ? "ساعت شنی" : "hourglass"}
        disabled={frozen}
        onPointerDown={startHold}
        onPointerUp={releaseHold}
        onPointerCancel={releaseHold}
        onLostPointerCapture={releaseHold}
        className="absolute block border-0 bg-transparent p-0"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(230)}%`,
          width: "26%",
          minWidth: 170,
          aspectRatio: "200 / 250",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen ? "default" : "pointer",
          touchAction: "none",
          animation: hlGlass ? `l457-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            transform: `rotate(${rotation}deg)`,
            transformOrigin: "50% 50%",
            transition: holding ? "transform .07s linear" : flipped ? "transform .4s ease" : "transform .55s cubic-bezier(.3,1.5,.6,1)",
          }}
        >
          <HourglassArt />
        </div>
      </button>

      {/* «fixed!» tag right after the flip */}
      {tagVisible && !celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(66)}%`, transform: "translate(-50%, -50%)", zIndex: 42, animation: "pop-in .3s ease both" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#E2F4EA", border: "3px solid #7CB56B", color: "#2E7D32", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "درست شد! ⏳" : "Fixed! ⏳"}
          </span>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "27%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ساعت شنی را نیم‌دور چرخاندم؛ شن ریخت و زمان درست حرکت کرد."
              : "I gave the hourglass its half turn; the sand poured and time flowed right again."
            : fa
              ? "ساعت شنی برعکس کار می‌کند؛ شن باید پایین بریزد."
              : "The hourglass works backwards; the sand must fall down."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زمان دوباره جاری شد! ✨" : "Time flows again! ✨"}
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
