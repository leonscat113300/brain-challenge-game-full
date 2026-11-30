"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 286 — The Taxi Map. DOCX: راننده تاکسی مسیرش را گم کرده است /  */
/* نقشه را بچرخان تا خیابان‌ها با جهت حرکت ماشین هماهنگ شوند.           */
/* (چرخاندن) The dashboard shows the taxi heading right (east). The    */
/* paper map below is a rotatable disc whose compass arrow starts      */
/* pointing up. Drag anywhere on the disc to rotate it freely; when    */
/* the arrow snaps to the right (±14°) the map is aligned and the      */
/* taxi drives off → win.                                              */
/* Differs from L305-style panel spins and L279 (aim drag): a full     */
/* free-rotation gesture on a circular map with angular snap.          */
/* ------------------------------------------------------------------ */

const TARGET = 90; /* arrow must point right */
const TOL = 14;

export default function Level286({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rot, setRot] = useState(0);
  const [aligned, setAligned] = useState(false);
  const [departed, setDeparted] = useState(false);
  const [done, setDone] = useState(false);
  const discRef = useRef<HTMLDivElement | null>(null);
  const lastAngle = useRef(0);
  const tickAcc = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const angDist = (a: number, b: number) => Math.abs(((a - b + 180) % 360) - 180);

  const pointerAngle = (e: React.PointerEvent) => {
    const r = discRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const onDown = (e: React.PointerEvent) => {
    if (aligned || solved || doneRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    lastAngle.current = pointerAngle(e);
  };

  const onMove = (e: React.PointerEvent) => {
    if (aligned || solved || doneRef.current || e.buttons === 0) return;
    const a = pointerAngle(e);
    let d = a - lastAngle.current;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    lastAngle.current = a;
    tickAcc.current += Math.abs(d);
    if (tickAcc.current > 18) {
      tickAcc.current = 0;
      sfx.tick();
    }
    setRot((v) => v + d);
  };

  const onUp = () => {
    if (aligned || solved || doneRef.current) return;
    const norm = ((rot % 360) + 360) % 360;
    if (angDist(norm, TARGET) <= TOL) {
      setRot(TARGET);
      setAligned(true);
      sfx.unlock();
      onProgress(0.6);
      timers.current.push(
        setTimeout(() => {
          setDeparted(true);
          sfx.whoosh();
          onProgress(0.95);
        }, 900)
      );
      timers.current.push(setTimeout(() => sfx.cheer(), 1500));
      timers.current.push(setTimeout(() => sfx.sparkle(), 1900));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2500)
      );
    }
  };

  const hlMap = hintPulse > 0 && !solved && !aligned;
  const arrowRight = angDist(((rot % 360) + 360) % 360, TARGET) <= TOL * 2.2;

  return (
    <Scene bg="linear-gradient(180deg,#FFE9B8 0%,#FFF6DF 40%,#CFE0B8 100%)">
      {/* dashboard strip */}
      <div className="absolute inset-x-0" style={{ top: "3%", height: "30%" }} aria-hidden>
        <svg viewBox="0 0 400 120" className="block h-full w-full">
          <rect x="6" y="6" width="388" height="108" rx="16" fill="#4E4A44" stroke="#2E2A26" strokeWidth="5" />
          <rect x="18" y="18" width="364" height="84" rx="10" fill="#BFD8B0" />
          {/* road with dashes */}
          <rect x="18" y="52" width="364" height="34" fill="#9A927F" />
          {[40, 100, 160, 220, 280, 340].map((x) => (
            <rect key={x} x={x} y="66" width="26" height="6" rx="3" fill="#FFF7E8" />
          ))}
        </svg>
        {/* taxi heading right + direction arrow */}
        <div
          className="absolute"
          style={{
            left: "12%",
            top: "17%",
            width: "26%",
            transform: departed ? "translateX(280%)" : "translateX(0)",
            transition: departed ? "transform 1.6s ease-in" : undefined,
          }}
          aria-hidden
        >
          <svg viewBox="0 0 170 84" className="block w-full">
            {/* heading arrow */}
            <g>
              <rect x="4" y="14" width="34" height="10" rx="5" fill="#E8A100" />
              <path d="M36 10 l14 9 -14 9 z" fill="#E8A100" />
            </g>
            {/* taxi */}
            <path d="M44 62 q4 -26 32 -28 l14 -14 q28 -6 54 0 l13 14 q24 4 26 26 l0 8 q-2 6 -8 6 l-123 0 q-8 0 -8 -6 z" fill="#FFD154" stroke="#B26A00" strokeWidth="4.5" />
            <rect x="90" y="24" width="40" height="16" rx="6" fill="#FFF7E8" stroke="#B26A00" strokeWidth="3" />
            <text x="97" y="37" fontSize="12" fontWeight="900" fill="#B26A00">TAXI</text>
            <circle cx="70" cy="66" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="140" cy="66" r="12" fill="#3B2E2A" stroke="#1E1A16" strokeWidth="3" />
            <circle cx="70" cy="66" r="4.5" fill="#B0BEC5" />
            <circle cx="140" cy="66" r="4.5" fill="#B0BEC5" />
          </svg>
        </div>
        {/* direction label */}
        <div className="absolute" style={{ right: "8%", top: "40%" }} aria-hidden>
          <span className="rounded-full px-3 py-1 text-[11px] font-black text-white" style={{ background: "#B26A00" }}>
            {fa ? "جهت حرکت →" : "Heading →"}
          </span>
        </div>
      </div>

      {/* rotatable map disc */}
      <div
        ref={discRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute cursor-grab touch-none"
        style={{
          left: "50%",
          top: "66%",
          width: "52%",
          aspectRatio: "1",
          transform: "translate(-50%, -50%)",
          filter: hlMap ? "drop-shadow(0 0 14px #FFD154)" : undefined,
        }}
        role="slider"
        aria-label={fa ? "نقشهٔ چرخان" : "rotatable map"}
        aria-valuenow={Math.round(rot)}
        aria-valuemin={0}
        aria-valuemax={360}
      >
        <svg viewBox="0 0 200 200" className="block h-full w-full" style={{ transform: `rotate(${rot}deg)`, transition: aligned ? "transform .4s ease" : undefined }}>
          <circle cx="100" cy="100" r="94" fill="#FFF7E8" stroke="#8D6E63" strokeWidth="7" />
          <circle cx="100" cy="100" r="82" fill="#EFE6D4" />
          {/* streets */}
          <rect x="34" y="88" width="132" height="20" fill="#FFF7E8" stroke="#C6B89E" strokeWidth="3" />
          <rect x="60" y="30" width="20" height="140" fill="#FFF7E8" stroke="#C6B89E" strokeWidth="3" />
          <rect x="124" y="42" width="16" height="120" fill="#FFF7E8" stroke="#C6B89E" strokeWidth="3" />
          {/* blocks */}
          <rect x="38" y="36" width="18" height="14" rx="3" fill="#A5D6A7" />
          <rect x="146" y="140" width="20" height="16" rx="3" fill="#EF9A9A" />
          <rect x="86" y="120" width="22" height="16" rx="3" fill="#FFB74D" />
          <circle cx="152" cy="58" r="9" fill="#4E9E58" />
          {/* compass arrow pointing UP inside the map */}
          <g>
            <rect x="95" y="60" width="10" height="52" rx="5" fill={arrowRight ? "#2E7D32" : "#E2574C"} />
            <path d="M88 62 L100 40 L112 62 Z" fill={arrowRight ? "#2E7D32" : "#E2574C"} />
            <circle cx="100" cy="116" r="7" fill="#546E7A" stroke="#37474F" strokeWidth="3" />
          </g>
        </svg>
        {/* rim ticks */}
        <svg viewBox="0 0 200 200" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          {Array.from({ length: 12 }).map((_, k) => (
            <line key={k} x1="100" y1="8" x2="100" y2="18" stroke="#8D6E63" strokeWidth="5" strokeLinecap="round" transform={`rotate(${k * 30} 100 100)`} opacity="0.7" />
          ))}
        </svg>
        {aligned && (
          <div className="pointer-events-none absolute" style={{ left: "50%", top: "-14%", transform: "translateX(-50%)" }} aria-hidden>
            <span className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-black text-white" style={{ background: "#2E7D32", animation: "pop-in .4s ease both" }}>
              {fa ? "نقشه هماهنگ شد!" : "Map aligned!"}
            </span>
          </div>
        )}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5A32]">
          {done
            ? fa
              ? "راننده راهش را پیدا کرد!"
              : "The driver found his way!"
            : departed
              ? fa
                ? "تاکسی راه افتاد..."
                : "The taxi is moving..."
            : aligned
              ? fa
                ? "نقشه با جهت ماشین هماهنگ است؛ حرکت!"
                : "The map matches the car's heading; go!"
              : fa
                ? "نقشه را بچرخان تا فلش آن به سمت راست بیفتد."
                : "Rotate the map until its arrow points right."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#B26A00", color: "#fff", border: "3px solid #7A4700", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "مسیر پیدا شد!" : "Route found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B26A00", "#FFD54F", "#2E7D32", "#EC407A"][i]} stroke="#7A4700" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
