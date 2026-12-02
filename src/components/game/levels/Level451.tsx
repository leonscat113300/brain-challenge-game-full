"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Stopped Hand («عقربهٔ متوقف»). DOCX:                     */
/* «ساعت زمان را متوقف کرده؛ دوباره آن را به حرکت درآور!» — sweep the  */
/* stuck RED second hand one full clockwise turn. Mechanic:            */
/* Full-Sweep Restart (easy). Light mint/teal palette.                 */
/* SCENE: big cute wall clock centered (450,230) w 46%: mint case, 12  */
/* tick marks, black hour+minute hands frozen at 10:10, red second     */
/* hand stuck at 12. A progress arc (svg circle, stroke-dasharray)     */
/* around the rim fills 0→100% with the sweep. A percent readout pill  */
/* sits under the clock (450,420) via num().                           */
/* INTERACTION (drag-rotate): grab area = the whole lower half disc    */
/* of the face (finger friendly). Hand angle = pointer angle (atan2    */
/* around the clock center); cumulative CLOCKWISE degrees drive the    */
/* ring + percent live (onProgress = swept/360 capped 1, in 5% steps). */
/* Counterclockwise drag decreases progress (never below 0); releasing */
/* mid-way keeps it (NO mistake). Reaching ≥360° → sfx.tick×3 staged   */
/* then sfx.cheer, black hands wiggle, «تیک‌تاک!» tags float, badge    */
/* + confetti → onSolved ~1.7s.                                        */
/* WRONG PATH: tapping the black minute hand's tip → shake + mistake   */
/* «عقربهٔ درشت را نه؛ ثانیه‌شمارِ قرمز را بچرخان!».                    */
/* hintPulse: the red hand (grab area) pulses until solved.            */
/* KEY LAYOUT: clock center (450,230) w 46% (viewBox 200x200, square); */
/* readout (450,420).                                                  */
/* DIFFERS from L452 (tap-to-set): continuous angle tracking with      */
/* undoable cumulative progress.                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

export default function Level451({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [handRot, setHandRot] = useState(0);
  const [prog, setProg] = useState(() => (solved ? 1 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeK, setShakeK] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const clockRef = useRef<HTMLDivElement | null>(null);
  const prevAngleRef = useRef(0);
  const sweepRef = useRef(solved ? 360 : 0);
  const lastStepRef = useRef(solved ? 20 : -1);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    if (celebrate || solved) return;
    setCelebrate(true);
    setProg(1);
    onProgress(1);
    sfx.tick();
    timers.current.push(window.setTimeout(() => sfx.tick(), 160));
    timers.current.push(window.setTimeout(() => sfx.tick(), 320));
    timers.current.push(window.setTimeout(() => sfx.cheer(), 560));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  const drag = useDragMove();

  function onGrabDown(e: React.PointerEvent) {
    if (solved || celebrate) return;
    const rect = clockRef.current?.getBoundingClientRect();
    if (rect) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      prevAngleRef.current = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    }
    drag.bind.onPointerDown(e);
  }

  function onGrabMove(e: React.PointerEvent) {
    drag.bind.onPointerMove(e);
    if (!drag.dragging || celebrate || solved) return;
    const rect = clockRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ang = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    /* unwrap the raw angle into the shortest signed step */
    let delta = ang - prevAngleRef.current;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    prevAngleRef.current = ang;
    /* cumulative clockwise sweep; reversing undoes it, never below 0 */
    sweepRef.current = Math.max(0, sweepRef.current + delta);
    setHandRot(ang + 90);
    const p = Math.min(1, sweepRef.current / 360);
    setProg(p);
    if (p >= 1) {
      win();
      return;
    }
    const step = Math.floor(p * 20);
    if (step !== lastStepRef.current) {
      lastStepRef.current = step;
      onProgress(p);
    }
  }

  function tapBigHand() {
    if (solved || celebrate) return;
    setShakeK((v) => v + 1);
    wrong({ fa: "عقربهٔ درشت را نه؛ ثانیه‌شمارِ قرمز را بچرخان!", en: "Not the big hand — spin the red second hand!" });
  }

  const frozen = solved || celebrate;
  const hlGrab = hintPulse > 0 && !frozen;
  const pct = Math.round(prog * 100);
  const wiggle = celebrate ? { animation: "l451-wig .9s ease-in-out 2 both" } : undefined;

  return (
    <Scene bg="#EDF7F3">
      <style>{`
        @keyframes l451-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l451-no { 0%,100% { transform: translate(-50%, -50%) rotate(0); } 25% { transform: translate(-50%, -50%) rotate(-4deg); } 60% { transform: translate(-50%, -50%) rotate(4deg); } }
        @keyframes l451-wig { 0%,100% { transform: rotate(0); } 30% { transform: rotate(-8deg); } 65% { transform: rotate(6deg); } }
        @keyframes l451-float { 0% { transform: translate(-50%, 0) scale(.6); opacity: 0; } 25% { transform: translate(-50%, -10px) scale(1); opacity: 1; } 100% { transform: translate(-50%, -46px) scale(1); opacity: 0; } }
      `}</style>

      {/* wall scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F4FAF7" stroke="#A8D5C8" strokeWidth="7" />
          <g fill="#DCF0E9">
            <circle cx="120" cy="90" r="10" />
            <circle cx="780" cy="120" r="10" />
            <circle cx="140" cy="400" r="8" />
            <circle cx="760" cy="410" r="8" />
            <circle cx="450" cy="52" r="8" />
          </g>
        </svg>
      </div>

      {/* the big stopped clock */}
      <div
        ref={clockRef}
        className="absolute"
        style={{ left: `${pctX(450)}%`, top: `${pctY(230)}%`, width: "46%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 12, animation: shakeK > 0 ? `l451-no .5s ease ${shakeK}` : undefined }}
      >
        {/* case, ticks, progress arc (static svg) */}
        <svg viewBox="0 0 200 200" className="absolute inset-0 block h-full w-full" aria-hidden>
          <circle cx="100" cy="100" r="88" fill="#B2DFDB" stroke="#26A69A" strokeWidth="6" />
          <circle cx="100" cy="100" r="74" fill="#F7FDFC" stroke="#80CBC4" strokeWidth="3" />
          {/* progress track + live arc */}
          <circle cx="100" cy="100" r="80" fill="none" stroke="#CFE8E4" strokeWidth="8" />
          <circle
            cx="100"
            cy="100"
            r="80"
            fill="none"
            stroke={prog >= 1 ? "#7CB56B" : "#4DB6AC"}
            strokeWidth="8"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100 - prog * 100}
            transform="rotate(-90 100 100)"
          />
          {/* 12 tick marks */}
          {[...Array(12)].map((_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const r1 = i % 3 === 0 ? 60 : 63;
            const r2 = 70;
            return (
              <line
                key={`t${i}`}
                x1={100 + r1 * Math.sin(a)}
                y1={100 - r1 * Math.cos(a)}
                x2={100 + r2 * Math.sin(a)}
                y2={100 - r2 * Math.cos(a)}
                stroke="#546E7A"
                strokeWidth={i % 3 === 0 ? 5 : 3.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* frozen black hands at 10:10 (wiggle when time restarts) */}
        <div className="pointer-events-none absolute inset-0" style={{ transform: "rotate(300deg)" }} aria-hidden>
          <div className="absolute inset-0" style={wiggle}>
            <div style={{ position: "absolute", left: "50%", bottom: "50%", width: "3.4%", minWidth: 6, height: "30%", transform: "translateX(-50%)", background: "#37474F", borderRadius: 99 }} />
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0" style={{ transform: "rotate(60deg)" }} aria-hidden>
          <div className="absolute inset-0" style={{ ...wiggle, animationDelay: wiggle ? ".12s" : undefined }}>
            <div style={{ position: "absolute", left: "50%", bottom: "50%", width: "3%", minWidth: 5, height: "36%", transform: "translateX(-50%)", background: "#37474F", borderRadius: 99 }} />
          </div>
        </div>

        {/* the stuck red second hand (follows the pointer) */}
        <div className="pointer-events-none absolute inset-0" style={{ transform: `rotate(${handRot}deg)`, zIndex: 5 }} aria-hidden>
          <div style={{ position: "absolute", left: "50%", bottom: "50%", width: "2.6%", minWidth: 4, height: "38%", transform: "translateX(-50%)", background: "#E57373", borderRadius: 99 }} />
          <div style={{ position: "absolute", left: "50%", bottom: "42%", width: "2.6%", minWidth: 4, height: "9%", transform: "translateX(-50%)", background: "#E57373", borderRadius: 99 }} />
        </div>

        {/* center cap */}
        <div className="pointer-events-none absolute" style={{ left: "50%", top: "50%", width: "7%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 8 }} aria-hidden>
          <svg viewBox="0 0 20 20" className="block h-full w-full">
            <circle cx="10" cy="10" r="8" fill="#37474F" />
            <circle cx="10" cy="10" r="3.4" fill="#E57373" />
          </svg>
        </div>

        {/* invisible hit target over the black minute hand tip (wrong path) */}
        <button
          type="button"
          aria-label={fa ? "عقربهٔ درشت" : "the big hand"}
          onClick={tapBigHand}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: "81.2%", top: "32%", width: "17%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 6, cursor: frozen ? "default" : "pointer" }}
        />

        {/* grab area: whole lower half disc of the face */}
        <button
          type="button"
          aria-label={fa ? "عقربهٔ قرمز را بچرخان" : "spin the red second hand"}
          {...(frozen ? {} : drag.bind)}
          onPointerDown={onGrabDown}
          onPointerMove={onGrabMove}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: 0, top: "50%", width: "100%", height: "50%", borderRadius: "0 0 999px 999px", zIndex: 7, cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab", touchAction: "none", animation: hlGrab ? `l451-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        />
      </div>

      {/* percentage readout under the clock */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(420)}%`, transform: "translate(-50%, -50%)", zIndex: 20 }}>
        <div className="flex items-center rounded-full px-3 py-1" style={{ gap: 6, background: "#FFFDF5", border: "3px solid #4DB6AC", boxShadow: "0 2px 4px rgba(0,0,0,.12)" }} aria-label={fa ? `چرخش ${pct} درصد` : `sweep ${pct}%`}>
          <span className="text-xs font-black text-[#00695C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? `${num(pct, lang)}٪` : `${pct}%`}
          </span>
          <span className="text-[9px] font-black text-[#4DB6AC]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "چرخش" : "sweep"}
          </span>
        </div>
      </div>

      {/* floating tick-tock tags on success */}
      {celebrate &&
        (
          [
            { x: 160, y: 120, d: 0 },
            { x: 740, y: 120, d: 0.18 },
          ] as { x: number; y: number; d: number }[]
        ).map((t, i) => (
          <div key={`tt${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(t.x)}%`, top: `${pctY(t.y)}%`, zIndex: 40, animation: `l451-float 1.2s ${t.d}s ease-out both` }} aria-hidden>
            <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #4DB6AC", color: "#00695C", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "تیک‌تاک!" : "Tick-tock!"}
            </span>
          </div>
        ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3.5%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "26%", top: "92%", width: "48%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#33625A]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "عقربهٔ ثانیه‌شمار را یک دور کامل چرخاندم و ساعت دوباره تیک‌تیک کرد."
              : "I swept the second hand a full circle and the clock started ticking again."
            : fa
              ? "ساعت زمان را متوقف کرده؛ دوباره آن را به حرکت درآور!"
              : "The clock froze time; set it moving again!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زمان راه افتاد! ⏰✨" : "Time flows again! ⏰✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "12%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
