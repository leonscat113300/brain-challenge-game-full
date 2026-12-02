"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Invisible Platform («سکوی نامرئی»). DOCX:                 */
/* «شخصیت باید از یک سکوی نامرئی عبور کند.» / "The character must       */
/* cross an invisible platform."                                       */
/* Mechanic: Dial-Angle Path Reveal (medium). Soft red-pink space      */
/* canyon on #FBE7E7, world color #C62828.                             */
/* SCENE: cute character on the left ledge (150,262) w 12%; a chasm    */
/* splits the floor; THREE invisible floating platforms span it        */
/* (x 330/450/570 at foot level, y 325 band). A big rotating dial      */
/* bottom-center (450,405) w 19%: knob + pointer, dragged horizontally */
/* → angle state 0..180 (clamped; beyond 180 clamps). A big view-lens  */
/* ring above the scene (450,180) w 30% tilts with the angle.          */
/* CORE MECHANIC: the platforms' opacity is a function of the angle —  */
/* invisible (0) except when the angle is inside 35..55 (target 40±15) */
/* where they fade to 0.95 with a glow.                                */
/* INTERACTION: dragging into the window the first time → sfx.unlock,  */
/* onProgress(0.5), tag «سکوها پیدا شدند!» briefly. Then the pill      */
/* «عبور کن» near the character works: the character hops across       */
/* 150→330→450→570→700 (timers + sfx.boing per hop — no sfx.jump in    */
/* the bank), reaches the right side, badge «عبور کرد! 👣» + confetti  */
/* → onSolved. Pressing cross before the reveal → mistake              */
/* «سکوها هنوز نامرئی‌اند! اول عدسی را بچرخان.» Tapping the floor does  */
/* nothing.                                                            */
/* MISTAKE PATHS: crossing before the platforms are revealed.          */
/* hintPulse: the dial knob until revealed, then the cross button.     */
/* KEY LAYOUT: character (150,262); platforms (330/450/570, band       */
/* y 325..341); dial (450,405) w 19% (wide protractor, clears the      */
/* platform band); lens (450,180) w 30%; cross button (150,385).       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const HOPS = [150, 330, 450, 570, 700];
const CHAR_Y = 262;
const SLAB_Y = 325; /* slab top aligns with the character's feet */
const WIN_LO = 35;
const WIN_HI = 55;
const DIAL_SENS = 0.9; /* pointer px → degrees */

const DIAL_TICKS = [0, 45, 90, 135, 180].map((a) => {
  const rad = (a * Math.PI) / 180;
  return { a, x1: 90 + 38 * Math.sin(rad), y1: 58 - 38 * Math.cos(rad), x2: 90 + 46 * Math.sin(rad), y2: 58 - 46 * Math.cos(rad) };
});

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function CharArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="44" r="28" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 28 38 Q 34 12 58 16 Q 78 20 80 36 Q 66 26 52 28 Q 38 30 28 38 Z" fill="#6D4C41" />
      <circle cx="46" cy="46" r="3" fill="#4E342E" />
      <circle cx="64" cy="46" r="3" fill="#4E342E" />
      <path d="M 47 58 Q 55 51 63 58" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      <rect x="34" y="74" width="42" height="52" rx="14" fill="#C04872" stroke="#A33B5E" strokeWidth="3" />
      <circle cx="26" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="84" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <rect x="40" y="126" width="12" height="16" rx="5" fill="#5D4037" />
      <rect x="58" y="126" width="12" height="16" rx="5" fill="#5D4037" />
    </svg>
  );
}

export default function Level456({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [angle, setAngle] = useState(() => (solved ? 45 : 0));
  const [revealed, setRevealed] = useState(() => solved);
  const [hopK, setHopK] = useState(() => (solved ? HOPS.length - 1 : 0));
  const [crossing, setCrossing] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [tagVisible, setTagVisible] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const crossingRef = useRef(false);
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

  /* reveal latch: first time the angle lands inside the window */
  useEffect(() => {
    if (solved || celebrate || crossing || revealed) return;
    if (angle >= WIN_LO && angle <= WIN_HI) {
      setRevealed(true);
      sfx.unlock();
      onProgress(0.5);
      setTagVisible(true);
      timers.current.push(window.setTimeout(() => setTagVisible(false), 1500));
    }
  }, [angle, revealed, solved, celebrate, crossing]);

  function cross() {
    if (solved || celebrate || crossingRef.current) return;
    if (!revealed) {
      wrong({ fa: "سکوها هنوز نامرئی‌اند! اول عدسی را بچرخان.", en: "The platforms are still invisible! Turn the lens first." });
      return;
    }
    crossingRef.current = true;
    setCrossing(true);
    sfx.click();
    for (let k = 1; k < HOPS.length; k++) {
      timers.current.push(
        window.setTimeout(() => {
          setHopK(k);
          sfx.boing(); /* hop sound (sfx.jump does not exist in the bank) */
        }, k * 480)
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        setCelebrate(true);
        onProgress(1);
        sfx.unlock();
        sfx.chime();
      }, HOPS.length * 480 + 150)
    );
    timers.current.push(window.setTimeout(() => sfx.fanfare(), HOPS.length * 480 + 550));
    timers.current.push(window.setTimeout(() => onSolved(), HOPS.length * 480 + 1300));
  }

  /* horizontal knob drag → angle 0..180 (clamped; commits to state on release) */
  const drag = useDragMove((d, api) => {
    const a = Math.min(180, Math.max(0, d.x * DIAL_SENS));
    api.setPos(a / DIAL_SENS, 0);
    /* CRITICAL: commit the angle so the reveal latch can fire —
       without this the state stays 0 and the level is unsolvable */
    if (!d.dragging) setAngle(a);
  });

  const frozen = solved || celebrate;
  const angleNow = Math.min(180, Math.max(0, drag.x * DIAL_SENS));
  const inWindow = angleNow >= WIN_LO && angleNow <= WIN_HI;
  const slabsVisible = revealed || inWindow;
  const hlDial = hintPulse > 0 && !frozen && !revealed;
  const hlCross = hintPulse > 0 && !frozen && revealed && !crossing;

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l456-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l456-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
        @keyframes l456-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
      `}</style>

      {/* soft red-pink canyon scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBE7E7" stroke="#EBA9A9" strokeWidth="7" />
          {/* cute flat stars + planet */}
          {[
            [120, 80],
            [260, 60],
            [620, 70],
            [740, 120],
            [830, 60],
            [560, 110],
          ].map(([sx, sy], k) => (
            <path key={`st${k}`} d={star(sx, sy, k % 2 ? 5 : 7)} fill="#F2A6A6" style={k % 2 ? { animation: `l456-twinkle 1.3s ease-in-out ${k * 0.3}s infinite alternate` } : undefined} />
          ))}
          <circle cx="825" cy="205" r="20" fill="#F4B3B3" stroke="#E08E8E" strokeWidth="4" />
          <ellipse cx="825" cy="205" rx="31" ry="8" fill="none" stroke="#E08E8E" strokeWidth="3.5" transform="rotate(-16 825 205)" />
          {/* left + right floor ledges */}
          <rect x="28" y={SLAB_Y} width="234" height="105" rx="14" fill="#F6DADA" stroke="#E7B9B9" strokeWidth="4" />
          <rect x="638" y={SLAB_Y} width="234" height="105" rx="14" fill="#F6DADA" stroke="#E7B9B9" strokeWidth="4" />
          {/* the chasm */}
          <rect x="258" y={SLAB_Y} width="384" height="105" rx="10" fill="#F0C4C4" />
          <ellipse cx="330" cy="415" rx="26" ry="9" fill="#E0A3A3" />
          <ellipse cx="460" cy="422" rx="30" ry="10" fill="#E0A3A3" />
          <ellipse cx="580" cy="416" rx="24" ry="9" fill="#E0A3A3" />
          <line x1="262" y1={SLAB_Y + 3} x2="638" y2={SLAB_Y + 3} stroke="#E0A3A3" strokeWidth="3.5" strokeDasharray="10 8" />
          {/* the three floating platforms (opacity is a function of the dial angle) */}
          {[330, 450, 570].map((px, j) => (
            <g key={`sl${j}`} style={{ transition: "opacity .45s ease", opacity: slabsVisible ? 0.95 : 0 }}>
              <rect x={px - 52} y={SLAB_Y} width="104" height="16" rx="8" fill="#FFF3D6" stroke="#E0B45C" strokeWidth="3.5" style={slabsVisible ? { filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))" } : undefined} />
              <path d={star(px, SLAB_Y - 12, 5)} fill="#FFD154" style={slabsVisible ? { animation: `l456-twinkle 1s ease-in-out ${j * 0.25}s infinite alternate` } : undefined} />
            </g>
          ))}
        </svg>
      </div>

      {/* the character (hops across once revealed) */}
      <div
        className="absolute"
        style={{
          left: `${pctX(HOPS[hopK])}%`,
          top: `${pctY(CHAR_Y)}%`,
          width: "12%",
          minWidth: 84,
          aspectRatio: "110 / 150",
          transform: "translate(-50%, -50%)",
          transition: "left .42s ease-in-out",
          zIndex: 20,
          pointerEvents: "none",
        }}
        aria-hidden
      >
        <div style={crossing ? { animation: "l456-bob .42s ease-in-out infinite" } : undefined}>
          <CharArt />
        </div>
      </div>

      {/* the big view lens (tilts with the dial angle) */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(180)}%`, width: "30%", minWidth: 220, aspectRatio: "240 / 180", transform: "translate(-50%, -50%)", zIndex: 11 }} aria-hidden>
        <svg viewBox="0 0 240 180" className="block h-full w-full">
          <g transform={`rotate(${(angleNow - 90) * 0.06} 120 90)`}>
            <circle cx="120" cy="90" r="76" fill={slabsVisible ? "#FFF6E0" : "#FFF6F6"} style={{ transition: "fill .4s ease" }} opacity="0.92" />
            {slabsVisible && <circle cx="120" cy="90" r="76" fill="#FFE082" opacity="0.28" />}
            {/* mini platform preview inside the glass once revealed */}
            {slabsVisible &&
              [96, 120, 144].map((mx, mj) => (
                <rect key={`ms${mj}`} x={mx - 13} y="98" width="26" height="7" rx="3.5" fill="#E0B45C" opacity="0.85" />
              ))}
            <path d="M 76 52 Q 92 34 116 30" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.6" />
          </g>
          <circle cx="120" cy="90" r="76" fill="none" stroke="#C62828" strokeWidth="7" />
          <circle cx="120" cy="90" r="86" fill="none" stroke="#EBA9A9" strokeWidth="4" strokeDasharray="4 8" />
        </svg>
      </div>

      {/* the rotating dial (drag horizontally) */}
      <div
        className="absolute"
        aria-label={fa ? "دستهٔ چرخان عدسی" : "lens rotation dial"}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={180}
        aria-valuenow={Math.round(angleNow)}
        {...(frozen ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(450)}%`,
          top: `${pctY(405)}%`,
          width: "19%",
          minWidth: 150,
          aspectRatio: "180 / 110",
          transform: "translate(-50%, -50%)",
          zIndex: 24,
          cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
          animation: hlDial ? `l456-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 180 110" className="block h-full w-full" aria-hidden>
          <rect x="36" y="86" width="108" height="20" rx="10" fill="#E57373" stroke="#C62828" strokeWidth="4" />
          {DIAL_TICKS.map((t) => (
            <line key={`tk${t.a}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="#D98A8A" strokeWidth="3.5" strokeLinecap="round" />
          ))}
          <circle cx="90" cy="58" r="30" fill="#FFF8E1" stroke="#C62828" strokeWidth="5" />
          <g transform={`rotate(${angleNow} 90 58)`}>
            <line x1="90" y1="58" x2="90" y2="24" stroke="#C62828" strokeWidth="6" strokeLinecap="round" />
            <circle cx="90" cy="24" r="5" fill="#C62828" />
          </g>
          <circle cx="90" cy="58" r="5.5" fill="#C62828" />
          <text x="90" y="70" textAnchor="middle" fill="#4E342E" fontSize="11.5" fontWeight={800}>
            {`${num(Math.round(angleNow), lang)}°`}
          </text>
        </svg>
      </div>

      {/* cross button (works only after the reveal) */}
      <button
        type="button"
        aria-label={fa ? "عبور از سکوها" : "cross the platforms"}
        onClick={cross}
        disabled={frozen}
        className="absolute block border-0 bg-transparent p-0"
        style={{ left: `${pctX(150)}%`, top: `${pctY(385)}%`, transform: "translate(-50%, -50%)", zIndex: 18, cursor: frozen ? "default" : "pointer", animation: hlCross ? `l456-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
      >
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFD154", border: "3px solid #C9A227", color: "#4E342E", whiteSpace: "nowrap", opacity: revealed ? 1 : 0.55, transition: "opacity .3s ease" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "عبور کن" : "Cross"}
        </span>
      </button>

      {/* «platforms found!» tag */}
      {tagVisible && !celebrate && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: "8%", transform: "translateX(-50%)", zIndex: 42, animation: "pop-in .3s ease both" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFF6E0", border: "3px solid #E0B45C", color: "#8a5a00", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "سکوها پیدا شدند!" : "Platforms found!"}
          </span>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "14%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "عدسی را چرخاندم تا سکوهای نامرئی پیدا شدند؛ شخصیت با پرش‌های کوچک از آن‌ها عبور کرد."
              : "I turned the lens until the invisible platforms appeared; the character hopped across them."
            : fa
              ? "شخصیت باید از یک سکوی نامرئی عبور کند."
              : "The character must cross an invisible platform."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "عبور کرد! 👣" : "Crossed! 👣"}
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
