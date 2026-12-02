"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 538 — The Dark Room («اتاق تاریک»). DOCX:                      */
/* «چهار نفر در چهار گوشه اتاق هستند؛ هر نفر سه نفر دیگر را می‌بیند.    */
/* چند نفر در اتاق هستند؟»  Solution: exactly 4.                       */
/* Mechanic: Drag-Spotlight Survey (medium). Trap Hall.                */
/* SCENE: a dark room; four cute people stand in the corners as faint  */
/* silhouettes. A draggable flashlight beam reveals them one by one;   */
/* each lit person says «من ۳ نفر دیگر را می‌بینم!». A tally chip       */
/* counts statements. Trap answers 12 (=3×4) and 16 are offered.       */
/* INTERACTION: drag the beam around the room; after all four are lit, */
/* answer chips appear — tap «۴ نفر». Wrong answers = mistake.         */
/* WIN: banner «فقط ۴ نفر!» + confetti. hintPulse: the beam.           */
/* DIFFERS from every find/count level: a draggable light survey with  */
/* statement tally — new mechanism.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const ROOM = { x: 90, y: 100, w: 720, h: 280 };
const CORNERS = [
  { x: 165, y: 150 },
  { x: 735, y: 150 },
  { x: 165, y: 330 },
  { x: 735, y: 330 },
];
const REVEAL_R = 105;

function Person({ lit, i }: { lit: boolean; i: number }) {
  const shirt = ["#C0392B", "#1B5E20", "#C9A227", "#35604B"][i];
  return (
    <g transform={`translate(${CORNERS[i].x} ${CORNERS[i].y})`}>
      {/* body */}
      <path d="M -20 44 Q -20 8 0 8 Q 20 8 20 44 Z" fill={lit ? shirt : "#2b2620"} stroke={lit ? "#5d4037" : "#3a332b"} strokeWidth="3" />
      {/* head */}
      <circle cx="0" cy="-8" r="17" fill={lit ? "#FFD9B3" : "#2b2620"} stroke={lit ? "#B25B1B" : "#3a332b"} strokeWidth="3" />
      {lit && (
        <>
          <circle cx="-6" cy="-10" r="2.6" fill="#4E342E" />
          <circle cx="6" cy="-10" r="2.6" fill="#4E342E" />
          <path d="M -6 -2 Q 0 3 6 -2" fill="none" stroke="#4E342E" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

export default function Level538({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [spot, setSpot] = useState({ x: 450, y: 240 });
  const [litCount, setLitCount] = useState(() => (solved ? 4 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const litRef = useRef<boolean[]>(Array(4).fill(solved));
  const dragRef = useRef(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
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

  function toSvg(clientX: number, clientY: number) {
    const r = overlayRef.current?.getBoundingClientRect();
    if (!r) return { x: 450, y: 240 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  function moveSpot(e: React.PointerEvent) {
    if (!dragRef.current || solved || celebrate) return;
    const p = toSvg(e.clientX, e.clientY);
    const cx = Math.max(ROOM.x + 30, Math.min(ROOM.x + ROOM.w - 30, p.x));
    const cy = Math.max(ROOM.y + 30, Math.min(ROOM.y + ROOM.h - 30, p.y));
    setSpot({ x: cx, y: cy });
    /* reveal check */
    let newly = -1;
    CORNERS.forEach((c, i) => {
      if (!litRef.current[i] && Math.hypot(c.x - cx, c.y - cy) < REVEAL_R) newly = i;
    });
    if (newly >= 0) {
      litRef.current[newly] = true;
      const n = litRef.current.filter(Boolean).length;
      setLitCount(n);
      sfx.tick();
      sfx.pop();
      if (!solved) onProgress(n * 0.2);
    }
  }

  function tapAnswer(n: number) {
    if (solved || celebrate || litCount < 4) return;
    if (n === 4) {
      sfx.pop();
      timers.current.push(window.setTimeout(() => win(), 420));
    } else {
      wrong({
        fa: "تلهٔ شمارش! هر نفر ۳ نفر دیگر را می‌بیند، اما همه در همین اتاق‌اند.",
        en: "Counting trap! Each person sees three others, but all are in this room.",
      });
    }
  }

  const frozen = solved || celebrate;
  const allLit = litCount >= 4;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l538-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l538-bubble { 0% { transform: translate(-50%, -30%) scale(.5); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        @keyframes l538-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
        </svg>
      </div>

      {/* the dark room */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 14 }} aria-hidden>
        <defs>
          <radialGradient id="l538beam">
            <stop offset="0%" stopColor="#FFE792" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFE792" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FFE792" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* room */}
        <rect x={ROOM.x} y={ROOM.y} width={ROOM.w} height={ROOM.h} rx="20" fill="#2B2119" stroke="#1B5E20" strokeWidth="5" />
        {/* faint window + door marks */}
        <rect x={ROOM.x + ROOM.w / 2 - 34} y={ROOM.y + 14} width="68" height="46" rx="8" fill="#3a322a" stroke="#4a4036" strokeWidth="3" />
        <line x1={ROOM.x + ROOM.w / 2} y1={ROOM.y + 14} x2={ROOM.x + ROOM.w / 2} y2={ROOM.y + 60} stroke="#4a4036" strokeWidth="3" />
        {/* floor line */}
        <line x1={ROOM.x} y1={ROOM.y + ROOM.h - 26} x2={ROOM.x + ROOM.w} y2={ROOM.y + ROOM.h - 26} stroke="#3a322a" strokeWidth="4" />
        {/* people */}
        {CORNERS.map((_, i) => (
          <Person key={`p${i}`} lit={litRef.current[i] || frozen} i={i} />
        ))}
        {/* beam */}
        {!frozen && <circle cx={spot.x} cy={spot.y} r={REVEAL_R} fill="url(#l538beam)" />}
      </svg>

      {/* speech bubbles */}
      {CORNERS.map((c, i) =>
        (litRef.current[i] || frozen) ? (
          <div key={`b${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(c.x)}%`, top: `${pctY(c.y - 62)}%`, transform: "translate(-50%, -50%)", zIndex: 20, whiteSpace: "nowrap", animation: "l538-bubble .35s ease both" }} aria-hidden>
            <span className="block rounded-full px-2 py-0.5 text-[8.5px] font-black" style={{ background: "#FFFDF5", border: "2.5px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "من ۳ نفر دیگر را می‌بینم!" : "I see three others!"}
            </span>
          </div>
        ) : null
      )}

      {/* drag overlay */}
      {!frozen && (
        <div
          ref={overlayRef}
          className="absolute"
          style={{ left: `${pctX(ROOM.x)}%`, top: `${pctY(ROOM.y)}%`, width: `${pctX(ROOM.x + ROOM.w) - pctX(ROOM.x)}%`, height: `${pctY(ROOM.y + ROOM.h) - pctY(ROOM.y)}%`, zIndex: 24, cursor: "grab", touchAction: "none" }}
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            dragRef.current = true;
            moveSpot(e);
          }}
          onPointerMove={moveSpot}
          onPointerUp={() => (dragRef.current = false)}
          onPointerCancel={() => (dragRef.current = false)}
          role="application"
          aria-label={fa ? "چراغ‌قوه را بکش" : "drag the flashlight"}
        />
      )}

      {/* tally chip */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(160)}%`, top: `${pctY(88)}%`, transform: "translate(-50%, -50%)", zIndex: 22, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `گفته‌ها: ${num(litCount, lang)}/${num(4, lang)}` : `Statements: ${litCount}/4`}
        </span>
      </div>

      {/* flashlight icon + hint */}
      {!frozen && !allLit && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(spot.x)}%`, top: `${pctY(spot.y)}%`, transform: "translate(-50%, -50%)", zIndex: 25, animation: hl ? "l538-hint 1.1s ease-in-out infinite" : undefined }} aria-hidden>
          <svg viewBox="0 0 30 30" className="w-7">
            <circle cx="15" cy="15" r="11" fill="none" stroke="#FFD154" strokeWidth="3" strokeDasharray="4 4" />
            <circle cx="15" cy="15" r="3.4" fill="#FFD154" />
          </svg>
        </div>
      )}

      {/* answer chips */}
      {allLit && (
        <div className="absolute flex justify-center gap-3" style={{ left: 0, right: 0, top: `${pctY(430)}%`, zIndex: 26 }}>
          {[4, 12, 16].map((n) => (
            <button
              key={`ans${n}`}
              type="button"
              onClick={() => tapAnswer(n)}
              disabled={frozen}
              className="block rounded-full border-0 p-0 transition-transform active:scale-95"
              style={{
                width: 74,
                height: 34,
                background: n === 4 ? "#7CB56B" : "#FFF3CD",
                border: `3px solid ${n === 4 ? "#35604B" : "#C9A227"}`,
                boxShadow: n === 4 ? "0 4px 0 #2b4f3c" : "0 4px 0 #b08d1e",
                cursor: frozen ? "default" : "pointer",
                animation: celebrate && n === 4 ? "l538-glow 1.3s ease-in-out infinite" : undefined,
              }}
              aria-label={fa ? `${num(n, lang)} نفر` : `${n} people`}
            >
              <span className="block text-center text-[12px] font-black leading-[26px]" style={{ color: n === 4 ? "#FFFDF5" : "#7a5c00" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `${num(n, lang)} نفر` : `${n} people`}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "4.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "هر نفر ۳ نفر دیگر را می‌بیند؛ چند نفر در اتاق هستند؟" : "Each sees three others; how many are in the room?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "20%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "هر نفر سه نفر را می‌بیند و خودش هم هست؛ فقط ۴ نفر!"
              : "Each sees three, plus themselves — exactly 4!"
            : fa
              ? "چراغ‌قوه را بکش و هر چهار گوشه را روشن کن."
              : "Drag the beam and light all four corners."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `فقط ${num(4, lang)} نفر!` : "Just 4 people!"}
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
