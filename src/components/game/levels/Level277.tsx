"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 277 — The Square Clock. DOCX: ساعت میدان شهر اشتباه است /      */
/* عقربه‌ها را با ساعت دیجیتال روی ساختمان روبه‌رو هماهنگ کن.            */
/* (چرخاندن) The analog square clock shows 7:20; the digital sign      */
/* across the street reads 03:00. Drag each hand (grab its tip; the    */
/* hand follows the pointer angle around the face) and on release it   */
/* snaps to the nearest 30°. When hour = 3 (90°) and minute = 12 (0°)  */
/* the clock chimes, a cuckoo bird pops out → win. Tapping the digital */
/* clock = mistake (it is the reference).                              */
/* Differs from L226 (pick the correct clock from options): here the   */
/* hands themselves are manipulated on one analog clock.               */
/* ------------------------------------------------------------------ */

const HOUR_TARGET = 90; /* 3 o'clock */
const MIN_TARGET = 0; /* 12 o'clock */

export default function Level277({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [hourAng, setHourAng] = useState(210); /* pointing at 7 */
  const [minAng, setMinAng] = useState(120); /* pointing at 4 */
  const [active, setActive] = useState<null | "h" | "m">(null);
  const [cuckoo, setCuckoo] = useState(false);
  const [done, setDone] = useState(false);
  const faceRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<null | "h" | "m">(null);
  const hourRef = useRef(210);
  const minRef = useRef(120);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.chime(), 400));
    timers.current.push(setTimeout(() => sfx.sparkle(), 800));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2400)
    );
  };

  const pointerAngle = (e: React.PointerEvent) => {
    const rect = faceRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    let a = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (a < 0) a += 360;
    return a;
  };

  const pickHand = (e: React.PointerEvent): "h" | "m" => {
    const rect = faceRef.current?.getBoundingClientRect();
    if (!rect) return "m";
    const half = rect.width / 2;
    const cx = rect.left + half;
    const cy = rect.top + rect.height / 2;
    const px = e.clientX;
    const py = e.clientY;
    const dir = (ang: number) => {
      const r = (ang * Math.PI) / 180;
      return { x: Math.sin(r), y: -Math.cos(r) };
    };
    const hTip = dir(hourRef.current);
    const mTip = dir(minRef.current);
    const dh = Math.hypot(px - (cx + hTip.x * half * 0.4), py - (cy + hTip.y * half * 0.4));
    const dm = Math.hypot(px - (cx + mTip.x * half * 0.62), py - (cy + mTip.y * half * 0.62));
    return dh <= dm ? "h" : "m";
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || cuckoo) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const hand = pickHand(e);
    activeRef.current = hand;
    setActive(hand);
    sfx.tick();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!activeRef.current || doneRef.current) return;
    const a = pointerAngle(e);
    if (activeRef.current === "h") {
      hourRef.current = a;
      setHourAng(a);
    } else {
      minRef.current = a;
      setMinAng(a);
    }
  };
  const onUp = () => {
    const hand = activeRef.current;
    if (!hand || doneRef.current) return;
    activeRef.current = null;
    setActive(null);
    if (hand === "h") {
      const snapped = ((Math.round(hourRef.current / 30) * 30) % 360 + 360) % 360;
      hourRef.current = snapped;
      setHourAng(snapped);
    } else {
      const snapped = ((Math.round(minRef.current / 30) * 30) % 360 + 360) % 360;
      minRef.current = snapped;
      setMinAng(snapped);
    }
    sfx.click();
    timers.current.push(
      setTimeout(() => {
        if (hourRef.current === HOUR_TARGET && minRef.current === MIN_TARGET && !doneRef.current) {
          setCuckoo(true);
          sfx.boing();
          onProgress(0.9);
          timers.current.push(setTimeout(finish, 1300));
        }
      }, 60)
    );
  };

  const tapDigital = () => {
    if (solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "ساعت دیجیتال درست است؛ عقربه‌های ساعت میدان را تنظیم کن.",
      en: "The digital clock is right; set the square clock's hands.",
    });
  };

  const grab = (hand: "h" | "m") => hintPulse > 0 && !solved && active !== hand && !cuckoo;

  return (
    <Scene bg="linear-gradient(180deg,#FFE2C2 0%,#FFF4E1 46%,#DFC9A2 100%)">
      {/* buildings backdrop */}
      <svg viewBox="0 0 400 70" className="absolute" style={{ left: 0, top: "4%", width: "100%" }} aria-hidden>
        <rect x="20" y="16" width="54" height="52" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
        <rect x="330" y="10" width="50" height="58" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
        <rect x="250" y="30" width="46" height="38" fill="#E8C89A" stroke="#B98A4E" strokeWidth="3" />
      </svg>

      {/* digital clock on the opposite building */}
      <div className="absolute" style={{ right: "4%", top: "7%", width: "30%" }} aria-hidden>
        <button
          onClick={tapDigital}
          disabled={solved || done}
          aria-label={fa ? "ساعت دیجیتال" : "digital clock"}
          className="block w-full cursor-pointer"
          style={{ background: "transparent", border: "none", padding: 0 }}
        >
          <svg viewBox="0 0 150 84" className="block w-full">
            <rect x="4" y="4" width="142" height="76" rx="12" fill="#37474F" stroke="#263238" strokeWidth="5" />
            <rect x="14" y="16" width="122" height="40" rx="8" fill="#10161A" />
            <text x="75" y="46" textAnchor="middle" fontSize="28" fontWeight="900" fill="#7CFFB2" fontFamily="monospace">
              03:00
            </text>
            <text x="75" y="72" textAnchor="middle" fontSize="12" fontWeight="900" fill="#90A4AE">
              {fa ? "ساعت روبه‌رو" : "across the street"}
            </text>
          </svg>
        </button>
      </div>

      {/* square clock tower */}
      <div
        ref={faceRef}
        className="absolute cursor-grab touch-none"
        style={{ left: "12%", top: "16%", width: "52%", touchAction: "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="application"
        aria-label={fa ? "صفحهٔ ساعت میدان" : "square clock face"}
      >
        <svg viewBox="0 0 240 240" className="block w-full">
          {/* clock body */}
          <rect x="8" y="8" width="224" height="224" rx="26" fill="#D95F43" stroke="#8C3A22" strokeWidth="7" />
          <rect x="26" y="26" width="188" height="188" rx="18" fill="#FFF3D6" stroke="#8C3A22" strokeWidth="5" />
          {/* ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const r = (i * 30 * Math.PI) / 180;
            const x1 = 120 + Math.sin(r) * 78;
            const y1 = 120 - Math.cos(r) * 78;
            const x2 = 120 + Math.sin(r) * 88;
            const y2 = 120 - Math.cos(r) * 88;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8C3A22" strokeWidth={i % 3 === 0 ? 6 : 3.5} strokeLinecap="round" />;
          })}
          {/* numbers */}
          <text x="120" y="44" textAnchor="middle" fontSize="20" fontWeight="900" fill="#8C3A22">12</text>
          <text x="204" y="127" textAnchor="middle" fontSize="20" fontWeight="900" fill="#8C3A22">3</text>
          <text x="120" y="212" textAnchor="middle" fontSize="20" fontWeight="900" fill="#8C3A22">6</text>
          <text x="36" y="127" textAnchor="middle" fontSize="20" fontWeight="900" fill="#8C3A22">9</text>
          {/* hour hand */}
          <g transform={`rotate(${hourAng} 120 120)`}>
            <line x1="120" y1="120" x2="120" y2="70" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" style={{ filter: grab("h") ? "drop-shadow(0 0 10px #FFD154)" : undefined }} />
            <circle cx="120" cy="70" r="9" fill="#5A46A0" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          {/* minute hand */}
          <g transform={`rotate(${minAng} 120 120)`}>
            <line x1="120" y1="120" x2="120" y2="42" stroke="#4E7A2E" strokeWidth="8" strokeLinecap="round" style={{ filter: grab("m") ? "drop-shadow(0 0 10px #FFD154)" : undefined }} />
            <circle cx="120" cy="42" r="7" fill="#6ABF4B" stroke="#4E7A2E" strokeWidth="3" />
          </g>
          {/* center cap */}
          <circle cx="120" cy="120" r="13" fill="#3B2E5A" stroke="#261E42" strokeWidth="4" />
          {/* cuckoo hatch */}
          <rect x="176" y="36" width="34" height="30" rx="7" fill="#8C3A22" />
          {cuckoo && (
            <g style={{ animation: "pop-in .4s ease both", transformOrigin: "193px 51px" }}>
              <circle cx="193" cy="51" r="12" fill="#6ABF4B" stroke="#4E7A2E" strokeWidth="3" />
              <circle cx="189" cy="48" r="2" fill="#263238" />
              <circle cx="197" cy="48" r="2" fill="#263238" />
              <polygon points="193,52 201,55 193,58" fill="#FFB300" />
            </g>
          )}
        </svg>
      </div>

      {/* current time readout */}
      <div className="absolute" style={{ left: "36%", top: "3.5%" }} aria-hidden>
        <div className="rounded-full px-3 py-1 text-xs font-black" style={{ background: "#8C3A22", color: "#FFF3D6", border: "3px solid #5D2717" }}>
          {fa ? "ساعت میدان: " : "Square clock: "}
          {String(Math.floor(((hourAng / 30) % 12 + 12) % 12) === 0 ? 12 : Math.round(((hourAng / 30) % 12 + 12) % 12))}
          :{String(Math.round((minAng / 30) * 5) % 60).padStart(2, "0")}
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D2717]">
          {done
            ? fa
              ? "ساعت میدان درست شد!"
              : "The square clock is fixed!"
            : cuckoo
              ? fa
                ? "کو کو! زمان درست است."
                : "Cuckoo! The time is right."
              : fa
                ? "سر هر عقربه را بگیر و بچرخان تا با ساعت دیجیتال یکی شود."
                : "Grab each hand's tip and drag it to match the digital clock."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#D95F43", color: "#fff", border: "3px solid #8C3A22", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "۳:۰۰ دقیق!" : "Exactly 3:00!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#D95F43", "#FFD54F", "#6ABF4B", "#EC407A"][i]} stroke="#8C3A22" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
