"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 139 — Nectar for the Bees. Three wilted flowers bow their     */
/* heads; three blue drops hang from a little cloud. Drag a drop onto  */
/* a flower's head: splash, the flower blooms in color. When all three */
/* bloom, two bees fly in and the honey heart appears.                 */
/* ------------------------------------------------------------------ */

const FLOWERS = [
  { l: "6%", petal: "#FF6B81" },
  { l: "38%", petal: "#FFD154" },
  { l: "70%", petal: "#B9A6E8" },
];

function DropSvg() {
  return (
    <svg viewBox="0 0 60 72" className="block h-full w-full" aria-hidden>
      <path d="M30 6 C30 6 12 34 12 48 A18 18 0 0 0 48 48 C48 34 30 6 30 6 Z" fill="#9FE3E6" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="23" cy="46" rx="5" ry="7" fill="#E7FAFB" />
      <circle cx="24" cy="28" r="2.6" fill="#3B2E5A" />
      <circle cx="36" cy="28" r="2.6" fill="#3B2E5A" />
      <path d="M26 36 Q30 40 34 36" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function FlowerSvg({ petal, bloomed }: { petal: string; bloomed: boolean }) {
  if (!bloomed) {
    return (
      <svg viewBox="0 0 100 130" className="block h-full w-full" aria-hidden>
        {/* drooping bent stem */}
        <path d="M50 124 Q48 90 40 74 Q34 62 22 60" fill="none" stroke="#8C7A4E" strokeWidth="6" strokeLinecap="round" />
        <path d="M50 108 Q40 104 34 96" fill="none" stroke="#8C7A4E" strokeWidth="4" strokeLinecap="round" />
        {/* wilted closed bud, brownish */}
        <g transform="rotate(24 22 58)">
          <ellipse cx="22" cy="58" rx="16" ry="11" fill="#C9A468" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M10 54 Q22 46 34 54" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 62 Q22 68 32 62" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <ellipse cx="50" cy="124" rx="20" ry="5" fill="#C9A468" opacity="0.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 130" className="block h-full w-full" aria-hidden>
      {/* straight stem + leaves */}
      <path d="M50 124 Q50 92 50 64" fill="none" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
      <path d="M50 100 Q36 96 32 84 Q44 86 50 94 Z" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M50 88 Q64 84 68 72 Q56 74 50 82 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* bloomed head */}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="50" cy="36" rx="9" ry="15" fill={petal} stroke="#3B2E5A" strokeWidth="3" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="11" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="46" cy="48" r="2.2" fill="#3B2E5A" />
      <circle cx="54" cy="48" r="2.2" fill="#3B2E5A" />
      <path d="M46 54 Q50 57 54 54" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function BeeSvg() {
  return (
    <svg viewBox="0 0 40 36" className="block h-full w-full" aria-hidden>
      <ellipse cx="14" cy="12" rx="9" ry="6" fill="#BFE7F5" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-24 14 12)" />
      <ellipse cx="26" cy="11" rx="9" ry="6" fill="#DCF7F8" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(18 26 11)" />
      <ellipse cx="20" cy="24" rx="13" ry="10" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M14 15 L14 33 M22 14 L22 34" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="29" cy="22" r="2.2" fill="#3B2E5A" />
    </svg>
  );
}

/* one draggable water drop */
function DragDrop({
  idx,
  lang,
  solved,
  hintActive,
  onDrop,
}: {
  idx: number;
  lang: string;
  solved: boolean;
  hintActive: boolean;
  onDrop: (idx: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => onDrop(idx, elRef, api));
  return (
    <div
      ref={elRef}
      {...drag.bind}
      role="button"
      aria-label={lang === "fa" ? "قطرهٔ آب" : "water drop"}
      className="absolute cursor-grab"
      style={{
        left: `${20 + idx * 18}%`,
        top: "26%",
        width: "12%",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        zIndex: drag.dragging ? 40 : 10,
        opacity: solved ? 0 : 1,
        animation: drag.dragging ? undefined : `bob 2s ${idx * 0.3}s ease-in-out infinite`,
        touchAction: "none",
        boxShadow: hintActive ? "0 0 0 4px rgba(255,209,84,.8)" : undefined,
        borderRadius: "50%",
      }}
    >
      <DropSvg />
    </div>
  );
}

export default function Level139({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [bloomed, setBloomed] = useState<boolean[]>([false, false, false]);
  const [splashAt, setSplashAt] = useState<number | null>(null);
  const [allDone, setAllDone] = useState(false);
  const bloomedRef = useRef<boolean[]>([false, false, false]);
  const doneRef = useRef(false);
  const flowerRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const handleDrop = useCallback(
    (idx: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => {
      if (solved || doneRef.current) {
        api.reset();
        return;
      }
      let hit = -1;
      for (let i = 0; i < 3; i++) {
        if (bloomedRef.current[i]) continue;
        if (overElement(ref, { current: flowerRefs.current[i] } as React.RefObject<HTMLElement | null>, 26)) {
          hit = i;
          break;
        }
      }
      if (hit >= 0) {
        api.reset();
        bloomedRef.current = bloomedRef.current.map((b, i) => (i === hit ? true : b));
        setBloomed(bloomedRef.current);
        setSplashAt(hit);
        sfx.sparkle();
        timers.current.push(setTimeout(() => setSplashAt(null), 1000));
        const count = bloomedRef.current.filter(Boolean).length;
        onProgress(count / 3);
        if (count === 3) {
          doneRef.current = true;
          sfx.fanfare();
          timers.current.push(setTimeout(() => setAllDone(true), 300));
          timers.current.push(setTimeout(() => onSolved(), 1600));
        }
      } else {
        api.reset();
        sfx.boing();
        onMistake({ fa: "قطره را روی سرِ خمیدهٔ گل رها کن!", en: "Drop the water right on a flower's bowed head!" });
      }
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const remaining = bloomed.filter((b) => !b).length;

  return (
    <Scene bg="linear-gradient(180deg,#DCF7F8 0%,#FDEEDC 100%)">
      {/* cloud */}
      <svg viewBox="0 0 140 60" className="absolute left-1/2 top-[3%] w-[34%] -translate-x-1/2" aria-hidden>
        <ellipse cx="52" cy="34" rx="30" ry="18" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="88" cy="38" rx="26" ry="15" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        {remaining === 0 && <path d="M70 26 Q76 18 82 26 Q88 18 94 26" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />}
      </svg>

      {/* draggable drops (one per remaining flower) */}
      {bloomed.map(
        (b, i) =>
          !b && (
            <DragDrop
              key={i}
              idx={i}
              lang={lang}
              solved={solved}
              hintActive={hintPulse > 0 && !solved}
              onDrop={handleDrop}
            />
          )
      )}

      {/* flowers */}
      {FLOWERS.map((f, i) => (
        <div
          key={i}
          ref={(el) => {
            flowerRefs.current[i] = el;
          }}
          className="absolute bottom-[6%] w-[22%]"
          style={{
            left: f.l,
            animation: bloomed[i] ? "breathe 1.6s ease-in-out infinite" : undefined,
          }}
        >
          <FlowerSvg petal={f.petal} bloomed={bloomed[i]} />
        </div>
      ))}

      {/* splash droplets when a flower blooms */}
      {splashAt !== null &&
        [0, 1, 2].map((i) => (
          <div key={i} className="pointer-events-none z-20 w-[3%]" style={{ position: "absolute", left: `${FLOWERS[splashAt].l.replace("%", "")}%`, top: "58%", marginLeft: `${i * 3}%`, animation: `drop-fall .55s ${i * 0.08}s ease-in 2` }} aria-hidden>
            <svg viewBox="0 0 16 20" className="block w-full">
              <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}

      {/* bees fly in when everything bloomed */}
      {allDone && (
        <>
          <div className="pointer-events-none absolute z-30 w-[9%]" style={{ left: "16%", top: "30%", animation: "pop-in .5s ease-out both" }} aria-hidden>
            <BeeSvg />
          </div>
          <div className="pointer-events-none absolute z-30 w-[9%]" style={{ left: "76%", top: "34%", animation: "pop-in .6s .15s ease-out both" }} aria-hidden>
            <BeeSvg />
          </div>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[8%]" style={{ left: "46%", top: "46%", animation: "float-up 1.5s ease-out infinite" }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        </>
      )}

      {/* garden bed */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[8%] w-full" aria-hidden>
        <path d="M0 40 L0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24 L400 40 Z" fill="#8BC34A" />
        <path d="M0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
