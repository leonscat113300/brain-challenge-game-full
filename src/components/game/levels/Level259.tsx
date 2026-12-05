"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 259 — The Flat Tire. DOCX: دوچرخه‌سوار پنچر شده است / پمپ باد  */
/* را به لاستیک وصل کن و آن را باد کن. (لمس طولانی) Two ordered         */
/* phases: (1) drag the pump nozzle onto the tire valve; (2) HOLD the   */
/* pump handle (long press) — each ~0.8s of hold is one pump stroke,    */
/* three strokes fill the pressure gauge and inflate the tire; the      */
/* cyclist rides off → win. Progress persists between holds. Tapping    */
/* the bare tire = mistake.                                             */
/* ------------------------------------------------------------------ */

const STROKES_NEEDED = 3;

export default function Level259({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [attached, setAttached] = useState(false);
  const [strokes, setStrokes] = useState(0);
  const [pumping, setPumping] = useState(false);
  const [riding, setRiding] = useState(false);
  const [done, setDone] = useState(false);
  const nozzleRef = useRef<HTMLDivElement | null>(null);
  const valveRef = useRef<HTMLDivElement | null>(null);
  const strokeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";
  const strokesRef = useRef(0);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  /* pumping: hold = strokes accumulate */
  useEffect(() => {
    if (pumping && attached && !doneRef.current && !riding) {
      strokeTimer.current = setInterval(() => {
        strokesRef.current += 1;
        setStrokes(strokesRef.current);
        sfx.pop();
        if (strokesRef.current >= STROKES_NEEDED) {
          if (strokeTimer.current) clearInterval(strokeTimer.current);
          strokeTimer.current = null;
          setPumping(false);
          setRiding(true);
          onProgress(0.9);
          sfx.whoosh();
          timers.current.push(setTimeout(() => sfx.chime(), 800));
          timers.current.push(setTimeout(finish, 1800));
        }
      }, 800);
    }
    return () => {
      if (strokeTimer.current) {
        clearInterval(strokeTimer.current);
        strokeTimer.current = null;
      }
    };
  }, [pumping, attached, riding]);

  const drag = useDragMove((d, api) => {
    api.reset();
    if (doneRef.current || attached || riding) return;
    if (!d.everMoved) return;
    if (nozzleRef.current && valveRef.current && overElement(nozzleRef, valveRef, 18)) {
      setAttached(true);
      sfx.click();
      onProgress(0.45);
      timers.current.push(setTimeout(() => sfx.sparkle(), 250));
      return;
    }
    sfx.tick();
    onMistake({
      fa: "نوک سیم را روی سوختِ لاستیک بکش و رها کن!",
      en: "Drag the nozzle onto the tire valve and release!",
    });
  });

  const tapTire = () => {
    if (solved || doneRef.current || riding) return;
    sfx.fail();
    onMistake({
      fa: attached
        ? "لاستیک را نمی‌شود با دست باد کرد؛ دستگیرهٔ پمپ را نگه دار!"
        : "اول نوک پمپ را به سوخت لاستیک وصل کن!",
      en: attached
        ? "Hands can't inflate a tire; hold the pump handle down!"
        : "First attach the pump nozzle to the tire valve!",
    });
  };

  const holdStart = () => {
    if (solved || doneRef.current || !attached || riding) return;
    setPumping(true);
  };
  const holdEnd = () => {
    setPumping(false);
  };

  const highlightNozzle = hintPulse > 0 && !solved && !attached;
  const highlightHandle = hintPulse > 0 && !solved && attached && strokes < STROKES_NEEDED;

  return (
    <Scene bg="linear-gradient(180deg,#E8F5E9 0%,#DCEFE0 100%)">
      {/* cyclist + flat bike */}
      <div className="absolute" style={{ left: "10%", top: "30%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 260 170" className="block w-full" style={{ transform: riding ? "translateX(130%)" : "translateX(0)", transition: "transform 1.4s ease-in-out" }}>
          {/* rear wheel (flat until inflated) — tire, rim, spokes, hub */}
          <g style={{ transform: strokes >= STROKES_NEEDED ? undefined : "scaleY(0.9)", transformOrigin: "66px 159px", transition: "transform .4s ease" }}>
            <circle cx="66" cy="120" r="36" fill="none" stroke="#37474F" strokeWidth="7" />
            <circle cx="66" cy="120" r="27" fill="none" stroke="#90A4AE" strokeWidth="2.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="66" y1="120" x2="66" y2="93" stroke="#78909C" strokeWidth="2.5" transform={`rotate(${a} 66 120)`} />
            ))}
            <circle cx="66" cy="120" r="5" fill="#546E7A" stroke="#263238" strokeWidth="2" />
          </g>
          {/* valve (stays round while the tire squashes) */}
          <rect x="104" y="112" width="8" height="12" rx="2.5" fill="#546E7A" stroke="#263238" strokeWidth="2.5" />
          {/* front wheel — tire, rim, spokes, hub */}
          <g>
            <circle cx="196" cy="120" r="36" fill="none" stroke="#37474F" strokeWidth="7" />
            <circle cx="196" cy="120" r="27" fill="none" stroke="#90A4AE" strokeWidth="2.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="196" y1="120" x2="196" y2="93" stroke="#78909C" strokeWidth="2.5" transform={`rotate(${a} 196 120)`} />
            ))}
            <circle cx="196" cy="120" r="5" fill="#546E7A" stroke="#263238" strokeWidth="2" />
          </g>
          {/* frame: chainstay, seat stay, top tube, down tube, fork */}
          <g fill="none" strokeLinecap="round">
            <path d="M66 120 L106 76 L180 82 L128 120 Z" stroke="#EF6C00" strokeWidth="7" />
            <path d="M128 120 L182 82" stroke="#EF6C00" strokeWidth="7" />
            <path d="M182 82 L196 120" stroke="#37474F" strokeWidth="6" />
          </g>
          {/* seat, stem and handlebar */}
          <path d="M95 70 h24" stroke="#3B2E5A" strokeWidth="7" strokeLinecap="round" />
          <path d="M180 82 L184 62" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          <path d="M172 62 Q184 55 195 63" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
          {/* crank + pedals */}
          <circle cx="128" cy="120" r="5.5" fill="#546E7A" stroke="#263238" strokeWidth="2" />
          <path d="M128 120 L115 133" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="106" y="129" width="17" height="7" rx="3" fill="#F4933F" stroke="#263238" strokeWidth="2.5" />
          <path d="M128 120 L141 107" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="133" y="103" width="17" height="7" rx="3" fill="#F4933F" stroke="#263238" strokeWidth="2.5" />
          {/* cyclist: legs to pedals, leaning torso, arm on handlebar, helmeted face */}
          <g>
            <path d="M102 74 Q114 100 116 130" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M102 74 Q126 92 138 108" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
            <rect x="108" y="127" width="14" height="7" rx="3.5" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.5" />
            <rect x="131" y="104" width="14" height="7" rx="3.5" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.5" />
            <rect x="92" y="38" width="26" height="40" rx="12" fill="#4DB6AC" stroke="#3B2E5A" strokeWidth="3.5" transform="rotate(16 105 58)" />
            <path d="M112 46 Q146 42 178 60" stroke="#3B2E5A" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="114" cy="25" r="13" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
            <path d="M101 23 a13 13 0 0 1 26 0 z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
            <path d="M98 23 h32" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            <circle cx="118" cy="27" r="1.8" fill="#3B2E5A" />
            <circle cx="125" cy="27" r="1.8" fill="#3B2E5A" />
            <path d={strokes >= STROKES_NEEDED || riding ? "M116 30 q5 5 10 0" : "M117 32 q5 2 10 0"} stroke="#3B2E5A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </g>
          {/* sad sweat when flat */}
          {!riding && strokes < STROKES_NEEDED && (
            <path d="M138 8 q4 6 0 10 q-4 -4 0 -10" fill="#90CAF9" stroke="#3B2E5A" strokeWidth="2" />
          )}
        </svg>
        {/* tire tap zone (mistake) */}
        <button
          onClick={tapTire}
          disabled={solved || done}
          aria-label={fa ? "لاستیک" : "tire"}
          className="absolute cursor-pointer rounded-full"
          style={{ left: "8%", top: "52%", width: "34%", height: "46%", background: "transparent", border: "none" }}
        />
        {/* valve drop target */}
        <div ref={valveRef} className="absolute" style={{ left: "24%", top: "36%", width: "34%", height: "52%" }} aria-hidden />
      </div>

      {/* pump with hose */}
      <div className="absolute" style={{ left: "66%", top: "24%", width: "28%" }} aria-hidden>
        <svg viewBox="0 0 130 220" className="block w-full">
          {/* pump body */}
          <rect x="34" y="60" width="42" height="120" rx="10" fill="#B0BEC5" stroke="#263238" strokeWidth="4.5" />
          {/* pressure gauge */}
          <circle cx="55" cy="40" r="24" fill="#FFF" stroke="#263238" strokeWidth="4" />
          <circle cx="55" cy="40" r="24" fill="none" stroke="#E57373" strokeWidth="3" strokeDasharray="4 6" />
          {/* gauge needle */}
          <line
            x1="55"
            y1="40"
            x2="55"
            y2="20"
            stroke="#2E7D32"
            strokeWidth="4"
            strokeLinecap="round"
            transform={`rotate(${-120 + (Math.min(strokes, STROKES_NEEDED) / STROKES_NEEDED) * 240} 55 40)`}
            style={{ transition: "transform .4s ease" }}
          />
          {/* handle: compresses while pumping */}
          <g style={{ transform: pumping ? "translateY(26px)" : "translateY(0)", transition: "transform .35s ease-in-out" }}>
            <rect x="48" y="6" width="14" height="56" rx="6" fill="#78909C" stroke="#263238" strokeWidth="3.5" />
            <rect x="30" y="0" width="50" height="14" rx="7" fill="#EF6C00" stroke="#263238" strokeWidth="4" />
          </g>
          {/* hose */}
          {!attached && <path d="M76 168 q46 6 44 44" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />}
          {attached && <path d="M76 168 q30 20 -4 34" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />}
          {/* nozzle */}
          {!attached && <rect x="112" y="206" width="16" height="12" rx="4" fill="#546E7A" stroke="#263238" strokeWidth="3" />}
        </svg>

        {/* handle hold zone */}
        <button
          onPointerDown={holdStart}
          onPointerUp={holdEnd}
          onPointerLeave={holdEnd}
          onPointerCancel={holdEnd}
          disabled={solved || done || !attached || riding}
          aria-label={fa ? "دستگیرهٔ پمپ" : "pump handle"}
          className="absolute cursor-grab"
          style={{ left: "22%", top: "0%", width: "56%", height: "36%", background: "transparent", border: "none", filter: highlightHandle ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />

        {/* draggable nozzle */}
        {!attached && (
          <div
            ref={nozzleRef}
            {...drag.bind}
            aria-label={fa ? "نوک پمپ" : "pump nozzle"}
            className="absolute cursor-grab"
            style={{ left: "80%", top: "90%", width: "18%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightNozzle ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
          >
            <svg viewBox="0 0 40 34" className="block w-full">
              <path d="M0 14 q10 4 22 4" fill="none" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
              <rect x="20" y="8" width="18" height="16" rx="4" fill="#546E7A" stroke="#263238" strokeWidth="3" />
            </svg>
          </div>
        )}
      </div>

      {/* pressure strokes indicator */}
      <div className="absolute flex gap-2" style={{ left: "70%", top: "78%" }} aria-hidden>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-full"
            style={{ width: 18, height: 18, border: "3px solid #3B2E5A", background: i < strokes ? "#7CFFB2" : "#E0E0E0" }}
          />
        ))}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#4DB6AC", color: "#fff", border: "3px solid #00695C", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پنچر ترمیم شد!" : "Flat tire fixed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DB6AC", "#FFD54F", "#7CFFB2", "#EF6C00"][i]} stroke="#00695C" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
