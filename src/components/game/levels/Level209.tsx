"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 209 — The Lost Robot. DOCX: ربات گم شده؛ پیدایش کن / Hidden   */
/* Object. Searchable lab spots: the crate, under the table, the flask */
/* shelf — all empty decoys. The metal cabinet door swings open when   */
/* tapped and the little robot sits inside waving.                     */
/* ------------------------------------------------------------------ */

function RobotMiniSvg() {
  return (
    <svg viewBox="0 0 70 80" className="block w-full" aria-hidden>
      <line x1="35" y1="10" x2="35" y2="18" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="35" cy="7" r="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" style={{ animation: "breathe 1s ease-in-out infinite" }} />
      <rect x="15" y="18" width="40" height="30" rx="11" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="26" cy="32" r="5" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="44" cy="32" r="5" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.2" />
      <path d="M30 40 q5 5 10 0" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="18" y="50" width="34" height="22" rx="9" fill="#FF8A65" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="4" y="40" width="10" height="7" rx="3.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.4" style={{ transformOrigin: "14px 43px", animation: "wobble .8s ease-in-out infinite" }} />
      <rect x="56" y="40" width="10" height="7" rx="3.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

export default function Level209({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState(false);
  const [done, setDone] = useState(false);
  const [cratePeek, setCratePeek] = useState(false);
  const [tablePeek, setTablePeek] = useState(false);
  const [shelfPeek, setShelfPeek] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const emptySpot = (what: "crate" | "table" | "shelf") => {
    if (solved || doneRef.current || found) return;
    sfx.pop();
    if (what === "crate") {
      setCratePeek(true);
      timers.current.push(setTimeout(() => setCratePeek(false), 1100));
    } else if (what === "table") {
      setTablePeek(true);
      timers.current.push(setTimeout(() => setTablePeek(false), 1100));
    } else {
      setShelfPeek(true);
      timers.current.push(setTimeout(() => setShelfPeek(false), 900));
    }
    onMistake({ fa: "اینجا ربات نیست! جاهای دیگر را بگرد.", en: "No robot here! Keep searching." });
  };

  const openCabinet = () => {
    if (solved || doneRef.current || found) return;
    doneRef.current = true;
    setFound(true);
    sfx.unlock();
    onProgress(0.6);
    timers.current.push(setTimeout(() => sfx.sparkle(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2000)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#D5EAE6 100%)">
      {/* metal cabinet with the robot inside (the answer) */}
      <div className="absolute" style={{ left: "8%", top: "6%", width: "34%" }}>
        <button
          onClick={openCabinet}
          disabled={solved || found}
          aria-label={fa ? "محفظهٔ فلزی" : "metal cabinet"}
          className="relative block w-full cursor-pointer"
          style={{ filter: found ? undefined : hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 150 170" className="block w-full" aria-hidden>
            {/* cabinet body */}
            <rect x="8" y="8" width="134" height="154" rx="14" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.4" />
            {/* interior visible when open */}
            <rect x="22" y="26" width="106" height="120" rx="9" fill="#37474F" />
            {/* robot inside */}
            <g style={{ opacity: found ? 1 : 0, transition: "opacity .35s .25s ease" }}>
              <g transform="translate(38 46) scale(1.05)">
                <RobotMiniSvg />
              </g>
            </g>
            {/* the door */}
            <g style={{ transform: found ? "translateX(-38px) rotate(-14deg)" : undefined, transformOrigin: "118px 90px", transition: "transform .6s cubic-bezier(.34,1.56,.64,1)" }}>
              <rect x="24" y="24" width="102" height="124" rx="9" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3.2" />
              <rect x="34" y="34" width="82" height="104" rx="7" fill="#A7B0B8" opacity="0.6" />
              {[0, 1, 2].map((i) => (
                <rect key={i} x="42" y={48 + i * 30} width="66" height="8" rx="4" fill="#78909C" stroke="#3B2E5A" strokeWidth="2" />
              ))}
              <circle cx="116" cy="90" r="7" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            </g>
          </svg>
          {!found && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
              {fa ? "می‌لرزد...!" : "it rattles...!"}
            </span>
          )}
        </button>
        {found && (
          <div className="absolute left-1/2 -translate-x-1/2 text-center" style={{ bottom: "-6%", animation: "pop-in .4s .4s ease both" }} aria-hidden>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }}>
              {fa ? "پیدا شد!" : "Found it!"}
            </span>
          </div>
        )}
      </div>

      {/* crate decoy */}
      <button
        onClick={() => emptySpot("crate")}
        disabled={solved || found}
        aria-label={fa ? "جعبهٔ چوبی" : "wooden crate"}
        className="absolute block cursor-pointer"
        style={{ right: "8%", bottom: "26%", width: "22%", animation: cratePeek ? "wobble .5s ease" : undefined }}
      >
        <svg viewBox="0 0 110 80" className="block w-full" aria-hidden>
          <rect x="6" y="10" width="98" height="62" rx="9" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.2" />
          <path d="M6 10 L104 72 M104 10 L6 72" stroke="#8C5A2B" strokeWidth="5" opacity="0.7" />
          {cratePeek && (
            <text x="55" y="48" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
              {fa ? "خالی!" : "empty!"}
            </text>
          )}
        </svg>
      </button>

      {/* under-the-table decoy */}
      <button
        onClick={() => emptySpot("table")}
        disabled={solved || found}
        aria-label={fa ? "زیر میز" : "under the table"}
        className="absolute block cursor-pointer"
        style={{ left: "6%", bottom: "5%", width: "26%" }}
      >
        <svg viewBox="0 0 130 60" className="block w-full" aria-hidden>
          <rect x="4" y="6" width="122" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="14" y="16" width="9" height="40" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
          <rect x="107" y="16" width="9" height="40" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
          <rect x="34" y="30" width="62" height="22" rx="6" fill="#5C4632" opacity="0.35" />
          {tablePeek && (
            <text x="65" y="47" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFF8F0">
              {fa ? "خالی است!" : "empty!"}
            </text>
          )}
        </svg>
      </button>

      {/* flask shelf decoy */}
      <button
        onClick={() => emptySpot("shelf")}
        disabled={solved || found}
        aria-label={fa ? "قفسهٔ ارلن‌ها" : "flask shelf"}
        className="absolute block cursor-pointer"
        style={{ right: "6%", top: "8%", width: "20%", animation: shelfPeek ? "wobble .5s ease" : undefined }}
      >
        <svg viewBox="0 0 100 110" className="block w-full" aria-hidden>
          <rect x="2" y="66" width="96" height="8" rx="4" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M30 30 q-6 18 -14 24 q-2 12 12 12 q14 0 12 -12 q-8 -6 -14 -24 Z" fill="#4DD0E1" stroke="#3B2E5A" strokeWidth="2.6" transform="translate(4 0)" />
          <rect x="20" y="20" width="8" height="12" rx="3" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.2" transform="translate(4 0)" />
          <circle cx="72" cy="52" r="16" fill="#BA68C8" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="66" y="24" width="12" height="18" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.4" />
          {shelfPeek && (
            <text x="50" y="94" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2E5A">
              {fa ? "فقط ارلن!" : "just flasks!"}
            </text>
          )}
        </svg>
      </button>

      {/* floor */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "5%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات توی محفظه بود!" : "The robot was in the cabinet!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
