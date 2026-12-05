"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 295 — The Bike Chain. DOCX: دوچرخه‌سوار زنجیرش را گم کرده است / */
/* زنجیر را از زیر چرخ عقب بردار و روی چرخ‌دنده قرار بده. (Drag) A side */
/* view bike has lost its chain: it lies on the ground under the rear   */
/* wheel. Drag the chain onto the rear gear → it threads around gear +  */
/* chainring, sprockets spin, the happy cyclist rides off → win.        */
/* Tapping the bike before the chain is on = mistake.                   */
/* Differs from L294 (bulb swap) and L284 (hose): a flexible chain      */
/* object that visibly wraps two sprockets and drives a ride-off.       */
/* ------------------------------------------------------------------ */

export default function Level295({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [threaded, setThreaded] = useState(false);
  const [riding, setRiding] = useState(false);
  const [done, setDone] = useState(false);
  const gearRef = useRef<HTMLDivElement>(null);
  const chainRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const chain = useDragMove((d, { reset }) => {
    if (doneRef.current) return;
    if (overElement(chainRef, gearRef, 22)) {
      reset();
      setThreaded(true);
      sfx.click();
      onProgress(0.4);
      timers.current.push(setTimeout(() => {
        setRiding(true);
        sfx.whoosh();
        onProgress(0.85);
      }, 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2700)
      );
    } else {
      sfx.whoosh();
      reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapBike = () => {
    if (threaded || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "بدون زنجیر چرخ‌ها نمی‌چرخند؛ زنجیر زیر چرخ عقب است.",
      en: "Without the chain the wheels cannot spin; the chain is under the rear wheel.",
    });
  };

  const hlChain = hintPulse > 0 && !solved && !threaded;

  return (
    <Scene bg="linear-gradient(180deg,#E0F2F1 0%,#D5EDE4 55%,#C9E7C9 100%)">
      {/* trees + sun (decor) */}
      <svg viewBox="0 0 400 110" className="absolute inset-x-0" style={{ top: "4%", width: "100%" }} aria-hidden>
        <circle cx="356" cy="34" r="24" fill="#FFF176" stroke="#F9A825" strokeWidth="4" />
        <circle cx="60" cy="44" r="22" fill="#81C784" stroke="#4E8A52" strokeWidth="4" />
        <rect x="54" y="60" width="12" height="20" rx="4" fill="#8D6E63" />
        <circle cx="120" cy="52" r="16" fill="#A5D6A7" stroke="#4E8A52" strokeWidth="3.5" />
        <rect x="116" y="64" width="9" height="14" rx="3" fill="#8D6E63" />
      </svg>

      {/* ground path */}
      <div className="absolute inset-x-0" style={{ bottom: 0, height: "30%", background: "#E3D5BC" }} aria-hidden>
        <div className="absolute inset-x-0" style={{ top: "8%", borderTop: "5px dashed #C7B18C" }} />
      </div>

      {/* cyclist + bike (rides off after fix) */}
      <div className="absolute" style={{ left: threaded ? "102%" : "30%", top: "28%", width: "58%", transform: "translateX(-50%)", transition: "left 2.4s ease-in-out" }}>
        <button onClick={tapBike} disabled={threaded || solved} aria-label={fa ? "دوچرخه" : "bicycle"} className="relative block w-full cursor-pointer border-none bg-transparent p-0">
          <BikeSvg />
          {/* rear gear drop target (tracks the rear wheel) */}
          <div ref={gearRef} className="absolute" style={{ left: "3%", top: "52%", width: "24%", height: "40%" }} aria-hidden />
        </button>
        {/* threaded chain overlay (tracks the bike) */}
        {threaded && !riding && (
          <div className="pointer-events-none absolute" style={{ left: "12%", top: "48%", width: "36%", animation: "pop-in .35s ease both" }} aria-hidden>
            <svg viewBox="0 0 160 80" className="block w-full">
              <ellipse cx="52" cy="40" rx="44" ry="24" fill="none" stroke="#546E7A" strokeWidth="6" strokeDasharray="10 6" />
              <circle cx="108" cy="40" r="17" fill="none" stroke="#546E7A" strokeWidth="6" strokeDasharray="8 5" style={{ transformOrigin: "108px 40px", animation: "spin 1.2s linear infinite" }} />
            </svg>
          </div>
        )}
      </div>

      {/* cyclist buddy standing left (sad → happy) */}
      {!riding && (
        <div className="pointer-events-none absolute" style={{ left: "7%", top: "36%", width: "15%" }} aria-hidden>
          <svg viewBox="0 0 80 110" className="block w-full" style={{ animation: "bob 1.8s ease-in-out infinite alternate" }}>
            {/* head */}
            <circle cx="40" cy="22" r="14" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
            {/* face */}
            <circle cx="34.5" cy="20" r="2.4" fill="#3B2E5A" />
            <circle cx="45.5" cy="20" r="2.4" fill="#3B2E5A" />
            <circle cx="29" cy="26" r="2.4" fill="#FF8A80" opacity="0.55" />
            <circle cx="51" cy="26" r="2.4" fill="#FF8A80" opacity="0.55" />
            <path d="M34 27 Q40 32.5 46 27" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            {/* arms with hands */}
            <path d="M27 46 Q16 51 13 61" fill="none" stroke="#2E8B84" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M53 46 Q64 51 67 61" fill="none" stroke="#2E8B84" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="12.5" cy="63.5" r="3.6" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="2.4" />
            <circle cx="67.5" cy="63.5" r="3.6" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="2.4" />
            {/* body */}
            <rect x="25" y="38" width="30" height="36" rx="11" fill="#4DB6AC" stroke="#2E8B84" strokeWidth="3.5" />
            {/* legs + feet */}
            <rect x="28" y="72" width="9.5" height="27" rx="4.5" fill="#37474F" stroke="#263238" strokeWidth="2.5" />
            <rect x="42.5" y="72" width="9.5" height="27" rx="4.5" fill="#37474F" stroke="#263238" strokeWidth="2.5" />
            <ellipse cx="31" cy="101" rx="6.5" ry="3.2" fill="#263238" />
            <ellipse cx="49" cy="101" rx="6.5" ry="3.2" fill="#263238" />
          </svg>
        </div>
      )}

      {/* chain on the ground under the rear wheel (draggable) */}
      {!threaded && (
        <div
          ref={chainRef}
          {...chain.bind}
          className="absolute"
          style={{
            left: "12%",
            top: "76%",
            width: "22%",
            transform: `translate(${chain.x}px, ${chain.y}px)`,
            cursor: chain.dragging ? "grabbing" : "grab",
            zIndex: 30,
          }}
        >
          <button aria-label={fa ? "زنجیر" : "chain"} className="block w-full cursor-grab border-none bg-transparent p-0" style={{ filter: hlChain ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
            <ChainSvg />
          </button>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#2E8B84", color: "#fff", border: "3px solid #1E6B66", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "زنجیر وصل شد!" : "Chain attached!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DB6AC", "#FFD54F", "#66BB6A", "#80CBC4"][i]} stroke="#1E6B66" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function ChainSvg() {
  return (
    <svg viewBox="0 0 140 44" className="block w-full">
      <path d="M6 24 Q36 40 70 26 Q104 14 134 24" fill="none" stroke="#546E7A" strokeWidth="9" strokeLinecap="round" />
      {[14, 30, 46, 62, 78, 94, 110, 126].map((x, i) => (
        <circle key={i} cx={x} cy={i % 2 ? 30 : 22} r="4.5" fill="#90A4AE" stroke="#455A64" strokeWidth="2.5" />
      ))}
    </svg>
  );
}

function BikeSvg() {
  const spokes = (cx: number, cy: number) =>
    [0, 45, 90, 135].map((a) => {
      const rad = (a * Math.PI) / 180;
      const dx = Math.cos(rad) * 25;
      const dy = Math.sin(rad) * 25;
      return <line key={a} x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} stroke="#90A4AE" strokeWidth="2.2" />;
    });
  return (
    <svg viewBox="0 0 220 130" className="block w-full">
      {/* rear wheel (left) — complete with spokes */}
      <circle cx="46" cy="92" r="30" fill="none" stroke="#455A64" strokeWidth="7" />
      {spokes(46, 92)}
      <circle cx="46" cy="92" r="8" fill="#B0BEC5" stroke="#455A64" strokeWidth="3" />
      <circle cx="46" cy="92" r="2.2" fill="#455A64" />
      {/* front wheel (right) */}
      <circle cx="178" cy="92" r="30" fill="none" stroke="#455A64" strokeWidth="7" />
      {spokes(178, 92)}
      <circle cx="178" cy="92" r="8" fill="#B0BEC5" stroke="#455A64" strokeWidth="3" />
      <circle cx="178" cy="92" r="2.2" fill="#455A64" />
      {/* frame: rear triangle + top/down tubes */}
      <path d="M46 92 L86 54 L80 40 Z" fill="none" stroke="#EF5350" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80 40 L148 40" fill="none" stroke="#EF5350" strokeWidth="6" strokeLinecap="round" />
      <path d="M152 50 L86 54" fill="none" stroke="#EF5350" strokeWidth="6" strokeLinecap="round" />
      {/* fork + handlebar */}
      <path d="M152 50 L178 92" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
      <path d="M148 40 L152 50" fill="none" stroke="#37474F" strokeWidth="8" strokeLinecap="round" />
      <path d="M148 40 L145 28 L162 25" fill="none" stroke="#37474F" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* seat */}
      <rect x="66" y="30" width="26" height="9" rx="4.5" fill="#5D4037" stroke="#263238" strokeWidth="2.5" />
      {/* crank + pedal */}
      <path d="M86 54 L99 67" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="93" y="64" width="13" height="5.5" rx="2.75" fill="#37474F" />
      {/* chainring (connection point for the chain) */}
      <circle cx="86" cy="54" r="14" fill="none" stroke="#546E7A" strokeWidth="5" />
      <circle cx="86" cy="54" r="3.5" fill="#546E7A" />
      {/* rear gear (chain drop target) */}
      <circle cx="46" cy="92" r="15" fill="none" stroke="#546E7A" strokeWidth="4" strokeDasharray="4 4" />
      {/* basket hanging from the handlebar */}
      <path d="M157 26 L154 43 M164 26 L168 43" stroke="#8A6D1C" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M150 43 L174 43 L169 63 L155 63 Z" fill="#C9A227" stroke="#8A6D1C" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M153 50 L171 50 M156 57 L168 57" stroke="#8A6D1C" strokeWidth="2" opacity="0.6" />
    </svg>
  );
}
