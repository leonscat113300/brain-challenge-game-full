"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 285 — The Building Shadow. DOCX: کدام ساختمان سایهٔ بیشتری     */
/* ایجاد می‌کند؟ / جهت تابش خورشید را بررسی کن و ساختمان مناسب را      */
/* انتخاب کن. (منطق) The sun sits on the left, so every shadow falls   */
/* to the right. Three buildings cast ground shadows whose lengths are */
/* proportional to their heights: the tall middle tower stretches the  */
/* longest shadow → tap it → win. Shorter-shadow taps = mistake.       */
/* Differs from L258 (height ranking) and L282 (fuel gauges): reading  */
/* cast ground shadows under a shared light direction.                 */
/* ------------------------------------------------------------------ */

type BDef = { x: number; w: number; h: number; color: string; dark: string; shadow: number; windows: number };
/* shadow = cast length as % of the whole scene width (falls to the right,
   sized to fit inside the gap before the next building) */
const BUILDINGS: BDef[] = [
  { x: 4, w: 18, h: 46, color: "#FFB74D", dark: "#B26A00", shadow: 10, windows: 3 },
  { x: 34, w: 18, h: 64, color: "#EF9A9A", dark: "#B04A42", shadow: 13.5, windows: 4 },
  { x: 66, w: 18, h: 32, color: "#A5D6A7", dark: "#5E8A56", shadow: 6.5, windows: 2 },
];

export default function Level285({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState(-1);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const tapBuilding = (i: number) => {
    if (solved || doneRef.current) return;
    const tallest = BUILDINGS.reduce((best, b, k) => (b.h > BUILDINGS[best].h ? k : best), 0);
    if (i === tallest) {
      setPicked(i);
      sfx.cheer();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.coin(), 500));
      timers.current.push(setTimeout(finish, 1200));
      return;
    }
    sfx.fail();
    onMistake({
      fa: "سایهٔ این ساختمان روی زمین کوتاه‌تر است؛ طول سایه‌ها را مقایسه کن.",
      en: "This building's ground shadow is shorter; compare the shadow lengths.",
    });
  };

  const tallestIdx = BUILDINGS.reduce((best, b, k) => (b.h > BUILDINGS[best].h ? k : best), 0);

  return (
    <Scene bg="linear-gradient(180deg,#FFE3A0 0%,#FFF1CE 52%,#C8D6B0 100%)">
      {/* sun on the left with rays */}
      <div className="absolute" style={{ left: "5%", top: "6%", width: "15%" }} aria-hidden>
        <svg viewBox="0 0 100 100" className="block w-full" style={{ animation: "breathe 3s ease-in-out infinite" }}>
          {Array.from({ length: 7 }).map((_, k) => {
            const a = -140 + k * 25;
            return <line key={k} x1="50" y1="12" x2="50" y2="2" stroke="#E8A100" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />;
          })}
          <circle cx="50" cy="50" r="24" fill="#FFD154" stroke="#E8A100" strokeWidth="5" />
        </svg>
      </div>

      {/* ground */}
      <div className="absolute inset-x-0" style={{ bottom: 0, height: "17%", background: "#9CCC65", borderTop: "6px solid #7CB342" }} aria-hidden />

      {/* buildings + shadows */}
      <div className="absolute inset-x-0" style={{ bottom: "13%", top: "14%" }}>
        {/* shadow layer (under all buildings) */}
        <div className="absolute inset-0" aria-hidden>
          {BUILDINGS.map((b, i) => (
            <div
              key={i}
              className="absolute"
              style={{
                left: `${b.x + b.w}%`,
                bottom: -12,
                width: `${b.shadow}%`,
                height: 20,
                background: "#3E4A3A",
                opacity: 0.55,
                borderRadius: 12,
                boxShadow: "inset 0 -4px 0 rgba(0,0,0,0.18)",
              }}
            />
          ))}
        </div>
        {BUILDINGS.map((b, i) => {
          const hl = hintPulse > 0 && !solved && i === tallestIdx;
          return (
            <button
              key={i}
              onClick={() => tapBuilding(i)}
              disabled={solved || done}
              aria-label={fa ? `ساختمان ${i + 1}` : `Building ${i + 1}`}
              className="absolute block cursor-pointer border-none bg-transparent p-0"
              style={{ left: `${b.x}%`, bottom: 0, width: `${b.w}%`, height: "100%", zIndex: 10, filter: hl ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
            >
              {/* body */}
              <div
                className="absolute bottom-0 w-full"
                style={{
                  height: `${b.h}%`,
                  background: b.color,
                  border: `4px solid ${b.dark}`,
                  borderRadius: "10px 10px 0 0",
                  boxShadow: picked === i ? "0 0 0 5px #FFD154" : undefined,
                }}
              >
                {/* windows */}
                <div className="flex h-full w-full flex-col items-center justify-end gap-[6%] p-[8%]">
                  {Array.from({ length: b.windows }).map((_, r) => (
                    <div key={r} className="flex w-full justify-center gap-[14%]">
                      {[0, 1].map((c) => (
                        <div key={c} className="h-[26%] w-[26%] rounded-[3px]" style={{ background: "#FFF7E8", border: `2.5px solid ${b.dark}` }} />
                      ))}
                    </div>
                  ))}
                </div>
                {/* roof */}
                <div className="absolute" style={{ left: "-6%", top: -12, width: "112%", height: 12, background: b.dark, borderRadius: 6 }} />
              </div>
              {/* shadow label under correct pick */}
              {picked === i && (
                <div className="absolute" style={{ left: "50%", bottom: -34, transform: "translateX(-50%)" }} aria-hidden>
                  <span className="whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black text-white" style={{ background: b.dark }}>
                    {fa ? "سایهٔ بلندتر!" : "Longest shadow!"}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5A32]">
          {done
            ? fa
              ? "ساختمان بلندتر، سایهٔ بلندتری می‌اندازد!"
              : "The taller building casts the longer shadow!"
            : fa
              ? "خورشید از چپ می‌تابد؛ سایه‌ها روی زمین را مقایسه کن."
              : "The sun shines from the left; compare the shadows on the ground."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#B26A00", color: "#fff", border: "3px solid #7A4700", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "سایهٔ بلندتر!" : "Longest shadow!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B26A00", "#FFD54F", "#EF9A9A", "#9CCC65"][i]} stroke="#7A4700" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
