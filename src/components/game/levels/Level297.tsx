"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 297 — The Rescue Lane. DOCX: ماشین آتش‌نشانی به ساختمان نمی‌رسد  */
/* / خودروهای پارک‌شده را جابه‌جا کن تا مسیر مستقیم باز شود.              */
/* (جابه‌جایی) A fire truck waits at the left; two parked cars block the */
/* lane; a building burns at the right. Drag each car to an empty bay   */
/* (above / below the street) → lane clears → truck drives in, ladder   */
/* rises, water sprays, flames shrink → win. Tapping the truck while    */
/* blocked = mistake.                                                   */
/* Differs from L275 (single-car bus-stop) and L283 (sensor cover):     */
/* two sequential drags into dedicated bays + an extinguish finale.     */
/* ------------------------------------------------------------------ */

export default function Level297({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [parked, setParked] = useState([false, false]); // blue, purple
  const [rolling, setRolling] = useState(false);
  const [spraying, setSpraying] = useState(false);
  const [done, setDone] = useState(false);
  const bay1Ref = useRef<HTMLDivElement>(null);
  const bay2Ref = useRef<HTMLDivElement>(null);
  const car1Ref = useRef<HTMLDivElement>(null);
  const car2Ref = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const moveCar = (idx: 0 | 1, d: DragState, api: { reset: () => void; setPos: (x: number, y: number) => void }, carRef: React.RefObject<HTMLDivElement | null>) => {
    if (doneRef.current || parked[idx]) return;
    const hit = overElement(carRef, bay1Ref, 18) ? 0 : overElement(carRef, bay2Ref, 18) ? 1 : -1;
    if (hit >= 0) {
      const bay = hit === 0 ? bay1Ref.current : bay2Ref.current;
      const car = carRef.current;
      if (bay && car) {
        const br = bay.getBoundingClientRect();
        const cr = car.getBoundingClientRect();
        // car rect already includes the current drag translate; add the gap
        const dx = d.x + (br.left + br.width / 2 - (cr.left + cr.width / 2));
        const dy = d.y + (br.top + br.height / 2 - (cr.top + cr.height / 2));
        api.setPos(dx, dy);
      }
      sfx.click();
      const next = [...parked];
      next[idx] = true;
      setParked(next);
      const placedCount = next.filter(Boolean).length;
      onProgress(placedCount === 1 ? 0.3 : 0.55);
      if (placedCount === 2) {
        timers.current.push(setTimeout(() => {
          setRolling(true);
          sfx.whoosh();
          onProgress(0.75);
        }, 450));
        timers.current.push(setTimeout(() => {
          setSpraying(true);
          sfx.sparkle();
        }, 2200));
        timers.current.push(setTimeout(() => sfx.fanfare(), 3400));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 4000)
        );
      }
    } else {
      sfx.whoosh();
      api.reset();
    }
  };

  const car1 = useDragMove((d, api) => moveCar(0, d, api, car1Ref));
  const car2 = useDragMove((d, api) => moveCar(1, d, api, car2Ref));

  const tapTruck = () => {
    if (rolling || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "راه هنوز بسته است؛ خودروهای پارک‌شده را جابه‌جا کن.",
      en: "The lane is still blocked; move the parked cars.",
    });
  };

  const hlCars = hintPulse > 0 && !solved && !rolling;
  const allParked = parked[0] && parked[1];

  return (
    <Scene bg="linear-gradient(180deg,#F5E6D3 0%,#F0D9BC 46%,#8D8478 46%,#7A7266 100%)">
      {/* burning building (right) */}
      <div className="absolute" style={{ right: "1%", top: "5%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 110 150" className="block w-full">
          <rect x="6" y="12" width="96" height="130" rx="6" fill="#C9A27B" stroke="#8A6B4B" strokeWidth="4" />
          <rect x="38" y="112" width="30" height="30" fill="#6D4C41" />
          <rect x="18" y="34" width="28" height="24" rx="4" fill="#FFCC80" stroke="#8A6B4B" strokeWidth="3" />
          <rect x="62" y="34" width="28" height="24" rx="4" fill="#FFCC80" stroke="#8A6B4B" strokeWidth="3" />
          {/* burning window */}
          <rect x="18" y="72" width="28" height="24" rx="4" fill="#4E342E" stroke="#8A6B4B" strokeWidth="3" />
          <rect x="62" y="72" width="28" height="24" rx="4" fill="#4E342E" stroke="#8A6B4B" strokeWidth="3" />
          {!done && (
            <>
              <path d="M28 94 q-7 -12 0 -22 q7 10 0 22" fill="#FF7043" style={{ animation: "breathe .8s ease-in-out infinite" }} />
              <path d="M74 94 q-7 -12 0 -22 q7 10 0 22" fill="#FF7043" style={{ animation: "breathe .8s .2s ease-in-out infinite" }} />
              <circle cx="24" cy="64" r="6" fill="#B0BEC5" opacity="0.75" style={{ animation: "confetti-fall 2.4s linear infinite" }} />
              <circle cx="82" cy="60" r="7" fill="#B0BEC5" opacity="0.7" style={{ animation: "confetti-fall 2.8s .4s linear infinite" }} />
            </>
          )}
          {spraying && (
            <path d="M32 92 q-7 -12 0 -22 q7 10 0 22" fill="#90CAF9" opacity="0.4" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          )}
        </svg>
      </div>

      {/* parking bays (dashed outlines) */}
      <div ref={bay1Ref} className="pointer-events-none absolute" style={{ left: "26%", top: "47%", width: "16%", height: "11%", border: "3px dashed #FFFFFF", borderRadius: 10, background: "rgba(255,255,255,0.16)", opacity: parked[0] ? 0 : 0.95 }} aria-hidden />
      <div ref={bay2Ref} className="pointer-events-none absolute" style={{ left: "66%", top: "82%", width: "16%", height: "12%", border: "3px dashed #FFFFFF", borderRadius: 10, background: "rgba(255,255,255,0.16)", opacity: parked[1] ? 0 : 0.95 }} aria-hidden />

      {/* fire truck (drives right when clear) */}
      <div className="absolute" style={{ left: rolling || done ? "66%" : "5%", top: "55%", width: "26%", transform: "translateX(-50%)", transition: "left 1.8s ease-in-out" }}>
        <button onClick={tapTruck} disabled={rolling || solved} aria-label={fa ? "ماشین آتش‌نشانی" : "fire truck"} className="block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hintPulse > 0 && allParked && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
          <TruckSvg />
        </button>
        {/* siren light */}
        {!done && (rolling || !allParked) && (
          <div className="pointer-events-none absolute" style={{ left: "34%", top: "-14%", width: "10%" }} aria-hidden>
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#EF5350" style={{ animation: "breathe .7s ease-in-out infinite alternate" }} /></svg>
          </div>
        )}
      </div>

      {/* water arc while spraying */}
      {spraying && (
        <svg viewBox="0 0 400 160" className="pointer-events-none absolute inset-x-0" style={{ top: "26%", width: "100%", height: "42%" }} aria-hidden>
          <path d="M270 66 Q300 8 356 44" fill="none" stroke="#90CAF9" strokeWidth="6" strokeLinecap="round" strokeDasharray="10 8" style={{ animation: "breathe .7s ease-in-out infinite" }} />
        </svg>
      )}

      {/* parked cars (draggable; stay visible in their bays) */}
      <div
        ref={car1Ref}
        {...(parked[0] ? {} : car1.bind)}
        className="absolute"
        style={{ left: "34%", top: "58%", width: "17%", transform: `translate(${car1.x}px, ${car1.y}px)`, cursor: parked[0] ? "default" : car1.dragging ? "grabbing" : "grab", pointerEvents: parked[0] ? "none" : "auto", zIndex: 30 }}
      >
        <CarSvg body="#42A5F5" dark="#1E6BB0" highlighted={hlCars && !parked[0]} label={fa ? "خودرو آبی" : "blue car"} />
      </div>
      <div
        ref={car2Ref}
        {...(parked[1] ? {} : car2.bind)}
        className="absolute"
        style={{ left: "52%", top: "58%", width: "17%", transform: `translate(${car2.x}px, ${car2.y}px)`, cursor: parked[1] ? "default" : car2.dragging ? "grabbing" : "grab", pointerEvents: parked[1] ? "none" : "auto", zIndex: 30 }}
      >
        <CarSvg body="#AB47BC" dark="#7B1FA2" highlighted={hlCars && !parked[1]} label={fa ? "خودرو بنفش" : "purple car"} />
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3EADD]">
          {done
            ? fa ? "آتش خاموش شد؛ ساختمان نجات پیدا کرد!" : "The fire is out; the building is saved!"
            : spraying
              ? fa ? "آب پاشیده می‌شود..." : "Water is spraying..."
              : rolling
                ? fa ? "ماشین آتش‌نشانی در راه است!" : "The fire truck is coming!"
                : allParked
                  ? fa ? "مسیر باز شد!" : "The lane is clear!"
                  : fa ? "هر خودرو را به جای پارک خالی بکش." : "Drag each car to an empty parking bay."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#C62828", color: "#fff", border: "3px solid #8E1B1B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "آتش خاموش شد!" : "Fire extinguished!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#90CAF9", "#FFD54F", "#A5D6A7"][i]} stroke="#8E1B1B" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function TruckSvg() {
  return (
    <svg viewBox="0 0 150 80" className="block w-full">
      <rect x="4" y="26" width="104" height="38" rx="8" fill="#EF5350" stroke="#B23C39" strokeWidth="4" />
      <rect x="108" y="34" width="34" height="30" rx="7" fill="#EF5350" stroke="#B23C39" strokeWidth="4" />
      <rect x="112" y="38" width="18" height="12" rx="3" fill="#E3F2FD" stroke="#B23C39" strokeWidth="3" />
      <rect x="16" y="14" width="70" height="12" rx="6" fill="#C62828" stroke="#8E1B1B" strokeWidth="3.5" />
      <circle cx="28" cy="66" r="11" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
      <circle cx="118" cy="66" r="11" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
      <circle cx="28" cy="66" r="3.5" fill="#BDBDBD" />
      <circle cx="118" cy="66" r="3.5" fill="#BDBDBD" />
      <rect x="42" y="34" width="26" height="10" rx="3" fill="#FFD54F" stroke="#8E1B1B" strokeWidth="2.5" />
    </svg>
  );
}

function CarSvg({ body, dark, highlighted, label }: { body: string; dark: string; highlighted?: boolean; label?: string }) {
  return (
    <button aria-label={label} className="block w-full cursor-grab border-none bg-transparent p-0" style={{ filter: highlighted ? "drop-shadow(0 0 12px #FFD154)" : undefined, touchAction: "none" }}>
      <svg viewBox="0 0 110 60" className="block w-full">
        <path d="M10 44 L22 28 Q26 22 36 22 L74 22 Q84 22 88 28 L100 44 Q104 50 96 52 L14 52 Q6 50 10 44 Z" fill={body} stroke={dark} strokeWidth="4" />
        <path d="M34 28 L74 28 L82 40 L28 40 Z" fill="#E3F2FD" stroke={dark} strokeWidth="3" />
        <circle cx="30" cy="52" r="8" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
        <circle cx="82" cy="52" r="8" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
      </svg>
    </button>
  );
}
