"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 236 — The Right Gear. DOCX: کدام قطعهٔ چرخ‌دنده مناسب است؟ /   */
/* چرخ‌دنده‌ای را انتخاب کن که تعداد دندانه‌هایش با قطعهٔ مقابل هماهنگ باشد.*/
/* (Match — Teeth)                                                     */
/* The machine carries a half-gear with 6 teeth. Three loose gears     */
/* below have 5, 6 and 7 teeth. Tap the 6-tooth one → it snaps into    */
/* the socket, the machine lights up → win. Wrong tap = mistake and    */
/* that gear dims (excluded).                                          */
/* ------------------------------------------------------------------ */

function GearSVG({ teeth, color, size = "100%" }: { teeth: number; color: string; size?: string }) {
  const cx = 50, cy = 50, r = 30;
  const th = Array.from({ length: teeth }, (_, i) => {
    const a = (i * 2 * Math.PI) / teeth;
    const x1 = cx + Math.cos(a) * (r - 2);
    const y1 = cy + Math.sin(a) * (r - 2);
    const x2 = cx + Math.cos(a) * (r + 9);
    const y2 = cy + Math.sin(a) * (r + 9);
    return { x1, y1, x2, y2, a };
  });
  return (
    <svg viewBox="0 0 100 100" className="block" style={{ width: size }}>
      {th.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      ))}
      <circle cx={cx} cy={cy} r={r} fill={color} stroke="#3B2E5A" strokeWidth="3.6" />
      <circle cx={cx} cy={cy} r="9" fill="#ECEFF1" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

export default function Level236({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [wrongTaps, setWrongTaps] = useState<number[]>([]);
  const [fitted, setFitted] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  const tap = (teeth: number) => () => {
    if (solved || doneRef.current || fitted) return;
    if (teeth !== 6) {
      sfx.fail();
      if (!wrongTaps.includes(teeth)) setWrongTaps((w) => [...w, teeth]);
      onMistake({
        fa: teeth < 6 ? "کمتر از ۶ دندانه دارد؛ در سوکت لق می‌ماند!" : "بیشتر از ۶ دندانه دارد؛ جا نمی‌شود!",
        en: teeth < 6 ? "Too few teeth — it would wobble in the socket!" : "Too many teeth — it won't fit!",
      });
      return;
    }
    setFitted(true);
    sfx.pop();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.chime(), 300));
    timers.current.push(setTimeout(finish, 1300));
  };

  const options = [
    { teeth: 5, color: "#EF8A8A" },
    { teeth: 6, color: "#FFD154" },
    { teeth: 7, color: "#8BC7EE" },
  ];

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* machine body */}
      <div className="absolute" style={{ left: "14%", top: "10%", width: "72%" }} aria-hidden>
        <svg viewBox="0 0 320 170" className="block w-full">
          <rect x="10" y="10" width="300" height="150" rx="18" fill="#C9B8DA" stroke="#3B2E5A" strokeWidth="4" />
          {/* half gear socket with 6 teeth */}
          <g transform="translate(160 85)">
            {Array.from({ length: 6 }, (_, i) => {
              const a = (i * 2 * Math.PI) / 6;
              return <line key={i} x1={Math.cos(a) * 26} y1={Math.sin(a) * 26} x2={Math.cos(a) * 42} y2={Math.sin(a) * 42} stroke="#3B2E5A" strokeWidth="8" strokeLinecap="round" />;
            })}
            <circle r="28" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.6" />
            <circle r="8" fill="#2E2438" />
          </g>
          {/* status lamp */}
          <circle cx="56" cy="52" r="13" fill={fitted || done ? "#4CAF50" : "#5D5470"} stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="52" cy="48" r="4" fill={fitted || done ? "#C8F7D2" : "#7A7392"} />
          {/* label */}
          <text x="56" y="130" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
            {fa ? "سوکت: ۶ دندانه" : "socket: 6 teeth"}
          </text>
          <text x="245" y="130" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
            {fa ? "کدام جور است؟" : "which fits?"}
          </text>
        </svg>

        {/* fitted gear overlay */}
        {fitted && (
          <div className="absolute" style={{ left: "50%", top: "32.5%", width: "26%", transform: "translate(-50%,-50%) rotate(0.001deg)", animation: "pop-in .4s ease both" }} aria-hidden>
            <GearSVG teeth={6} color="#FFD154" />
          </div>
        )}
      </div>

      {/* gear tray */}
      <div className="absolute flex items-start justify-center gap-[5%]" style={{ left: "10%", bottom: "5%", width: "80%", height: "34%" }}>
        {options.map((o) => {
          const dim = wrongTaps.includes(o.teeth) || (fitted && o.teeth !== 6);
          return (
            <button
              key={o.teeth}
              onClick={tap(o.teeth)}
              disabled={solved || done || dim}
              aria-label={fa ? `چرخ‌دنده با ${o.teeth === 5 ? "۵" : o.teeth === 6 ? "۶" : "۷"} دندانه` : `gear with ${o.teeth} teeth`}
              className="cursor-pointer"
              style={{
                width: "27%",
                opacity: dim ? 0.3 : 1,
                filter: hintPulse > 0 && !solved && o.teeth === 6 && !fitted ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                transition: "opacity .3s",
              }}
            >
              <GearSVG teeth={o.teeth} color={o.color} />
            </button>
          );
        })}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "چرخ‌دنده جور شد!" : "The gear fits!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#8E24AA", "#FFD154", "#4CAF50", "#4DD0E1"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
