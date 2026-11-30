"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 302 — The Astronaut Rescue. DOCX: فضانورد در فضا معلق مانده     */
/* است / کپسول اکسیژن را به لباس فضانورد وصل کن و طناب ایمنی را به سفینه */
/* متصل کن. (چندمرحله‌ای) Space scene: an astronaut drifts near the     */
/* bottom-left, a ship waits top-right with a rope hanging from its     */
/* ring, an O2 capsule floats mid-scene. STEP ORDER: 1) drag the        */
/* capsule onto the astronaut's backpack → bubbles + smile; 2) drag the */
/* rope's free end to the astronaut → tether pulls him back to the ship */
/* → win. Rope-first or astronaut taps = mistakes.                      */
/* Differs from L299 (ordered switches) and L287: ordered DRAG steps    */
/* with a reel-in rescue animation.                                     */
/* ------------------------------------------------------------------ */

export default function Level302({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [o2, setO2] = useState(false);
  const [tethered, setTethered] = useState(false);
  const [reeling, setReeling] = useState(false);
  const [done, setDone] = useState(false);
  const astroRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const ropeRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const snapToAstro = (d: DragState, setPos: (x: number, y: number) => void, elRef: React.RefObject<HTMLDivElement | null>) => {
    const a = astroRef.current;
    const el = elRef.current;
    if (a && el) {
      const ar = a.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      setPos(d.x + (ar.left + ar.width / 2 - (er.left + er.width / 2)), d.y + (ar.top + ar.height * 0.62 - (er.top + er.height / 2)));
    }
  };

  const capsule = useDragMove((d, { reset, setPos }) => {
    if (doneRef.current || o2) return;
    if (overElement(capRef, astroRef, 26)) {
      snapToAstro(d, setPos, capRef);
      setO2(true);
      sfx.chime();
      onProgress(0.45);
    } else {
      sfx.whoosh();
      reset();
    }
  });

  const rope = useDragMove((d, { reset, setPos }) => {
    if (doneRef.current || tethered) return;
    if (!o2) {
      sfx.fail();
      reset();
      onMistake({
        fa: "اول کپسول اکسیژن را به او برسان!",
        en: "Bring the oxygen capsule to him first!",
      });
      return;
    }
    if (overElement(ropeRef, astroRef, 26)) {
      snapToAstro(d, setPos, ropeRef);
      setTethered(true);
      sfx.click();
      onProgress(0.8);
      timers.current.push(setTimeout(() => {
        setReeling(true);
        sfx.whoosh();
      }, 500));
      timers.current.push(setTimeout(() => sfx.sparkle(), 2100));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2600));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 3200)
      );
    } else {
      sfx.whoosh();
      reset();
    }
  });

  const tapAstro = () => {
    if (tethered || solved || doneRef.current) return;
    sfx.fail();
    onMistake(
      o2
        ? { fa: "حالا طناب ایمنی را به او برسان.", en: "Now bring him the safety rope." }
        : { fa: "او سرگیجه گرفته؛ اول اکسیژن برسان.", en: "He feels dizzy; bring oxygen first." }
    );
  };

  const hlCapsule = hintPulse > 0 && !solved && !o2;
  const hlRope = hintPulse > 0 && o2 && !tethered;

  return (
    <Scene bg="linear-gradient(180deg,#2E2440 0%,#45315E 55%,#5E4370 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "10%" }, { l: "18%", t: "22%" }, { l: "30%", t: "8%" }, { l: "44%", t: "18%" },
        { l: "58%", t: "9%" }, { l: "70%", t: "20%" }, { l: "82%", t: "10%" }, { l: "92%", t: "26%" },
        { l: "10%", t: "38%" }, { l: "90%", t: "44%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* planet arc (bottom) */}
      <div className="pointer-events-none absolute" style={{ left: "-20%", bottom: "-34%", width: "70%", aspectRatio: "1 / 1", borderRadius: "50%", background: "radial-gradient(circle at 50% 30%, #7FCB8F 0%, #4E9E63 55%, #3E7E50 100%)", boxShadow: "inset 0 0 0 10px rgba(255,255,255,0.12)" }} aria-hidden />
      <div className="pointer-events-none absolute" style={{ right: "-16%", bottom: "-30%", width: "46%", aspectRatio: "1 / 1", borderRadius: "50%", background: "radial-gradient(circle at 45% 25%, #E8B0C8 0%, #C87E9E 60%, #A86480 100%)" }} aria-hidden />

      {/* spaceship top-right */}
      <div className="absolute" style={{ right: "5%", top: "9%", width: "30%" }} aria-hidden>
        <svg viewBox="0 0 180 120" className="block w-full">
          <path d="M20 78 Q90 34 160 78 L160 96 Q90 116 20 96 Z" fill="#E8EAF0" stroke="#9E9E9E" strokeWidth="5" />
          <ellipse cx="70" cy="62" rx="20" ry="12" fill="#B3E5FC" stroke="#78909C" strokeWidth="4" />
          <circle cx="130" cy="60" r="8" fill="#EF5350" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          {/* anchor ring */}
          <circle cx="92" cy="106" r="9" fill="none" stroke="#C9A227" strokeWidth="6" />
        </svg>
        {/* rope hanging from ring (free end draggable) */}
        {!tethered && (
          <div
            ref={ropeRef}
            {...rope.bind}
            className="absolute"
            style={{ left: "40%", top: "62%", width: "20%", transform: `translate(${rope.x}px, ${rope.y}px)`, cursor: rope.dragging ? "grabbing" : "grab", zIndex: 30 }}
          >
            <button aria-label={fa ? "طناب ایمنی" : "safety rope"} className="block w-full cursor-grab border-none bg-transparent p-0" style={{ filter: hlRope ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
              <svg viewBox="0 0 50 110">
                <path d="M25 4 C 40 30, 12 60, 25 92" fill="none" stroke="#E8DCCE" strokeWidth="7" strokeLinecap="round" strokeDasharray="10 6" />
                <circle cx="25" cy="98" r="8" fill="#C9A227" stroke="#8A6D1C" strokeWidth="3" />
              </svg>
            </button>
          </div>
        )}
        {/* tether line when attached */}
        {tethered && (
          <div className="pointer-events-none absolute" style={{ left: "30%", top: "62%", width: "60%", height: "80%" }} aria-hidden>
            <svg viewBox="0 0 120 120" preserveAspectRatio="none" className="block h-full w-full">
              <path d="M28 6 C 30 60, 60 80, 96 108" fill="none" stroke="#E8DCCE" strokeWidth="6" strokeDasharray="10 6" />
            </svg>
          </div>
        )}
      </div>

      {/* astronaut (bottom-left; reels toward ship on rescue) */}
      <div
        className="absolute"
        style={{
          left: reeling || done ? "66%" : "12%",
          top: reeling || done ? "30%" : "48%",
          width: "24%",
          transform: reeling ? "scale(0.82)" : undefined,
          transition: "left 2.4s ease-in-out, top 2.4s ease-in-out, transform 2.4s ease-in-out",
        }}
      >
        <button onClick={tapAstro} disabled={tethered || solved} aria-label={fa ? "فضانورد" : "astronaut"} className="relative block w-full cursor-pointer border-none bg-transparent p-0">
          <div style={{ animation: reeling || done ? undefined : "bob 2.2s ease-in-out infinite alternate" }}>
            <AstronautSvg happy={o2 || done} />
          </div>
          {/* O2 bubbles after capsule docked */}
          {o2 && !reeling && (
            <div className="pointer-events-none absolute" style={{ left: "18%", top: "-18%", width: "20%" }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <svg key={i} viewBox="0 0 14 14" className="absolute" style={{ left: `${i * 30}%`, top: `${i * -30}%`, width: "45%", animation: `float-up ${1.4 + i * 0.3}s ${i * 0.25}s ease-in-out infinite` }}>
                  <circle cx="7" cy="7" r="5" fill="#B3E5FC" stroke="#78909C" strokeWidth="2" />
                </svg>
              ))}
            </div>
          )}
        </button>
      </div>

      {/* astronaut drop target (scene level) */}
      <div ref={astroRef} className="pointer-events-none absolute" style={{ left: reeling || done ? "68%" : "14%", top: reeling || done ? "32%" : "50%", width: "20%", height: "26%" }} aria-hidden />

      {/* O2 capsule (draggable; stays docked on the backpack) */}
      <div
        ref={capRef}
        {...(o2 ? {} : capsule.bind)}
        className="absolute"
        style={{ left: "42%", top: "56%", width: "13%", transform: `translate(${capsule.x}px, ${capsule.y}px)`, cursor: o2 ? "default" : capsule.dragging ? "grabbing" : "grab", pointerEvents: o2 ? "none" : "auto", opacity: reeling || done ? 0 : 1, transition: "opacity .5s ease", zIndex: 30 }}
      >
        <button aria-label={fa ? "کپسول اکسیژن" : "oxygen capsule"} className="block w-full cursor-grab border-none bg-transparent p-0" style={{ filter: hlCapsule ? "drop-shadow(0 0 14px #FFD154)" : undefined }} tabIndex={o2 ? -1 : 0}>
          <div style={{ animation: o2 ? undefined : "bob 1.8s ease-in-out infinite alternate" }}>
            <svg viewBox="0 0 70 90">
              <rect x="14" y="8" width="42" height="70" rx="18" fill="#4DB6AC" stroke="#2E8B84" strokeWidth="5" />
              <rect x="22" y="2" width="26" height="12" rx="5" fill="#78909C" stroke="#546E7A" strokeWidth="3" />
              <text x="35" y="50" textAnchor="middle" fontSize="17" fontWeight="900" fill="#FFF" >O₂</text>
            </svg>
          </div>
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "فضانورد به سفینه برگشت!" : "The astronaut is back aboard!"
            : reeling
              ? fa ? "در حال بازگشت..." : "Reeling in..."
              : tethered
                ? fa ? "طناب وصل شد!" : "Rope attached!"
                : o2
                  ? fa ? "حالا طناب ایمنی را به او برسان." : "Now bring him the safety rope."
                  : fa ? "کپسول اکسیژن را به فضانورد بکش." : "Drag the oxygen capsule to the astronaut."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E8B84", color: "#fff", border: "3px solid #1E6B66", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "نجات موفق!" : "Rescue complete!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#4DB6AC", "#FFF59D", "#E8B0C8"][i]} stroke="#1E6B66" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function AstronautSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="block w-full">
      {/* tether rope to backpack when o2 not yet? no; body */}
      {/* backpack */}
      <rect x="18" y="34" width="26" height="44" rx="9" fill="#B0BEC5" stroke="#78909C" strokeWidth="4" />
      {/* body */}
      <rect x="38" y="40" width="46" height="62" rx="18" fill="#F5F5F5" stroke="#B0B0B0" strokeWidth="5" />
      <rect x="46" y="58" width="30" height="10" rx="5" fill="#EF5350" />
      {/* arms */}
      <rect x="24" y="52" width="14" height="40" rx="7" fill="#F5F5F5" stroke="#B0B0B0" strokeWidth="4" transform="rotate(14 31 72)" />
      <rect x="84" y="52" width="14" height="40" rx="7" fill="#F5F5F5" stroke="#B0B0B0" strokeWidth="4" transform="rotate(-14 91 72)" />
      {/* legs */}
      <rect x="44" y="100" width="15" height="34" rx="7" fill="#E8E8E8" stroke="#B0B0B0" strokeWidth="4" />
      <rect x="63" y="100" width="15" height="34" rx="7" fill="#E8E8E8" stroke="#B0B0B0" strokeWidth="4" />
      {/* helmet */}
      <circle cx="61" cy="30" r="24" fill="#E3F2FD" stroke="#B0B0B0" strokeWidth="5" />
      {/* face */}
      <circle cx="54" cy="28" r="3" fill="#37474F" />
      <circle cx="68" cy="28" r="3" fill="#37474F" />
      {happy ? (
        <path d="M54 38 q7 6 14 0" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M55 40 q6 -5 12 0" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
}
