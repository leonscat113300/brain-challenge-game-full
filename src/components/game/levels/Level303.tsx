"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 303 — The Biggest Planet. DOCX: کدام سیاره بزرگ‌تر است؟ /       */
/* سیاره‌ها را از نظر قطر مقایسه کن و بزرگ‌ترین را انتخاب کن.            */
/* Three planets drift mid-space; the first tap on a planet runs the   */
/* measuring caliper and reveals its diameter; tapping a measured      */
/* planet again selects it. Correct pick = the giant gold planet       */
/* (12,400 km). Wrong pick = shake + compare nudge.                    */
/* Differs from L293 (route compare) and L310 (ring spotting): a       */
/* numeric measurement-driven size comparison.                         */
/* ------------------------------------------------------------------ */

interface PlanetDef {
  dia: number;
  left: string;
  top: string;
  size: string;
  base: string;
  dark: string;
  lite: string;
}

const PLANETS: PlanetDef[] = [
  { dia: 6800, left: "5%", top: "36%", size: "21%", base: "#4DB6AC", dark: "#2E8B84", lite: "#8FDCD3" },
  { dia: 12400, left: "34%", top: "27%", size: "31%", base: "#E6B84C", dark: "#B9861E", lite: "#F2D489" },
  { dia: 9500, left: "73%", top: "38%", size: "25%", base: "#F08BB4", dark: "#C25E8C", lite: "#F7B2CC" },
];
const BIGGEST = 1;

export default function Level303({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [measured, setMeasured] = useState<boolean[]>([false, false, false]);
  const [scanning, setScanning] = useState(-1);
  const [selected, setSelected] = useState(-1);
  const [shakeIdx, setShakeIdx] = useState(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapPlanet = (i: number) => {
    if (doneRef.current || solved) return;
    if (scanning >= 0) return;
    if (!measured[i]) {
      setScanning(i);
      sfx.tick();
      timers.current.push(
        setTimeout(() => {
          const nm = [...measured];
          nm[i] = true;
          setMeasured(nm);
          onProgress(0.25 + nm.filter(Boolean).length * 0.18);
          setScanning(-1);
          sfx.coin();
        }, 900)
      );
      return;
    }
    if (i === BIGGEST) {
      setSelected(i);
      sfx.chime();
      onProgress(1);
      doneRef.current = true;
      timers.current.push(setTimeout(() => setDone(true), 350));
      timers.current.push(setTimeout(() => sfx.sparkle(), 700));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
      timers.current.push(setTimeout(() => onSolved(), 1600));
    } else {
      setShakeIdx(i);
      sfx.fail();
      timers.current.push(setTimeout(() => setShakeIdx(-1), 600));
      onMistake({
        fa: "این سیاره کوچک‌تر است؛ قطرها را مقایسه کن!",
        en: "That planet is smaller; compare the diameters!",
      });
    }
  };

  const allMeasured = measured.every(Boolean);
  const hl = (i: number) =>
    hintPulse > 0 && !solved && selected < 0 && (allMeasured ? i === BIGGEST : !measured[i]);

  return (
    <Scene bg="linear-gradient(180deg,#241C38 0%,#3A2B55 55%,#4A3660 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "8%" }, { l: "20%", t: "18%" }, { l: "33%", t: "7%" }, { l: "47%", t: "16%" },
        { l: "62%", t: "9%" }, { l: "76%", t: "17%" }, { l: "90%", t: "9%" }, { l: "14%", t: "70%" },
        { l: "87%", t: "72%" }, { l: "50%", t: "78%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.6%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* planets */}
      {PLANETS.map((p, i) => (
        <div key={i} className="absolute" style={{ left: p.left, top: p.top, width: p.size, animation: `bob ${2.4 + i * 0.4}s ease-in-out infinite alternate` }}>
          <button
            onClick={() => tapPlanet(i)}
            disabled={solved || done || selected >= 0}
            aria-label={fa ? `سیاره، قطر ${p.dia.toLocaleString("en-US")} کیلومتر` : `planet, diameter ${p.dia.toLocaleString("en-US")} km`}
            className={`relative block w-full cursor-pointer border-none bg-transparent p-0 ${shakeIdx === i ? "animate-shake-hard" : ""}`}
            style={{ filter: hl(i) ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 100 100" className="block w-full">
              <circle cx="50" cy="50" r="46" fill={p.dark} />
              <circle cx="50" cy="50" r="46" fill={p.base} />
              <ellipse cx="38" cy="36" rx="20" ry="14" fill={p.lite} opacity="0.85" />
              <circle cx="66" cy="62" r="9" fill={p.dark} opacity="0.5" />
              <circle cx="36" cy="66" r="6" fill={p.dark} opacity="0.45" />
              {i === BIGGEST && <path d="M30 26 Q40 18 50 26 Q60 18 70 26 L70 20 Q60 12 50 20 Q40 12 30 20 Z" fill="#FFF3D6" opacity={done ? 1 : 0} />}
              {selected === i && <circle cx="50" cy="50" r="46" fill="none" stroke="#FFD154" strokeWidth="6" strokeDasharray="10 8" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />}
            </svg>
            {/* measuring caliper */}
            {scanning === i && (
              <div className="pointer-events-none absolute" style={{ left: "-8%", right: "-8%", top: "47%" }} aria-hidden>
                <div style={{ height: 3, background: "#FFF3D6", borderRadius: 2, animation: "pop-in .4s ease both" }} />
                <div style={{ position: "absolute", left: 0, top: -9, width: 4, height: 22, background: "#FFF3D6", borderRadius: 2 }} />
                <div style={{ position: "absolute", right: 0, top: -9, width: 4, height: 22, background: "#FFF3D6", borderRadius: 2 }} />
              </div>
            )}
            {/* diameter badge */}
            {measured[i] && (
              <div className="pointer-events-none absolute" style={{ left: "50%", bottom: "-16%", transform: "translateX(-50%)", animation: "pop-in .35s ease both" }} aria-hidden>
                <span className="inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#FFF8E6", color: "#4A3660", border: "2px solid #E6B84C" }}>
                  {p.dia.toLocaleString("en-US")} km
                </span>
              </div>
            )}
            {/* check badge on correct pick */}
            {selected === i && (
              <div className="pointer-events-none absolute" style={{ right: "-6%", top: "-10%", width: "30%", animation: "pop-in .4s ease both" }} aria-hidden>
                <svg viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="18" fill="#66BB6A" stroke="#3E8E44" strokeWidth="3" />
                  <path d="M12 21 L18 27 L29 14" fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </button>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "4%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "این بزرگ‌ترین سیاره است!" : "That's the biggest planet!"
            : selected >= 0
              ? ""
              : scanning >= 0
                ? fa ? "در حال اندازه‌گیری..." : "Measuring..."
                : allMeasured
                  ? fa ? "حالا بزرگ‌ترین را انتخاب کن!" : "Now pick the biggest one!"
                  : fa ? "روی هر سیاره بزن تا قطرش اندازه گرفته شود." : "Tap each planet to measure its diameter."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#E6B84C", color: "#4A3660", border: "3px solid #B9861E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "مقایسهٔ عالی!" : "Great comparing!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8FDCD3", "#E6B84C", "#F7B2CC", "#FFF59D"][i]} stroke="#B9861E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
