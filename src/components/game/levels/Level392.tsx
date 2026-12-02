"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 392 — The Wizard's Rainbow. DOCX: «جادوگر باید رنگین‌کمان     */
/* بسازد.» / راه‌حل: «پرتو نور سفید را از منشور عبور بده تا رنگین‌کمان */
/* ساخته شود.»                                                        */
/* Mechanic: Prism Placement Rainbow Refraction (special). A cozy dark */
/* lilac-plum workshop: on the LEFT a kawaii lantern lamp emits a      */
/* steady WHITE beam (rounded band) horizontally through empty air at  */
/* beam height y≈200; a triangular glass PRISM rests on a table below. */
/* The player DRAGS the prism up into the beam path (success when      */
/* overElement(prismRef, beamZoneRef, 18)). Success: the prism LOCKS   */
/* into the beam, and out of its far side a RAINBOW fans out — 7       */
/* curved bands (red→pink) arcing to the right wall with tiny motes;  */
/* the little wizard cheers; sfx.fanfare → win; onProgress(0.6) while  */
/* carrying. Dropping the prism outside the beam → it falls back to    */
/* the table (animated), sfx.whoosh + onMistake. hintPulse outlines    */
/* the beam zone with a dashed gold target.                            */
/* DIFFERS from L377 (triple rotating beam convergence) and L381       */
/* (light sweep reveal): a single static beam + draggable prism that   */
/* refracts it into seven fixed colors.                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

const BEAM_Y = 200;
const PRISM_HOME = { x: 450, y: 302 };
const PRISM_LOCK = { x: 390, y: 200 };
const RAINBOW = ["#EF5350", "#FF9800", "#FFD54F", "#66BB6A", "#26A69A", "#AB47BC", "#F48FB1"];

export default function Level392({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const prismRef = useRef<HTMLButtonElement | null>(null);
  const beamZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const progRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const prismDrag = useDragMove((d, { reset }) => {
    if (solved || doneRef.current || locked) {
      reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      reset();
      return;
    }
    if (overElement(prismRef, beamZoneRef, 18)) {
      /* prism locked into the beam → rainbow refraction */
      doneRef.current = true;
      onProgress(1);
      setLocked(true);
      sfx.pop();
      timers.current.push(setTimeout(() => sfx.sparkle(), 400));
      timers.current.push(setTimeout(() => sfx.chime(), 800));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2000)
      );
      return;
    }
    /* dropped outside the beam → falls back onto the table */
    sfx.whoosh();
    reset();
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({
      fa: "منشور را دقیق داخل مسیر پرتو نور بگذار!",
      en: "Drop the prism right inside the light beam!",
    });
  });

  /* mid-drag milestone while carrying the prism */
  useEffect(() => {
    if (prismDrag.everMoved && !progRef.current && !locked && !solved) {
      progRef.current = true;
      onProgress(0.6);
    }
  }, [prismDrag.everMoved, locked, solved, onProgress]);

  const hlBeam = hintPulse > 0 && !locked && !done && !solved;

  return (
    <Scene bg="#F3E8F7">
      <style>{`
        @keyframes l392-fan { from { stroke-dashoffset: 100; opacity: .3; } to { stroke-dashoffset: 0; opacity: 1; } }
        @keyframes l392-mote { 0% { transform: translateY(0); opacity: .9; } 100% { transform: translateY(-26px); opacity: 0; } }
        @keyframes l392-cheer { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-14px); } }
      `}</style>

      {/* workshop scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* deep lilac-plum workshop panel */}
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#2B1B3D" stroke="#4A2E5C" strokeWidth="5" />
          <rect x="42" y="42" width="816" height="376" rx="20" fill="none" stroke="#3A2450" strokeWidth="3" opacity="0.8" />
          {[90, 250, 480, 560, 760].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 70 : 342} r="3.5" fill="#6B4E8A" />
          ))}
          {/* potion shelf */}
          <rect x="600" y="66" width="220" height="12" rx="5" fill="#5D4037" />
          <rect x="612" y="78" width="10" height="16" rx="3" fill="#4E342E" />
          <rect x="798" y="78" width="10" height="16" rx="3" fill="#4E342E" />
          <path d="M 636 30 L 654 62 L 618 62 Z" fill="#B2DFDB" fillOpacity="0.35" stroke="#4DB6AC" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 630 50 L 660 50 L 654 62 L 618 62 Z" fill="#26A69A" />
          <rect x="630" y="22" width="12" height="10" rx="3" fill="#8D6E63" />
          <circle cx="720" cy="48" r="18" fill="#F48FB1" fillOpacity="0.4" stroke="#F48FB1" strokeWidth="3" />
          <rect x="714" y="22" width="12" height="12" rx="3" fill="#8D6E63" />
          {/* wooden table */}
          <rect x="298" y="336" width="330" height="20" rx="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <rect x="322" y="356" width="18" height="38" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <rect x="588" y="356" width="18" height="38" rx="6" fill="#6D4C41" stroke="#5D4037" strokeWidth="3" />
          <ellipse cx="450" cy="362" rx="60" ry="7" fill="#1B0F2A" opacity="0.7" />
          {/* lantern lamp with a kawaii face */}
          <circle cx="120" cy={BEAM_Y} r="66" fill="#FFD54F" opacity="0.2" style={{ animation: "breathe 1.6s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          <line x1="120" y1="28" x2="120" y2="142" stroke="#4E342E" strokeWidth="5" />
          <rect x="104" y="142" width="32" height="12" rx="4" fill="#6D4C41" stroke="#4E342E" strokeWidth="2.5" />
          <rect x="88" y="154" width="64" height="92" rx="16" fill="#FFD54F" stroke="#C9A227" strokeWidth="4" />
          <rect x="98" y="164" width="44" height="72" rx="10" fill="#FFF8E1" />
          <circle cx="110" cy="192" r="3" fill="#4E342E" />
          <circle cx="130" cy="192" r="3" fill="#4E342E" />
          <path d="M 112 202 Q 120 208 128 202" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="104" cy="199" r="3" fill="#F8BBD0" opacity="0.8" />
          <circle cx="136" cy="199" r="3" fill="#F8BBD0" opacity="0.8" />
          <rect x="100" y="246" width="40" height="10" rx="4" fill="#6D4C41" />

          {/* the white beam: full until the prism locks in */}
          {!locked && (
            <g>
              <rect x="152" y={BEAM_Y - 12} width="676" height="24" rx="12" fill="#FFF8E1" opacity="0.92" style={{ filter: "drop-shadow(0 0 10px rgba(255,248,225,.85))" }} />
              <rect x="152" y={BEAM_Y - 4} width="676" height="8" rx="4" fill="#FFFFFF" opacity="0.85" />
            </g>
          )}
          {locked && (
            <g>
              <rect x="152" y={BEAM_Y - 12} width={PRISM_LOCK.x - 30 - 152} height="24" rx="12" fill="#FFF8E1" opacity="0.92" style={{ filter: "drop-shadow(0 0 10px rgba(255,248,225,.85))" }} />
              <rect x="152" y={BEAM_Y - 4} width={PRISM_LOCK.x - 30 - 152} height="8" rx="4" fill="#FFFFFF" opacity="0.85" />
            </g>
          )}

          {/* the seven-color rainbow fanning out of the prism */}
          {locked &&
            RAINBOW.map((c, i) => (
              <path
                key={`rb${i}`}
                d={`M ${PRISM_LOCK.x + 46} ${BEAM_Y} Q 630 ${BEAM_Y + i * 10} 830 ${150 + i * 21.5}`}
                fill="none"
                stroke={c}
                strokeWidth="9"
                strokeLinecap="round"
                opacity="0.92"
                pathLength={100}
                strokeDasharray={100}
                style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,.35))", animation: `l392-fan .8s ${i * 0.06}s ease both` }}
              />
            ))}
          {/* drifting motes in the rainbow */}
          {locked &&
            [0, 1, 2, 3, 4, 5].map((k) => (
              <circle key={`mt${k}`} cx={540 + k * 48} cy={190 + (k % 3) * 26} r="4" fill={RAINBOW[k % 7]} style={{ animation: `l392-mote ${1.4 + (k % 3) * 0.3}s ${k * 0.2}s ease-out infinite` }} />
            ))}
        </svg>
      </div>

      {/* invisible beam drop zone (dashed gold outline appears on hint) */}
      <div
        ref={(el) => {
          beamZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(BEAM_Y)}%`,
          width: "34%",
          height: "8%",
          transform: "translate(-50%, -50%)",
          zIndex: 6,
          border: hlBeam ? "4px dashed #FFD154" : undefined,
          borderRadius: 18,
          background: hlBeam ? "rgba(255,248,225,.14)" : undefined,
          filter: hlBeam ? "drop-shadow(0 0 10px rgba(255,209,84,.8))" : undefined,
        }}
        aria-hidden
      />

      {/* inert lantern button */}
      <button
        type="button"
        aria-label={fa ? "فانوس جادویی" : "magic lantern"}
        onClick={() => sfx.click()}
        disabled={solved || done}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(120)}%`, top: `${pctY(180)}%`, width: "11%", minWidth: 78, aspectRatio: "1 / 1.35", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* the little wizard: watches, then cheers — centering on outer
          div, cheer animation on inner div */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(770)}%`, top: `${pctY(352)}%`, width: "10%", minWidth: 74, transform: "translate(-50%, -50%)", zIndex: 10 }}
        aria-hidden
      >
        <div style={{ animation: locked ? "l392-cheer .7s ease-in-out 2" : undefined }}>
        <svg viewBox="0 0 90 110" className="block w-full" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }} aria-hidden>
          <path d="M 45 44 Q 24 46 16 88 Q 45 98 74 88 Q 66 46 45 44 Z" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3.5" />
          {locked ? (
            <>
              <path d="M 22 62 Q 8 52 10 40" stroke="#7B1FA2" strokeWidth="6" fill="none" strokeLinecap="round" />
              <path d="M 68 62 Q 82 52 80 40" stroke="#7B1FA2" strokeWidth="6" fill="none" strokeLinecap="round" />
              <path d="M 10 36 L 12.2 41 L 17 43 L 12.2 45 L 10 50 L 7.8 45 L 3 43 L 7.8 41 Z" fill="#FFE082" stroke="#C9A227" strokeWidth="1.5" />
            </>
          ) : (
            <>
              <circle cx="22" cy="66" r="5.5" fill="#E1A7DC" stroke="#7B1FA2" strokeWidth="2.5" />
              <circle cx="68" cy="66" r="5.5" fill="#E1A7DC" stroke="#7B1FA2" strokeWidth="2.5" />
            </>
          )}
          <path d="M 34 78 Q 45 86 56 78" stroke="#7B1FA2" strokeWidth="2.5" fill="none" opacity="0.7" />
          <circle cx="45" cy="34" r="15" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2.5" />
          <circle cx="39" cy="31" r="2.4" fill="#4E342E" />
          <circle cx="51" cy="31" r="2.4" fill="#4E342E" />
          {locked ? <ellipse cx="45" cy="40" rx="3.4" ry="4" fill="#4E342E" /> : <path d="M 40 38 Q 45 42 50 38" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
          <circle cx="34" cy="37" r="3" fill="#F8BBD0" opacity="0.75" />
          <circle cx="56" cy="37" r="3" fill="#F8BBD0" opacity="0.75" />
          <ellipse cx="45" cy="22" rx="26" ry="6.5" fill="#7B1FA2" />
          <path d="M 28 20 Q 40 -2 58 2 Q 66 12 62 20 Q 45 14 28 20 Z" fill="#AB47BC" stroke="#7B1FA2" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 50 4 L 52 8.4 L 56 10 L 52 11.6 L 50 16 L 48 11.6 L 44 10 L 48 8.4 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="1.4" />
        </svg>
        </div>
      </div>

      {/* the prism locked in the beam — centering on outer div, pop-in
          on inner div */}
      {locked && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(PRISM_LOCK.x)}%`, top: `${pctY(PRISM_LOCK.y)}%`, width: "11%", minWidth: 88, transform: "translate(-50%, -50%)", zIndex: 14 }} aria-hidden>
          <div style={{ animation: "pop-in .4s ease both" }}>
          <svg viewBox="0 0 90 84" className="block w-full" style={{ filter: "drop-shadow(0 0 14px rgba(255,248,225,.9))" }}>
            <path d="M 45 6 L 86 78 L 4 78 Z" fill="#E6DBF5" stroke="#B39DDB" strokeWidth="4" strokeLinejoin="round" />
            <path d="M 28 34 L 46 70" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
            <circle cx="38" cy="56" r="2.6" fill="#4E342E" />
            <circle cx="52" cy="56" r="2.6" fill="#4E342E" />
            <path d="M 40 62 Q 45 66 50 62" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </svg>
          </div>
        </div>
      )}

      {/* draggable prism on the table */}
      {!locked && (
        <div className="absolute" style={{ left: `${pctX(PRISM_HOME.x)}%`, top: `${pctY(PRISM_HOME.y)}%`, width: "11%", minWidth: 88, transform: "translate(-50%, -50%)", zIndex: prismDrag.dragging ? 50 : 12 }}>
          <button
            type="button"
            ref={prismRef}
            {...(solved || done ? {} : prismDrag.bind)}
            aria-label={fa ? "منشور شیشه‌ای" : "glass prism"}
            disabled={solved || done}
            className="block w-full border-none bg-transparent p-0"
            style={{
              aspectRatio: "90 / 84",
              transform: `translate(${prismDrag.x}px, ${prismDrag.y}px)`,
              transition: prismDrag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: prismDrag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))",
            }}
          >
            <svg viewBox="0 0 90 84" className="block w-full" aria-hidden>
              <path d="M 45 6 L 86 78 L 4 78 Z" fill="#E6DBF5" stroke="#B39DDB" strokeWidth="4" strokeLinejoin="round" />
              <path d="M 28 34 L 46 70" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
              <circle cx="38" cy="56" r="2.6" fill="#4E342E" />
              <circle cx="52" cy="56" r="2.6" fill="#4E342E" />
              <path d="M 40 62 Q 45 66 50 62" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <circle cx="63" cy="66" r="2.8" fill="#F8BBD0" opacity="0.8" />
            </svg>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "رنگین‌کمان ساخته شد!"
              : "The rainbow is made!"
            : locked
              ? fa
                ? "رنگین‌کمان ساخته شد!"
                : "The rainbow is made!"
              : fa
                ? "جادوگر باید رنگین‌کمان بسازد؛ منشور را داخل پرتو نور ببر!"
                : "The wizard must make a rainbow; drag the prism into the beam!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "رنگین‌کمان ساخته شد! 🌈✨" : "The rainbow is made! 🌈✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={RAINBOW[i * 2]} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
