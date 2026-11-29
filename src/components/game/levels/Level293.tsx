"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 293 — The Bus Race. DOCX: کدام اتوبوس زودتر به مقصد می‌رسد؟ / */
/* مسیر کوتاه‌تر را با توجه به ایستگاه‌های مسیر انتخاب کن. (منطق)       */
/* Two lanes link the same origin and destination: the top lane is     */
/* long and wavy with 5 station dots, the bottom one is short with 2.  */
/* Tap the bus on the shorter route → it drives across and arrives     */
/* first → win. Tapping the long-route bus = mistake.                  */
/* Differs from L290 (sign-following map) and L285 (shadow logic): a   */
/* count-the-stations route comparison with a driving win animation.   */
/* ------------------------------------------------------------------ */

export default function Level293({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [riding, setRiding] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [done, setDone] = useState(false);
  const [wrongShake, setWrongShake] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const rideCorrect = () => {
    if (riding || arrived || solved || doneRef.current) return;
    setRiding(true);
    sfx.whoosh();
    onProgress(0.5);
    timers.current.push(setTimeout(() => sfx.chime(), 1500));
    timers.current.push(setTimeout(() => sfx.sparkle(), 2700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 3200));
    timers.current.push(
      setTimeout(() => {
        setArrived(true);
        onProgress(1);
        setDone(true);
        onSolved();
      }, 3300)
    );
  };

  const rideWrong = () => {
    if (riding || arrived || solved || doneRef.current) return;
    sfx.fail();
    setWrongShake((w) => w + 1);
    onMistake({
      fa: "این مسیر پیچ‌وخم و ایستگاه‌های بیشتری دارد؛ مسیر کوتاه‌تر را انتخاب کن.",
      en: "This route has more twists and stops; choose the shorter one.",
    });
  };

  const hlBottomBus = hintPulse > 0 && !solved && !riding && !arrived;

  return (
    <Scene bg="linear-gradient(180deg,#EAF6EA 0%,#DFF0E0 55%,#CFE5CE 100%)">
      {/* sun + clouds (decor) */}
      <svg viewBox="0 0 400 70" className="absolute inset-x-0" style={{ top: 0, width: "100%" }} aria-hidden>
        <circle cx="352" cy="30" r="20" fill="#FFF176" stroke="#F9A825" strokeWidth="4" />
        <ellipse cx="110" cy="24" rx="46" ry="16" fill="#FFFFFF" opacity="0.9" />
        <ellipse cx="220" cy="34" rx="38" ry="13" fill="#FFFFFF" opacity="0.8" />
      </svg>

      {/* origin pole */}
      <div className="absolute" style={{ left: "4%", top: "34%", width: "8%" }} aria-hidden>
        <svg viewBox="0 0 60 110" className="block w-full">
          <rect x="26" y="6" width="8" height="96" rx="4" fill="#8D6E63" />
          <circle cx="30" cy="10" r="9" fill="#FFD154" stroke="#C99700" strokeWidth="3" />
          <rect x="14" y="88" width="32" height="10" rx="4" fill="#6D4C41" />
        </svg>
        <span className="absolute left-1/2 top-[92%] -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-[#6B5B4A]" style={{ border: "2px solid #D9C9A8" }}>
          {fa ? "مبدأ" : "START"}
        </span>
      </div>

      {/* destination house */}
      <div className="absolute" style={{ right: "2%", top: "30%", width: "15%" }} aria-hidden>
        <svg viewBox="0 0 90 110" className="block w-full">
          <rect x="8" y="52" width="58" height="52" rx="8" fill="#FFB74D" stroke="#C98A2C" strokeWidth="4" />
          <path d="M4 54 L37 26 L70 54 Z" fill="#FF8A65" stroke="#C98A2C" strokeWidth="4" />
          <rect x="26" y="66" width="22" height="38" rx="5" fill="#FFE3B3" stroke="#C98A2C" strokeWidth="3" />
        </svg>
        <span className="absolute left-1/2 top-[95%] -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-1.5 py-0.5 text-[10px] font-black text-[#6B5B4A]" style={{ border: "2px solid #D9C9A8" }}>
          {fa ? "مقصد" : "FINISH"}
        </span>
        {arrived && (
          <div className="absolute" style={{ right: "8%", top: "-30%", width: "26%", animation: "pop-in .4s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 40"><path d="M20 4 l4.5 9 10 1.5 -7 7 1.6 10 -9.1 -4.8 -9.1 4.8 1.6 -10 -7 -7 10 -1.5 z" fill="#FFD54F" stroke="#B07B00" strokeWidth="2.5" /></svg>
          </div>
        )}
      </div>

      {/* lanes */}
      <svg viewBox="0 0 400 260" className="absolute inset-x-0" style={{ top: "12%", width: "100%", height: "62%" }} aria-hidden>
        {/* top wavy lane (5 stops) */}
        <path d="M70 90 C 120 55, 160 115, 210 85 C 250 62, 290 108, 330 90" fill="none" stroke="#FF8A65" strokeWidth="8" strokeDasharray="15 12" strokeLinecap="round" opacity="0.9" />
        {[{ x: 112, y: 74 }, { x: 156, y: 102 }, { x: 206, y: 84 }, { x: 252, y: 82 }, { x: 302, y: 92 }].map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="10" fill="#FFF3E0" stroke="#FF8A65" strokeWidth="4" />
            <circle cx={p.x} cy={p.y} r="4" fill="#FF8A65" />
          </g>
        ))}
        {/* bottom short lane (2 stops) */}
        <path d="M70 178 C 150 162, 240 196, 330 178" fill="none" stroke="#43A047" strokeWidth="8" strokeDasharray="15 12" strokeLinecap="round" opacity="0.95" />
        {[{ x: 160, y: 172 }, { x: 252, y: 184 }].map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="10" fill="#E8F5E9" stroke="#43A047" strokeWidth="4" />
            <circle cx={p.x} cy={p.y} r="4" fill="#43A047" />
          </g>
        ))}
        {/* shared origin + destination nodes */}
        <circle cx="70" cy="134" r="12" fill="#6D4C41" />
        <circle cx="70" cy="134" r="5" fill="#FFF3E0" />
        <circle cx="330" cy="134" r="12" fill="#6D4C41" />
        <circle cx="330" cy="134" r="5" fill="#FFF3E0" />
        {/* connectors into the shared nodes */}
        <path d="M70 90 L70 134 M330 90 L330 134 M70 178 L70 134 M330 178 L330 134" fill="none" stroke="#A1887F" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      </svg>

      {/* top bus (long route) */}
      <div key={wrongShake} className="absolute" style={{ left: "9%", top: "20%", width: "17%", transform: "translateX(-50%)", animation: wrongShake > 0 ? "shake-hard .4s ease" : undefined }}>
        <button onClick={rideWrong} disabled={riding || arrived || solved} aria-label={fa ? "اتوبوس مسیر بالا" : "top-route bus"} className="relative block w-full cursor-pointer border-none bg-transparent p-0">
          <BusSvg body="#FF8A65" dark="#C0563B" />
        </button>
      </div>

      {/* bottom bus (short route) — correct */}
      <div
        className="absolute"
        style={{
          left: riding || arrived ? "74%" : "9%",
          top: "42%",
          width: "17%",
          transform: "translateX(-50%)",
          transition: "left 2.8s ease-in-out",
        }}
      >
        <button
          onClick={rideCorrect}
          disabled={riding || arrived || solved}
          aria-label={fa ? "اتوبوس مسیر پایین" : "bottom-route bus"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hlBottomBus ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <div style={{ animation: riding && !arrived ? "bob .5s ease-in-out infinite alternate" : undefined }}>
            <BusSvg body="#66BB6A" dark="#3E8E41" />
          </div>
          {riding && !arrived && [0, 1, 2].map((i) => (
            <div key={i} className="pointer-events-none absolute" style={{ left: `${-10 - i * 4}%`, top: "52%", width: "14%", animation: `confetti-fall ${0.9 + i * 0.2}s ${i * 0.15}s linear infinite`, opacity: 0.6 }} aria-hidden>
              <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#CFD8DC" /></svg>
            </div>
          ))}
        </button>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E5B4E]">
          {done
            ? fa ? "اتوبوس سبز زودتر رسید!" : "The green bus arrived first!"
            : riding
              ? fa ? "اتوبوس سبز در راه است..." : "The green bus is on its way..."
              : fa ? "مسیرها را دنبال کن و ایستگاه‌ها را بشمار." : "Follow the routes and count the stations."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#3E8E41", color: "#fff", border: "3px solid #2C6B2F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "مسیر کوتاه‌تر برد!" : "The short route wins!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#66BB6A", "#FFD54F", "#FF8A65", "#43A047"][i]} stroke="#2C6B2F" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function BusSvg({ body, dark }: { body: string; dark: string }) {
  return (
    <svg viewBox="0 0 120 64" className="block w-full">
      <rect x="4" y="10" width="106" height="40" rx="12" fill={body} stroke={dark} strokeWidth="4" />
      <rect x="14" y="18" width="22" height="14" rx="4" fill="#E3F2FD" stroke={dark} strokeWidth="3" />
      <rect x="42" y="18" width="22" height="14" rx="4" fill="#E3F2FD" stroke={dark} strokeWidth="3" />
      <rect x="70" y="18" width="22" height="14" rx="4" fill="#E3F2FD" stroke={dark} strokeWidth="3" />
      <rect x="96" y="22" width="14" height="8" rx="3" fill="#FFF59D" stroke={dark} strokeWidth="2.5" />
      <circle cx="28" cy="52" r="9" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
      <circle cx="90" cy="52" r="9" fill="#4E342E" stroke="#2E1B15" strokeWidth="3" />
      <circle cx="28" cy="52" r="3" fill="#BDBDBD" />
      <circle cx="90" cy="52" r="3" fill="#BDBDBD" />
    </svg>
  );
}
