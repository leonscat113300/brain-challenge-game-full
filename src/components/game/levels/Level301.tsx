"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 301 — The Spaceship Fuel. DOCX: سفینه فضایی سوخت ندارد؛ آن را   */
/* روشن کن! / مخزن سوخت را به لوله ورودی سفینه وصل کن و دکمه استارت را  */
/* بزن. (ترکیب اشیا) A rocket waits on its pad; the fuel tank's hose    */
/* dangles loose. Drag the nozzle onto the ship's intake port → fuel    */
/* droplets flow, the gauge fills, START lights up → press it for the   */
/* 3-2-1 countdown and liftoff → win. Early start / rocket taps =       */
/* mistakes.                                                            */
/* Differs from L284 (hose to plants) and L272 (hold-to-fill): hose +   */
/* gauge + gated start button + countdown launch finale.                */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۳", "۲", "۱"];

export default function Level301({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(false);
  const [fueled, setFueled] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [lift, setLift] = useState(false);
  const [done, setDone] = useState(false);
  const portRef = useRef<HTMLDivElement>(null);
  const nozzleRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const nozzle = useDragMove((d, { reset }) => {
    if (doneRef.current || connected) return;
    if (overElement(nozzleRef, portRef, 24)) {
      reset();
      setConnected(true);
      sfx.click();
      onProgress(0.4);
      timers.current.push(setTimeout(() => {
        setFueled(true);
        sfx.sparkle();
        onProgress(0.8);
      }, 1200));
    } else {
      sfx.whoosh();
      reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pressStart = () => {
    if (solved || doneRef.current) return;
    if (!fueled) {
      sfx.fail();
      onMistake({
        fa: "سوخت وصل نیست؛ اول لوله را به سفینه بکش.",
        en: "The fuel is not connected; drag the hose to the ship first.",
      });
      return;
    }
    sfx.tick();
    setCount(3);
    timers.current.push(setTimeout(() => { setCount(2); sfx.tick(); }, 700));
    timers.current.push(setTimeout(() => { setCount(1); sfx.tick(); }, 1400));
    timers.current.push(setTimeout(() => {
      setCount(null);
      setLift(true);
      sfx.whoosh();
      onProgress(0.95);
    }, 2100));
    timers.current.push(setTimeout(() => sfx.fanfare(), 3200));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 3700)
    );
  };

  const tapShip = () => {
    if (connected || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "سفینه سوخت ندارد؛ لولهٔ سوخت را وصل کن.",
      en: "The ship has no fuel; connect the fuel hose.",
    });
  };

  const hlNozzle = hintPulse > 0 && !solved && !connected;
  const hlStart = hintPulse > 0 && fueled && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#FFE3B8 0%,#FFCFA0 55%,#E8B98A 100%)">
      {/* distant hills + pad */}
      <svg viewBox="0 0 400 80" className="absolute inset-x-0" style={{ top: "6%", width: "100%" }} aria-hidden>
        <path d="M0 66 Q80 30 160 62 T 320 58 Q 370 44 400 60 L400 80 L0 80 Z" fill="#E8A87C" opacity="0.6" />
        <circle cx="60" cy="30" r="16" fill="#FFF3D6" stroke="#F9A825" strokeWidth="3" />
      </svg>
      {/* ground */}
      <div className="absolute inset-x-0" style={{ bottom: 0, height: "26%", background: "#C9A27B" }} aria-hidden>
        <div className="absolute inset-x-0" style={{ top: 0, height: 8, background: "#B98F68" }} />
      </div>

      {/* launch pad platform */}
      <div className="absolute" style={{ left: "8%", bottom: "24%", width: "34%", height: "4%", background: "#8A8065", borderRadius: 8 }} aria-hidden />

      {/* rocket */}
      <div className="absolute" style={{ left: "12%", bottom: lift ? "110%" : "27%", width: "26%", transition: "bottom 2.4s ease-in" }}>
        <button onClick={tapShip} disabled={connected || lift || solved} aria-label={fa ? "سفینهٔ فضایی" : "spaceship"} className="relative block w-full cursor-pointer border-none bg-transparent p-0">
          <RocketSvg />
          {/* intake port */}
          <div className="absolute" style={{ right: "-4%", top: "38%", width: "22%" }} aria-hidden>
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="14" fill="#78909C" stroke={connected || fueled ? "#37474F" : "#546E7A"} strokeWidth="4" />
              <circle cx="20" cy="20" r="6" fill="#37474F" />
              {!connected && hlNozzle && <circle cx="20" cy="20" r="18" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="8 6" />}
            </svg>
          </div>
        </button>
        {/* flames during liftoff */}
        {lift && !done && (
          <div className="pointer-events-none absolute" style={{ left: "36%", bottom: "-26%", width: "28%" }} aria-hidden>
            <svg viewBox="0 0 50 80">
              <path d="M25 0 Q12 34 25 76 Q38 34 25 0" fill="#FFB300" style={{ animation: "breathe .35s ease-in-out infinite" }} />
              <path d="M25 8 Q17 32 25 58 Q33 32 25 8" fill="#FF7043" style={{ animation: "breathe .28s .1s ease-in-out infinite" }} />
            </svg>
          </div>
        )}
      </div>

      {/* fuel tank + hose */}
      <div className="absolute" style={{ right: "6%", top: "38%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 100 150" className="block w-full">
          <rect x="12" y="30" width="76" height="100" rx="16" fill="#FFCA28" stroke="#B28700" strokeWidth="5" />
          {/* gauge */}
          <rect x="26" y="52" width="48" height="18" rx="7" fill="#FFF8E1" stroke="#B28700" strokeWidth="3" />
          <rect x="29" y="55" width={fueled ? 42 : 0} height="12" rx="4" fill="#66BB6A" style={{ transition: "width 1s ease" }} />
          <text x="50" y="66" textAnchor="middle" fontSize="10" fontWeight="900" fill={fueled ? "#2E7D32" : "#B28700"}>{fueled ? "F" : "E"}</text>
          <text x="50" y="105" textAnchor="middle" fontSize="13" fontWeight="900" fill="#8A6D1C">{fa ? "سوخت" : "FUEL"}</text>
        </svg>
        {/* hose: from tank left side, curving down and left */}
        {!connected && (
          <svg viewBox="0 0 120 90" className="absolute" style={{ left: "-105%", top: "46%", width: "110%" }} aria-hidden>
            <path d="M112 6 C 70 10, 30 30, 22 66" fill="none" stroke="#546E7A" strokeWidth="8" strokeLinecap="round" />
          </svg>
        )}
      </div>

      {/* draggable nozzle */}
      {!connected && (
        <div
          ref={nozzleRef}
          {...nozzle.bind}
          className="absolute"
          style={{ left: "52%", top: "62%", width: "9%", transform: `translate(${nozzle.x}px, ${nozzle.y}px)`, cursor: nozzle.dragging ? "grabbing" : "grab", zIndex: 30 }}
        >
          <button aria-label={fa ? "سر لولهٔ سوخت" : "fuel nozzle"} className="block w-full cursor-grab border-none bg-transparent p-0" style={{ filter: hlNozzle ? "drop-shadow(0 0 14px #FFD154)" : undefined }}>
            <svg viewBox="0 0 40 50">
              <rect x="10" y="4" width="20" height="16" rx="4" fill="#546E7A" stroke="#37474F" strokeWidth="3" />
              <path d="M16 20 L24 20 L22 40 L18 40 Z" fill="#78909C" stroke="#37474F" strokeWidth="3" />
            </svg>
          </button>
        </div>
      )}

      {/* intake port drop target (scene level) */}
      <div ref={portRef} className="pointer-events-none absolute" style={{ left: "34%", top: "34%", width: "12%", height: "14%" }} aria-hidden />

      {/* fuel droplets flowing after connect */}
      {connected && !lift && (
        <svg viewBox="0 0 400 160" className="pointer-events-none absolute inset-x-0" style={{ top: "24%", width: "100%", height: "44%" }} aria-hidden>
          <path d="M310 84 C 260 96, 210 104, 158 100" fill="none" stroke="#546E7A" strokeWidth="8" strokeLinecap="round" />
          {[0, 1, 2].map((i) => (
            <circle key={i} r="5" fill="#FFCA28" stroke="#B28700" strokeWidth="1.5">
              <animateMotion dur={`${1 + i * 0.25}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" path="M310 84 C 260 96, 210 104, 158 100" />
            </circle>
          ))}
        </svg>
      )}

      {/* START console */}
      <div className="absolute" style={{ right: "30%", bottom: "13%", width: "16%" }}>
        <button
          onClick={pressStart}
          disabled={lift || done || solved}
          aria-label={fa ? "دکمهٔ استارت" : "start button"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hlStart ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 80 80" className="block w-full">
            <rect x="8" y="8" width="64" height="64" rx="16" fill={fueled ? "#66BB6A" : "#8A8065"} stroke="#4E4636" strokeWidth="5" style={{ transition: "fill .4s ease" }} />
            <circle cx="40" cy="40" r="18" fill={fueled ? "#A5D6A7" : "#5F564A"} stroke="#4E4636" strokeWidth="4" />
            <path d="M34 30 L52 40 L34 50 Z" fill={fueled ? "#1B5E20" : "#3E3830"} style={{ transition: "fill .4s ease" }} />
          </svg>
          <span className="absolute left-1/2 bottom-full mb-1 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white" style={{ background: fueled ? "#2E7D32" : "#6B5F4E" }} aria-hidden>
            {fa ? "استارت" : "START"}
          </span>
        </button>
      </div>

      {/* countdown overlay */}
      {count !== null && (
        <div className="pointer-events-none absolute z-40 flex items-center justify-center" style={{ left: "34%", top: "8%", width: "30%", height: "40%" }} aria-hidden>
          <span key={count} className="font-black" style={{ fontSize: "5rem", color: "#D84315", textShadow: "0 4px 0 #8E1B1B", animation: "star-pop .5s ease both" }}>
            {fa ? FA_DIGITS[3 - count] : count}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4E2E]">
          {done
            ? fa ? "سفینه به آسمان پر کشید!" : "The rocket soared into the sky!"
            : lift
              ? fa ? "پرتاب!" : "Liftoff!"
              : count !== null
                ? fa ? "آماده باش..." : "Get ready..."
                : fueled
                  ? fa ? "سوخت کامل شد؛ دکمهٔ استارت را بزن!" : "Tank full; press START!"
                  : connected
                    ? fa ? "سوخت جاری است..." : "Fuel is flowing..."
                    : fa ? "سر لولهٔ سوخت را به ورودی سفینه بکش." : "Drag the fuel nozzle to the ship's intake."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#D84315", color: "#fff", border: "3px solid #8E1B1B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-sm font-black">{fa ? "پرتاب موفق!" : "Launch successful!"}</span>
        </div>
      )}
    </Scene>
  );
}

function RocketSvg() {
  return (
    <svg viewBox="0 0 110 170" className="block w-full">
      {/* body */}
      <path d="M55 6 Q88 44 88 96 L88 136 Q88 148 76 148 L34 148 Q22 148 22 136 L22 96 Q22 44 55 6 Z" fill="#F5F5F5" stroke="#9E9E9E" strokeWidth="5" />
      {/* nose */}
      <path d="M55 6 Q76 30 82 56 Q55 66 28 56 Q34 30 55 6 Z" fill="#EF5350" stroke="#B23C39" strokeWidth="5" />
      {/* window */}
      <circle cx="55" cy="86" r="17" fill="#B3E5FC" stroke="#78909C" strokeWidth="5" />
      {/* fins */}
      <path d="M22 104 Q4 128 10 150 L26 142 Z" fill="#EF5350" stroke="#B23C39" strokeWidth="4" />
      <path d="M88 104 Q106 128 100 150 L84 142 Z" fill="#EF5350" stroke="#B23C39" strokeWidth="4" />
      {/* engine block */}
      <rect x="34" y="148" width="42" height="14" rx="6" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
    </svg>
  );
}
