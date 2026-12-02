"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 158 — Which Pencil Is Longer? DOCX: مدادها را از کنار هم      */
/* قرار بده تا طول واقعی‌شان مشخص شود. Drag each pencil onto one of    */
/* the mat's lanes (all tips align to the same left edge), then tap    */
/* the longest one — the green pencil.                                 */
/* ------------------------------------------------------------------ */

const PENCILS = [
  { id: 0, body: "#FF87A0", edge: "#FF6B81", w: 34, home: { left: "8%", top: "18%" } },
  { id: 1, body: "#FFD154", edge: "#E8A81C", w: 30, home: { left: "56%", top: "32%" } },
  { id: 2, body: "#51CF66", edge: "#2FA898", w: 38, home: { left: "22%", top: "52%" } },
];

function PencilSvg({ body, edge, className }: { body: string; edge: string; className?: string }) {
  return (
    <svg viewBox="0 0 300 44" preserveAspectRatio="none" className={`block h-full ${className ?? ""}`} aria-hidden>
      <rect x="34" y="8" width="234" height="28" rx="10" fill={body} stroke="#3B2E5A" strokeWidth="4" />
      <path d="M34 10 L8 22 L34 34 Z" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M8 22 L15 22" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <rect x="264" y="6" width="32" height="32" rx="8" fill={edge} stroke="#3B2E5A" strokeWidth="4" />
      <path d="M60 22 h180" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" opacity="0.25" />
    </svg>
  );
}

export default function Level158({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Array<number | null>>([null, null, null]);
  const [laneShake, setLaneShake] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const pencilRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const laneRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placed.filter((v) => v !== null).length;
  const allPlaced = placedCount === 3;

  const drop = (i: number, api: { reset: () => void }) => {
    if (solved || doneRef.current || placed[i] !== null) return;
    let target: number | null = null;
    for (let j = 0; j < 3; j++) {
      if (placed.includes(j)) continue;
      /* array refs must be wrapped: overElement reads `.current` itself */
      if (overElement({ current: pencilRefs.current[i] }, { current: laneRefs.current[j] }, 20)) {
        target = j;
        break;
      }
    }
    if (target !== null) {
      const next = [...placed];
      next[i] = target;
      setPlaced(next);
      sfx.pop();
      onProgress(placedCount === 2 ? 0.9 : (placedCount + 1) / 4);
    } else {
      api.reset();
    }
  };

  const d0 = useDragMove((_d: DragState, api) => drop(0, api));
  const d1 = useDragMove((_d: DragState, api) => drop(1, api));
  const d2 = useDragMove((_d: DragState, api) => drop(2, api));
  const drags = [d0, d1, d2];

  const tapPencil = (i: number) => {
    if (solved || doneRef.current || !allPlaced) return;
    if (i === 2) {
      doneRef.current = true;
      setDone(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.cheer(), 450));
      timers.current.push(setTimeout(() => sfx.fanfare(), 850));
      timers.current.push(setTimeout(() => onSolved(), 1500));
    } else {
      sfx.pop();
      const lane = placed[i] as number;
      setLaneShake(lane);
      timers.current.push(setTimeout(() => setLaneShake(null), 500));
      onMistake(lang === "fa" ? { fa: "دوباره مقایسه کن!", en: "Compare again!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FDF6EC 0%,#F6E7D3 100%)">
      {/* title chip */}
      {allPlaced && !done && (
        <div
          className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
          style={{ left: 0, right: 0, top: "5%", margin: "0 auto", width: "fit-content", background: "#FFD154", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .35s ease both" }}
          role="status"
        >
          <span className="text-sm font-black text-[#3B2E5A]">{lang === "fa" ? "حالا بلندترین را لمس کن!" : "Now tap the longest one!"}</span>
        </div>
      )}

      {/* compare mat */}
      <div
        className="absolute rounded-[16px] border-[4px] border-[#3B2E5A]"
        style={{
          left: "4%",
          right: "4%",
          bottom: "4%",
          height: "38%",
          background: "#FFFDF7",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-evenly",
          padding: "2% 2%",
          filter: allPlaced && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
      >
        {[0, 1, 2].map((j) => (
          <div
            key={j}
            ref={(el) => {
              laneRefs.current[j] = el;
            }}
            className="relative"
            style={{ height: "26%", animation: laneShake === j ? "shake-hard .45s ease-in-out" : undefined }}
          >
            {/* lane baseline + ticks */}
            <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-0 block h-full w-full" aria-hidden>
              <line x1="6" y1="4" x2="394" y2="4" stroke="#C7C3D4" strokeWidth="2.4" strokeDasharray="8 8" vectorEffect="non-scaling-stroke" />
              <line x1="10" y1="0" x2="10" y2="30" stroke="#8B84A3" strokeWidth="3.4" vectorEffect="non-scaling-stroke" />
            </svg>
            {/* pencil placed in this lane */}
            {placed.includes(j) && (
              <div
                className="absolute cursor-pointer"
                style={{
                  left: "3%",
                  top: "6%",
                  width: `${PENCILS[placed.indexOf(j)].w}%`,
                  height: "88%",
                  animation: done && placed.indexOf(j) === 2 ? "wobble .5s ease-in-out 2" : undefined,
                  filter: done && placed.indexOf(j) === 2 ? "drop-shadow(0 0 10px #2FA898)" : undefined,
                }}
                onClick={() => tapPencil(placed.indexOf(j))}
                role="button"
                aria-label={`${lang === "fa" ? "مداد" : "pencil"} ${placed.indexOf(j) + 1}`}
              >
                <PencilSvg body={PENCILS[placed.indexOf(j)].body} edge={PENCILS[placed.indexOf(j)].edge} />
                {done && placed.indexOf(j) === 2 && (
                  <svg viewBox="0 0 60 60" className="absolute" style={{ right: "-8%", top: "-50%", width: "34%", animation: "star-pop .6s ease-out both" }} aria-hidden>
                    <path d="M30 6 L37 24 L56 24 L41 36 L47 54 L30 43 L13 54 L19 36 L4 24 L23 24 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
                  </svg>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* draggable pencils still on the loose */}
      {PENCILS.map((p, i) => {
        if (placed[i] !== null) return null;
        const d = drags[i];
        return (
          <div
            key={p.id}
            ref={(el) => {
              pencilRefs.current[i] = el;
            }}
            {...d.bind}
            role="button"
            aria-label={`${lang === "fa" ? "مداد" : "pencil"} ${i + 1}`}
            className="absolute cursor-grab"
            style={{
              left: p.home.left,
              top: p.home.top,
              width: `${p.w}%`,
              height: "7.5%",
              touchAction: "none",
              zIndex: 30,
              transform: `translate(${d.x}px, ${d.y}px)`,
              filter: hintPulse > 0 && !solved && !done && i === 2 ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            <PencilSvg body={p.body} edge={p.edge} />
          </div>
        );
      })}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "مداد سبز بلندترین بود!" : "The green one is longest!"}</span>
          </div>
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${24 + i * 22}%`, top: "26%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#1EC8CF", "#FF6B81"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
