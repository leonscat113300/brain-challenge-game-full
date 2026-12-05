"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, useDragMove, overElement, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 106 — The High Banana (Drag)                                  */
/* Grab the banana (the stem snaps on the first touch), drag it down   */
/* to the monkey's hands. If released elsewhere it falls to the floor  */
/* and stays draggable from there.                                     */
/* ------------------------------------------------------------------ */

function BananaSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      {/* banana body: tapered crescent with natural tips */}
      <path
        d="M26 20 Q16 52 38 76 Q64 98 102 74 Q90 72 72 74 Q46 74 34 50 Q29 32 26 20 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* soft highlight along the back */}
      <path d="M34 57 Q46 68 62 75 Q76 80 88 77" fill="none" stroke="#FFE38A" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
      {/* ripe speckles */}
      <circle cx="48" cy="72" r="1.7" fill="#E8B93E" />
      <circle cx="66" cy="80" r="1.7" fill="#E8B93E" />
      {/* stem tip + blossom tip */}
      <circle cx="26" cy="20" r="5" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="102" cy="74" r="4.5" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

function MonkeySvg({ happy, className = "" }: { happy: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 160 150" className={className} aria-hidden>
      {/* tail */}
      <path d="M28 118 Q6 112 10 92 Q12 82 22 84" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M28 118 Q6 112 10 92 Q12 82 22 84" fill="none" stroke="#A9714B" strokeWidth="4.5" strokeLinecap="round" />
      {/* legs */}
      <ellipse cx="52" cy="134" rx="18" ry="10" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="94" cy="136" rx="18" ry="10" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* body */}
      <ellipse cx="74" cy="106" rx="44" ry="36" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* belly */}
      <ellipse cx="74" cy="112" rx="26" ry="22" fill="#E8C9A0" />
      {/* resting arm */}
      <path d="M46 98 Q28 108 30 126" fill="none" stroke="#3B2E5A" strokeWidth="12" strokeLinecap="round" />
      <path d="M46 98 Q28 108 30 126" fill="none" stroke="#A9714B" strokeWidth="7" strokeLinecap="round" />
      {/* stretched arm reaching up toward the banana */}
      <path d="M96 96 Q128 74 138 44" fill="none" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" />
      <path d="M96 96 Q128 74 138 44" fill="none" stroke="#A9714B" strokeWidth="8" strokeLinecap="round" />
      <circle cx="139" cy="40" r="8" fill="#E8C9A0" stroke="#3B2E5A" strokeWidth="3" />
      {/* ears */}
      <circle cx="26" cy="44" r="14" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="26" cy="44" r="7" fill="#E8C9A0" />
      <circle cx="118" cy="44" r="14" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="118" cy="44" r="7" fill="#E8C9A0" />
      {/* head */}
      <circle cx="72" cy="52" r="34" fill="#A9714B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* face patch */}
      <path d="M46 50 Q46 26 72 26 Q98 26 98 50 Q98 72 72 72 Q46 72 46 50 Z" fill="#E8C9A0" />
      {/* face by mood */}
      {happy ? (
        <>
          <path d="M52 44 Q58 38 64 44" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M80 44 Q86 38 92 44" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M58 56 Q72 68 86 56" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* big hopeful eyes looking up */}
          <circle cx="58" cy="45" r="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
          <circle cx="86" cy="45" r="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
          <circle cx="58" cy="42" r="3.6" fill="#3B2E5A" />
          <circle cx="86" cy="42" r="3.6" fill="#3B2E5A" />
          <circle cx="59.4" cy="40.4" r="1.3" fill="#FAFAFA" />
          <circle cx="87.4" cy="40.4" r="1.3" fill="#FAFAFA" />
          <path d="M64 58 Q72 63 80 58" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {/* blush */}
      <circle cx="48" cy="56" r="4.5" fill="#FF9FB2" opacity="0.85" />
      <circle cx="96" cy="56" r="4.5" fill="#FF9FB2" opacity="0.85" />
      {/* sweat drops while waiting */}
      {!happy && (
        <g>
          <path d="M104 14 Q110 24 104 30 Q98 24 104 14 Z" fill="#7FC6DB" stroke="#3B2E5A" strokeWidth="2.2" />
          <path d="M118 26 Q123 34 118 39 Q113 34 118 26 Z" fill="#7FC6DB" stroke="#3B2E5A" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

export default function Level106({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [detached, setDetached] = useState(false);
  const [caught, setCaught] = useState(false);
  const [bites, setBites] = useState(0);
  const detachedRef = useRef(false);
  const solvedRef = useRef(false);
  const bananaBoxRef = useRef<HTMLDivElement>(null);
  const monkeyRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const bananaDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void; setPos: (x: number, y: number) => void }) => {
        if (solved || caught) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(bananaBoxRef, monkeyRef, 26)) {
          /* caught! peel and eat */
          if (solvedRef.current) return;
          solvedRef.current = true;
          setCaught(true);
          onProgress(1);
          sfx.pop();
          timers.current.push(
            setTimeout(() => {
              sfx.coin();
              setBites(1);
            }, 350)
          );
          timers.current.push(
            setTimeout(() => {
              sfx.pop();
              setBites(2);
            }, 700)
          );
          timers.current.push(
            setTimeout(() => {
              sfx.sparkle();
              setBites(3);
            }, 1050)
          );
          timers.current.push(setTimeout(() => sfx.cheer(), 1450));
          timers.current.push(setTimeout(onSolved, 1900));
          return;
        }
        /* missed: the banana falls to the floor (measured against the scene) */
        const b = bananaBoxRef.current?.getBoundingClientRect();
        const s = fieldRef.current?.getBoundingClientRect();
        if (b && s) {
          const dropY = d.y + (s.bottom - b.bottom - s.height * 0.05);
          api.setPos(d.x, Math.max(d.y, dropY));
        } else {
          api.reset();
        }
      },
      [solved, caught, onProgress, onSolved]
    )
  );

  /* stable ref to the drag bind's pointerdown (bind is recreated on every render) */
  const bindPdRef = useRef<(e: React.PointerEvent) => void>(() => {});
  useEffect(() => {
    bindPdRef.current = bananaDrag.bind.onPointerDown;
  });

  /* first touch snaps the stem off the branch */
  const onBananaPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (solved || caught) return;
      if (!detachedRef.current) {
        detachedRef.current = true;
        setDetached(true);
        sfx.pop();
        onProgress(0.35);
      }
      bindPdRef.current(e);
    },
    [solved, caught, onProgress]
  );

  const tapMonkey = useCallback(() => {
    if (solved || caught) return;
    sfx.click();
    onMistake({
      fa: "میمون به آن بالا نمی‌رسد! موز را برایش ببر.",
      en: "The monkey can't reach it! Bring the banana to it.",
    });
  }, [solved, caught, onMistake]);

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#BEE8B8 62%,#A9DDA2 62%,#9BD494 100%)">
      {/* measuring field for the banana fall */}
      <div ref={fieldRef} className="pointer-events-none absolute inset-0" aria-hidden />

      {/* big branch from the top-right with bark texture and leaves */}
      <div className="pointer-events-none absolute right-0 top-0 w-[44%]" aria-hidden>
        <svg viewBox="0 0 200 90" className="h-auto w-full">
          {/* main branch: tapered wooden limb */}
          <path d="M200 14 Q142 16 98 30 Q66 41 46 50 Q39 54 47 58 Q68 52 100 45 Q142 35 200 42 Z" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
          {/* bark texture lines + knot */}
          <path d="M160 21 Q158 26 162 30 M120 29 Q118 34 122 38 M76 39 Q74 43 78 47" stroke="#6E4429" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="150" cy="30" r="3.2" fill="#6E4429" />
          {/* twig hanging down */}
          <path d="M56 54 Q52 64 58 74" fill="none" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
          <path d="M56 54 Q52 64 58 74" fill="none" stroke="#8B5E3C" strokeWidth="3.6" strokeLinecap="round" />
          {/* leaves with veins */}
          <ellipse cx="120" cy="12" rx="30" ry="14" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="160" cy="20" rx="26" ry="12" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="84" cy="26" rx="24" ry="12" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.6" />
          <ellipse cx="140" cy="38" rx="22" ry="11" fill="#6BC36B" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="62" cy="80" rx="12" ry="7" fill="#57B257" stroke="#3B2E5A" strokeWidth="3" transform="rotate(18 62 80)" />
          <path d="M96 15 Q120 11 144 13 M138 22 Q160 18 182 21 M64 27 Q84 24 104 26 M122 39 Q140 36 158 38" stroke="#2E7D3E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* bush bottom-right */}
      <div className="pointer-events-none absolute bottom-[2%] right-[1%] w-[18%]" aria-hidden>
        <svg viewBox="0 0 120 60" className="h-auto w-full">
          <ellipse cx="40" cy="42" rx="30" ry="16" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.4" />
          <ellipse cx="82" cy="46" rx="26" ry="13" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" />
        </svg>
      </div>

      {/* the hanging banana (draggable) */}
      {!caught && (
        <div
          ref={bananaBoxRef}
          {...bananaDrag.bind}
          onPointerDown={onBananaPointerDown}
          role="button"
          aria-label={lang === "fa" ? "موز" : "banana"}
          className="absolute right-[24%] top-[16%] z-10 w-[16%] cursor-grab active:cursor-grabbing"
          style={{
            touchAction: "none",
            transform: `translate(${bananaDrag.x}px, ${bananaDrag.y}px)`,
            transition: bananaDrag.dragging ? "none" : "transform 0.55s cubic-bezier(0.3,1.35,0.6,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !solved && !caught}>
            {/* stem that snaps off on the first grab */}
            {!detached && (
              <div className="pointer-events-none absolute left-[8%] top-[-30%] h-[40%] w-[16%]" aria-hidden>
                <svg viewBox="0 0 20 44" className="h-full w-full">
                  <path d="M10 42 L10 4" fill="none" stroke="#3B2E5A" strokeWidth="8" strokeLinecap="round" />
                  <path d="M10 42 L10 4" fill="none" stroke="#8B5E3C" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </div>
            )}
            <div style={{ animation: detached ? undefined : "wobble 3s ease-in-out infinite" }}>
              <BananaSvg className="h-auto w-full" />
            </div>
            {/* pull-down arrow hint while still attached */}
            {!detached && (
              <div className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2" aria-hidden>
                <svg viewBox="0 0 30 40" className="w-6" style={{ animation: "drop-fall 1.1s ease-in infinite" }}>
                  <path d="M15 4 V28 M6 20 L15 32 L24 20" fill="none" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </Pulse>
        </div>
      )}

      {/* monkey waiting below (drop target) */}
      <div ref={monkeyRef} className="absolute bottom-[4%] left-[2%] z-10 w-[30%]">
        <button type="button" onClick={tapMonkey} aria-label={lang === "fa" ? "میمون" : "monkey"} className="block w-full cursor-pointer">
          <div style={{ animation: caught ? "breathe 0.8s ease-in-out infinite" : "breathe 2.6s ease-in-out infinite" }}>
            <MonkeySvg happy={caught} className="h-auto w-full" />
          </div>
        </button>
      </div>

      {/* banana in the monkey's hand, shrinking bite by bite */}
      {caught && bites < 3 && (
        <div
          className="pointer-events-none absolute bottom-[15%] left-[20%] z-20 w-[13%]"
          style={{ transform: `scale(${[1, 0.72, 0.45][bites]})`, transition: "transform 0.35s ease" }}
        >
          <div key={bites} style={{ animation: "wobble 0.4s ease-in-out" }}>
            <BananaSvg className="h-auto w-full" />
          </div>
        </div>
      )}

      {/* success hearts near the monkey */}
      {caught &&
        [
          { l: "30%", t: "34%" },
          { l: "16%", t: "26%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, animation: `float-up 1.5s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
      {caught &&
        [
          { l: "34%", t: "22%", d: 0 },
          { l: "12%", t: "40%", d: 0.25 },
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
