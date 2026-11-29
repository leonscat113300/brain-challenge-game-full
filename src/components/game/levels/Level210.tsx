"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 210 — Which Lamp Is Hotter? DOCX: کدام لامپ داغ‌تر است؟ /     */
/* مشاهده. Three lamps glow at different strengths (red 45°, green     */
/* 70°, orange 95°). A draggable thermometer reads each lamp's real    */
/* temperature when dropped next to it. Tap the hottest lamp (orange)  */
/* to win; wrong taps are mistakes.                                    */
/* ------------------------------------------------------------------ */

type LampId = "red" | "green" | "orange";

const LAMPS: Array<{ id: LampId; fa: string; en: string; color: string; halo: number; temp: number; left: number }> = [
  { id: "red", fa: "قرمز", en: "red", color: "#EF5350", halo: 16, temp: 45, left: 8 },
  { id: "green", fa: "سبز", en: "green", color: "#66BB6A", halo: 24, temp: 70, left: 40 },
  { id: "orange", fa: "نارنجی", en: "orange", color: "#FF9800", halo: 34, temp: 95, left: 72 },
];

export default function Level210({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [reading, setReading] = useState<Record<LampId, number | null>>({ red: null, green: null, orange: null });
  const [lastRead, setLastRead] = useState<LampId | null>(null);
  const [done, setDone] = useState(false);
  const [wrongLamp, setWrongLamp] = useState<LampId | null>(null);
  const thermoRef = useRef<HTMLDivElement | null>(null);
  const lampRefs = useRef<Array<HTMLDivElement | null>>([]);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const measured = Object.values(reading).filter((v) => v !== null).length;

  const pick = (id: LampId) => {
    if (solved || doneRef.current) return;
    if (id === "orange") {
      doneRef.current = true;
      sfx.unlock();
      onProgress(0.8);
      timers.current.push(setTimeout(() => sfx.sparkle(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1900)
      );
      return;
    }
    sfx.fail();
    setWrongLamp(id);
    timers.current.push(setTimeout(() => setWrongLamp(null), 700));
    onMistake({
      fa: "این لامپ داغ‌ترین نیست؛ درخشش کمتری دارد!",
      en: "This one is not the hottest — its glow is weaker!",
    });
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const t = thermoRef.current?.getBoundingClientRect();
    let hit: LampId | null = null;
    lampRefs.current.forEach((el, i) => {
      if (!el || !t) return;
      const r = el.getBoundingClientRect();
      const cx = t.left + t.width / 2;
      const cy = t.top + t.height / 2;
      if (cx >= r.left - 10 && cx <= r.right + 10 && cy >= r.top - 10 && cy <= r.bottom + 10) hit = LAMPS[i].id;
    });
    setDrag(null);
    if (hit) {
      const lamp = LAMPS.find((l) => l.id === hit)!;
      setReading((prev) => ({ ...prev, [lamp.id]: lamp.temp }));
      setLastRead(lamp.id);
      sfx.tick();
      onProgress(0.25 + measured * 0.18);
    } else {
      sfx.fail();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FDEBDD 0%,#F7E7DA 100%)">
      {/* three glowing lamps */}
      {LAMPS.map((l, i) => (
        <div
          key={l.id}
          className="absolute"
          style={{ left: `${l.left}%`, top: "8%", width: "24%" }}
        >
          <div
            ref={(el) => {
              lampRefs.current[i] = el;
            }}
            className="relative"
          >
            <button
              onClick={() => pick(l.id)}
              disabled={solved || done}
              aria-label={fa ? `لامپ ${l.fa}` : `${l.en} lamp`}
              className="relative block w-full cursor-pointer"
              style={{
                animation: wrongLamp === l.id ? "shake-hard .5s ease" : undefined,
                filter: l.id === "orange" && hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <svg viewBox="0 0 120 150" className="block w-full" aria-hidden>
                {/* halo — strength differs per lamp */}
                <circle cx="60" cy="62" r={l.halo + 18} fill={l.color} opacity="0.18" style={{ animation: "breathe 2s ease-in-out infinite" }} />
                <circle cx="60" cy="62" r={l.halo} fill={l.color} opacity="0.3" style={{ animation: "breathe 1.4s .2s ease-in-out infinite" }} />
                {/* bulb */}
                <circle cx="60" cy="62" r="26" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.2" />
                <circle cx="60" cy="62" r="15" fill={l.color} opacity="0.85" />
                <path d="M52 70 q8 6 16 0" stroke="#3B2E5A" strokeWidth="0" fill="none" />
                {/* filament */}
                <path d="M53 64 q3.5 -7 7 0 q3.5 -7 7 0" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
                {/* base */}
                <rect x="48" y="88" width="24" height="10" rx="4" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.6" />
                <rect x="52" y="98" width="16" height="8" rx="4" fill="#78909C" stroke="#3B2E5A" strokeWidth="2.4" />
                {/* stand */}
                <rect x="56" y="106" width="8" height="26" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
                <rect x="36" y="132" width="48" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="2.8" />
              </svg>
              {wrongLamp === l.id && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
                  {fa ? "نه!" : "not this!"}
                </span>
              )}
            </button>
            {/* thermometer reading bubble */}
            {reading[l.id] !== null && (
              <span
                className="absolute left-1/2 z-30 -translate-x-1/2 rounded-full px-2.5 py-1 text-xs font-black text-white"
                style={{ top: "-9%", background: "#EF5350", border: "2.5px solid #3B2E5A", whiteSpace: "nowrap", animation: "pop-in .3s ease both" }}
                aria-hidden
              >
                {num(reading[l.id]!, lang)}°
              </span>
            )}
          </div>
        </div>
      ))}

      {/* thermometer — draggable measurement tool */}
      <div
        ref={thermoRef}
        role="button"
        aria-label={fa ? "دماسنج" : "thermometer"}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute cursor-grab"
        style={{
          left: "46%",
          bottom: "7%",
          width: "8.5%",
          touchAction: "none",
          zIndex: drag ? 50 : 30,
          transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
          transition: drag ? "none" : "transform .25s ease",
          animation: drag ? undefined : "bob 2.4s ease-in-out infinite",
          filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 40 90" className="block w-full" aria-hidden>
          <rect x="12" y="4" width="16" height="74" rx="8" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="20" cy="72" r="10" fill="#EF5350" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="16.5" y="26" width="7" height="44" rx="3.5" fill="#EF5350" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1="22" y1={18 + i * 12} x2="27" y2={18 + i * 12} stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
          ))}
        </svg>
        {lastRead && (
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[9px] font-black text-[#3B2E5A]" style={{ border: "2px solid #3B2E5A", whiteSpace: "nowrap" }} aria-hidden>
            {fa ? `${num(reading[lastRead]!, lang)} درجه!` : `${reading[lastRead]}°!`}
          </span>
        )}
      </div>

      {/* measurement tip */}
      {measured === 0 && !done && (
        <div className="absolute" style={{ left: "12%", bottom: "12%" }} aria-hidden>
          <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-black text-[#3B2E5A]" style={{ border: "2.5px solid #3B2E5A", whiteSpace: "nowrap" }}>
            {fa ? "دماسنج را کنار لامپ‌ها ببر!" : "measure with the thermometer!"}
          </span>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "نارنجی داغ‌ترین بود!" : "Orange is the hottest!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
