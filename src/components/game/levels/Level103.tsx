"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, useDragMove, overElement, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 103 — Fish Out of Water (Multi-step)                          */
/* Drag the fish into the aquarium, then drag the pitcher over the     */
/* tank to pour water. BOTH orders are accepted: the level is solved   */
/* only when the fish is inside AND the water has been poured.         */
/* ------------------------------------------------------------------ */

function FishSvg({ mood, className = "" }: { mood: "sad" | "hopeful" | "happy"; className?: string }) {
  return (
    <svg viewBox="0 0 150 96" className={className} aria-hidden>
      {/* tail */}
      <path
        d="M104 48 Q128 30 140 14 Q132 34 128 48 Q132 62 140 82 Q128 66 104 48 Z"
        fill="#FF8C42"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* top fin */}
      <path d="M50 27 Q58 7 78 15 Q68 22 61 31 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="62" cy="50" rx="44" ry="26" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* belly highlight */}
      <path d="M28 60 Q52 74 84 64" fill="none" stroke="#FFB26B" strokeWidth="6" strokeLinecap="round" />
      {/* side fin */}
      <ellipse cx="66" cy="58" rx="11" ry="7" fill="#FFB26B" stroke="#3B2E5A" strokeWidth="3.2" transform="rotate(18 66 58)" />
      {/* scales */}
      <path d="M84 40 Q92 46 84 52 M96 44 Q104 50 96 56" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" opacity="0.5" />
      {/* blush */}
      <circle cx="46" cy="58" r="5" fill="#FF9FB2" opacity="0.85" />
      {/* face by mood */}
      {mood === "happy" ? (
        <>
          <path d="M30 40 Q36 34 42 40" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M26 54 Q34 62 44 54" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="36" cy="40" r="7" fill="#3B2E5A" />
          <circle cx="38.5" cy="37.5" r="2.2" fill="#FAFAFA" />
          {mood === "sad" ? (
            <path d="M28 58 Q34 53 40 58" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
          ) : (
            <ellipse cx="34" cy="57" rx="4" ry="4.6" fill="#3B2E5A" opacity="0.85" />
          )}
        </>
      )}
    </svg>
  );
}

function PitcherSvg({ empty, className = "" }: { empty: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 130 150" className={className} aria-hidden>
      {/* handle */}
      <path d="M92 58 Q118 66 110 94 Q104 114 88 108" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M92 58 Q118 66 110 94 Q104 114 88 108" fill="none" stroke="#FAF3E0" strokeWidth="4" strokeLinecap="round" />
      {/* spout */}
      <path d="M40 46 Q20 40 12 24 Q24 20 34 26 Q40 34 46 40 Z" fill="#FAF3E0" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* body */}
      <path d="M40 40 Q34 112 46 128 Q62 140 82 132 Q98 124 94 40 Q66 30 40 40 Z" fill="#FAF3E0" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      {/* water inside */}
      {!empty && (
        <>
          <path d="M44 84 Q42 116 52 126 Q64 134 78 126 Q90 116 88 84 Q66 92 44 84 Z" fill="#A8DFE8" />
          <ellipse cx="66" cy="85" rx="21" ry="5.5" fill="#7FC6DB" />
        </>
      )}
      {/* shine */}
      <path d="M50 52 Q48 76 52 96" fill="none" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function AquariumSvg({ level }: { level: number }) {
  const scale = level / 100;
  return (
    <svg viewBox="0 0 260 250" className="h-auto w-full" aria-hidden>
      {/* little table */}
      <rect x="46" y="212" width="16" height="34" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="198" y="212" width="16" height="34" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="22" y="198" width="216" height="16" rx="8" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4" />
      {/* glass tank */}
      <rect x="30" y="34" width="200" height="164" rx="12" fill="#DFF3F8" fillOpacity="0.8" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* water fill that rises from the bottom (78% when poured) */}
      <clipPath id="aq103tank">
        <rect x="36" y="40" width="188" height="152" rx="8" />
      </clipPath>
      <g clipPath="url(#aq103tank)">
        <rect
          x="36"
          y="40"
          width="188"
          height="152"
          fill="#A8DFE8"
          style={{
            transform: `scaleY(${scale})`,
            transformBox: "fill-box",
            transformOrigin: "bottom",
            transition: "transform 1s ease-in-out",
          }}
        />
      </g>
      {/* glass shine */}
      <path d="M48 52 L48 150 M60 46 L60 96" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export default function Level103({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [fishInTank, setFishInTank] = useState(false);
  const [waterPoured, setWaterPoured] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [happy, setHappy] = useState(false);
  const fishInTankRef = useRef(false);
  const waterPouredRef = useRef(false);
  const solvedRef = useRef(false);
  const fishBoxRef = useRef<HTMLDivElement>(null);
  const pitcherBoxRef = useRef<HTMLDivElement>(null);
  const tankRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const startWin = useCallback(() => {
    if (solvedRef.current) return;
    solvedRef.current = true;
    setHappy(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(setTimeout(() => sfx.cheer(), 250));
    timers.current.push(setTimeout(onSolved, 2000));
  }, [onProgress, onSolved]);

  const startPour = useCallback(() => {
    setPouring(true);
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.tick(), 250));
    timers.current.push(
      setTimeout(() => {
        setPouring(false);
        waterPouredRef.current = true;
        setWaterPoured(true);
        onProgress(0.9);
        if (fishInTankRef.current) startWin();
      }, 1250)
    );
  }, [onProgress, startWin]);

  const fishDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || happy || fishInTank) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(fishBoxRef, tankRef, 12)) {
          fishInTankRef.current = true;
          setFishInTank(true);
          sfx.pop();
          if (waterPouredRef.current) startWin();
          else onProgress(0.5);
        } else {
          /* gentle: no mistake, just spring back */
          api.reset();
        }
      },
      [solved, happy, fishInTank, startWin, onProgress]
    )
  );

  const pitcherDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || happy || pouring || waterPoured) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(pitcherBoxRef, tankRef, 12)) {
          api.reset();
          startPour();
        } else {
          api.reset();
        }
      },
      [solved, happy, pouring, waterPoured, startPour]
    )
  );

  const tapTank = useCallback(() => {
    if (solved || happy || pouring || fishInTank || waterPoured) return;
    sfx.click();
    onMistake({
      fa: "ماهی باید داخل آکواریوم برود!",
      en: "The fish must go into the aquarium!",
    });
  }, [solved, happy, pouring, fishInTank, waterPoured, onMistake]);

  const waterLevel = pouring || waterPoured ? 78 : 0;

  return (
    <Scene bg="linear-gradient(180deg,#E8F6FA 0%,#FAF3E0 55%,#F0E2C4 100%)">
      {/* window */}
      <div className="pointer-events-none absolute left-[6%] top-[7%] w-[20%]" aria-hidden>
        <svg viewBox="0 0 120 100" className="h-auto w-full">
          <rect x="6" y="6" width="108" height="88" rx="10" fill="#A8DFE8" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M60 6 V94 M6 50 H114" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="88" cy="30" r="10" fill="#FFD154" />
          <path d="M20 78 Q34 66 46 74 Q58 64 72 72 Q84 66 96 72" fill="none" stroke="#7FC6DB" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      {/* framed picture */}
      <div className="pointer-events-none absolute left-[31%] top-[9%] w-[12%]" aria-hidden>
        <svg viewBox="0 0 80 64" className="h-auto w-full">
          <rect x="4" y="4" width="72" height="56" rx="8" fill="#FAF3E0" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M14 46 L30 28 L42 40 L54 24 L66 46 Z" fill="#4CAF50" opacity="0.8" />
          <circle cx="56" cy="18" r="6" fill="#FFD154" />
        </svg>
      </div>
      {/* rug on the floor */}
      <div className="pointer-events-none absolute bottom-[1%] left-[14%] w-[42%]" aria-hidden>
        <svg viewBox="0 0 160 40" className="h-auto w-full">
          <ellipse cx="80" cy="20" rx="76" ry="15" fill="#FF9FB2" opacity="0.45" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="80" cy="20" rx="50" ry="9" fill="none" stroke="#FAF3E0" strokeWidth="3" />
        </svg>
      </div>

      {/* aquarium — drop target for fish AND pitcher */}
      <div
        ref={tankRef}
        role="button"
        aria-label={lang === "fa" ? "آکواریوم" : "aquarium"}
        onClick={tapTank}
        className="absolute right-[4%] top-[24%] w-[38%] cursor-pointer"
      >
        <AquariumSvg level={waterLevel} />
        {/* fish appears inside the tank */}
        {fishInTank && (
          <div className="pointer-events-none absolute left-[20%] top-[34%] w-[42%]" style={{ animation: "pop-in 0.5s ease-out both" }}>
            <div style={{ animation: happy ? "wobble 1.6s ease-in-out infinite" : "wobble 0.9s ease-in-out infinite" }}>
              <FishSvg mood={happy ? "happy" : "hopeful"} className="h-auto w-full" />
            </div>
          </div>
        )}
        {/* bubbles during the happy swim */}
        {happy &&
          [
            { l: "24%", t: "58%", d: 0 },
            { l: "46%", t: "66%", d: 0.4 },
            { l: "62%", t: "56%", d: 0.8 },
          ].map((b, i) => (
            <div key={i} className="pointer-events-none absolute" style={{ left: b.l, top: b.t, width: "9%", animation: `float-up 1.6s ${b.d}s ease-out infinite` }} aria-hidden>
              <svg viewBox="0 0 20 20" className="h-auto w-full">
                <circle cx="10" cy="10" r="7" fill="#C6ECF2" stroke="#7FC6DB" strokeWidth="2" />
              </svg>
            </div>
          ))}
      </div>

      {/* pouring pitcher + water stream */}
      {pouring && (
        <>
          <div className="pointer-events-none absolute right-[30%] top-[13%] w-[17%]" style={{ transform: "rotate(-25deg)" }} aria-hidden>
            <PitcherSvg empty={false} className="h-auto w-full" />
          </div>
          <div className="pointer-events-none absolute right-[31%] top-[21%] h-[22%] w-[7%]" aria-hidden>
            <svg viewBox="0 0 40 120" className="h-full w-full">
              <path d="M24 2 Q18 34 22 62 Q26 92 20 116" fill="none" stroke="#A8DFE8" strokeWidth="9" strokeLinecap="round" />
              <circle cx="13" cy="60" r="4" fill="#A8DFE8" />
              <circle cx="30" cy="92" r="3.4" fill="#A8DFE8" />
            </svg>
          </div>
        </>
      )}

      {/* puddle under the stranded fish */}
      {!fishInTank && (
        <div className="pointer-events-none absolute bottom-[3.5%] left-[5%] w-[24%]" aria-hidden>
          <svg viewBox="0 0 150 26" className="h-auto w-full">
            <ellipse cx="75" cy="13" rx="66" ry="10" fill="#A8DFE8" opacity="0.75" />
          </svg>
        </div>
      )}

      {/* sad fish on the floor (draggable) */}
      {!fishInTank && (
        <div
          ref={fishBoxRef}
          {...fishDrag.bind}
          role="button"
          aria-label={lang === "fa" ? "ماهی" : "fish"}
          className="absolute bottom-[7%] left-[4%] z-10 w-[26%] cursor-grab active:cursor-grabbing"
          style={{
            touchAction: "none",
            transform: `translate(${fishDrag.x}px, ${fishDrag.y}px)`,
            transition: fishDrag.dragging ? "none" : "transform 0.5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved && !happy}>
            <div style={{ animation: "breathe 2.2s ease-in-out infinite" }}>
              <FishSvg mood="sad" className="h-auto w-full" />
            </div>
            {/* sweat drops */}
            <div className="pointer-events-none absolute right-[0%] top-[0%] w-[17%]" aria-hidden>
              <svg viewBox="0 0 34 52" className="h-auto w-full">
                <path d="M14 4 Q21 16 14 24 Q7 16 14 4 Z" fill="#7FC6DB" stroke="#3B2E5A" strokeWidth="2.4" />
                <path d="M27 22 Q32 30 27 36 Q22 30 27 22 Z" fill="#7FC6DB" stroke="#3B2E5A" strokeWidth="2.2" />
              </svg>
            </div>
          </Pulse>
        </div>
      )}

      {/* water pitcher (draggable) */}
      {!pouring && (
        <div
          ref={pitcherBoxRef}
          {...pitcherDrag.bind}
          role="button"
          aria-label={lang === "fa" ? "پارچ آب" : "water pitcher"}
          className="absolute bottom-[5%] left-[36%] z-10 w-[18%] cursor-grab active:cursor-grabbing"
          style={{
            touchAction: "none",
            transform: `translate(${pitcherDrag.x}px, ${pitcherDrag.y}px)`,
            transition: pitcherDrag.dragging ? "none" : "transform 0.5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved && !happy && !waterPoured}>
            <PitcherSvg empty={waterPoured} className="h-auto w-full" />
          </Pulse>
        </div>
      )}

      {/* success: hearts + sparkles near the tank */}
      {happy &&
        [
          { l: "56%", t: "28%" },
          { l: "86%", t: "20%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, animation: `float-up 1.5s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
      {happy &&
        [
          { l: "62%", t: "12%", d: 0 },
          { l: "88%", t: "42%", d: 0.25 },
        ].map((s, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "7%", animation: `star-pop 0.9s ${s.d}s ease-out both` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="h-auto w-full">
              <path d="M12 2 L14.5 9 L22 9.5 L16 14 L18 21.5 L12 17 L6 21.5 L8 14 L2 9.5 L9.5 9 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          </div>
        ))}
    </Scene>
  );
}
