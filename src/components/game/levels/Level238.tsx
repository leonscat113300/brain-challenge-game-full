"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 238 — Which Container?. DOCX: کدام ظرف بیشترین حجم را دارد؟ / */
/* ظرفیت ظرف‌ها را با مقایسهٔ اندازه و شکل مشخص کن؛ ظاهر پهن‌تر همیشه    */
/* به معنای حجم بیشتر نیست. (Compare — Volume)                        */
/* Three containers on a bench, each with a unit count: wide bowl = 6,*/
/* fat cube = 8, tall flask = 10 (the winner). Tap the flask → water   */
/* fills to 10 units, win. Wrong tap = mistake with an explanation.    */
/* ------------------------------------------------------------------ */

type Cid = "bowl" | "cube" | "flask";
const CONTAINERS: Array<{ id: Cid; units: number; color: string; label: { fa: string; en: string } }> = [
  { id: "bowl", units: 6, color: "#EF8A8A", label: { fa: "کاسهٔ پهن", en: "wide bowl" } },
  { id: "cube", units: 8, color: "#8BC7EE", label: { fa: "مکعب", en: "cube" } },
  { id: "flask", units: 10, color: "#B39DDB", label: { fa: "ارلن بلند", en: "tall flask" } },
];

export default function Level238({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<Cid | null>(null);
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

  const tap = (id: Cid, units: number) => () => {
    if (solved || doneRef.current || picked) return;
    if (id === "flask") {
      setPicked(id);
      sfx.whoosh();
      onProgress(0.75);
      timers.current.push(setTimeout(() => sfx.chime(), 500));
      timers.current.push(setTimeout(finish, 1400));
      return;
    }
    sfx.fail();
    setPicked(id);
    timers.current.push(setTimeout(() => setPicked(null), 500));
    onMistake({
      fa: units === 6
        ? "کاسه پهن است اما کم‌جاست؛ فقط ۶ واحد جا می‌گیرد!"
        : "مکعب بیشتر از کاسه جا دارد اما هنوز رکورددار نیست!",
      en: units === 6
        ? "The bowl looks wide but holds little — only 6 units!"
        : "The cube holds more than the bowl, but it's still not the most!",
    });
  };

  const numFa = (n: number) => (fa ? ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "۱۰"][n] : String(n));

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* shelf line */}
      <svg viewBox="0 0 400 14" preserveAspectRatio="none" className="absolute" style={{ left: 0, bottom: "22%", width: "100%", height: "4%" }} aria-hidden>
        <rect width="400" height="12" rx="4" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* containers */}
      <div className="absolute flex items-end justify-center gap-[4%]" style={{ left: "6%", bottom: "26%", width: "88%", height: "48%" }}>
        {CONTAINERS.map((c) => {
          const active = picked === c.id;
          const win = picked === "flask" && c.id === "flask";
          return (
            <button
              key={c.id}
              onClick={tap(c.id, c.units)}
              disabled={solved || done}
              aria-label={fa ? `${c.label.fa}: ${numFa(c.units)} واحد` : `${c.label.en}: ${c.units} units`}
              className="relative cursor-pointer"
              style={{
                width: "28%",
                filter: hintPulse > 0 && !solved && c.id === "flask" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                animation: active && !win ? "shake-hard .4s ease" : undefined,
              }}
            >
              {/* bowl */}
              {c.id === "bowl" && (
                <svg viewBox="0 0 120 70" className="block w-full">
                  <path d="M8 8 q52 34 104 0 L84 56 a12 12 0 0 1 -10 8 h-28 a12 12 0 0 1 -10 -8 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
                  <path d="M20 16 q40 22 80 0 L82 50 a8 8 0 0 1 -6 6 h-32 a8 8 0 0 1 -6 -6 Z" fill={win ? "#4FC3F7" : c.color} opacity={0.85} style={win ? { animation: "breathe 1s ease-in-out infinite" } : undefined} />
                  <path d="M24 28 h16 M48 24 h16 M72 28 h16" stroke="#3B2E5A" strokeWidth="2" opacity="0.4" />
                </svg>
              )}
              {/* cube */}
              {c.id === "cube" && (
                <svg viewBox="0 0 100 84" className="block w-full">
                  <rect x="10" y="8" width="80" height="70" rx="10" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
                  <rect x="16" y="36" width="68" height="36" rx="7" fill={win ? "#4FC3F7" : c.color} opacity="0.85" />
                  <path d="M16 46 h68 M16 56 h68" stroke="#3B2E5A" strokeWidth="2" opacity="0.35" />
                </svg>
              )}
              {/* flask */}
              {c.id === "flask" && (
                <svg viewBox="0 0 90 120" className="block w-full">
                  <rect x="34" y="4" width="22" height="10" rx="4" fill="#78909C" stroke="#3B2E5A" strokeWidth="3" />
                  <rect x="38" y="12" width="14" height="26" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
                  <path d="M38 38 L16 100 a10 10 0 0 0 9 14 h40 a10 10 0 0 0 9 -14 L52 38" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
                  <path d="M30 62 L20 98 a6 6 0 0 0 5 9 h40 a6 6 0 0 0 5 -9 L60 62 Z" fill={win ? "#4FC3F7" : c.color} opacity="0.85" style={win ? { animation: "breathe 1s ease-in-out infinite" } : undefined} />
                  <path d="M26 78 h12 M52 78 h12" stroke="#3B2E5A" strokeWidth="2" opacity="0.4" />
                </svg>
              )}
              {/* unit badge */}
              <div
                className="absolute flex items-center justify-center"
                style={{ left: "50%", top: "-6%", transform: "translateX(-50%)", width: "44%", background: "#fff", border: "2.5px solid #3B2E5A", borderRadius: 999 }}
                aria-hidden
              >
                <span className="text-[13px] font-black text-[#3B2E5A]">
                  {fa ? `${numFa(c.units)} واحد` : `${c.units} units`}
                </span>
              </div>
              {win && (
                <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-hidden>
                  <svg viewBox="0 0 40 30" className="w-[36%]" style={{ animation: "pop-in .4s ease both" }}>
                    <path d="M8 4 l4 9 10 1 -7 6 2 10 -9 -6 -9 6 2 -10 -7 -6 10 -1 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "12%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3B2E5A]">
          {fa ? "به ظاهر اعتماد نکن؛ عدد واحدها را مقایسه کن!" : "Don't trust the look — compare the unit counts!"}
        </p>
      </div>

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#C4B1D6" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#B39DDB", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ارلن بلند بیشترین حجم را دارد!" : "The tall flask holds the most!"}</span>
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
