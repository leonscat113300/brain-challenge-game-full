"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 162 — Recess Time! DOCX: عقربه ساعت را روی زمان زنگ تفریح     */
/* قرار بده و دستگیره را بکش. Two steps in order: (1) drag the clock   */
/* hand onto the sun mark (recess time, ~10:30 direction) — it snaps   */
/* and the dial turns green; (2) then pull the handle down to slide    */
/* the door open. Pulling early shakes the door (mistake).             */
/* ------------------------------------------------------------------ */

const TARGET_ANGLE = 315; /* 12 o'clock = 0°, clockwise; 315° = up-left sun mark */

export default function Level162({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angle, setAngle] = useState(135);
  const [clockSet, setClockSet] = useState(false);
  const [handDragging, setHandDragging] = useState(false);
  const [pull, setPull] = useState(0);
  const [doorShake, setDoorShake] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const handDrag = useRef(false);
  const pullStartY = useRef<number | null>(null);
  const pullMistaked = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* ---- clock hand dragging (angle around the dial center) ---- */
  const trackHand = (e: React.PointerEvent) => {
    const el = dialRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    let a = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (a < 0) a += 360;
    const diff = Math.min(Math.abs(a - TARGET_ANGLE), 360 - Math.abs(a - TARGET_ANGLE));
    if (diff < 9) {
      /* snap onto the sun mark */
      handDrag.current = false;
      setHandDragging(false);
      setAngle(TARGET_ANGLE);
      setClockSet(true);
      sfx.unlock();
      onProgress(0.5);
    } else {
      setAngle(a);
    }
  };

  const onDialDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || clockSet) return;
    handDrag.current = true;
    setHandDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    trackHand(e);
  };
  const onDialMove = (e: React.PointerEvent) => {
    if (!handDrag.current) return;
    trackHand(e);
  };
  const onDialUp = () => {
    handDrag.current = false;
    setHandDragging(false);
  };

  /* ---- door handle pulling ---- */
  const onHandleDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    pullStartY.current = e.clientY;
    pullMistaked.current = false;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onHandleMove = (e: React.PointerEvent) => {
    if (pullStartY.current === null || doneRef.current) return;
    const dy = Math.max(0, Math.min(64, e.clientY - pullStartY.current));
    if (!clockSet) {
      if (dy > 12 && !pullMistaked.current) {
        pullMistaked.current = true;
        sfx.pop();
        setDoorShake(true);
        timers.current.push(setTimeout(() => setDoorShake(false), 480));
        onMistake(lang === "fa" ? { fa: "اول عقربه را روی زنگ تفریح بگذار!", en: "Set the clock to recess time first!" } : undefined);
      }
      setPull(0);
      return;
    }
    setPull(dy);
    if (dy >= 44) {
      openDoor();
    }
  };
  const onHandleUp = () => {
    pullStartY.current = null;
    if (!doneRef.current) setPull(0);
  };

  const openDoor = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDoorOpen(true);
    setDone(true);
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(setTimeout(() => onSolved(), 1800));
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3F0FA 0%,#E4DEF2 100%)">
      {/* hallway floor */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "12%" }} aria-hidden>
        <rect x="0" y="0" width="400" height="60" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3.6" opacity="0.5" />
      </svg>

      {/* recess bell above the door (decor + rings on open) */}
      <svg viewBox="0 0 60 60" className="absolute" style={{ left: "5%", top: "4%", width: "13%", animation: doorOpen ? "wobble .4s ease-in-out 3" : undefined }} aria-hidden>
        <circle cx="30" cy="26" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
        <path d="M22 20 Q30 10 38 20 L34 34 L26 34 Z" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="30" cy="38" r="4" fill="#3B2E5A" />
      </svg>

      {/* door frame */}
      <div className="absolute" style={{ left: "28%", right: "28%", top: "17%", bottom: "10%", animation: doorShake ? "shake-hard .45s ease-in-out" : undefined }}>
        <div className="absolute inset-0 rounded-t-[26px] border-[6px] border-b-0 border-[#8C5A2B] bg-[#A97142]" />
        {/* doorway gap (revealed on open) */}
        <div className="absolute inset-x-[10%] bottom-0 top-[6%] overflow-hidden rounded-t-[20px] bg-[#FFF3D6]" style={{ opacity: doorOpen ? 1 : 0, transition: "opacity .5s ease" }}>
          {/* sunny schoolyard + waiting kids */}
          <svg viewBox="0 0 160 240" className="absolute inset-0 block h-full w-full" aria-hidden>
            <rect x="0" y="0" width="160" height="240" fill="#BEE9F7" />
            <circle cx="120" cy="46" r="26" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
            <rect x="0" y="180" width="160" height="60" fill="#9FE3B0" />
            {/* kid 1 */}
            <g style={{ animation: doorOpen ? "slide-up .6s .15s ease-out both" : undefined }}>
              <circle cx="52" cy="150" r="17" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M37 146 Q40 130 52 130 Q64 130 67 146 Q58 138 52 139 Q46 138 37 146 Z" fill="#8C5A2B" />
              <circle cx="47" cy="150" r="2.6" fill="#3B2E5A" />
              <circle cx="57" cy="150" r="2.6" fill="#3B2E5A" />
              <path d="M48 158 Q52 161 56 158" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="40" y="167" width="24" height="26" rx="9" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
            </g>
            {/* kid 2 */}
            <g style={{ animation: doorOpen ? "slide-up .6s .3s ease-out both" : undefined }}>
              <circle cx="104" cy="144" r="17" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M89 140 Q92 124 104 124 Q116 124 119 140 Q110 132 104 133 Q98 132 89 140 Z" fill="#6C4AB6" />
              <circle cx="99" cy="144" r="2.6" fill="#3B2E5A" />
              <circle cx="109" cy="144" r="2.6" fill="#3B2E5A" />
              <path d="M100 152 Q104 155 108 152" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="92" y="161" width="24" height="26" rx="9" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
            </g>
          </svg>
        </div>
        {/* door panel (slides aside on open) */}
        <div
          className="absolute inset-x-[10%] bottom-0 top-[6%] overflow-hidden rounded-t-[20px] border-[5px] border-[#3B2E5A]"
          style={{
            background: "linear-gradient(180deg,#C98A5B 0%,#B57748 100%)",
            transform: doorOpen ? "translateX(-86%)" : "translateX(0)",
            transition: "transform .8s cubic-bezier(.5,0,.3,1.2)",
          }}
        >
          {/* panels */}
          <svg viewBox="0 0 120 220" className="absolute inset-0 block h-full w-full" aria-hidden>
            <rect x="16" y="18" width="88" height="70" rx="10" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="16" y="104" width="88" height="70" rx="10" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          </svg>
          {/* draggable handle */}
          <div
            role="button"
            aria-label={lang === "fa" ? "دستگیرهٔ در" : "door handle"}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            className="absolute cursor-grab"
            style={{
              left: "8%",
              top: "58%",
              width: "26%",
              touchAction: "none",
              transform: `translateY(${pull}px)`,
              filter: hintPulse > 0 && clockSet && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              zIndex: 20,
            }}
          >
            <svg viewBox="0 0 60 70" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]">
              <rect x="8" y="6" width="44" height="24" rx="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
              <rect x="16" y="26" width="28" height="36" rx="9" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3.6" />
              <path d="M30 32 v20" stroke="#B97E0A" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* the big clock with recess sun mark */}
      <div className="absolute" style={{ left: "50%", top: "2%", transform: "translateX(-50%)", width: "25%", aspectRatio: "1", zIndex: 30 }} ref={dialRef}>
        <div
          role="button"
          aria-label={lang === "fa" ? "عقربهٔ ساعت" : "clock hand"}
          onPointerDown={onDialDown}
          onPointerMove={onDialMove}
          onPointerUp={onDialUp}
          onPointerCancel={onDialUp}
          className="absolute inset-0 cursor-grab rounded-full border-[6px] border-[#3B2E5A]"
          style={{
            background: clockSet ? "#DFF3E1" : "#FAFAFA",
            touchAction: "none",
            transition: "background .3s ease",
            filter: hintPulse > 0 && !solved && !done && !clockSet ? "drop-shadow(0 0 10px #FFD154)" : undefined,
          }}
        >
          {/* 12 ticks */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
            <div
              key={a}
              className="absolute"
              style={{ left: "50%", top: "6%", width: "3.4%", height: "9%", transformOrigin: "50% 100%", transform: `translateX(-50%) rotate(${a}deg)`, background: "#8B84A3", borderRadius: 3 }}
              aria-hidden
            />
          ))}
          {/* sun mark (recess time) */}
          <svg viewBox="0 0 40 40" className="pointer-events-none absolute" style={{ left: "10%", top: "10%", width: "26%", animation: !clockSet ? "breathe 1.6s ease-in-out infinite" : undefined }} aria-hidden>
            <circle cx="20" cy="20" r="9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <rect key={a} x="27" y="17.6" width="7" height="4.8" rx="2" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" transform={`rotate(${a} 20 20)`} />
            ))}
          </svg>
          {/* hand: pivot at dial center, 0° = up */}
          <div
            className="pointer-events-none absolute"
            style={{
              left: "47%",
              top: "17%",
              width: "6%",
              height: "33%",
              background: clockSet ? "#2FA898" : "#FF6B81",
              borderRadius: 6,
              transformOrigin: "50% 100%",
              transform: `rotate(${angle}deg)`,
              transition: handDragging ? undefined : "transform .25s ease",
            }}
            aria-hidden
          >
            <div className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#3B2E5A] bg-[#FFD154]" />
          </div>
          {/* center cap */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154]" aria-hidden />
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "6%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "زنگ تفریح! بچه‌ها دویدند بیرون" : "Recess! The kids rush out"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${18 + i * 20}%`, top: "26%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
