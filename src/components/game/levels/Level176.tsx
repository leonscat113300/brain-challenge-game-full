"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 176 — The Slow Class Clock. DOCX: ساعت کلاس عقب مانده است /    */
/* عقربه‌ها را روی زمان صحیح تنظیم کن. The wall clock shows 7:15 and    */
/* the schedule card says class starts at 8:00. Drag the short (hour)  */
/* and long (minute) hands by their knobs; they snap to the hour       */
/* marks. Press the golden bell button: 8:00 rings and solves, any     */
/* other time is a mistake and the clock shakes.                       */
/* ------------------------------------------------------------------ */

const HOUR_TARGET = 240; // 8 o'clock (30deg per hour)
const MINUTE_TARGET = 0; // 12 (30deg per mark)

function Hand({
  deg,
  length,
  width,
  color,
  knob,
  onDown,
  onMove,
  onUp,
  grabbing,
  glow,
}: {
  deg: number;
  length: number;
  width: number;
  color: string;
  knob: "hour" | "minute";
  onDown: (e: React.PointerEvent, knob: "hour" | "minute") => void;
  onMove: (e: React.PointerEvent) => void;
  onUp: () => void;
  grabbing: boolean;
  glow: boolean;
}) {
  return (
    <div
      role="button"
      aria-label={knob === "hour" ? "عقربهٔ ساعت" : "عقربهٔ دقیقه"}
      onPointerDown={(e) => onDown(e, knob)}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className="absolute cursor-grab"
      style={{
        left: "50%",
        bottom: "50%",
        width: width,
        height: `${length}%`,
        marginLeft: -width / 2,
        transformOrigin: "50% 100%",
        transform: `rotate(${deg}deg)`,
        touchAction: "none",
        zIndex: grabbing ? 30 : 20,
      }}
    >
      {/* shaft */}
      <div className="absolute inset-x-0" style={{ top: width / 2, bottom: "12%", borderRadius: 999, background: color, border: "2.5px solid #3B2E5A" }} />
      {/* draggable knob at the tip */}
      <div
        className="absolute rounded-full"
        style={{
          top: -6,
          left: "50%",
          marginLeft: -(width + 10) / 2,
          width: width + 10,
          height: width + 10,
          background: knob === "hour" ? "#FFD154" : "#FAFAFA",
          border: "2.5px solid #3B2E5A",
          cursor: "grab",
          filter: glow ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          touchAction: "none",
        }}
      />
      {/* center cap */}
      {knob === "minute" && <div className="absolute bottom-0 left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full border-[2.5px] border-[#3B2E5A] bg-[#FF6B81]" />}
    </div>
  );
}

export default function Level176({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  /* start slow: 7:15 */
  const [hourDeg, setHourDeg] = useState(217);
  const [minDeg, setMinDeg] = useState(90);
  const [grab, setGrab] = useState<"hour" | "minute" | null>(null);
  const [ringing, setRinging] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const clockRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const angleFromCenter = (e: React.PointerEvent) => {
    const r = clockRef.current?.getBoundingClientRect();
    if (!r) return 0;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
  };
  const norm = (d: number) => ((d % 360) + 360) % 360;

  const onHandDown = (e: React.PointerEvent, knob: "hour" | "minute") => {
    if (solved || doneRef.current || ringing) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setGrab(knob);
    sfx.pop();
  };
  const onHandMove = (e: React.PointerEvent) => {
    if (!grab) return;
    const a = angleFromCenter(e);
    if (grab === "hour") setHourDeg(a);
    else setMinDeg(a);
  };
  const onHandUp = () => {
    if (!grab) return;
    /* snap to the 12 hour/minute marks */
    if (grab === "hour") setHourDeg(Math.round(norm(hourDeg) / 30) * 30 % 360);
    else setMinDeg(Math.round(norm(minDeg) / 30) * 30 % 360);
    setGrab(null);
    if (!doneRef.current) onProgress(0.4);
  };

  const ring = () => {
    if (solved || doneRef.current || ringing) return;
    const hOk = Math.round(norm(hourDeg) / 30) * 30 % 360 === HOUR_TARGET;
    const mOk = Math.round(norm(minDeg) / 30) * 30 % 360 === MINUTE_TARGET;
    if (hOk && mOk) {
      doneRef.current = true;
      setRinging(true);
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1800)
      );
    } else {
      sfx.fail();
      setWrong(true);
      timers.current.push(setTimeout(() => setWrong(false), 500));
      onMistake(lang === "fa" ? { fa: "هنوز زمان شروع کلاس نیست!", en: "That is not the class start time yet!" } : undefined);
    }
  };

  const fa = lang === "fa";
  const digits = fa ? ["۱۲", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "۱۰", "۱۱"] : ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];

  return (
    <Scene bg="linear-gradient(180deg,#F3EAF7 0%,#E4D6F0 100%)">
      <div className="flex h-full w-full flex-col items-center justify-evenly px-3 py-1" dir="ltr">
      {/* wall clock */}
      <div
        ref={clockRef}
        className="relative shrink-0"
        style={{ height: "48%", aspectRatio: "1 / 1", animation: wrong ? "shake-hard .45s ease-in-out" : undefined }}
      >
        <svg viewBox="0 0 200 200" className="absolute inset-0 block h-full w-full" aria-hidden>
          <circle cx="100" cy="100" r="94" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="6" />
          <circle cx="100" cy="100" r="80" fill="#FFFBEF" stroke="#C9B6E8" strokeWidth="3" />
          {/* 12 tick marks */}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="100" y1="26" x2="100" y2={i % 3 === 0 ? "38" : "33"} stroke="#3B2E5A" strokeWidth={i % 3 === 0 ? 5 : 3} strokeLinecap="round" transform={`rotate(${i * 30} 100 100)`} />
          ))}
          {/* little sleeping Zzz — the clock is late */}
          {!ringing && (
            <text x="138" y="66" fontSize="17" fontWeight="900" fill="#8B84A3" transform="rotate(12 138 66)">
              z z
            </text>
          )}
        </svg>
        {/* hour numbers */}
        {digits.map((d, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const x = 50 + Math.sin(a) * 36;
          const y = 50 - Math.cos(a) * 36;
          return (
            <span
              key={i}
              className="absolute text-[#3B2E5A]"
              style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)", fontSize: "clamp(9px,2.2vw,15px)", fontWeight: 900 }}
            >
              {d}
            </span>
          );
        })}
        {/* hands */}
        <Hand deg={hourDeg} length={30} width={9} color="#6C4AB6" knob="hour" onDown={onHandDown} onMove={onHandMove} onUp={onHandUp} grabbing={grab === "hour"} glow={hintPulse > 0 && !solved} />
        <Hand deg={minDeg} length={40} width={7} color="#FF6B81" knob="minute" onDown={onHandDown} onMove={onHandMove} onUp={onHandUp} grabbing={grab === "minute"} glow={hintPulse > 0 && !solved} />
        {/* digital time once correct */}
        {done && (
          <div className="absolute inset-0 grid place-items-center" style={{ animation: "pop-in .4s ease both" }}>
            <span className="rounded-full border-[3px] border-[#3B2E5A] bg-[#4CAF50] px-3 py-1 text-lg font-black text-white" dir="ltr">
              {fa ? "۸:۰۰" : "8:00"}
            </span>
          </div>
        )}
      </div>

      {/* schedule card: the ground truth from the class timetable */}
      <div className="card-chunky relative shrink-0 bg-white px-4 py-2 text-center" style={{ minWidth: "min(46%, 200px)" }}>
        <span className="text-xs font-black text-[#6B6584]">{fa ? "برنامهٔ کلاس" : "Class schedule"}</span>
        <p className="text-base font-black text-[#3B2E5A]">
          {fa ? "شروع کلاس: " : "Class starts: "}
          <span dir="ltr">{fa ? "۸:۰۰" : "8:00"}</span>
        </p>
      </div>

      {/* golden bell button */}
      <button
        onClick={ring}
        disabled={solved || ringing}
        aria-label={fa ? "زنگ را بزن" : "ring the bell"}
        className="btn-chunky relative flex shrink-0 items-center gap-2 border-[3px] border-[#3B2E5A] bg-[#FFD154] px-5 py-2.5 text-sm font-black text-[#3B2E5A]"
        style={{ filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" style={ringing ? { animation: "wobble .5s ease-in-out" } : undefined} aria-hidden>
          <path d="M12 3 a6 6 0 0 1 6 6 v4 l2 3 H4 l2 -3 v-4 a6 6 0 0 1 6 -6 Z" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="19.5" r="2" fill="#3B2E5A" />
        </svg>
        {fa ? "زنگ را بزن!" : "Ring the bell!"}
      </button>
      </div>

      {/* ringing celebration */}
      {ringing && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "زنگ خورد! ساعت ۸:۰۰ شد." : `Ring! It is ${num(8, lang)}:00.`}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
