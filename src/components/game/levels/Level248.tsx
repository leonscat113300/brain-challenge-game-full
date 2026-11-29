"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 248 — The Smoke Sensor. DOCX: صدای هشدار آزمایشگاه خاموش       */
/* نمی‌شود / حسگر دود را از بخار بی‌خطر دور کن و دکمه تأیید را بزن.     */
/* (جابه‌جایی) A kettle puffs harmless steam that drifts straight into   */
/* a smoke sensor mounted above it, so the alarm lamp keeps flashing.   */
/* Drag the sensor to the empty mount on the far side of the wall —     */
/* the LED calms to green, the confirm button arms, and pressing it     */
/* silences the alarm → win. Pressing confirm too early (or dropping    */
/* the sensor anywhere else) is a mistake / snap-back.                  */
/* ------------------------------------------------------------------ */

/** module-level sensor figure */
function SensorFigure({ at, calm, finished }: { at: "a" | "b"; calm: boolean; finished: boolean }) {
  return (
    <svg viewBox="0 0 90 100" className="block w-full">
      <rect x="35" y="0" width="20" height="16" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="45" cy="52" r="38" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="5" />
      <circle cx="45" cy="52" r="26" fill="#546E7A" stroke="#3B2E5A" strokeWidth="4" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <line key={a} x1="45" y1="52" x2="45" y2="30" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${a} 45 52)`} opacity="0.4" />
      ))}
      <circle
        cx="45"
        cy="52"
        r="10"
        fill={at === "b" && calm ? "#7CFFB2" : "#EF5350"}
        stroke="#0B1E24"
        strokeWidth="3"
        style={at === "a" && !finished ? { animation: "breathe .8s ease-in-out infinite", transformOrigin: "45px 52px" } : undefined}
      />
      {at === "a" && !finished && (
        <g stroke="#EF5350" strokeWidth="3.4" strokeLinecap="round" fill="none" style={{ animation: "breathe 1s ease-in-out infinite", transformOrigin: "45px 52px" }}>
          <path d="M12 30 q-8 8 0 16 M78 30 q8 8 0 16" />
        </g>
      )}
    </svg>
  );
}

export default function Level248({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [moved, setMoved] = useState(false);
  const [calm, setCalm] = useState(false);
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const sensorRef = useRef<HTMLDivElement | null>(null);
  const mountBRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const drag = useDragMove((d, api) => {
    if (doneRef.current || moved) return;
    if (d.everMoved && overElement(sensorRef, mountBRef, 18)) {
      api.reset();
      setMoved(true);
      sfx.click();
      onProgress(0.6);
      timers.current.push(
        setTimeout(() => {
          setCalm(true);
          sfx.chime();
        }, 500)
      );
      timers.current.push(setTimeout(() => setArmed(true), 1200));
      return;
    }
    api.reset();
    if (d.everMoved) {
      sfx.tick();
    }
  });

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const confirm = () => {
    if (solved || doneRef.current) return;
    if (!armed) {
      sfx.fail();
      onMistake({
        fa: "حسگر هنوز بالای بخار است! اول آن را به جای خالی دیوار ببر.",
        en: "The sensor still hangs over the steam! Move it to the empty mount first.",
      });
      return;
    }
    finish();
  };

  const highlightSensor = hintPulse > 0 && !solved && !moved;
  const highlightConfirm = hintPulse > 0 && !solved && armed && !done;

  return (
    <Scene bg="linear-gradient(180deg,#ECEFF1 0%,#DCE4E7 100%)">
      {/* wall panel */}
      <div className="absolute" style={{ left: "6%", top: "6%", width: "88%", height: "46%" }} aria-hidden>
        <svg viewBox="0 0 440 160" className="block h-full w-full">
          <rect x="0" y="0" width="440" height="160" rx="20" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="5" />
          <line x1="20" y1="34" x2="420" y2="34" stroke="#B0BEC5" strokeWidth="3" />
          <line x1="20" y1="126" x2="420" y2="126" stroke="#B0BEC5" strokeWidth="3" />
          {/* mount A plate */}
          <circle cx="110" cy="72" r="10" fill="#90A4AE" stroke="#546E7A" strokeWidth="3" />
          {/* mount B plate (empty) */}
          <circle cx="340" cy="72" r="10" fill="#ECEFF1" stroke="#546E7A" strokeWidth="3.4" strokeDasharray="6 5" />
          <text x="340" y="112" textAnchor="middle" fontSize="13" fontWeight="900" fill="#546E7A">
            {fa ? "جای خالی" : "empty mount"}
          </text>
        </svg>
      </div>

      {/* sensor at mount A (draggable) */}
      {!moved && (
        <div
          ref={sensorRef}
          {...drag.bind}
          aria-label={fa ? "حسگر دود" : "smoke sensor"}
          className="absolute cursor-grab"
          style={{ left: "20%", top: "14%", width: "13%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightSensor ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <SensorFigure at="a" calm={calm} finished={done} />
        </div>
      )}

      {/* sensor seated at mount B */}
      {moved && (
        <div className="absolute pointer-events-none" style={{ left: "72%", top: "14%", width: "13%" }} aria-hidden>
          <SensorFigure at="b" calm={calm} finished={done} />
        </div>
      )}

      {/* drop target for mount B */}
      <div ref={mountBRef} className="absolute" style={{ left: "68%", top: "8%", width: "20%", height: "30%" }} aria-hidden />

      {/* kettle with steam */}
      <div className="absolute" style={{ left: "12%", top: "56%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 130 130" className="block w-full">
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={46 + i * 16} cy={40 - i * 4} r={9 + i} fill="#ECEFF1" opacity="0.9" style={{ animation: `float-up 1.9s ${i * 0.5}s ease-out infinite`, transformOrigin: `${46 + i * 16}px 40px` }} />
          ))}
          <path d="M28 62 h74 l-8 54 a10 8 0 0 1 -10 8 h-38 a10 8 0 0 1 -10 -8 Z" fill="#E57373" stroke="#3B2E5A" strokeWidth="5" />
          <path d="M102 74 q26 4 18 26 q-4 10 -16 8" fill="none" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
          <path d="M102 74 q26 4 18 26 q-4 10 -16 8" fill="none" stroke="#EF9A9A" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="52" y="46" width="26" height="16" rx="6" fill="#C62828" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="65" cy="76" r="7" fill="#FFD54F" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* alarm lamp (top-right corner) */}
      <div className="absolute" style={{ right: "4%", top: "56%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 90 110" className="block w-full">
          <rect x="30" y="70" width="30" height="26" rx="6" fill="#78909C" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M20 70 a25 25 0 0 1 50 0 Z" fill={!calm && !done ? "#EF5350" : "#66BB6A"} stroke="#3B2E5A" strokeWidth="4.5" style={!calm && !done ? { animation: "breathe .7s ease-in-out infinite", transformOrigin: "45px 70px" } : undefined} />
          {!calm && !done && (
            <g stroke="#EF5350" strokeWidth="3.6" strokeLinecap="round" fill="none" style={{ animation: "breathe .9s ease-in-out infinite", transformOrigin: "45px 58px" }}>
              <path d="M8 50 q-10 -12 0 -24 M82 50 q10 -12 0 -24" />
            </g>
          )}
          {done && (
            <path d="M32 52 l9 9 l18 -18" stroke="#2E7D32" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "star-pop .4s ease both", transformOrigin: "45px 52px" }} />
          )}
        </svg>
      </div>

      {/* confirm button */}
      <div className="absolute" style={{ left: "40%", top: "64%", width: "26%" }} aria-hidden={false}>
        <button
          onClick={confirm}
          disabled={solved || done}
          aria-label={fa ? "دکمهٔ تأیید" : "confirm button"}
          className="btn-chunky w-full cursor-pointer px-2 py-3 text-sm font-black disabled:opacity-60"
          style={{
            background: armed ? "#66BB6A" : "#B0BEC5",
            color: armed ? "#fff" : "#546E7A",
            border: "3px solid #3B2E5A",
            filter: highlightConfirm ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            animation: armed && !done ? "pulse-ring 1.2s ease-in-out infinite" : undefined,
          }}
        >
          {fa ? "تأیید" : "confirm"}
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#546E7A]">
          {moved
            ? fa
              ? "حسگر آرام گرفت؛ حالا دکمهٔ تأیید را بزن."
              : "The sensor is calm now; press confirm."
            : fa
              ? "بخارِ کتری بی‌خطر است ولی حسگر نمی‌داند! آن را جابه‌جا کن."
              : "Kettle steam is harmless, but the sensor can't tell! Relocate it."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #2E7D32", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "هشدار خاموش شد!" : "Alarm silenced!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#FFD154", "#4DB6AC", "#EF9A9A"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
