"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, DragState, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 313 — The Gravity Boots. DOCX: فضانورد نمی‌تواند روی ماه راه    */
/* برود / کفش‌های مخصوص جاذبه پایین را به لباس فضانورد وصل کن.          */
/* (Attach Drag) An astronaut floats above the moon surface, feet       */
/* dangling. Two glowing gravity boots rest in a tool pouch. Drag each  */
/* boot onto the astronaut's feet zone (both boots, any order); each    */
/* clamp snaps with a magnetic clack. Both attached → the astronaut     */
/* settles onto the surface and walks happily → win.                    */
/* Differs from L306 (multi-rock lane clearing) and L321 (rescue line): */
/* a two-piece dress-up attach with a standing/walk outcome.            */
/* ------------------------------------------------------------------ */

const BOOTS = [
  { left: "72%", top: "58%", flip: false },
  { left: "82%", top: "70%", flip: true },
];

export default function Level313({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [attached, setAttached] = useState<boolean[]>([false, false]);
  const [floating, setFloating] = useState(true);
  const [walking, setWalking] = useState(false);
  const [done, setDone] = useState(false);
  const feetRef = useRef<HTMLDivElement>(null);
  const bootRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const attachedRef = useRef<boolean[]>([false, false]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const makeDrop = (i: number) => (d: DragState, { reset }: { reset: () => void }) => {
    if (doneRef.current || solved) return;
    if (attached[i]) return;
    if (overElement(bootRefs[i], feetRef, 8)) {
      sfx.unlock();
      const na = [...attachedRef.current];
      na[i] = true;
      attachedRef.current = na;
      setAttached(na);
      onProgress(0.35 + na.filter(Boolean).length * 0.25);
      if (na.every(Boolean) && !doneRef.current) {
        timers.current.push(setTimeout(() => {
          setFloating(false);
          sfx.whoosh();
        }, 400));
        timers.current.push(setTimeout(() => {
          setWalking(true);
          sfx.tick();
        }, 1400));
        timers.current.push(setTimeout(() => {
          onProgress(1);
          setDone(true);
          sfx.sparkle();
        }, 2400));
        timers.current.push(setTimeout(() => sfx.fanfare(), 2800));
        timers.current.push(setTimeout(() => onSolved(), 3400));
      }
    } else {
      sfx.whoosh();
      reset();
      onMistake({
        fa: "کفش را روی پای فضانورد بگذار!",
        en: "Drop the boot on the astronaut's feet!",
      });
    }
  };

  const boot0 = useDragMove(makeDrop(0));
  const boot1 = useDragMove(makeDrop(1));
  const movers = [boot0, boot1];

  const tapAstro = () => {
    if (doneRef.current || solved || walking) return;
    sfx.fail();
    onMistake({
      fa: "کفش‌های جاذبه را وصل کن تا راه برود!",
      en: "Attach the gravity boots so they can walk!",
    });
  };

  const hlBoot = (i: number) => hintPulse > 0 && !solved && !attached[i] && !done;

  return (
    <Scene bg="linear-gradient(180deg,#1B2432 0%,#2C3A4E 55%,#5A5148 92%,#8C7B6B 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "8%" }, { l: "22%", t: "16%" }, { l: "40%", t: "7%" }, { l: "58%", t: "13%" },
        { l: "76%", t: "8%" }, { l: "91%", t: "17%" }, { l: "12%", t: "40%" }, { l: "90%", t: "44%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}
      {/* earth far away */}
      <div className="pointer-events-none absolute" style={{ left: "4%", top: "20%", width: "10%" }} aria-hidden>
        <svg viewBox="0 0 60 60" className="block w-full">
          <circle cx="30" cy="30" r="24" fill="#4FC3F7" />
          <path d="M14 24 Q22 16 32 22 Q26 30 14 24" fill="#81C784" />
          <path d="M36 38 Q46 34 50 40 Q42 46 36 38" fill="#81C784" />
          <ellipse cx="24" cy="44" rx="10" ry="5" fill="#B3E5FC" opacity="0.5" />
        </svg>
      </div>

      {/* astronaut (floats, then stands, then walks) */}
      <div
        className="absolute"
        style={{
          left: "22%",
          top: floating ? "18%" : walking ? "34%" : "34%",
          width: "26%",
          transition: "top 1s ease, left 2.2s ease",
          left: walking ? "34%" : "22%",
          zIndex: 20,
        }}
      >
        <button
          onClick={tapAstro}
          disabled={solved || walking || done}
          aria-label={fa ? "فضانورد" : "astronaut"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ animation: floating ? "bob 1.6s ease-in-out infinite alternate" : undefined }}
        >
          <svg viewBox="0 0 100 150" className="block w-full">
            {/* helmet */}
            <circle cx="50" cy="26" r="20" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
            <circle cx="50" cy="26" r="14" fill="#4A3660" />
            <circle cx="46" cy="24" r="4" fill="#FFF" opacity="0.85" />
            {/* torso */}
            <rect x="32" y="44" width="36" height="44" rx="14" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
            <rect x="40" y="52" width="20" height="12" rx="4" fill="#EF5350" />
            <rect x="40" y="68" width="20" height="6" rx="3" fill="#78909C" />
            {/* arms */}
            <rect x="18" y="48" width="14" height="34" rx="7" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" transform="rotate(14 25 48)" />
            <rect x="68" y="48" width="14" height="34" rx="7" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" transform="rotate(-14 75 48)" />
            {/* legs — dangling while floating */}
            <g style={floating ? { animation: "bob 1.1s ease-in-out infinite alternate" } : undefined}>
              <rect x="34" y="86" width="12" height="34" rx="6" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
              <rect x="54" y="86" width="12" height="34" rx="6" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
              {/* boots appear once attached */}
              {[0, 1].map((i) => (
                <g key={i} style={{ opacity: attached[i] ? 1 : 0, transition: "opacity .3s ease" }}>
                  <rect x={i === 0 ? 32 : 52} y="116" width="16" height="12" rx="5" fill="#FFB84D" stroke="#C9880E" strokeWidth="3" />
                </g>
              ))}
            </g>
            {walking && (
              <path d="M44 12 Q50 4 58 10" fill="none" stroke="#B0BEC5" strokeWidth="3" strokeLinecap="round" />
            )}
          </svg>
          {/* floating sparks while unbooted */}
          {floating && !done && (
            <>
              <svg viewBox="0 0 10 10" className="pointer-events-none absolute" style={{ left: "88%", top: "30%", width: "7%", animation: "breathe 1s ease-in-out infinite" }} aria-hidden>
                <circle cx="5" cy="5" r="2" fill="#FFF3D6" />
              </svg>
              <svg viewBox="0 0 10 10" className="pointer-events-none absolute" style={{ left: "-8%", top: "60%", width: "6%", animation: "breathe 1.3s .3s ease-in-out infinite" }} aria-hidden>
                <circle cx="5" cy="5" r="2" fill="#FFF3D6" />
              </svg>
            </>
          )}
        </button>
      </div>

      {/* drop zone at feet */}
      <div ref={feetRef} className="absolute" style={{ left: "23%", top: "44%", width: "24%", height: "30%" }} aria-hidden />

      {/* tool pouch */}
      <div className="absolute" style={{ left: "66%", top: "52%", width: "30%", height: "36%" }} aria-hidden>
        <svg viewBox="0 0 120 90" className="block h-full w-full">
          <path d="M10 30 Q8 12 30 10 L90 10 Q112 12 110 30 L106 78 Q104 86 94 86 L26 86 Q16 86 14 78 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          <path d="M40 10 Q60 -4 80 10" fill="none" stroke="#5D4037" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>

      {/* gravity boots (draggable) */}
      {BOOTS.map((b, i) => (
        <div
          key={i}
          ref={bootRefs[i]}
          {...(attached[i] ? {} : movers[i].bind)}
          className="absolute"
          style={{
            left: attached[i] ? "30%" : b.left,
            top: attached[i] ? "52%" : b.top,
            width: "12%",
            transform: attached[i] ? "scale(0.001)" : `translate(${movers[i].x}px, ${movers[i].y}px) scaleX(${b.flip ? -1 : 1})`,
            opacity: attached[i] ? 0 : 1,
            transition: attached[i] ? "opacity .3s ease" : undefined,
            cursor: attached[i] ? "default" : movers[i].dragging ? "grabbing" : "grab",
            pointerEvents: attached[i] ? "none" : "auto",
            zIndex: 30,
          }}
        >
          <button
            aria-label={fa ? "کفش جاذبه" : "gravity boot"}
            className="block w-full cursor-grab border-none bg-transparent p-0"
            style={{ filter: hlBoot(i) ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 6px rgba(255,184,77,.55))" }}
            tabIndex={attached[i] ? -1 : 0}
          >
            <svg viewBox="0 0 60 70" className="block w-full">
              <path d="M18 8 Q18 2 26 2 L40 2 Q46 2 46 10 L46 34 L52 52 Q54 62 44 64 L18 64 Q10 62 12 52 L18 36 Z" fill="#FFB84D" stroke="#C9880E" strokeWidth="4" />
              <rect x="14" y="56" width="36" height="10" rx="5" fill="#4A3660" />
              <circle cx="32" cy="42" r="6" fill="#FFF3D6" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
              <rect x="22" y="16" width="18" height="5" rx="2.5" fill="#C9880E" />
            </svg>
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF3D6]">
          {done
            ? fa ? "حالا فضانورد می‌تواند راه برود!" : "Now the astronaut can walk!"
            : walking
              ? fa ? "در حال راه رفتن..." : "Walking..."
              : attached.every(Boolean)
                ? ""
                : attached.some(Boolean)
                  ? fa ? "کفش دوم را هم وصل کن!" : "Attach the second boot too!"
                  : fa ? "کفش‌های جاذبه را به پای فضانورد برسان." : "Bring the gravity boots to the astronaut's feet."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFB84D", color: "#4A3660", border: "3px solid #C9880E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "قدم‌زدن روی ماه!" : "Moon walking!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFB84D", "#B3E5FC", "#FFF59D", "#F7B2CC"][i]} stroke="#C9880E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
