"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 194 — The Missing Eraser. DOCX: تخته پاک‌کن گم شده؛ پیدایش    */
/* کن / Hidden Object. Searchable spots: plant pot, under the desk,    */
/* wall poster — all empty decoys. The crooked chalkboard tilts aside  */
/* when tapped and the eraser hidden behind it pops out.               */
/* ------------------------------------------------------------------ */

function EraserSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 64 34" className={`block ${className}`} style={style} aria-hidden>
      <rect x="3" y="6" width="58" height="24" rx="8" fill="#F48FB1" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="3" y="18" width="58" height="12" rx="6" fill="#E05A7E" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function PlantSvg() {
  return (
    <svg viewBox="0 0 80 90" className="block w-full" aria-hidden>
      <path d="M40 62 Q30 40 14 34 Q30 30 40 44 Q40 20 28 8 Q44 14 44 40 Q48 22 64 14 Q56 32 44 48 Q56 40 70 44 Q54 50 44 62 Z" fill="#66BB6A" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M24 62 h32 l-4 24 q-1 4 -5 4 h-14 q-4 0 -5 -4 Z" fill="#D95FA6" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="58" width="40" height="10" rx="5" fill="#C2477F" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function PosterSvg({ lifted }: { lifted: boolean }) {
  return (
    <svg viewBox="0 0 90 110" className="block w-full" aria-hidden>
      <rect x="4" y="4" width="82" height="102" rx="8" fill={lifted ? "#FFF3CD" : "#8BC34A"} stroke="#3B2E5A" strokeWidth="3" />
      {lifted ? (
        <text x="45" y="62" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
          خالی!
        </text>
      ) : (
        <>
          <circle cx="45" cy="42" r="22" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M45 12 L49 24 L41 24 Z" fill="#E05A7E" />
          <rect x="26" y="72" width="38" height="8" rx="4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
          <rect x="30" y="86" width="30" height="8" rx="4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
        </>
      )}
    </svg>
  );
}

function DeskUnderSvg() {
  return (
    <svg viewBox="0 0 120 70" className="block w-full" aria-hidden>
      <rect x="4" y="8" width="112" height="12" rx="6" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="14" y="20" width="9" height="46" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="97" y="20" width="9" height="46" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="30" y="34" width="60" height="26" rx="6" fill="#5C4632" opacity="0.35" />
    </svg>
  );
}

export default function Level194({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState(false);
  const [done, setDone] = useState(false);
  const [posterLift, setPosterLift] = useState(false);
  const [deskPeek, setDeskPeek] = useState(false);
  const [plantRustle, setPlantRustle] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const emptySpot = (what: "poster" | "desk" | "plant") => {
    if (solved || doneRef.current || found) return;
    sfx.pop();
    if (what === "poster") {
      setPosterLift(true);
      timers.current.push(setTimeout(() => setPosterLift(false), 1100));
    } else if (what === "desk") {
      setDeskPeek(true);
      timers.current.push(setTimeout(() => setDeskPeek(false), 1100));
    } else {
      setPlantRustle(true);
      timers.current.push(setTimeout(() => setPlantRustle(false), 900));
    }
    onMistake({ fa: "اینجا فقط گرد و خاک است؛ پاک‌کن اینجا نیست!", en: "Only dust here — no eraser!" });
  };

  const tapBoard = () => {
    if (solved || doneRef.current || found) return;
    doneRef.current = true;
    setFound(true);
    sfx.unlock();
    onProgress(0.6);
    timers.current.push(setTimeout(() => sfx.sparkle(), 600));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* teacher asking around */}
      <div className="absolute" style={{ left: "5%", top: "7%", width: "17%" }}>
        <svg viewBox="0 0 60 90" className="block w-full" aria-hidden>
          <rect x="20" y="62" width="7" height="24" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="33" y="62" width="7" height="24" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="15" y="32" width="30" height="34" rx="12" fill="#7B1FA2" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="18" r="13" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M17 13 Q19 4 30 4 Q41 4 43 13 L43 20 Q37 12 30 12 Q23 12 17 20 Z" fill="#5B3A1E" />
          <circle cx="25" cy="19" r="2.3" fill="#3B2E5A" />
          <circle cx="35" cy="19" r="2.3" fill="#3B2E5A" />
          <circle cx="30" cy="25" r="3.4" fill="none" stroke="#3B2E5A" strokeWidth="2.2" />
          <path d="M12 42 Q4 30 10 24" fill="none" stroke="#F6C79A" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <div className="mt-1 w-full rounded-xl bg-white px-1.5 py-1 text-center" style={{ border: "2.5px solid #3B2E5A" }} aria-hidden>
          <span className="block text-[10px] leading-tight font-bold text-[#3B2E5A]">{fa ? "پاک‌کن کجاست؟" : "Where is it?"}</span>
        </div>
      </div>

      {/* the crooked chalkboard — tap to tilt and reveal */}
      <div className="absolute" style={{ left: "30%", top: "6%", width: "42%" }}>
        {/* eraser hidden behind the board */}
        {found && (
          <div className="absolute" style={{ right: "-14%", top: "42%", width: "34%", zIndex: 1, animation: "pop-in .45s .15s ease both" }} aria-hidden>
            <EraserSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" style={{ animation: "bob 2s ease-in-out infinite" }} />
            <div className="mt-0.5 text-center text-[10px] font-black text-[#3B2E5A]">{fa ? "پیدا شد!" : "Found it!"}</div>
          </div>
        )}
        <button
          onClick={tapBoard}
          disabled={solved || found}
          aria-label={fa ? "تختهٔ کلاس" : "classroom board"}
          className="relative block w-full cursor-pointer"
          style={{
            transform: found ? "rotate(-9deg)" : undefined,
            transformOrigin: "top right",
            transition: "transform .55s cubic-bezier(.34,1.56,.64,1)",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 200 120" className="block w-full" aria-hidden>
            <rect x="4" y="4" width="192" height="112" rx="12" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
            <rect x="14" y="14" width="172" height="86" rx="8" fill="#3E6B5B" stroke="#2C4A3E" strokeWidth="3" />
            <path d="M28 34 h70 M28 48 h110 M28 62 h52" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
            <path d="M120 80 q14 -18 34 -6" stroke="#FAFAFA" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
            <rect x="60" y="104" width="80" height="9" rx="4.5" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.6" />
          </svg>
          {!found && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A" }} aria-hidden>
              {fa ? "تخته کمی کج است!" : "the board is crooked!"}
            </span>
          )}
        </button>
      </div>

      {/* poster decoy */}
      <button
        onClick={() => emptySpot("poster")}
        disabled={solved || found}
        aria-label={fa ? "پوستر دیوار" : "wall poster"}
        className="absolute block w-[13%] cursor-pointer"
        style={{ right: "6%", top: "8%", transform: posterLift ? "rotate(10deg) translateY(-4px)" : undefined, transition: "transform .3s ease" }}
      >
        <PosterSvg lifted={posterLift} />
      </button>

      {/* desk decoy (look under) */}
      <button
        onClick={() => emptySpot("desk")}
        disabled={solved || found}
        aria-label={fa ? "زیر میز" : "under the desk"}
        className="absolute block w-[22%] cursor-pointer"
        style={{ left: "8%", bottom: "9%", transform: deskPeek ? "translateY(6px)" : undefined, transition: "transform .3s ease" }}
      >
        <DeskUnderSvg />
        {deskPeek && (
          <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", animation: "pop-in .25s ease both", whiteSpace: "nowrap" }}>
            {fa ? "زیرش خالی است!" : "nothing under!"}
          </span>
        )}
      </button>

      {/* plant decoy */}
      <button
        onClick={() => emptySpot("plant")}
        disabled={solved || found}
        aria-label={fa ? "گلدان" : "plant pot"}
        className="absolute block w-[14%] cursor-pointer"
        style={{ right: "9%", bottom: "8%", animation: plantRustle ? "wobble .5s ease" : undefined }}
      >
        <PlantSvg />
        {plantRustle && (
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", animation: "pop-in .25s ease both", whiteSpace: "nowrap" }}>
            {fa ? "فقط برگ!" : "just leaves!"}
          </span>
        )}
      </button>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پاک‌کن پشت تخته بود!" : "The eraser was behind the board!"}</span>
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
