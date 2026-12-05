"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, useDragMove, overElement, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 105 — The Weak Bridge (Combine)                               */
/* Drag the two spare planks onto the two bridge gaps (either plank    */
/* fits either gap). When both gaps are filled the elephant walks      */
/* across, eats the apple and the level is solved.                     */
/* ------------------------------------------------------------------ */

function PlankSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 44" className={className} aria-hidden>
      <rect x="4" y="6" width="152" height="32" rx="10" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M20 16 Q60 12 96 16 M36 28 Q80 24 128 28" fill="none" stroke="#A96F35" strokeWidth="3" strokeLinecap="round" />
      <circle cx="12" cy="22" r="2.6" fill="#8B5E3C" />
      <circle cx="148" cy="22" r="2.6" fill="#8B5E3C" />
    </svg>
  );
}

function BridgeSvg({ filled }: { filled: [boolean, boolean] }) {
  const slots = [20, 80, 140, 200, 260, 320];
  return (
    <svg viewBox="0 0 400 72" className="h-full w-full" preserveAspectRatio="none" aria-hidden>
      {/* support posts standing in the river */}
      <rect x="10" y="20" width="12" height="46" rx="4" fill="#A96F35" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="188" y="20" width="12" height="46" rx="4" fill="#A96F35" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="378" y="20" width="12" height="46" rx="4" fill="#A96F35" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* top rail (the walking surface) */}
      <rect x="0" y="8" width="400" height="12" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* bottom rail */}
      <rect x="0" y="56" width="400" height="12" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* plank slots: index 1 and 4 are the missing gaps */}
      {slots.map((x, i) => {
        const gapIndex = i === 1 ? 0 : i === 4 ? 1 : -1;
        if (gapIndex >= 0 && !filled[gapIndex as 0 | 1]) {
          return (
            <g key={i}>
              <rect x={x} y="24" width="44" height="34" rx="6" fill="#8B5E3C" opacity="0.35" />
              <rect x={x} y="24" width="44" height="34" rx="6" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeDasharray="7 6" />
            </g>
          );
        }
        if (gapIndex >= 0 && filled[gapIndex as 0 | 1]) {
          return (
            <g key={i} style={{ animation: "pop-in 0.45s ease-out both", transformBox: "fill-box", transformOrigin: "center" }}>
              <rect x={x} y="24" width="44" height="34" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.4" />
              <path d={`M${x + 8} 34 Q${x + 22} 30 ${x + 36} 34 M${x + 10} 46 Q${x + 24} 42 ${x + 34} 46`} fill="none" stroke="#A96F35" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g key={i}>
            <rect x={x} y="24" width="44" height="34" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.4" />
            <path d={`M${x + 8} 34 Q${x + 22} 30 ${x + 36} 34`} fill="none" stroke="#A96F35" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}

function ElephantSvg({ happy, className = "" }: { happy: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 170 130" className={className} aria-hidden>
      {/* tail with tuft */}
      <path d="M30 66 Q10 70 12 90" fill="none" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M12 90 L5 98 M12 90 L11 100 M12 90 L18 98" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
      {/* far legs (shaded, mid-stride) */}
      <rect x="56" y="98" width="15" height="26" rx="7" fill="#A5B4C4" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="106" y="98" width="15" height="26" rx="7" fill="#A5B4C4" stroke="#3B2E5A" strokeWidth="3.6" />
      {/* body */}
      <ellipse cx="82" cy="72" rx="56" ry="42" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* subtle belly shading */}
      <ellipse cx="78" cy="86" rx="34" ry="17" fill="#CFDAE5" />
      {/* near legs with toenails */}
      <rect x="36" y="96" width="17" height="30" rx="8" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="3.8" />
      <rect x="94" y="96" width="17" height="30" rx="8" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="3.8" />
      <ellipse cx="41" cy="122.5" rx="3.8" ry="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      <ellipse cx="48" cy="122.5" rx="3.8" ry="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      <ellipse cx="99" cy="122.5" rx="3.8" ry="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      <ellipse cx="106" cy="122.5" rx="3.8" ry="3" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      {/* head (walking right) */}
      <circle cx="140" cy="56" r="30" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ear with inner shading */}
      <ellipse cx="118" cy="52" rx="17" ry="23" fill="#A5B4C4" stroke="#3B2E5A" strokeWidth="3.8" />
      <ellipse cx="120" cy="54" rx="10" ry="15" fill="#9FB2C4" opacity="0.85" />
      {/* trunk reaching toward the apple */}
      <path d="M150 62 Q162 66 161 82 Q160 95 152 100" fill="none" stroke="#3B2E5A" strokeWidth="12.5" strokeLinecap="round" />
      <path d="M150 62 Q162 66 161 82 Q160 95 152 100" fill="none" stroke="#B9C6D6" strokeWidth="7.4" strokeLinecap="round" />
      {/* trunk wrinkles */}
      <path d="M156 72 Q160 74 164 72 M156 86 Q160 88 164 86" fill="none" stroke="#93A7BB" strokeWidth="2.2" strokeLinecap="round" />
      {/* face */}
      {happy ? (
        <path d="M139 47 Q145 41 151 47" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="146" cy="46" r="5.5" fill="#3B2E5A" />
          <circle cx="148" cy="44" r="1.8" fill="#FAFAFA" />
          <path d="M136 33 Q145 29 154 33" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      <circle cx="133" cy="62" r="4.5" fill="#FF9FB2" opacity="0.8" />
    </svg>
  );
}

export default function Level105({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<[boolean, boolean]>([false, false]);
  const [placed, setPlaced] = useState<[boolean, boolean]>([false, false]);
  const [walking, setWalking] = useState(false);
  const [happy, setHappy] = useState(false);
  const [splash, setSplash] = useState(false);
  const [wobbleTick, setWobbleTick] = useState(0);
  const filledRef = useRef<[boolean, boolean]>([false, false]);
  const placedRef = useRef<[boolean, boolean]>([false, false]);
  const solvedRef = useRef(false);
  const plank1BoxRef = useRef<HTMLDivElement>(null);
  const plank2BoxRef = useRef<HTMLDivElement>(null);
  const gap1Ref = useRef<HTMLDivElement>(null);
  const gap2Ref = useRef<HTMLDivElement>(null);
  const riverRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const startWalk = useCallback(() => {
    if (solvedRef.current) return;
    solvedRef.current = true;
    setWalking(true);
    onProgress(0.9);
    timers.current.push(
      setTimeout(() => {
        setHappy(true);
        onProgress(1);
        sfx.pop();
      }, 2300)
    );
    timers.current.push(setTimeout(() => sfx.coin(), 2550));
    timers.current.push(setTimeout(() => sfx.sparkle(), 2900));
    timers.current.push(setTimeout(() => sfx.cheer(), 3300));
    timers.current.push(setTimeout(onSolved, 3900));
  }, [onProgress, onSolved]);

  const handlePlankEnd = useCallback(
    (d: DragState, api: { reset: () => void }, which: 0 | 1) => {
      if (solved || walking || happy || placed[which]) {
        api.reset();
        return;
      }
      if (!d.everMoved) {
        sfx.click();
        api.reset();
        return;
      }
      const ref = which === 0 ? plank1BoxRef : plank2BoxRef;
      const over1 = overElement(ref, gap1Ref, 16);
      const over2 = overElement(ref, gap2Ref, 16);
      let target = -1;
      if (over1 && !filledRef.current[0]) target = 0;
      else if (over2 && !filledRef.current[1]) target = 1;
      else if (over1 && over2) target = filledRef.current[0] ? 1 : 0;
      if (target >= 0) {
        const nextFilled = [...filledRef.current] as [boolean, boolean];
        nextFilled[target] = true;
        filledRef.current = nextFilled;
        setFilled(nextFilled);
        const nextPlaced = [...placedRef.current] as [boolean, boolean];
        nextPlaced[which] = true;
        placedRef.current = nextPlaced;
        setPlaced(nextPlaced);
        sfx.unlock();
        timers.current.push(setTimeout(() => sfx.coin(), 160));
        const count = (nextFilled[0] ? 1 : 0) + (nextFilled[1] ? 1 : 0);
        onProgress(count === 1 ? 0.35 : 0.7);
        if (count === 2) timers.current.push(setTimeout(() => startWalk(), 500));
        return;
      }
      if (overElement(ref, riverRef, 6)) {
        /* plank dropped into the river */
        sfx.fail();
        setSplash(true);
        timers.current.push(setTimeout(() => setSplash(false), 750));
        onMistake({
          fa: "چوب در آب افتاد! روی جای خالی پل بگذار.",
          en: "The plank fell in the water! Drop it on the bridge gap.",
        });
      }
      api.reset();
    },
    [solved, walking, happy, placed, startWalk, onProgress, onMistake]
  );

  const plankDrag1 = useDragMove(useCallback((d: DragState, api: { reset: () => void }) => handlePlankEnd(d, api, 0), [handlePlankEnd]));
  const plankDrag2 = useDragMove(useCallback((d: DragState, api: { reset: () => void }) => handlePlankEnd(d, api, 1), [handlePlankEnd]));

  const tapElephant = useCallback(() => {
    if (solved || walking || happy) return;
    sfx.boing();
    setWobbleTick((t) => t + 1);
    onMistake({
      fa: "پل هنوز محکم نیست؛ تخته‌ها را جا بزن!",
      en: "The bridge is still weak; fill the gaps first!",
    });
  }, [solved, walking, happy, onMistake]);

  /* alternating animation names restart the bridge wobble on every tap */
  const bridgeAnim = wobbleTick === 0 ? undefined : wobbleTick % 2 === 1 ? "wobble 0.6s ease-in-out" : "shake-hard 0.55s ease-in-out";

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF3E1 50%,#B8E2B0 50%,#A5D69C 100%)">
      {/* cloud */}
      <div className="pointer-events-none absolute left-[6%] top-[5%] w-[20%]" aria-hidden>
        <svg viewBox="0 0 90 40" className="h-auto w-full">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[26%] top-[10%] w-[14%]" aria-hidden>
        <svg viewBox="0 0 90 40" className="h-auto w-full">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* river */}
      <div ref={riverRef} className="absolute left-0 right-0 top-[58%] h-[20%]">
        <svg viewBox="0 0 400 40" className="h-full w-full" preserveAspectRatio="none" aria-hidden>
          <rect x="0" y="0" width="400" height="40" fill="#7FC6DB" />
          <path
            d="M0 14 Q25 8 50 14 T100 14 T150 14 T200 14 T250 14 T300 14 T350 14 T400 14"
            fill="none"
            stroke="#5FA8BE"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M0 30 Q25 24 50 30 T100 30 T150 30 T200 30 T250 30 T300 30 T350 30 T400 30"
            fill="none"
            stroke="#5FA8BE"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* bridge with two missing planks */}
      <div className="absolute left-0 right-0 top-[48%] h-[18%]" style={{ animation: bridgeAnim }} aria-hidden>
        <BridgeSvg filled={filled} />
      </div>
      {/* invisible gap drop targets (match plank slots 1 & 4) */}
      <div ref={gap1Ref} className="pointer-events-none absolute left-[20%] top-[53%] h-[10%] w-[11%]" aria-hidden />
      <div ref={gap2Ref} className="pointer-events-none absolute left-[65%] top-[53%] h-[10%] w-[11%]" aria-hidden />

      {/* apple tree on the right cliff */}
      <div className="pointer-events-none absolute bottom-[50%] right-[2%] w-[16%]" aria-hidden>
        <svg viewBox="0 0 120 130" className="h-auto w-full">
          <rect x="52" y="66" width="14" height="60" rx="6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="60" cy="40" rx="52" ry="34" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
          <ellipse cx="26" cy="52" rx="22" ry="14" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="94" cy="52" rx="22" ry="14" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="36" cy="44" r="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="80" cy="36" r="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" />
        </svg>
      </div>
      {/* the tempting apple the trunk will reach */}
      <div
        className="absolute bottom-[52%] right-[15%] w-[6%]"
        style={{ transform: happy ? "scale(0)" : "scale(1)", transition: "transform 0.6s ease-in" }}
        aria-hidden
      >
        <svg viewBox="0 0 40 44" className="h-auto w-full">
          <path d="M20 8 Q20 2 26 2" fill="none" stroke="#8B5E3C" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 6 Q30 0 34 6 Q28 8 22 6 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2" />
          <circle cx="20" cy="26" r="15" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="14" cy="20" rx="4" ry="6" fill="#FAFAFA" opacity="0.5" transform="rotate(-20 14 20)" />
        </svg>
      </div>

      {/* elephant on the left cliff (walks across when the bridge is fixed) */}
      <div
        className="absolute bottom-[50%] left-[1%] z-10 w-[28%]"
        style={{
          transform: walking ? "translateX(200%)" : "translateX(0%)",
          transition: "transform 2.2s ease-in-out",
        }}
      >
        <button type="button" onClick={tapElephant} aria-label={lang === "fa" ? "فیل" : "elephant"} className="block w-full cursor-pointer">
          <div style={{ animation: walking ? "bob 0.7s ease-in-out infinite" : "breathe 2.8s ease-in-out infinite" }}>
            <ElephantSvg happy={happy} className="h-auto w-full" />
          </div>
        </button>
      </div>

      {/* river splash */}
      {splash && (
        <div className="pointer-events-none absolute left-[44%] top-[57%] w-[12%]" aria-hidden>
          <svg viewBox="0 0 60 50" className="h-auto w-full">
            {[
              [10, 30],
              [30, 18],
              [50, 30],
              [20, 8],
              [40, 8],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="5" fill="#A8DFE8" stroke="#3B2E5A" strokeWidth="2" style={{ animation: `float-up 0.7s ${i * 0.08}s ease-out both` }} />
            ))}
          </svg>
        </div>
      )}

      {/* spare plank 1 (bottom-left, draggable) */}
      {!placed[0] && (
        <div
          ref={plank1BoxRef}
          {...plankDrag1.bind}
          role="button"
          aria-label={lang === "fa" ? "تخته چوبی" : "wooden plank"}
          className="absolute bottom-[4%] left-[3%] z-10 w-[24%] cursor-grab active:cursor-grabbing"
          style={{
            touchAction: "none",
            transform: `translate(${plankDrag1.x}px, ${plankDrag1.y}px)`,
            transition: plankDrag1.dragging ? "none" : "transform 0.5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved && !walking && !happy}>
            <PlankSvg className="h-auto w-full" />
          </Pulse>
        </div>
      )}

      {/* spare plank 2 (bottom-right, draggable) */}
      {!placed[1] && (
        <div
          ref={plank2BoxRef}
          {...plankDrag2.bind}
          role="button"
          aria-label={lang === "fa" ? "تخته چوبی" : "wooden plank"}
          className="absolute bottom-[4%] right-[3%] z-10 w-[24%] cursor-grab active:cursor-grabbing"
          style={{
            touchAction: "none",
            transform: `translate(${plankDrag2.x}px, ${plankDrag2.y}px)`,
            transition: plankDrag2.dragging ? "none" : "transform 0.5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved && !walking && !happy}>
            <PlankSvg className="h-auto w-full" />
          </Pulse>
        </div>
      )}

      {/* success hearts by the tree */}
      {happy &&
        [
          { l: "74%", t: "26%" },
          { l: "88%", t: "36%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, animation: `float-up 1.5s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
      {happy &&
        [
          { l: "80%", t: "16%", d: 0 },
          { l: "64%", t: "34%", d: 0.25 },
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
