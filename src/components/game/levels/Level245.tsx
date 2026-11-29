"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 245 — The Logic Lamps. DOCX: دستگاه سه چراغ دارد؛ همه باید     */
/* سبز شوند / دکمه‌ها را با ترتیب صحیح فشار بده؛ هر دکمه دو چراغ را     */
/* تغییر می‌دهد. (منطق) Three lamps (red=off, green=on) start as       */
/* [red, red, green]. Three buttons each flip a distinct pair of lamps */
/* (shown as a mini-diagram on the button): L flips {1,2}, M flips      */
/* {2,3}, R flips {1,3}. Pressing the button whose diagram matches the  */
/* two red lamps solves it in one press; wrong presses are legal but    */
/* count as mistakes (state stays recoverable). Tapping a lamp itself   */
/* is also a mistake. Differs from L49 (3x3 grid lights-out).           */
/* ------------------------------------------------------------------ */

/** which lamps each button flips (indices 0-2) */
const PAIRS: number[][] = [
  [0, 1],
  [1, 2],
  [0, 2],
];

export default function Level245({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [lamps, setLamps] = useState<boolean[]>([false, false, true]);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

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

  const press = (btn: number) => () => {
    if (solved || doneRef.current) return;
    const next = lamps.map((v, i) => (PAIRS[btn].includes(i) ? !v : v));
    setLamps(next);
    onProgress(0.5);
    if (next.every(Boolean)) {
      sfx.chime();
      timers.current.push(setTimeout(() => sfx.coin(), 300));
      timers.current.push(setTimeout(finish, 1300));
      return;
    }
    sfx.fail();
    onMistake({
      fa: "این دکمه چراغ‌های دیگری را عوض کرد؛ به نقش روی دکمه‌ها نگاه کن!",
      en: "That button flipped other lamps; study the diagram on each button!",
    });
  };

  const tapLamp = () => () => {
    if (solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "چراغ‌ها را نمی‌شود با دست عوض کرد؛ از دکمه‌های پایین استفاده کن!",
      en: "Lamps can't be changed by hand; use the buttons below!",
    });
  };

  const highlightBtn = hintPulse > 0 && !solved && !done ? 0 : -1; // index of the solving button

  return (
    <Scene bg="linear-gradient(180deg,#E0F7FA 0%,#CDEBE8 100%)">
      {/* device */}
      <div className="absolute" style={{ left: "14%", top: "8%", width: "72%" }} aria-hidden>
        <svg viewBox="0 0 340 210" className="block w-full">
          <rect x="8" y="8" width="324" height="194" rx="26" fill="#37474F" stroke="#263238" strokeWidth="5" />
          <rect x="22" y="20" width="296" height="80" rx="18" fill="#263238" />
          {/* lamps */}
          {[0, 1, 2].map((i) => {
            const cx = 90 + i * 80;
            const on = lamps[i];
            return (
              <g key={i} style={{ animation: on ? "breathe 1.4s ease-in-out infinite" : undefined, transformOrigin: `${cx}px 60px` }}>
                <path d={`M${cx - 26} 38 a26 22 0 0 1 52 0 l-7 22 h-38 Z`} fill={on ? "#7CFFB2" : "#EF5350"} stroke="#0B1E24" strokeWidth="4" />
                <rect x={cx - 9} y="60" width="18" height="14" rx="3" fill={on ? "#66BB6A" : "#C62828"} stroke="#0B1E24" strokeWidth="3" />
                {on && (
                  <g stroke="#7CFFB2" strokeWidth="3.4" strokeLinecap="round">
                    <path d={`M${cx - 34} 22 l-7 -7 M${cx + 34} 22 l7 -7 M${cx} 8 v-9`} />
                  </g>
                )}
              </g>
            );
          })}
          <text x="170" y="122" textAnchor="middle" fontSize="17" fontWeight="900" fill="#B0BEC5">
            {fa ? "همهٔ چراغ‌ها باید سبز شوند" : "all lamps must turn green"}
          </text>
          {/* buttons row */}
          {[0, 1, 2].map((i) => {
            const cx = 90 + i * 80;
            return (
              <g key={`b${i}`}>
                <rect x={cx - 32} y="138" width="64" height="50" rx="14" fill="#546E7A" stroke="#263238" strokeWidth="4" />
                {/* mini diagram: three lamp dots, filled = flipped by this button */}
                {[0, 1, 2].map((j) => {
                  const dx = cx - 18 + j * 18;
                  const active = PAIRS[i].includes(j);
                  return (
                    <circle key={j} cx={dx} cy={158} r="7" fill={active ? "#FFD154" : "#37474F"} stroke="#0B1E24" strokeWidth="2.5" />
                  );
                })}
                <rect x={cx - 12} y="172" width="24" height="8" rx="4" fill="#37474F" />
              </g>
            );
          })}
        </svg>

        {/* button tap zones */}
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            onClick={press(i)}
            disabled={solved || done}
            aria-label={fa ? `دکمهٔ ${i + 1}` : `button ${i + 1}`}
            className="absolute cursor-pointer rounded-2xl"
            style={{
              left: `${((90 + i * 80 - 34) / 340) * 100}%`,
              top: `${(136 / 210) * 100}%`,
              width: `${(68 / 340) * 100}%`,
              height: `${(54 / 210) * 100}%`,
              background: "transparent",
              border: "none",
              filter: highlightBtn === i ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          />
        ))}

        {/* lamp tap zones (mistake) */}
        {[0, 1, 2].map((i) => (
          <button
            key={`l${i}`}
            onClick={tapLamp()}
            disabled={solved || done || lamps[i]}
            aria-label={fa ? "چراغ" : "lamp"}
            className="absolute cursor-pointer"
            style={{
              left: `${((90 + i * 80 - 26) / 340) * 100}%`,
              top: `${(16 / 210) * 100}%`,
              width: `${(52 / 340) * 100}%`,
              height: `${(60 / 210) * 100}%`,
              background: "transparent",
              border: "none",
            }}
          />
        ))}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#37474F]">
          {fa ? "روی هر دکمه نقشِ دو چراغی که عوض می‌کند کشیده شده؛ دکمهٔ درست را فشار بده!" : "Each button shows the two lamps it flips; press the right one!"}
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
            <span className="text-sm font-black">{fa ? "منطق درست؛ همه سبز شدند!" : "Logic win — all lamps green!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#FFD154", "#4DB6AC", "#FF8A65"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
