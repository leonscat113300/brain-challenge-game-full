"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 306 — The Asteroid Belt. DOCX: سفینه نمی‌تواند از کمربند         */
/* سیارکی عبور کند / سنگ‌های کوچک را با کشیدن انگشت از مسیر سفینه        */
/* کنار بزن. (Drag) A ship waits on the left of a dotted lane; three    */
/* asteroids sit ON the lane. Drag each rock and drop it away from the  */
/* lane (center-outside check); dropping still on the lane bounces it   */
/* back. All three cleared → ship glides along the lane → win.          */
/* Differs from L251 (grid traffic slides) and L287 (door slides): free */
/* multi-drag clearing of a travel lane with auto-launch.               */
/* ------------------------------------------------------------------ */

const ROCKS = [
  { left: "38%", top: "42%", w: "10%" },
  { left: "55%", top: "45%", w: "8.5%" },
  { left: "71%", top: "41%", w: "9%" },
];

export default function Level306({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [cleared, setCleared] = useState<boolean[]>([false, false, false]);
  const [launching, setLaunching] = useState(false);
  const [done, setDone] = useState(false);
  const laneRef = useRef<HTMLDivElement>(null);
  const rockRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const clearedRef = useRef<boolean[]>([false, false, false]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const makeDrop = (i: number) => (d: DragState, { reset }: { reset: () => void }) => {
    if (doneRef.current || solved) return;
    if (cleared[i]) return;
    if (overElement(rockRefs[i], laneRef, 6)) {
      // still on the lane → bounce back
      sfx.whoosh();
      reset();
    } else {
      sfx.chime();
      const nc = [...clearedRef.current];
      nc[i] = true;
      clearedRef.current = nc;
      setCleared(nc);
      if (nc.every(Boolean) && !doneRef.current) {
        timers.current.push(setTimeout(() => {
          setLaunching(true);
          sfx.whoosh();
        }, 420));
        timers.current.push(setTimeout(() => {
          onProgress(1);
          setDone(true);
          sfx.sparkle();
        }, 2600));
        timers.current.push(setTimeout(() => sfx.fanfare(), 3000));
        timers.current.push(setTimeout(() => onSolved(), 3500));
      } else {
        onProgress(0.3 + nc.filter(Boolean).length * 0.18);
      }
    }
  };

  const rock0 = useDragMove(makeDrop(0));
  const rock1 = useDragMove(makeDrop(1));
  const rock2 = useDragMove(makeDrop(2));
  const movers = [rock0, rock1, rock2];

  const tapShip = () => {
    if (doneRef.current || solved || launching) return;
    sfx.fail();
    onMistake({
      fa: "مسیر هنوز بسته است؛ سنگ‌ها را کنار بزن!",
      en: "The lane is still blocked; clear the rocks away!",
    });
  };

  const hlRock = (i: number) => hintPulse > 0 && !solved && !cleared[i] && !done;

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 60%,#3A2B55 100%)">
      {/* stars */}
      {[
        { l: "10%", t: "10%" }, { l: "24%", t: "20%" }, { l: "44%", t: "12%" }, { l: "60%", t: "24%" },
        { l: "78%", t: "10%" }, { l: "90%", t: "30%" }, { l: "8%", t: "74%" }, { l: "40%", t: "78%" },
        { l: "70%", t: "76%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* target planet at the end of the lane */}
      <div className="pointer-events-none absolute" style={{ right: "2%", top: "28%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full" style={done ? { animation: "bob 1s ease-in-out infinite alternate" } : undefined}>
          <circle cx="50" cy="50" r="42" fill="#7FCB8F" />
          <circle cx="50" cy="50" r="42" fill="#4E9E63" opacity="0.85" />
          <ellipse cx="38" cy="36" rx="16" ry="11" fill="#A8DFB8" opacity="0.9" />
          <circle cx="64" cy="62" r="8" fill="#3E7E50" opacity="0.7" />
        </svg>
      </div>

      {/* dotted travel lane */}
      <div ref={laneRef} className="pointer-events-none absolute" style={{ left: "24%", right: "14%", top: "42%", height: "22%" }} aria-hidden>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block h-full w-full">
          <line x1="2" y1="20" x2="98" y2="20" stroke="#FFF3D6" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" opacity="0.75" />
        </svg>
      </div>

      {/* ship */}
      <div
        className="absolute"
        style={{ left: launching || done ? "64%" : "3%", top: "38%", width: "21%", transition: "left 2.2s ease-in-out", zIndex: 10 }}
      >
        <button
          onClick={tapShip}
          disabled={solved || launching || done}
          aria-label={fa ? "سفینه" : "ship"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
        >
          <svg viewBox="0 0 120 80" className="block w-full">
            <path d="M18 52 Q60 16 104 44 L104 58 Q60 76 18 62 Z" fill="#E8EAF0" stroke="#9E9E9E" strokeWidth="5" />
            <ellipse cx="58" cy="42" rx="16" ry="10" fill="#B3E5FC" stroke="#78909C" strokeWidth="4" />
            <circle cx="92" cy="46" r="6" fill="#EF5350" style={{ animation: "breathe 1s ease-in-out infinite" }} />
            {launching || done ? (
              <path d="M6 52 Q0 56 8 62 Q2 64 12 66" fill="none" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" style={{ animation: "breathe .5s ease-in-out infinite" }} />
            ) : null}
          </svg>
        </button>
      </div>

      {/* asteroids */}
      {ROCKS.map((r, i) => (
        <div
          key={i}
          ref={rockRefs[i]}
          {...(cleared[i] ? {} : movers[i].bind)}
          className="absolute"
          style={{
            left: r.left,
            top: r.top,
            width: r.w,
            transform: `translate(${movers[i].x}px, ${movers[i].y}px)`,
            cursor: cleared[i] ? "default" : movers[i].dragging ? "grabbing" : "grab",
            pointerEvents: cleared[i] ? "none" : "auto",
            zIndex: 30,
          }}
        >
          <button
            aria-label={fa ? "سنگ سیارکی" : "asteroid rock"}
            className="block w-full cursor-grab border-none bg-transparent p-0"
            style={{ filter: hlRock(i) ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
            tabIndex={cleared[i] ? -1 : 0}
          >
            <svg viewBox="0 0 60 50" className="block w-full" style={cleared[i] ? { opacity: 0.55 } : undefined}>
              <path d="M10 26 Q4 16 14 8 Q24 0 38 6 Q56 10 54 28 Q52 44 34 46 Q16 48 10 26 Z" fill="#9E9E9E" stroke="#6E6E6E" strokeWidth="4" />
              <circle cx="24" cy="20" r="6" fill="#7A7A7A" />
              <circle cx="38" cy="32" r="4.5" fill="#7A7A7A" />
              <circle cx="18" cy="34" r="3" fill="#B5B5B5" />
            </svg>
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سفینه گذشت!" : "The ship made it through!"
            : launching
              ? fa ? "سفینه در حال عبور..." : "The ship is passing..."
              : cleared.every(Boolean)
                ? ""
                : cleared.some(Boolean)
                  ? fa ? "سنگ باقی‌مانده را هم کنار بزن!" : "Clear the remaining rock too!"
                  : fa ? "سنگ‌ها را از مسیر سفینه بیرون بکش." : "Drag the rocks away from the ship's lane."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7E57C2", color: "#fff", border: "3px solid #5B3A96", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "عبور موفق!" : "Belt crossed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#7FCB8F", "#FFE28A", "#F7B2CC"][i]} stroke="#5B3A96" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
