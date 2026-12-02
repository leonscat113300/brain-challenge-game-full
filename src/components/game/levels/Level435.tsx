"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 435 — The Escape Route («راه فرار»). DOCX:                    */
/* «کدام مسیر به اتاق فرار می‌رسد؟» — "Which route reaches the escape   */
/* room?" Solution: use the map; only one corridor does not dead-end.  */
/* Mechanic: Dead-end Route Pick (easy). A cream grid-paper map in a   */
/* rounded frame; the entrance door sits on the left edge. Three thick */
/* rounded corridors leave the entrance: TOP ends at a red X + brick   */
/* wall (dead-end), MIDDLE ends at another red X + brick wall (dead-   */
/* end), BOTTOM winds longest and reaches the green «اتاق فرار» door   */
/* (correct — deliberately NOT in the middle so a wrong tap is easy).  */
/* INTERACTION: tap a corridor → the detective pawn waddles along its  */
/* waypoints (chained timers, CSS left/top transitions). Dead-end:     */
/* red shake of the X, «بن‌بست!» toast, sfx.shake, rate-limited         */
/* onMistake, then the pawn walks back to the entrance. Correct: the   */
/* green door pops open (scaleY) with a glow → onProgress(1) → success */
/* badge («راه فرار پیدا شد!») → onSolved ~1.4s. A discovered dead-end */
/* reports onProgress(0.5) once.                                       */
/* hintPulse: the correct (bottom) corridor pulses golden.             */
/* KEY COORDS: entrance (58,210); corridor bands y≈110-190 / 214-282 / */
/* 286-378; X markers (660,122) and (716,240); green door (726,344).   */
/* DIFFERS from L402-style route levels: the pawn physically walks the */
/* tapped path and walks back on failure (animated feedback, not just  */
/* a highlight), and the correct route is the LAST one visually.       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.6)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const START: [number, number] = [92, 232];
const ROUTES = [
  {
    d: "M 92 232 C 160 232 180 148 270 144 C 350 141 340 110 440 112 C 530 114 540 158 660 122",
    pts: [START, [180, 180], [270, 144], [370, 116], [470, 115], [560, 136], [660, 122]] as [number, number][],
    end: { x: 660, y: 122 },
    dead: true,
  },
  {
    d: "M 92 232 C 200 238 280 252 380 246 C 470 241 520 262 600 252 C 650 246 690 242 716 240",
    pts: [START, [230, 242], [380, 246], [480, 248], [600, 252], [690, 242], [716, 240]] as [number, number][],
    end: { x: 716, y: 240 },
    dead: true,
  },
  {
    d: "M 92 232 C 150 240 190 290 280 306 C 360 320 400 298 490 322 C 560 340 620 332 726 344",
    pts: [START, [190, 272], [280, 306], [400, 308], [490, 322], [610, 334], [726, 344]] as [number, number][],
    end: { x: 726, y: 344 },
    dead: false,
  },
];
/* generous invisible tap bands over each corridor */
const HITS = [
  { cx: 380, cy: 165, w: "62%", h: "19%" },
  { cx: 400, cy: 248, w: "66%", h: "15%" },
  { cx: 400, cy: 332, w: "68%", h: "20%" },
];
const DOOR = ROUTES[2].end;

function PawnArt({ walking }: { walking: boolean }) {
  return (
    <svg viewBox="0 0 40 46" className="block w-full" aria-hidden>
      <ellipse cx="20" cy="43.5" rx="11" ry="2.6" fill="rgba(0,0,0,.16)" />
      <path d="M 10 44 C 10 32 14 26 20 26 C 26 26 30 32 30 44 Z" fill="#A9825C" stroke="#7A5C3A" strokeWidth="2.5" />
      <line x1="20" y1="28" x2="20" y2="44" stroke="#7A5C3A" strokeWidth="2" />
      <circle cx="20" cy="16" r="9" fill="#F6D7B8" stroke="#C9A06B" strokeWidth="2.5" />
      <circle cx="16.5" cy="16" r="1.5" fill="#4E342E" />
      <circle cx="23.5" cy="16" r="1.5" fill="#4E342E" />
      <path d="M 17.5 20 Q 20 22.6 22.5 20" fill="none" stroke="#4E342E" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="20" cy="10.5" rx="13" ry="3" fill="#B97B44" stroke="#8D5B2B" strokeWidth="2" />
      <path d="M 9 10 C 9 3 31 3 31 10 Z" fill="#C98A54" stroke="#8D5B2B" strokeWidth="2.5" />
      <circle cx="30" cy="13" r="2.6" fill="#8D5B2B" opacity="0.85" />
      <g style={{ animation: walking ? "l435-walk .3s ease-in-out infinite alternate" : undefined, transformOrigin: "20px 43px" }}>
        <path d="M 14 44 L 12 40 M 26 44 L 28 40" stroke="#7A5C3A" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function Level435({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pawn, setPawn] = useState<{ x: number; y: number }>(() => (solved ? { x: DOOR.x, y: DOOR.y } : { x: START[0], y: START[1] }));
  const [walking, setWalking] = useState(false);
  const [flashX, setFlashX] = useState<number | null>(null);
  const [toast, setToast] = useState(false);
  const [doorOpen, setDoorOpen] = useState(() => solved);
  const [done, setDone] = useState(() => solved);
  const doneRef = useRef(solved);
  const walkingRef = useRef(false);
  const progRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  function walk(pts: [number, number][], stepMs: number, onArrive: () => void) {
    let i = 1;
    const step = () => {
      if (i < pts.length) {
        setPawn({ x: pts[i][0], y: pts[i][1] });
        i += 1;
        timers.current.push(window.setTimeout(step, stepMs));
      } else {
        onArrive();
      }
    };
    setPawn({ x: pts[0][0], y: pts[0][1] });
    timers.current.push(window.setTimeout(step, 80));
  }

  function tapRoute(i: number) {
    if (solved || doneRef.current || walkingRef.current) return;
    walkingRef.current = true;
    setWalking(true);
    sfx.whoosh();
    walk(ROUTES[i].pts, 300, () => {
      if (ROUTES[i].dead) {
        if (!progRef.current) {
          progRef.current = true;
          onProgress(0.5);
        }
        sfx.shake();
        setFlashX(i);
        setToast(true);
        const now = Date.now();
        if (now - lastWrongRef.current > 650) {
          lastWrongRef.current = now;
          onMistake({
            fa: "این مسیر به بن‌بست می‌رسد؛ راه دیگری را امتحان کن.",
            en: "This route hits a dead end; try another one.",
          });
        }
        timers.current.push(
          window.setTimeout(() => {
            setFlashX(null);
            setToast(false);
            walk([...ROUTES[i].pts].reverse(), 240, () => {
              walkingRef.current = false;
              setWalking(false);
            });
          }, 800)
        );
        return;
      }
      /* correct corridor: the escape-room door swings open */
      onProgress(1);
      setDoorOpen(true);
      sfx.pop();
      timers.current.push(window.setTimeout(() => sfx.sparkle(), 220));
      timers.current.push(window.setTimeout(() => sfx.chime(), 520));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        window.setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1400)
      );
    });
  }

  const hlCorr = hintPulse > 0 && !doorOpen && !done && !solved;
  const badge = fa ? "اتاق فرار" : "Escape room";
  const entrLbl = fa ? "ورودی" : "entrance";

  return (
    <Scene bg="#EFE6D8">
      <style>{`
        @keyframes l435-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l435-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l435-walk { 0% { transform: translateY(0) rotate(-4deg); } 100% { transform: translateY(-3px) rotate(4deg); } }
        @keyframes l435-door { 0% { transform: scaleY(1); } 100% { transform: scaleY(.14); } }
        @keyframes l435-toast { 0% { transform: scale(.4); opacity: 0; } 55% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes l435-xflash { 0%,100% { opacity: 1; } 50% { opacity: .3; } }
      `}</style>

      {/* map paper scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF7EC" stroke="#A1887F" strokeWidth="7" />
          {[125, 225, 325, 425, 525, 625, 725, 825].map((x) => (
            <line key={`gx${x}`} x1={x} y1="32" x2={x} y2="428" stroke="#EAE2CC" strokeWidth="2" />
          ))}
          {[95, 175, 255, 335, 415].map((y) => (
            <line key={`gy${y}`} x1="32" y1={y} x2="868" y2={y} stroke="#EAE2CC" strokeWidth="2" />
          ))}
          {/* entrance door on the left edge */}
          <rect x="58" y="210" width="30" height="44" rx="6" fill="#8D5B2B" stroke="#6D4C41" strokeWidth="3" />
          <circle cx="80" cy="233" r="2.5" fill="#E3B23C" />
          <path d="M 92 232 L 106 224 L 106 240 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="2" />
          <text x="74" y="276" textAnchor="middle" fill="#8D8064" fontSize="12.5" fontWeight={800}>
            {entrLbl}
          </text>
          {/* compass rose decor */}
          <circle cx="818" cy="78" r="17" fill="none" stroke="#D3C6A6" strokeWidth="3" />
          <path d="M 818 64 L 822 78 L 818 92 L 814 78 Z" fill="#C9B48A" />
          <text x="818" y="106" textAnchor="middle" fill="#C9B48A" fontSize="11" fontWeight={800}>
            N
          </text>
        </svg>
      </div>

      {/* the three corridors (dynamic layer so the correct one can glow) */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }} aria-hidden>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {ROUTES.map((r, i) => (
            <g
              key={`cr${i}`}
              style={{
                animation: hlCorr && i === 2 ? `l435-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <path d={r.d} fill="none" stroke="#C9B98E" strokeWidth="30" strokeLinecap="round" />
              <path d={r.d} fill="none" stroke="#E9DCB8" strokeWidth="21" strokeLinecap="round" />
              <path d={r.d} fill="none" stroke="#FFF6DE" strokeWidth="3.5" strokeDasharray="10 12" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      </div>

      {/* corridor tap bands */}
      {HITS.map((h, i) => (
        <button
          key={`hit${i}`}
          type="button"
          aria-label={fa ? `مسیر ${fa ? ["بالا", "وسط", "پایین"][i] : ["top", "middle", "bottom"][i]}` : `the ${["top", "middle", "bottom"][i]} route`}
          onClick={() => tapRoute(i)}
          disabled={solved || done || walking}
          className="absolute rounded-2xl border-none bg-transparent p-0"
          style={{
            left: `${pctX(h.cx)}%`,
            top: `${pctY(h.cy)}%`,
            width: h.w,
            height: h.h,
            transform: "translate(-50%, -50%)",
            cursor: solved || done || walking ? "default" : "pointer",
            zIndex: 18,
          }}
        />
      ))}

      {/* dead-end markers (red X + brick wall) */}
      {ROUTES.filter((r) => r.dead).map((r, k) => (
        <div key={`dx${k}`} className="pointer-events-none absolute" style={{ left: `${pctX(r.end.x)}%`, top: `${pctY(r.end.y)}%`, transform: "translate(-50%, -50%)", zIndex: 20, animation: flashX === k ? "l435-no .6s ease both, l435-xflash .5s ease-in-out 2" : undefined }} aria-hidden>
          <svg viewBox="0 0 44 44" className="block w-full" style={{ width: "7%", minWidth: 44 }}>
            <circle cx="22" cy="22" r="19" fill="#FFCDD2" stroke="#E53935" strokeWidth="3.5" />
            <path d="M 14.5 14.5 L 29.5 29.5 M 29.5 14.5 L 14.5 29.5" stroke="#C62828" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
      ))}
      {ROUTES.filter((r) => r.dead).map((r, k) => (
        <div key={`bw${k}`} className="pointer-events-none absolute" style={{ left: `${pctX(r.end.x + 44)}%`, top: `${pctY(r.end.y + 2)}%`, transform: "translate(-50%, -50%)", zIndex: 20 }} aria-hidden>
          <svg viewBox="0 0 44 30" className="block w-full" style={{ width: "5.6%", minWidth: 36 }}>
            <rect x="2" y="3" width="40" height="24" rx="3" fill="#C97F6B" stroke="#A9584C" strokeWidth="2.5" />
            <line x1="2" y1="11" x2="42" y2="11" stroke="#A9584C" strokeWidth="2" />
            <line x1="2" y1="19" x2="42" y2="19" stroke="#A9584C" strokeWidth="2" />
            <line x1="14" y1="3" x2="14" y2="11" stroke="#A9584C" strokeWidth="2" />
            <line x1="30" y1="3" x2="30" y2="11" stroke="#A9584C" strokeWidth="2" />
            <line x1="22" y1="11" x2="22" y2="19" stroke="#A9584C" strokeWidth="2" />
            <line x1="8" y1="11" x2="8" y2="19" stroke="#A9584C" strokeWidth="2" />
            <line x1="36" y1="11" x2="36" y2="19" stroke="#A9584C" strokeWidth="2" />
            <line x1="14" y1="19" x2="14" y2="27" stroke="#A9584C" strokeWidth="2" />
            <line x1="30" y1="19" x2="30" y2="27" stroke="#A9584C" strokeWidth="2" />
          </svg>
        </div>
      ))}

      {/* the green escape-room door (bottom corridor end) */}
      <div className="absolute" style={{ left: `${pctX(DOOR.x)}%`, top: `${pctY(DOOR.y)}%`, width: "8%", minWidth: 46, aspectRatio: "34 / 52", transform: "translate(-50%, -50%)", zIndex: 22 }} aria-hidden>
        <div
          style={{
            transformOrigin: "50% 100%",
            animation: doorOpen ? "l435-door .7s ease both" : undefined,
            filter: doorOpen ? "drop-shadow(0 0 10px rgba(124,181,107,.8))" : "drop-shadow(0 2px 3px rgba(0,0,0,.2))",
          }}
        >
          <svg viewBox="0 0 34 52" className="block w-full">
            <rect x="2" y="2" width="30" height="48" rx="5" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <rect x="8" y="8" width="18" height="13" rx="3" fill="none" stroke="#5E9150" strokeWidth="2" />
            <rect x="8" y="28" width="18" height="13" rx="3" fill="none" stroke="#5E9150" strokeWidth="2" />
            <circle cx="26" cy="26" r="2.5" fill="#4E342E" />
          </svg>
        </div>
      </div>
      <div className="pointer-events-none absolute" style={{ left: `${pctX(DOOR.x)}%`, top: `${pctY(DOOR.y + 42)}%`, transform: "translate(-50%, -50%)", zIndex: 22 }} aria-hidden>
        <span className="block rounded-full px-2.5 py-0.5 text-[10px] font-black" style={{ background: "#C8E6C9", color: "#2E7D32", border: "2px solid #7CB56B", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {badge}
        </span>
      </div>

      {/* the detective pawn */}
      <div
        className="absolute"
        style={{
          left: `${pctX(pawn.x)}%`,
          top: `${pctY(pawn.y)}%`,
          width: "6.5%",
          minWidth: 44,
          aspectRatio: "40 / 46",
          transform: "translate(-50%, -88%)",
          zIndex: 30,
          transition: "left .27s linear, top .27s linear",
          animation: flashX !== null ? "l435-no .6s ease both" : undefined,
        }}
        aria-hidden
      >
        <PawnArt walking={walking} />
      </div>

      {/* dead-end toast */}
      {toast && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(flashX === 0 ? ROUTES[0].end.x : ROUTES[1].end.x)}%`, top: `${pctY((flashX === 0 ? ROUTES[0].end.y : ROUTES[1].end.y) - 34)}%`, transform: "translate(-50%, -50%)", zIndex: 34, animation: "l435-toast .4s ease both" }} aria-hidden>
          <span className="block rounded-full px-2.5 py-1 text-[11px] font-black" style={{ background: "#FFCDD2", color: "#B71C1C", border: "2.5px solid #E53935", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "بن‌بست!" : "Dead end!"}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "مسیر درست به اتاق فرار می‌رسید! 🚪✨"
              : "The right corridor reached the escape room! 🚪✨"
            : toast
              ? fa
                ? "بن‌بست! مأمور برمی‌گردد و دوباره امتحان می‌کند."
                : "Dead end! The agent walks back and tries again."
              : fa
                ? "کدام راه‌رو به اتاق فرار می‌رسد؟ روی یکی از مسیرها بزن تا مأمور برود."
                : "Which corridor leads to the escape room? Tap a route to send the agent."}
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
              {fa ? "راه فرار پیدا شد! 🚪✨" : "Escape route found! 🚪✨"}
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
