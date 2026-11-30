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
            <circle cx="40" cy="24" r="15" fill="#FFCC80" stroke="#B07B3F" strokeWidth="3.5" />
            <path d="M30 34 q10 8 20 0" fill="none" stroke="#8D5B2E" strokeWidth="5" />
            <circle cx="34" cy="22" r="2.6" fill="#4E342E" />
            <circle cx="46" cy="22" r="2.6" fill="#4E342E" />
            <path d="M32 29 q8 -5 16 0" fill="none" stroke="#6D4C41" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="26" y="40" width="28" height="34" rx="10" fill="#4DB6AC" stroke="#2E8B84" strokeWidth="3.5" />
            <rect x="28" y="74" width="9" height="26" rx="4" fill="#37474F" />
            <rect x="43" y="74" width="9" height="26" rx="4" fill="#37474F" />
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

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5B6B5B]">
          {done
            ? fa ? "دوچرخه‌سوار با خوشحالی راه افتاد!" : "The cyclist happily rides off!"
            : riding
              ? fa ? "چرخ‌ها می‌چرخند!" : "The wheels are spinning!"
              : threaded
                ? fa ? "زنجیر جا افتاد..." : "The chain is on..."
                : fa ? "زنجیر را از زیر چرخ عقب به چرخ‌دنده بکش." : "Drag the chain from under the rear wheel onto the gear."}
        </p>
      </div>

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
  return (
    <svg viewBox="0 0 220 130" className="block w-full">
      {/* rear wheel (left) */}
      <circle cx="46" cy="92" r="30" fill="none" stroke="#455A64" strokeWidth="7" />
      <circle cx="46" cy="92" r="9" fill="#B0BEC5" stroke="#455A64" strokeWidth="4" />
      {/* front wheel (right) */}
      <circle cx="178" cy="92" r="30" fill="none" stroke="#455A64" strokeWidth="7" />
      <circle cx="178" cy="92" r="9" fill="#B0BEC5" stroke="#455A64" strokeWidth="4" />
      {/* frame */}
      <path d="M46 92 L86 54 L146 92 L46 92" fill="none" stroke="#EF5350" strokeWidth="7" strokeLinecap="round" />
      <path d="M86 54 L118 92 M86 54 L100 38" fill="none" stroke="#EF5350" strokeWidth="7" strokeLinecap="round" />
      <path d="M100 38 L146 92" fill="none" stroke="#EF5350" strokeWidth="7" strokeLinecap="round" />
      {/* handlebar + seat */}
      <path d="M100 38 L92 24 L112 22" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
      <path d="M86 54 L78 40 L64 40" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
      <rect x="56" y="34" width="22" height="8" rx="4" fill="#5D4037" />
      {/* rear gear */}
      <circle cx="46" cy="92" r="15" fill="none" stroke="#546E7A" strokeWidth="4" strokeDasharray="4 4" />
      {/* pedal + chainring */}
      <circle cx="86" cy="54" r="14" fill="none" stroke="#546E7A" strokeWidth="5" />
      {/* basket */}
      <path d="M150 62 L172 62 L168 80 L154 80 Z" fill="#C9A227" stroke="#8A6D1C" strokeWidth="3.5" />
    </svg>
  );
}
