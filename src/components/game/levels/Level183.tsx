"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 183 — Nobody Leaves for Recess. DOCX: زنگ تفریح است، اما       */
/* هیچ‌کس از کلاس بیرون نمی‌رود / ساعت را جلو ببر تا زمان زنگ تفریح     */
/* برسد. The clock shows 9:15 and the recess card says 10:30. Drag     */
/* the hands (they snap to hour marks): short → 10 (300deg), long →    */
/* 6 (180deg). Tap the recess card to confirm: correct rings the bell  */
/* and everyone runs out; wrong shakes the clock and costs a life.     */
/* ------------------------------------------------------------------ */

const HOUR_TARGET = 300; // 10 o'clock
const MINUTE_TARGET = 180; // 30 minutes → pointing down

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
      <div className="absolute inset-x-0" style={{ top: width / 2, bottom: "12%", borderRadius: 999, background: color, border: "2.5px solid #3B2E5A" }} />
      <div
        className="absolute rounded-full"
        style={{
          top: -6,
          left: "50%",
          marginLeft: -(width + 10) / 2,
          width: width + 10,
          height: width + 10,
          background: knob === "hour" ? "#FF8C42" : "#FAFAFA",
          border: "2.5px solid #3B2E5A",
          cursor: "grab",
          filter: glow ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          touchAction: "none",
        }}
      />
      {knob === "minute" && <div className="absolute bottom-0 left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full border-[2.5px] border-[#3B2E5A] bg-[#1EC8CF]" />}
    </div>
  );
}

export default function Level183({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  /* start slow: 9:15 */
  const [hourDeg, setHourDeg] = useState(285);
  const [minDeg, setMinDeg] = useState(90);
  const [grab, setGrab] = useState<"hour" | "minute" | null>(null);
  const [rung, setRung] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const clockRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const angleFromCenter = (e: React.PointerEvent) => {
    const r = clockRef.current?.getBoundingClientRect();
    if (!r) return 0;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
  };
  const norm = (d: number) => ((d % 360) + 360) % 360;

  const onHandDown = (e: React.PointerEvent, knob: "hour" | "minute") => {
    if (solved || doneRef.current || rung) return;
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
    if (grab === "hour") setHourDeg(((Math.round(norm(hourDeg) / 30) * 30) % 360 + 360) % 360);
    else setMinDeg(((Math.round(norm(minDeg) / 30) * 30) % 360 + 360) % 360);
    setGrab(null);
    if (!doneRef.current) onProgress(0.4);
  };

  const confirmRecess = () => {
    if (solved || doneRef.current || rung) return;
    const hOk = ((Math.round(norm(hourDeg) / 30) * 30) % 360 + 360) % 360 === HOUR_TARGET;
    const mOk = ((Math.round(norm(minDeg) / 30) * 30) % 360 + 360) % 360 === MINUTE_TARGET;
    if (hOk && mOk) {
      doneRef.current = true;
      setRung(true);
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.fanfare(), 800));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1900)
      );
    } else {
      sfx.fail();
      setWrong(true);
      timers.current.push(setTimeout(() => setWrong(false), 500));
      onMistake(fa ? { fa: "هنوز وقت زنگ تفریح نشده!", en: "That is not recess time yet!" } : undefined);
    }
  };

  const digits = fa ? ["۱۲", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹", "۱۰", "۱۱"] : ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];

  return (
    <Scene bg="linear-gradient(180deg,#F3EAF7 0%,#E4D6F0 100%)">
      <div className="flex h-full w-full flex-col items-center justify-evenly px-3 py-1" dir="ltr">
        {/* wall clock */}
        <div
          ref={clockRef}
          className="relative shrink-0"
          style={{ height: "46%", aspectRatio: "1 / 1", animation: wrong ? "shake-hard .45s ease-in-out" : undefined }}
        >
          <svg viewBox="0 0 200 200" className="absolute inset-0 block h-full w-full" aria-hidden>
            <circle cx="100" cy="100" r="94" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="6" />
            <circle cx="100" cy="100" r="80" fill="#FFF7EF" stroke="#F3C9B6" strokeWidth="3" />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1="100" y1="26" x2="100" y2={i % 3 === 0 ? "38" : "33"} stroke="#3B2E5A" strokeWidth={i % 3 === 0 ? 5 : 3} strokeLinecap="round" transform={`rotate(${i * 30} 100 100)`} />
            ))}
            {!rung && (
              <text x="140" y="64" fontSize="16" fontWeight="900" fill="#8B84A3" transform="rotate(12 140 64)">
                z z
              </text>
            )}
          </svg>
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
          <Hand deg={hourDeg} length={30} width={9} color="#E07A5F" knob="hour" onDown={onHandDown} onMove={onHandMove} onUp={onHandUp} grabbing={grab === "hour"} glow={hintPulse > 0 && !solved} />
          <Hand deg={minDeg} length={40} width={7} color="#FF6B81" knob="minute" onDown={onHandDown} onMove={onHandMove} onUp={onHandUp} grabbing={grab === "minute"} glow={hintPulse > 0 && !solved} />
          {done && (
            <div className="absolute inset-0 grid place-items-center" style={{ animation: "pop-in .4s ease both" }}>
              <span className="rounded-full border-[3px] border-[#3B2E5A] bg-[#4CAF50] px-3 py-1 text-lg font-black text-white" dir="ltr">
                {fa ? "۱۰:۳۰" : "10:30"}
              </span>
            </div>
          )}
        </div>

        {/* recess card doubles as the confirm button */}
        <button
          onClick={confirmRecess}
          disabled={solved || rung}
          aria-label={fa ? "کارت زنگ تفریح" : "recess card"}
          className="card-chunky relative shrink-0 bg-white px-4 py-2 text-center"
          style={{ minWidth: "min(52%, 220px)", animation: rung ? "none" : "breathe 2.2s ease-in-out infinite", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <span className="flex items-center justify-center gap-2 text-xs font-black text-[#6B6584]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
              <path d="M6 20 V8 Q6 3 12 3 Q18 3 18 8 V20" fill="none" stroke="#E07A5F" strokeWidth="2.4" strokeLinecap="round" />
              <rect x="8" y="12" width="8" height="4" rx="2" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
            {fa ? "کارت زنگ تفریح" : "Recess card"}
          </span>
          <p className="text-base font-black text-[#3B2E5A]">
            {fa ? "زنگ تفریح: " : "Recess: "}
            <span dir="ltr">{fa ? "۱۰:۳۰" : "10:30"}</span>
          </p>
          {!rung && <span className="text-[10px] font-bold text-[#8B84A3]">{fa ? "بعد از تنظیم ساعت، این کارت را لمس کن" : "set the clock, then tap this card"}</span>}
        </button>

        {/* running students appear when the bell rings */}
        {rung && (
          <div className="relative flex shrink-0 items-end gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <svg key={i} viewBox="0 0 40 44" className="block w-8" style={{ animation: `slide-up .5s ${i * 0.15}s ease both` }}>
                <circle cx="20" cy="12" r="9" fill={["#FFD9B3", "#F2C094", "#FFD9B3"][i]} stroke="#3B2E5A" strokeWidth="2.4" />
                <rect x="12" y="20" width="16" height="16" rx="7" fill={["#FF6B81", "#1EC8CF", "#4CAF50"][i]} stroke="#3B2E5A" strokeWidth="2.4" />
                <path d={`M${6 + i * 2} 30 l-4 8 M${34 - i * 2} 30 l4 8`} stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            ))}
          </div>
        )}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "زنگ تفریح! همه بیرون دویدند." : "Recess! Everyone ran outside."}</span>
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
