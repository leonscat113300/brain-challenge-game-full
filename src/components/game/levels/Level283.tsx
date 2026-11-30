"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 283 — The Daylight Lamp. DOCX: چراغ خیابان در روز روشن مانده  */
/* است / حسگر نور را از زیر پوشش خارج کن تا چراغ خاموش شود.            */
/* (جابه‌جایی) A street lamp glows in broad daylight because a metal    */
/* cover sits on its light sensor. Drag the cover aside → the sensor   */
/* sees daylight → the lamp fades off → win. Tapping the lamp =        */
/* mistake; the lamp is not broken, it is covered.                     */
/* Differs from L276 (litter drag + lid) and L281 (patch shapes):      */
/* uncovering a single plate off a sensor to change a device state.    */
/* ------------------------------------------------------------------ */

export default function Level283({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [uncovered, setUncovered] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const drag = useDragMove((d, api) => {
    if (uncovered || solved || doneRef.current) return;
    if (d.everMoved && Math.abs(d.x) + Math.abs(d.y) > 26) {
      api.reset();
      setUncovered(true);
      sfx.pop();
      onProgress(0.5);
      timers.current.push(
        setTimeout(() => {
          setLampOn(false);
          sfx.unlock();
          onProgress(0.95);
        }, 500)
      );
      timers.current.push(setTimeout(() => sfx.sparkle(), 1100));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2300)
      );
    } else {
      api.reset();
    }
  });

  const tapLamp = () => {
    if (solved || doneRef.current || uncovered) return;
    sfx.fail();
    onMistake({
      fa: "چراغ خراب نیست؛ یک پوشش روی حسگر نورش گذاشته‌اند.",
      en: "The lamp is not broken; a cover sits over its light sensor.",
    });
  };

  const hlCover = hintPulse > 0 && !solved && !uncovered;

  return (
    <Scene bg="linear-gradient(180deg,#FFE9B8 0%,#FFF6DF 55%,#DCE7C8 100%)">
      {/* sun */}
      <div className="absolute" style={{ left: "6%", top: "6%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full" style={{ animation: "breathe 3s ease-in-out infinite" }}>
          <circle cx="50" cy="50" r="26" fill="#FFD154" stroke="#E8A100" strokeWidth="5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="50" y1="14" x2="50" y2="6" stroke="#E8A100" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
          ))}
        </svg>
      </div>

      {/* clouds */}
      <svg viewBox="0 0 400 80" className="absolute inset-x-0" style={{ top: "3%", width: "100%" }} aria-hidden>
        <ellipse cx="120" cy="30" rx="42" ry="16" fill="#FFFDF4" stroke="#E3D9BC" strokeWidth="3" />
        <ellipse cx="300" cy="22" rx="34" ry="13" fill="#FFFDF4" stroke="#E3D9BC" strokeWidth="3" />
      </svg>

      {/* lamp post */}
      <div className="absolute" style={{ right: "18%", top: "12%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 120 260" className="block w-full">
          {/* glow when on (behind the head, never intercepts taps) */}
          {lampOn && (
            <g className="pointer-events-none">
              <circle cx="60" cy="52" r="34" fill="#FFD154" opacity="0.35" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <line key={a} x1="60" y1="24" x2="60" y2="10" stroke="#FFC93C" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 60 52)`} opacity="0.8" />
              ))}
            </g>
          )}
          {/* post */}
          <rect x="52" y="52" width="14" height="180" rx="5" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
          <rect x="30" y="232" width="58" height="14" rx="6" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
          {/* lamp head */}
          <g onClick={tapLamp} style={{ cursor: uncovered || done ? "default" : "pointer" }}>
            <circle cx="60" cy="46" r="42" fill="transparent" />
            <path d="M38 52 q22 -34 44 0 z" fill="#78909C" stroke="#37474F" strokeWidth="4" />
            <ellipse cx="60" cy="52" rx="24" ry="9" fill={lampOn ? "#FFD154" : "#B0BEC5"} stroke="#37474F" strokeWidth="4" />
          </g>
          {/* sensor box on the post */}
          <rect x="34" y="120" width="50" height="34" rx="8" fill="#FFF7E8" stroke="#37474F" strokeWidth="4" />
          <circle cx="60" cy="137" r="9" fill={lampOn ? "#8D6E63" : "#66BB6A"} stroke="#37474F" strokeWidth="3" />
          {uncovered && <circle cx="57" cy="134" r="2.6" fill="#FFF7E8" />}
        </svg>
      </div>

      {/* cover plate (draggable) — hides the sensor */}
      {!uncovered ? (
        <div
          {...drag.bind}
          className="absolute cursor-grab touch-none"
          style={{
            right: "16.5%",
            top: "35.5%",
            width: "12%",
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            filter: hlCover ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-label={fa ? "پوشش حسگر" : "sensor cover"}
        >
          <svg viewBox="0 0 80 56" className="block w-full">
            <rect x="4" y="4" width="72" height="48" rx="10" fill="#B97A4B" stroke="#7C4A21" strokeWidth="5" />
            <line x1="14" y1="16" x2="66" y2="16" stroke="#7C4A21" strokeWidth="4" />
            <line x1="14" y1="28" x2="66" y2="28" stroke="#7C4A21" strokeWidth="4" />
            <line x1="14" y1="40" x2="66" y2="40" stroke="#7C4A21" strokeWidth="4" />
          </svg>
        </div>
      ) : (
        /* cover resting aside */
        <div className="absolute" style={{ right: "44%", top: "58%", width: "12%", transform: "rotate(-14deg)" }} aria-hidden>
          <svg viewBox="0 0 80 56" className="block w-full">
            <rect x="4" y="4" width="72" height="48" rx="10" fill="#B97A4B" stroke="#7C4A21" strokeWidth="5" />
            <line x1="14" y1="16" x2="66" y2="16" stroke="#7C4A21" strokeWidth="4" />
            <line x1="14" y1="28" x2="66" y2="28" stroke="#7C4A21" strokeWidth="4" />
            <line x1="14" y1="40" x2="66" y2="40" stroke="#7C4A21" strokeWidth="4" />
          </svg>
        </div>
      )}

      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[13%]" style={{ background: "#9CCC65", borderTop: "6px solid #7CB342" }} aria-hidden />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5A32]">
          {done
            ? fa
              ? "حسگر روز را دید و چراغ خاموش شد!"
              : "The sensor saw daylight and the lamp switched off!"
            : uncovered
              ? fa
                ? "حسگر آزاد شد؛ چراغ دارد خاموش می‌شود..."
                : "The sensor is free; the lamp is switching off..."
              : fa
                ? "پوشش روی حسگر را بکش و کنار بگذار."
                : "Drag the cover off the sensor and set it aside."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#546E7A", color: "#fff", border: "3px solid #37474F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چراغ خاموش شد!" : "Lamp off!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#546E7A", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#37474F" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
