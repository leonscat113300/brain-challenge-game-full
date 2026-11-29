"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 319 — The Real Astronaut. DOCX: کدام فضانورد واقعی است؟ /        */
/* فضانوردی را انتخاب کن که سایه‌اش با جهت نور ایستگاه هماهنگ است.        */
/* (مشاهده) A station lamp on the LEFT throws light to the right.       */
/* Three astronauts stand on the moon floor: #1's shadow points LEFT    */
/* (toward the light — fake), #2's shadow points straight DOWN          */
/* (inconsistent — fake), #3's shadow points down-RIGHT (opposite the   */
/* light — real). Tap the real one → suit gleams, helmet visor opens    */
/* with a smile → win. Fakes wobble into hologram flicker + mistake.    */
/* Differs from L285 (single building vs sun pick): a trio comparison   */
/* where two decoys break shadow direction in different ways.           */
/* ------------------------------------------------------------------ */

type ShadowDir = "left" | "down" | "right";
const ASTROS: Array<{ left: string; shadow: ShadowDir; real: boolean }> = [
  { left: "10%", shadow: "left", real: false },
  { left: "42%", shadow: "down", real: false },
  { left: "72%", shadow: "right", real: true },
];

export default function Level319({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<number>(-1);
  const [flicker, setFlicker] = useState<number>(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapAstro = (i: number) => {
    if (doneRef.current || solved || picked >= 0) return;
    if (ASTROS[i].real) {
      setPicked(i);
      sfx.chime();
      onProgress(1);
      doneRef.current = true;
      timers.current.push(setTimeout(() => setDone(true), 450));
      timers.current.push(setTimeout(() => sfx.sparkle(), 950));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1350));
      timers.current.push(setTimeout(() => onSolved(), 1950));
    } else {
      setFlicker(i);
      sfx.fail();
      timers.current.push(setTimeout(() => setFlicker(-1), 900));
      onMistake({
        fa: "سایه‌اش با جهت نور نمی‌خواند؛ نور از چپ می‌تابد!",
        en: "That shadow doesn't match the light; the lamp shines from the left!",
      });
    }
  };

  const shadowSvg = (dir: ShadowDir) => {
    if (dir === "left") return { x: -26, skew: 8 };
    if (dir === "down") return { x: 0, skew: 0 };
    return { x: 26, skew: -8 };
  };

  const hl = (i: number) => hintPulse > 0 && !solved && picked < 0 && i === 2;

  return (
    <Scene bg="linear-gradient(180deg,#1B2432 0%,#2C3A4E 60%,#5A5148 94%,#8C7B6B 100%)">
      {/* stars */}
      {[
        { l: "12%", t: "10%" }, { l: "34%", t: "16%" }, { l: "56%", t: "8%" }, { l: "78%", t: "14%" }, { l: "92%", t: "26%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* station lamp on the left, light cone to the right */}
      <div className="pointer-events-none absolute" style={{ left: "2%", top: "8%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 100 200" className="block w-full">
          <rect x="8" y="24" width="10" height="150" rx="5" fill="#78909C" />
          <circle cx="30" cy="22" r="16" fill="#FFD154" stroke="#C9A227" strokeWidth="4" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
          <path d="M38 30 L96 80 L96 130 L44 34 Z" fill="#FFF3D6" opacity="0.22" />
        </svg>
        <span className="absolute whitespace-nowrap" style={{ left: "110%", top: "6%", fontSize: 10, fontWeight: 900, color: "#B8C4D0" }}>
          {fa ? "چراغ ایستگاه" : "station lamp"}
        </span>
      </div>

      {/* astronauts with shadows */}
      {ASTROS.map((a, i) => {
        const sh = shadowSvg(a.shadow);
        return (
          <div key={i} className="absolute" style={{ left: a.left, top: "34%", width: "18%" }}>
            <button
              onClick={() => tapAstro(i)}
              disabled={solved || done || picked >= 0}
              aria-label={fa ? `فضانورد ${i + 1}` : `astronaut ${i + 1}`}
              className="relative block w-full cursor-pointer border-none bg-transparent p-0"
              style={{ filter: hl(i) ? "drop-shadow(0 0 14px #FFD154)" : undefined, animation: flicker === i ? "breathe .18s ease-in-out 4" : undefined, opacity: flicker === i ? 0.55 : 1 }}
            >
              {/* shadow blob under feet */}
              <svg viewBox="0 0 120 120" className="block w-full">
                <ellipse cx={60 + sh.x} cy="112" rx="30" ry="7" fill="#141A22" opacity="0.55" transform={`skewX(${sh.skew})`} style={{ transformOrigin: "60px 112px" }} />
                {/* astronaut */}
                <circle cx="60" cy="26" r="16" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
                <circle cx="60" cy="26" r="11" fill="#4A3660" />
                {picked === i && (
                  <>
                    <circle cx="56" cy="26" r="2.6" fill="#FFF" />
                    <circle cx="64" cy="26" r="2.6" fill="#FFF" />
                    <path d="M55 31 Q60 35 65 31" fill="none" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" />
                  </>
                )}
                <rect x="46" y="42" width="28" height="34" rx="11" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="4" />
                <rect x="52" y="48" width="16" height="9" rx="3" fill={a.real ? "#66BB6A" : "#EF5350"} opacity={picked === i ? 1 : 0.85} />
                <rect x="38" y="46" width="10" height="26" rx="5" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3" transform="rotate(12 43 46)" />
                <rect x="72" y="46" width="10" height="26" rx="5" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3" transform="rotate(-12 77 46)" />
                <rect x="48" y="74" width="10" height="26" rx="5" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3" />
                <rect x="62" y="74" width="10" height="26" rx="5" fill="#ECEFF1" stroke="#B0BEC5" strokeWidth="3" />
              </svg>
              {/* real check badge */}
              {picked === i && (
                <div className="pointer-events-none absolute" style={{ right: "-6%", top: "-8%", width: "30%", animation: "pop-in .4s ease both" }} aria-hidden>
                  <svg viewBox="0 0 40 40">
                    <circle cx="20" cy="20" r="18" fill="#66BB6A" stroke="#3E8E44" strokeWidth="3" />
                    <path d="M12 21 L18 27 L29 14" fill="none" stroke="#FFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "4%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF3D6]">
          {done
            ? fa ? "سایه‌اش با نور هماهنگ بود؛ فضانورد واقعی!" : "The shadow matched the light; the real astronaut!"
            : picked >= 0
              ? ""
              : fa ? "نور از چپ می‌تابد؛ سایهٔ درست را پیدا کن." : "Light comes from the left; find the matching shadow."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "کشف شد!" : "Found them!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#FFD154", "#7FCB8F", "#FFF59D"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
