"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 589 — Spiral-Maze Junction Routing. DOCX (589):               */
/* «یک مسیر مارپیچ وجود دارد؛ بدون عبور از خطوط به مرکز برس.»          */
/* solution: «مسیر را از ورودی دنبال کن و در هر تقاطع، راهی را انتخاب   */
/* کن که به بن‌بست نمی‌رسد.» Mechanic: Spiral-Maze Junction Routing    */
/* (hard).                                                             */
/* SCENE: a round spiral garden maze drawn with golden path ribbons    */
/* and green hedge rings. A glowing snail-ball enters at the bottom    */
/* gate. At each of the three junctions the ribbon splits: the CORRECT */
/* branch spirals inward, the WRONG branch is a short dead-end stub    */
/* ending in a striped blocker. The player taps the branch arrows:     */
/* correct → the ball glides inward along the spiral (tick sound);     */
/* wrong → the ball slides into the blocker, bonks (shake) + toast     */
/* «این راه بن‌بست است! برگرد.» and slides back to the junction.       */
/* Three good choices later the ball reaches the glowing center star   */
/* → win. hintPulse: the correct branch arrow (l589-hint).             */
/* DIFFERS from L522/L575 cell traces and L541 dead-end pick: a round  */
/* spiral with animated ball travel and tap-branch junctions.          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E0A62B", "#FFD154", "#2FA898"];

const CX = 450;
const CY = 235;

const polar = (r: number, deg: number) => ({
  x: CX + r * Math.cos((deg * Math.PI) / 180),
  y: CY + r * Math.sin((deg * Math.PI) / 180),
});

/** polyline arc path from deg a1 to a2 (clockwise, a2>a1) at radius r. */
function arcPath(r: number, a1: number, a2: number, step = 4): string {
  let d = "";
  for (let a = a1; a <= a2; a += step) {
    const p = polar(r, a);
    d += `${d ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  const pe = polar(r, a2);
  d += `L${pe.x.toFixed(1)},${pe.y.toFixed(1)}`;
  return d;
}

interface Junction {
  rFrom: number; // radius of the ring at this junction
  deg: number; // junction angle
  hopR: number; // inner radius after the hop
  sweepTo: number; // next junction angle (clockwise, larger)
  stubTo: number; // dead-end end angle
}

const JUNCTIONS: Junction[] = [
  { rFrom: 158, deg: 210, hopR: 120, sweepTo: 330, stubTo: 300 },
  { rFrom: 120, deg: 330, hopR: 85, sweepTo: 450, stubTo: 420 }, // 450→90(=450-360), 420→60
  { rFrom: 85, deg: 90, hopR: 52, sweepTo: 270, stubTo: 150 },
];

const BLOCKERS = [
  polar(158, 300),
  polar(120, 60),
  polar(86, 155),
];

const DEAD_TOAST = { fa: "این راه بن‌بست است! برگرد و راه درون را بزن.", en: "That way is a dead end! Go back and turn inward." };

/** small arrow group pointing in screen direction dirDeg. */
function Arrow({ dirDeg, color }: { dirDeg: number; color: string }) {
  const rad = (dirDeg * Math.PI) / 180;
  const tip = { x: 13 * Math.cos(rad), y: 13 * Math.sin(rad) };
  const b1 = { x: 5 * Math.cos(rad + 2.3), y: 5 * Math.sin(rad + 2.3) };
  const b2 = { x: 5 * Math.cos(rad - 2.3), y: 5 * Math.sin(rad - 2.3) };
  return (
    <g>
      <line x1="-4" y1="-4" x2={tip.x * 0.5} y2={tip.y * 0.5} stroke={color} strokeWidth="5" strokeLinecap="round" />
      <path d={`M${tip.x},${tip.y} L${b1.x},${b1.y} L${b2.x},${b2.y} Z`} fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

export default function Level589({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [pos, setPos] = useState({ r: 158, deg: 90 });
  const [stage, setStage] = useState(0); // 0 = gate, 1..3 = at junction N, 4 = center
  const [animating, setAnimating] = useState(false);
  const [bonk, setBonk] = useState(false);
  const [starPop, setStarPop] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const startedRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const posRef = useRef({ r: 158, deg: 90 });
  const stageRef = useRef(0);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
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
    setStarPop(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  const setPosBoth = useCallback((p: { r: number; deg: number }) => {
    posRef.current = p;
    setPos(p);
  }, []);

  /** animate the ball: phase1 radius to targetR (deg fixed), phase2 deg to targetDeg (r fixed). */
  const animateTo = useCallback(
    (targetR: number, targetDeg: number, dur: number, onArrive: () => void) => {
      const from = { ...posRef.current };
      let deg = targetDeg;
      while (deg < from.deg - 0.5) deg += 360; // always travel clockwise
      setAnimating(true);
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        if (k < 0.45) {
          const kk = k / 0.45;
          const e = kk * kk * (3 - 2 * kk);
          setPosBoth({ r: from.r + (targetR - from.r) * e, deg: from.deg });
        } else {
          const kk = (k - 0.45) / 0.55;
          const e = kk * kk * (3 - 2 * kk);
          setPosBoth({ r: targetR, deg: from.deg + (deg - from.deg) * e });
        }
        if (k < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          setPosBoth({ r: targetR, deg: deg % 360 });
          setAnimating(false);
          onArrive();
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [setPosBoth]
  );

  function tapStart() {
    if (solved || celebrate || animating || stage !== 0) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onProgress(0.25);
    }
    sfx.whoosh();
    animateTo(JUNCTIONS[0].rFrom, JUNCTIONS[0].deg, 1400, () => {
      stageRef.current = 1;
      setStage(1);
    });
  }

  function choose(ji: number, correct: boolean) {
    if (solved || celebrate || animating || stage !== ji + 1) return;
    const j = JUNCTIONS[ji];
    if (correct) {
      sfx.tick();
      const nextDeg = ji < 2 ? j.sweepTo : j.sweepTo; // after last junction sweep to top
      const arrived = () => {
        if (ji < 2) {
          stageRef.current = ji + 2;
          setStage(ji + 2);
          onProgress(0.45 + ji * 0.2);
        } else {
          // sweep done at r52 top → dive to the center
          sfx.whoosh();
          animateTo(0, 270, 700, () => {
            stageRef.current = 4;
            setStage(4);
            win();
          });
        }
      };
      animateTo(j.hopR, nextDeg, ji < 2 ? 1100 : 1000, arrived);
    } else {
      // dead end: slide to blocker, bonk, slide back
      sfx.whoosh();
      animateTo(j.rFrom, j.stubTo, 650, () => {
        sfx.fail();
        setBonk(true);
        wrong(DEAD_TOAST);
        timers.current.push(
          window.setTimeout(() => {
            setBonk(false);
            animateTo(j.rFrom, j.deg, 650, () => {
              stageRef.current = ji + 1;
              setStage(ji + 1);
            });
          }, 700)
        );
      });
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const bp = polar(pos.r, pos.deg);

  // hedge ring segments (gaps at passages/junctions)
  const HEDGES: Array<{ r: number; a1: number; a2: number }> = [
    { r: 139, a1: 110, a2: 192 },
    { r: 139, a1: 228, a2: 430 },
    { r: 102, a1: 228, a2: 312 },
    { r: 102, a1: 348, a2: 552 },
    { r: 68, a1: 108, a2: 312 },
    { r: 68, a1: 348, a2: 432 },
  ];

  return (
    <Scene bg="#F2E4C8">
      <style>{`
        @keyframes l589-hint { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes l589-bonk { 0%,100% { transform: scale(1); } 30% { transform: scale(1.25); } 60% { transform: scale(.9); } }
        @keyframes l589-star { 0%,100% { opacity: .5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.18); } }
        @keyframes l589-starpop { 0% { transform: scale(0) rotate(-40deg); } 70% { transform: scale(1.35) rotate(18deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes l589-gate { 0%,100% { transform: scale(1); } 50% { transform: scale(1.12); } }
      `}</style>

      {/* backdrop + maze geometry */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7ECD4" stroke="#8E3B46" strokeWidth="7" />
          {/* outer bush ring with gate gap */}
          <path d={arcPath(178, 114, 426)} fill="none" stroke="#4A6B3A" strokeWidth="16" strokeLinecap="round" />
          <path d={arcPath(178, 114, 426)} fill="none" stroke="#6B8F5A" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
          {/* hedge rings */}
          {HEDGES.map((h, i) => (
            <g key={`hg${i}`}>
              <path d={arcPath(h.r, h.a1, h.a2)} fill="none" stroke="#4A6B3A" strokeWidth="10" strokeLinecap="round" />
              <path d={arcPath(h.r, h.a1, h.a2)} fill="none" stroke="#6B8F5A" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
            </g>
          ))}
          {/* golden path ribbons */}
          <g stroke="#E8C56B" strokeWidth="24" strokeLinecap="round" fill="none" opacity="0.95">
            <path d={arcPath(158, 90, 210)} />
            <path d={arcPath(158, 210, 300)} opacity="0.75" />
            <path d={arcPath(120, 210, 330)} />
            <path d={arcPath(120, 330, 420)} opacity="0.75" />
            <path d={arcPath(85, 330, 450)} />
            <path d={arcPath(85, 450, 510)} opacity="0.75" />
            <path d={arcPath(52, 90, 270)} />
          </g>
          <g stroke="#FFF3CD" strokeWidth="7" strokeLinecap="round" fill="none" strokeDasharray="2 16" opacity="0.9">
            <path d={arcPath(158, 90, 210)} />
            <path d={arcPath(120, 210, 330)} />
            <path d={arcPath(85, 330, 450)} />
            <path d={arcPath(52, 90, 270)} />
          </g>
          {/* center star pad */}
          <circle cx={CX} cy={CY} r="30" fill="#FFD154" opacity="0.35" style={{ animation: "l589-star 1.8s ease-in-out infinite" }} />
          <g transform={`translate(${CX},${CY})`}>
            <path d="M0,-16 L4.4,-5.4 L16,-5 L7.2,2.8 L10,14 L0,7.6 L-10,14 L-7.2,2.8 L-16,-5 L-4.4,-5.4 Z" fill={stage >= 4 ? "#E57373" : "#FFD154"} stroke="#C9A227" strokeWidth="2.5" style={stage >= 4 ? { animation: "l589-starpop .6s ease both" } : undefined} />
          </g>
          {/* blockers */}
          {BLOCKERS.map((b, i) => (
            <g key={`bl${i}`} transform={`translate(${b.x},${b.y})`}>
              <circle r="13" fill="#FFFDF5" stroke="#C62828" strokeWidth="4" />
              <path d="M-13,0 h26 M0,-13 v26" stroke="#C62828" strokeWidth="4" />
            </g>
          ))}
        </svg>
      </div>

      {/* gate chip */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(420)}%`, transform: "translateX(-50%)", zIndex: 12 }}>
        <span className="block rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#4A6B3A", color: "#FFFDF5", border: "2px solid #2E4A22" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "ورودی" : "gate"}
        </span>
      </div>

      {/* start button (stage 0) */}
      {stage === 0 && !frozen && (
        <button
          type="button"
          onClick={tapStart}
          className="absolute flex items-center justify-center rounded-full text-xs font-black"
          style={{
            left: `${pctX(536)}%`,
            top: `${pctY(393)}%`,
            width: 84,
            height: 44,
            transform: "translate(-50%, -50%)",
            zIndex: 26,
            background: "#FFD154",
            color: "#5E3A1C",
            border: "3.5px solid #E0A62B",
            boxShadow: "0 3px 0 rgba(0,0,0,.25)",
            animation: "l589-gate 1.4s ease-in-out infinite",
            cursor: "pointer",
          }}
          dir={fa ? "rtl" : "ltr"}
        >
          {fa ? "▶ شروع" : "▶ Start"}
        </button>
      )}

      {/* junction choice arrows (SVG layer; taps pass through except on arrows) */}
      <div className="absolute inset-0 h-full w-full" style={{ zIndex: 26, pointerEvents: "none" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {JUNCTIONS.map((j, ji) => {
          if (stage !== ji + 1 || frozen) return null;
          const hopMid = polar((j.rFrom + j.hopR) / 2, j.deg);
          const stubPt = polar(j.rFrom, j.deg + 38);
          const correctHint = hl;
          return (
            <React.Fragment key={`jc${ji}`}>
              {/* correct: inward arrow */}
              <g
                onClick={() => choose(ji, true)}
                style={{ cursor: "pointer", pointerEvents: "auto", animation: correctHint ? "l589-hint 1s ease-in-out infinite" : undefined }}
                role="button"
                aria-label={fa ? "راه درونی" : "inward path"}
              >
                <circle cx={hopMid.x} cy={hopMid.y} r="26" fill={correctHint ? "rgba(255,209,84,.45)" : "rgba(255,209,84,.25)"} stroke={correctHint ? "#E0A62B" : "transparent"} strokeWidth="3" />
                <g transform={`translate(${hopMid.x},${hopMid.y}) rotate(${j.deg + 180})`}>
                  <Arrow dirDeg={0} color="#2E7D32" />
                </g>
              </g>
              {/* wrong: stub arrow */}
              <g onClick={() => choose(ji, false)} style={{ cursor: "pointer", pointerEvents: "auto" }} role="button" aria-label={fa ? "راه بیرونی" : "outer path"}>
                <circle cx={stubPt.x} cy={stubPt.y} r="26" fill="rgba(120,90,60,.18)" stroke="transparent" strokeWidth="3" />
                <g transform={`translate(${stubPt.x},${stubPt.y}) rotate(${j.deg + 90})`}>
                  <Arrow dirDeg={0} color="#8E3B46" />
                </g>
              </g>
            </React.Fragment>
          );
          })}
        </svg>
      </div>

      {/* the ball */}
      <div className="absolute inset-0 h-full w-full" style={{ zIndex: 22, pointerEvents: "none" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <g transform={`translate(${bp.x},${bp.y})`}>
            {bonk && <g style={{ animation: "l589-bonk .5s ease both", transformOrigin: "0px 0px" }}>
              <circle r="24" fill="none" stroke="#E57373" strokeWidth="5" />
            </g>}
            <circle r="17" fill="#FFD154" stroke="#C9A227" strokeWidth="4" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} />
            <circle cx="-5" cy="-3" r="2.6" fill="#3E2A1E" />
            <circle cx="5" cy="-3" r="2.6" fill="#3E2A1E" />
            <path d="M-5,6 Q0,10 5,6" fill="none" stroke="#3E2A1E" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M-12,-14 Q-16,-22 -8,-22" fill="none" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
            <path d="M12,-14 Q16,-22 8,-22" fill="none" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5E3A1C]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "حلزون کوچک بی‌آنکه خطی را رد کند به قلب مارپیچ رسید!"
              : "The little snail reached the spiral's heart without crossing a line!"
            : fa
              ? `در هر تقاطع، پیکانِ سبزِ درونی راه درست است؛ پیکان قرمز فقط بن‌بست دارد.`
              : `At every junction the green inward arrow is the way; the red arrow only leads to a dead end.`}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "به مرکز مارپیچ رسیدی!" : "You reached the spiral center!"}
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
