"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 144 — The Butterfly in the Cocoon. A big cocoon hangs from   */
/* a branch with a butterfly silhouette inside. Brush full strokes    */
/* across the cocoon (|dx| ≥ 90px per stroke) to peel away its three  */
/* layers one by one; the third stroke splits it open and the         */
/* butterfly pops out. DOCX: لایه‌های پیله را آرام کنار بزن تا پروانه  */
/* آزاد شود.                                                          */
/* ------------------------------------------------------------------ */

function ButterflySvg({ flap }: { flap: boolean }) {
  return (
    <svg viewBox="0 0 120 100" className="block h-full w-full" aria-hidden>
      <g style={{ transform: flap ? "rotate(-10deg)" : "rotate(6deg)", transformOrigin: "60px 55px", transition: "transform .28s ease-in-out", animation: flap ? "bob 1.6s ease-in-out infinite" : undefined }}>
        <path d="M58 50 Q26 16 12 34 Q6 52 44 56 Q30 70 16 82 Q34 94 56 62 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M62 50 Q94 16 108 34 Q114 52 76 56 Q90 70 104 82 Q86 94 64 62 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
        <circle cx="30" cy="40" r="3" fill="#3B2E5A" opacity="0.75" />
        <circle cx="90" cy="40" r="3" fill="#3B2E5A" opacity="0.75" />
        <ellipse cx="60" cy="54" rx="6" ry="20" fill="#8C6BB1" stroke="#3B2E5A" strokeWidth="3.4" />
        <circle cx="60" cy="30" r="7" fill="#8C6BB1" stroke="#3B2E5A" strokeWidth="3.4" />
        <path d="M56 25 Q50 16 46 18 M64 25 Q70 16 74 18" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function CocoonSvg({ layer, wiggle }: { layer: number; wiggle: boolean }) {
  return (
    <svg viewBox="0 0 160 190" className="block h-full w-full" aria-hidden style={{ animation: wiggle ? "wobble .4s ease-in-out" : undefined }}>
      {/* silk threads to branch */}
      <path d="M58 8 L64 40 M104 8 L98 40" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* butterfly silhouette peeks through the last layer */}
      {layer < 3 && (
        <g opacity={0.28 + (2 - layer) * 0.06}>
          <ellipse cx="80" cy="112" rx="26" ry="14" fill="#6C4AB6" />
          <ellipse cx="62" cy="100" rx="14" ry="9" fill="#6C4AB6" />
          <ellipse cx="98" cy="100" rx="14" ry="9" fill="#6C4AB6" />
        </g>
      )}
      {/* layer 3: outer shell */}
      {layer < 1 && <ellipse cx="80" cy="106" rx="56" ry="66" fill="#A97142" stroke="#3B2E5A" strokeWidth="4.6" />}
      {/* layer 2: fibers */}
      {layer < 2 && (
        <g>
          <ellipse cx="80" cy="106" rx="46" ry="56" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M46 84 Q80 76 114 84 M44 106 Q80 98 116 106 M46 128 Q80 120 114 128" stroke="#8C5A2B" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* layer 1: silk film (cracked when mid) */}
      {layer < 3 && (
        <g>
          <ellipse cx="80" cy="106" rx="36" ry="46" fill="#E3C79A" stroke="#3B2E5A" strokeWidth="3.8" />
          {layer >= 2 && <path d="M64 78 L78 100 L70 122 M96 82 L88 106 L98 128" stroke="#8C5A2B" strokeWidth="2.8" fill="none" strokeLinecap="round" />}
        </g>
      )}
      {layer === 0 && <ellipse cx="80" cy="106" rx="56" ry="66" fill="none" stroke="#3B2E5A" strokeWidth="0" />}
      <ellipse cx="80" cy="176" rx="34" ry="6" fill="#3B2E5A" opacity="0.12" />
    </svg>
  );
}

function LadybugSvg() {
  return (
    <svg viewBox="0 0 60 56" className="block h-full w-full" aria-hidden>
      <ellipse cx="30" cy="34" rx="20" ry="16" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" />
      <path d="M30 18 L30 50" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="22" cy="30" r="3.4" fill="#3B2E5A" />
      <circle cx="38" cy="38" r="3.4" fill="#3B2E5A" />
      <circle cx="30" cy="17" r="9" fill="#3B2E5A" />
      <circle cx="27" cy="15" r="1.8" fill="#FAFAFA" />
      <circle cx="33" cy="15" r="1.8" fill="#FAFAFA" />
    </svg>
  );
}

export default function Level144({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [layer, setLayer] = useState(0);
  const [split, setSplit] = useState(false);
  const [wiggle, setWiggle] = useState(false);
  const [fly, setFly] = useState(false);
  const [flap, setFlap] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const brushStroke = useCallback(
    (d: { x: number; y: number; everMoved: boolean }, reset: () => void) => {
      if (solved || doneRef.current) {
        reset();
        return;
      }
      const dist = Math.hypot(d.x, d.y);
      if (Math.abs(d.x) < 90 || dist < 110) {
        reset();
        if (d.everMoved) {
          sfx.boing();
          setWiggle(true);
          timers.current.push(setTimeout(() => setWiggle(false), 460));
          onMistake({ fa: "آرام‌تر و سراسری روی پیله بکش!", en: "Brush gently and all the way across!" });
        }
        return;
      }
      reset();
      const next = layer + 1;
      sfx.whoosh();
      if (next < 3) {
        setLayer(next);
        onProgress(next / 3);
        setWiggle(true);
        timers.current.push(setTimeout(() => setWiggle(false), 380));
      } else {
        doneRef.current = true;
        setLayer(3);
        onProgress(1);
        sfx.pop();
        setSplit(true);
        timers.current.push(setTimeout(() => { setFly(true); setFlap(true); sfx.sparkle(); }, 620));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
        timers.current.push(setTimeout(() => onSolved(), 2100));
      }
    },
    [solved, layer, onMistake, onProgress, onSolved]
  );

  const drag = useDragMove((d, api) => brushStroke(d, api.reset));

  return (
    <Scene bg="linear-gradient(180deg,#E7F4DE 0%,#DFF3E1 60%,#CDE8C0 100%)">
      {/* branch + leaves */}
      <svg viewBox="0 0 400 90" preserveAspectRatio="none" className="pointer-events-none absolute left-0 top-0 w-full" style={{ height: "16%" }} aria-hidden>
        <path d="M0 44 Q120 20 200 40 Q300 62 400 34" fill="none" stroke="#8C5A2B" strokeWidth="14" strokeLinecap="round" />
        <ellipse cx="90" cy="18" rx="26" ry="12" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="320" cy="52" rx="30" ry="13" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(-14 320 52)" />
      </svg>

      {/* cocoon (draggable brush target) — hides when split shows the open halves */}
      {!split && (
        <div
          {...drag.bind}
          role="button"
          aria-label={lang === "fa" ? "پیله" : "cocoon"}
          className="absolute cursor-grab"
          style={{
            left: "27%",
            top: "17%",
            width: "46%",
            transform: `translate(${drag.x * 0.12}px, ${drag.y * 0.08}px)`,
            zIndex: 20,
            touchAction: "none",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          }}
        >
          <CocoonSvg layer={layer} wiggle={wiggle} />
        </div>
      )}

      {/* split halves */}
      {split && (
        <>
          <div className="pointer-events-none absolute z-20" style={{ left: "27%", top: "17%", width: "46%", transform: "translateX(-26%) rotate(-24deg)", opacity: 0.9, transition: "transform .6s ease-out, opacity .6s", animation: "pop-in .4s ease-out both" }} aria-hidden>
            <svg viewBox="0 0 80 190" className="block h-full w-full">
              <path d="M64 40 Q30 40 30 106 Q30 168 64 172 L64 40 Z" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4.4" />
            </svg>
          </div>
          <div className="pointer-events-none absolute z-20" style={{ left: "27%", top: "17%", width: "46%", transform: "translateX(26%) rotate(24deg)", opacity: 0.9, transition: "transform .6s ease-out, opacity .6s", animation: "pop-in .4s .06s ease-out both" }} aria-hidden>
            <svg viewBox="0 0 80 190" className="block h-full w-full">
              <path d="M16 40 Q50 40 50 106 Q50 168 16 172 L16 40 Z" fill="#C99B6C" stroke="#3B2E5A" strokeWidth="4.4" />
            </svg>
          </div>
        </>
      )}

      {/* butterfly */}
      {fly && (
        <div className="absolute z-30" style={{ left: "30%", top: "26%", width: "40%", animation: "pop-in .55s ease-out both", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }} aria-hidden>
          <ButterflySvg flap={flap} />
        </div>
      )}

      {/* sparkle when brushing strokes */}
      {(layer > 0 || split) && !fly &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 20 20" className="pointer-events-none absolute z-10 w-[4%]" style={{ left: `${34 + i * 12}%`, top: `${30 + i * 8}%`, animation: `drop-fall .7s ${i * 0.12}s ease-in 2` }} aria-hidden>
            <path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}

      {/* ladybug watcher */}
      <div className="absolute w-[10%]" style={{ left: "8%", top: "58%" }} aria-hidden>
        <LadybugSvg />
      </div>

      {/* ground leaves */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[9%] w-full" aria-hidden>
        <path d="M0 40 L0 22 Q25 6 50 22 Q75 6 100 22 Q125 6 150 22 Q175 6 200 22 Q225 6 250 22 Q275 6 300 22 Q325 6 350 22 Q375 6 400 22 L400 40 Z" fill="#8BC34A" />
        <path d="M0 22 Q25 6 50 22 Q75 6 100 22 Q125 6 150 22 Q175 6 200 22 Q225 6 250 22 Q275 6 300 22 Q325 6 350 22 Q375 6 400 22" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
