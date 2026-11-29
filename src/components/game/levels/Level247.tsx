"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 247 — The Robot Arms. DOCX: ربات باید شکل مربع بسازد /         */
/* چهار بازوی ربات را در زاویه‌های ۹۰ درجه تنظیم کن. (چرخاندن)           */
/* A dashed square frame with a pivot arm at each corner. Each tap      */
/* rotates that arm by 90° (animated). Arms start pointing outward;     */
/* the correct orientation points each arm toward its next neighbor:    */
/* TL→0°(right), TR→90°(down), BR→180°(left), BL→270°(up). When all     */
/* four arms connect, the square lights up and the robot head pops in.  */
/* Tapping the middle body area is a mistake. Differs from L66/L89/     */
/* L120 (dial/gear rotation) — arms must all align simultaneously.      */
/* ------------------------------------------------------------------ */

const CX = [80, 260, 260, 80]; // TL, TR, BR, BL pivot x
const CY = [80, 80, 260, 260]; // pivot y
const START_ANGLES = [180, 0, 0, 180]; // outward
const TARGET = [0, 90, 180, 270];

export default function Level247({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angles, setAngles] = useState<number[]>([...START_ANGLES]);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const allCorrect = TARGET.every((t, i) => angles[i] === t);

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

  const tapArm = (i: number) => () => {
    if (solved || doneRef.current || allCorrect) return;
    const next = angles.map((a, j) => (j === i ? (a + 90) % 360 : a));
    setAngles(next);
    const ok = TARGET.every((t, j) => next[j] === t);
    if (ok) {
      sfx.chime();
      timers.current.push(setTimeout(() => sfx.coin(), 300));
      timers.current.push(setTimeout(finish, 1300));
    } else {
      sfx.tick();
      onProgress(Math.min(0.85, 0.3 + (next.filter((v, j) => v === TARGET[j]).length / 4) * 0.5));
    }
  };

  const tapBody = () => {
    if (solved || doneRef.current || allCorrect) return;
    sfx.fail();
    onMistake({
      fa: "بدنهٔ ربات را ول کن؛ گوشه‌ها را لمس کن تا بازوها بچرخند!",
      en: "Leave the robot's body alone; tap the corners to rotate the arms!",
    });
  };

  const armColor = (i: number) => (angles[i] === TARGET[i] ? "#66BB6A" : "#90A4AE");

  return (
    <Scene bg="linear-gradient(180deg,#E3F2FD 0%,#CFE3EF 100%)">
      <div className="absolute" style={{ left: "17%", top: "8%", width: "66%" }} aria-hidden>
        <svg viewBox="0 0 340 340" className="block w-full">
          {/* target square (dashed) */}
          <rect
            x="80"
            y="80"
            width="180"
            height="180"
            rx="8"
            fill={allCorrect || done ? "#E8F5E9" : "none"}
            stroke={allCorrect || done ? "#66BB6A" : "#78909C"}
            strokeWidth="6"
            strokeDasharray={allCorrect || done ? undefined : "16 12"}
            style={allCorrect || done ? { filter: "drop-shadow(0 0 10px #7CFFB2)" } : undefined}
          />
          {/* arms */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} style={{ transform: `rotate(${angles[i]}deg)`, transformOrigin: `${CX[i]}px ${CY[i]}px`, transition: "transform .38s cubic-bezier(.34,1.3,.64,1)" }}>
              <line x1={CX[i]} y1={CY[i]} x2={CX[i] + 66} y2={CY[i]} stroke={armColor(i)} strokeWidth="15" strokeLinecap="round" />
              <circle cx={CX[i] + 66} cy={CY[i]} r="12" fill={armColor(i)} stroke="#3B2E5A" strokeWidth="4" />
              <circle cx={CX[i] + 66} cy={CY[i]} r="4" fill="#3B2E5A" />
            </g>
          ))}
          {/* pivots */}
          {[0, 1, 2, 3].map((i) => (
            <circle key={`p${i}`} cx={CX[i]} cy={CY[i]} r="15" fill="#546E7A" stroke="#3B2E5A" strokeWidth="4.5" />
          ))}
          {/* robot head (center) */}
          {(allCorrect || done) && (
            <g style={{ animation: "pop-in .5s ease both", transformOrigin: "170px 170px" }}>
              <rect x="138" y="140" width="64" height="56" rx="16" fill="#FFD54F" stroke="#3B2E5A" strokeWidth="5" />
              <circle cx="158" cy="166" r="7" fill="#3B2E5A" />
              <circle cx="182" cy="166" r="7" fill="#3B2E5A" />
              <path d="M158 182 q12 10 24 0" stroke="#3B2E5A" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M170 140 v-14" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="170" cy="120" r="8" fill="#7CFFB2" stroke="#3B2E5A" strokeWidth="3.5" />
            </g>
          )}
        </svg>

        {/* corner tap zones */}
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            onClick={tapArm(i)}
            disabled={solved || done || allCorrect}
            aria-label={fa ? `بازوی گوشهٔ ${i + 1}` : `corner arm ${i + 1}`}
            className="absolute cursor-pointer rounded-full"
            style={{
              left: `${((CX[i] - 55) / 340) * 100}%`,
              top: `${((CY[i] - 55) / 340) * 100}%`,
              width: `${(110 / 340) * 100}%`,
              height: `${(110 / 340) * 100}%`,
              background: "transparent",
              border: "none",
              filter: hintPulse > 0 && !solved && !done && !allCorrect ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          />
        ))}

        {/* center body tap zone (mistake) */}
        {!allCorrect && !done && (
          <button
            onClick={tapBody}
            disabled={solved}
            aria-label={fa ? "بدنهٔ ربات" : "robot body"}
            className="absolute cursor-pointer"
            style={{ left: "40%", top: "40%", width: "20%", height: "20%", background: "transparent", border: "none" }}
          />
        )}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#456]">
          {allCorrect || done
            ? fa
              ? "مربع کامل شد؛ بازوها به هم رسیدند!"
              : "Square complete — the arms connect!"
            : fa
              ? "گوشه‌ها را لمس کن تا هر بازو رو به همسایهٔ بعدی بچرخد."
              : "Tap the corners until each arm points to its next neighbor."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FFD54F", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ربات مربع ساخت!" : "The robot built a square!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD54F", "#66BB6A", "#4DB6AC", "#FF8A65"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
