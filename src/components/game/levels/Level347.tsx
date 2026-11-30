"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 347 — Sunbeam Charge. DOCX: ربات فضایی خوابیده است؛ بیدارش    */
/* کن! / پنل خورشیدی را مقابل نور قرار بده تا باتری شارژ شود. (Drag)   */
/* A moon surface scene: a sleeping robot (closed eyes, floating z z z)*/
/* waits at the right; a translucent golden sunbeam shaft falls from   */
/* the top-left sun to the ground; a tilted solar panel leans on a     */
/* rock at far left. Kid DRAGS the panel freely and drops it inside    */
/* the beam (overElement hit test on an invisible drop zone). While    */
/* the panel sits in the beam, the battery meter fills 0→100% over     */
/* ~2.5s (interval); dragging it out pauses charging (value kept,      */
/* meter dims). At 100% the robot wakes (eyes open, jump, hearts) →    */
/* win. Dropping outside the beam = gentle nudge message (not a hard   */
/* mistake); tapping the sleeping robot = mistake.                     */
/* Differs from L305 (tap a rotate button to aim the panel at the sun):*/
/* free 2D positional drag + timed progressive charge with pause and   */
/* resume based on the panel's dropped position.                       */
/* ------------------------------------------------------------------ */

/** invisible drop zone across the lower sunbeam (900x460 svg coords, generous for kids) */
const ZONE = { x: 195, y: 255, w: 155, h: 117 };
const CHARGE_STEP = 20; // % per tick
const CHARGE_MS = 500; // → 100% in ~2.5s

export default function Level347({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [inBeam, setInBeam] = useState(false);
  const [battery, setBattery] = useState(0);
  const [nudge, setNudge] = useState(false);
  const [shakeRobot, setShakeRobot] = useState(false);
  const [done, setDone] = useState(false);
  const panelRef = useRef<HTMLButtonElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const batteryRef = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  };

  const drag = useDragMove((d, api) => {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    const hit = overElement(panelRef, beamRef, 26);
    setPlaced(true);
    if (hit) {
      setInBeam(true);
      setNudge(false);
      sfx.pop();
    } else {
      setInBeam(false);
      sfx.click();
      setNudge(true);
      timers.current.push(setTimeout(() => setNudge(false), 1900));
    }
  });

  // timed charging while the panel rests inside the beam (pauses on drag-out)
  useEffect(() => {
    if (solved || doneRef.current) return;
    if (!placed || !inBeam || drag.dragging) return;
    if (batteryRef.current >= 100) return;
    const iv = setInterval(() => {
      const next = Math.min(100, batteryRef.current + CHARGE_STEP);
      batteryRef.current = next;
      setBattery(next);
      sfx.coin();
      onProgress(next / 100);
      if (next >= 100) {
        clearInterval(iv); // full: stop the meter before the win sequence
        finish();
      }
    }, CHARGE_MS);
    return () => clearInterval(iv);
  }, [placed, inBeam, drag.dragging, solved, onProgress]);

  const tapRobot = () => {
    if (solved || doneRef.current) return;
    if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
    lastWrongRef.current = Date.now();
    sfx.fail();
    onMistake({
      fa: "ربات خوابیده است؛ اول باتری را شارژ کن!",
      en: "The robot is asleep; charge the battery first!",
    });
    setShakeRobot(true);
    timers.current.push(setTimeout(() => setShakeRobot(false), 500));
  };

  const charging = placed && inBeam && !drag.dragging && battery > 0 && battery < 100 && !done;
  const meterDim = (placed && !inBeam) || drag.dragging;
  const hlBeam = hintPulse > 0 && battery < 100 && !solved && !done;
  const beamOpacity = hlBeam ? 0.32 : inBeam && placed ? 0.26 : 0.16;

  return (
    <Scene bg="linear-gradient(180deg,#0B1226 0%,#182344 50%,#232C48 100%)">
      {/* twinkling stars */}
      {[
        { l: "30%", t: "6%" }, { l: "46%", t: "12%" }, { l: "58%", t: "5%" }, { l: "70%", t: "14%" },
        { l: "84%", t: "8%" }, { l: "93%", t: "18%" }, { l: "38%", t: "28%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.75, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      {/* moon scene svg */}
      <div className="absolute inset-0">
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* moon ground */}
          <rect x="0" y="372" width="900" height="88" fill="#9AA5B1" stroke="#7A8698" strokeWidth="6" />
          <ellipse cx="200" cy="405" rx="34" ry="11" fill="#8A94A2" />
          <ellipse cx="520" cy="430" rx="44" ry="13" fill="#8A94A2" />
          <ellipse cx="720" cy="400" rx="26" ry="9" fill="#8A94A2" />
          <ellipse cx="380" cy="446" rx="30" ry="10" fill="#8A94A2" />
          {/* rock the panel leans on */}
          <path d="M 42 372 Q 40 312 100 304 Q 158 310 166 372 Z" fill="#78909C" stroke="#546E7A" strokeWidth="6" />
          <circle cx="86" cy="334" r="7" fill="#6B7C8C" />
          <circle cx="126" cy="348" r="5" fill="#6B7C8C" />
          {/* sun */}
          <g transform="translate(95 78)" style={{ animation: "breathe 1.8s ease-in-out infinite" }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i * Math.PI) / 4;
              return (
                <line key={i} x1={Math.cos(a) * 44} y1={Math.sin(a) * 44} x2={Math.cos(a) * 54} y2={Math.sin(a) * 54} stroke="#FFD154" strokeWidth="5" strokeLinecap="round" />
              );
            })}
            <circle r="40" fill="#FFE28A" stroke="#E6B84C" strokeWidth="5" />
            <circle cx="-12" cy="-6" r="5.5" fill="#B9861E" />
            <circle cx="12" cy="-6" r="5.5" fill="#B9861E" />
            <path d="M -10 12 q 10 10 20 0" fill="none" stroke="#B9861E" strokeWidth="4" strokeLinecap="round" />
          </g>
          {/* translucent sunbeam shaft down to the ground */}
          <g style={{ filter: hlBeam ? "drop-shadow(0 0 14px rgba(255,209,84,.7))" : undefined }}>
            <polygon points="70,112 128,112 432,372 192,372" fill="#FFD154" opacity={beamOpacity} style={{ transition: "opacity .4s ease" }} />
            <polygon points="88,112 112,112 320,372 268,372" fill="#FFF3C4" opacity={beamOpacity * 0.55} style={{ transition: "opacity .4s ease" }} />
            <line x1="70" y1="112" x2="192" y2="372" stroke="#FFE08A" strokeWidth="3" strokeDasharray="10 12" opacity="0.55" />
            <line x1="128" y1="112" x2="432" y2="372" stroke="#FFE08A" strokeWidth="3" strokeDasharray="10 12" opacity="0.55" />
          </g>
        </svg>
      </div>

      {/* invisible drop zone inside the beam (hint ring when asked) */}
      <div
        ref={beamRef}
        className="pointer-events-none absolute"
        style={{ left: `${(ZONE.x / 900) * 100}%`, top: `${(ZONE.y / 460) * 100}%`, width: `${(ZONE.w / 900) * 100}%`, height: `${(ZONE.h / 460) * 100}%` }}
        aria-hidden
      >
        {hlBeam && (
          <div
            className="absolute"
            style={{ inset: -8, border: "4px dashed #FFD154", borderRadius: 16, animation: "pulse-ring 1.2s ease-in-out infinite" }}
          />
        )}
      </div>

      {/* battery meter chip (top-right) */}
      <div
        className="absolute z-30 flex items-center gap-2 rounded-2xl px-3 py-2"
        style={{ right: "3%", top: "5%", background: "#1B2740", border: "3px solid #26343B", opacity: meterDim && !done ? 0.55 : 1, transition: "opacity .3s ease" }}
        aria-hidden
      >
        <svg viewBox="0 0 16 24" style={{ width: 12 }} aria-hidden>
          <path d="M9 1 L3 13 L8 13 L7 23 L13 10 L8 10 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
        </svg>
        <span className="text-xs font-black text-[#E8DCCE]">{fa ? "باتری" : "Battery"}</span>
        <div style={{ width: 96, height: 16, borderRadius: 999, background: "#22304A", border: "2px solid #26343B", overflow: "hidden" }}>
          <div style={{ width: `${battery}%`, height: "100%", background: battery >= 100 ? "#7FCB8F" : "#FFD154", transition: "width .3s ease" }} />
        </div>
        <span className="text-xs font-black text-[#E8DCCE]" style={{ minWidth: 34 }}>{battery}%</span>
      </div>

      {/* solar panel (draggable) */}
      <button
        ref={panelRef}
        {...drag.bind}
        className="absolute cursor-grab active:cursor-grabbing"
        style={{
          left: "3%",
          top: "46%",
          width: "23%",
          zIndex: drag.dragging ? 30 : 20,
          transform: `translate(${drag.x}px, ${drag.y}px)`,
          touchAction: "none",
          background: "transparent",
          border: "none",
          padding: 0,
          filter: battery >= 100 ? "drop-shadow(0 0 18px rgba(127,203,143,.9))" : inBeam && placed ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : undefined,
        }}
        aria-label={fa ? "پنل خورشیدی" : "solar panel"}
        disabled={solved || done}
      >
        <svg viewBox="0 0 170 130" className="block w-full" aria-hidden>
          <line x1="70" y1="80" x2="62" y2="126" stroke="#78909C" strokeWidth="8" strokeLinecap="round" />
          <line x1="110" y1="80" x2="118" y2="126" stroke="#78909C" strokeWidth="8" strokeLinecap="round" />
          <g transform="rotate(-12 85 52)">
            <rect x="18" y="18" width="134" height="64" rx="9" fill="#4A3660" stroke="#2B2150" strokeWidth="5" />
            {[0, 1].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={24 + c * 31}
                  y={24 + r * 27}
                  width="26"
                  height="22"
                  rx="4"
                  fill={battery >= 100 ? "#7FCB8F" : "#5E6BAA"}
                  stroke="#2B2150"
                  strokeWidth="2.5"
                  style={inBeam && placed && battery < 100 ? { animation: `breathe ${0.9 + ((r + c) % 3) * 0.25}s ease-in-out infinite` } : undefined}
                />
              ))
            )}
          </g>
        </svg>
      </button>

      {/* sleeping robot */}
      <button
        onClick={tapRobot}
        disabled={solved || done}
        className="absolute"
        style={{
          right: "3.5%",
          bottom: "4.5%",
          width: "19%",
          zIndex: 15,
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "pointer",
          animation: shakeRobot ? "shake-hard .45s ease-in-out" : undefined,
          filter: done ? "drop-shadow(0 0 16px #A5D6A7)" : undefined,
        }}
        aria-label={fa ? "ربات فضایی" : "space robot"}
      >
        <svg viewBox="0 0 120 130" className="block w-full" style={done ? { animation: "pop-in .5s ease both, bob 1.1s .6s ease-in-out infinite alternate" } : undefined} aria-hidden>
          {/* zzz while asleep */}
          {!done &&
            [
              { x: 95, y: 22, s: 15, d: "0s" },
              { x: 106, y: 13, s: 11, d: ".25s" },
              { x: 114, y: 6, s: 8, d: ".5s" },
            ].map((z, i) => (
              <text key={i} x={z.x} y={z.y} fontSize={z.s} fontWeight="900" fill="#B0C4DE" style={{ animation: `bob ${1.4 + i * 0.3}s ${z.d} ease-in-out infinite` }}>
                z
              </text>
            ))}
          {/* hearts when awake */}
          {done &&
            [
              { x: 30, y: 14, d: 0 },
              { x: 58, y: 4, d: 0.4 },
              { x: 86, y: 12, d: 0.8 },
            ].map((h, i) => (
              <path
                key={i}
                d={`M ${h.x} ${h.y + 6} c -3 -6 -12 -4 -12 2 c 0 6 8 8 12 14 c 4 -6 12 -8 12 -14 c 0 -6 -9 -8 -12 -2 Z`}
                fill="#F48FB1"
                style={{ animation: `float-up 1.3s ${h.d}s ease-out infinite` }}
              />
            ))}
          {/* antenna */}
          <line x1="60" y1="12" x2="60" y2="26" stroke="#9E9E9E" strokeWidth="4" />
          <circle cx="60" cy="10" r="7" fill={done ? "#66BB6A" : "#B0BEC5"} style={done ? { animation: "breathe .8s ease-in-out infinite" } : undefined} />
          {/* head */}
          <rect x="30" y="26" width="60" height="38" rx="12" fill="#CFD8DC" stroke="#90A4AE" strokeWidth="4.5" />
          {done ? (
            <>
              <circle cx="45" cy="44" r="6" fill="#FFFFFF" stroke="#546E7A" strokeWidth="2" />
              <circle cx="75" cy="44" r="6" fill="#FFFFFF" stroke="#546E7A" strokeWidth="2" />
              <circle cx="45" cy="44" r="2.6" fill="#37474F" />
              <circle cx="75" cy="44" r="2.6" fill="#37474F" />
              <path d="M 52 54 q 8 7 16 0" fill="none" stroke="#37474F" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="37" cy="50" r="4" fill="#F8BBD0" opacity="0.85" />
              <circle cx="83" cy="50" r="4" fill="#F8BBD0" opacity="0.85" />
            </>
          ) : (
            <>
              <path d="M 39 45 q 6 6 12 0" fill="none" stroke="#546E7A" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M 69 45 q 6 6 12 0" fill="none" stroke="#546E7A" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="60" cy="55" r="3" fill="#90A4AE" />
            </>
          )}
          {/* body + chest battery showing the charge */}
          <rect x="24" y="68" width="72" height="46" rx="14" fill="#E8EAF0" stroke="#90A4AE" strokeWidth="4.5" />
          <rect x="38" y="78" width="44" height="22" rx="5" fill="#FFFFFF" stroke="#78909C" strokeWidth="3" />
          <rect x="41" y="81" width={38 * (battery / 100)} height="16" rx="3" fill={battery >= 100 ? "#66BB6A" : "#FFD154"} style={{ transition: "width .3s ease" }} />
          {/* arms + legs */}
          <rect x="14" y="74" width="10" height="26" rx="5" fill="#B0BEC5" />
          <rect x="96" y="74" width="10" height="26" rx="5" fill="#B0BEC5" />
          <rect x="34" y="114" width="14" height="12" rx="5" fill="#90A4AE" />
          <rect x="72" y="114" width="14" height="12" rx="5" fill="#90A4AE" />
        </svg>
      </button>

      {/* gentle nudge chip for near-miss drops */}
      {nudge && !done && (
        <div className="pointer-events-none absolute z-30 w-fit px-4 py-1.5" style={{ left: "50%", bottom: "13%", transform: "translateX(-50%)", background: "#2A3A55", color: "#FFE9A8", border: "3px solid #FFD154", borderRadius: 999, animation: "pop-in .3s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black">{fa ? "پنل را داخل ستون نور بگذار" : "Put the panel inside the light beam"}</span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "ربات بیدار شد؛ باتری پر شد!" : "The robot woke up; battery full!"
            : charging
              ? fa ? `باتری در حال شارژ… ${battery}%` : `Charging… ${battery}%`
              : placed && !inBeam
                ? fa ? "پنل را داخل ستون نور بگذار تا شارژ شود." : "Put the panel inside the light beam to charge."
                : fa ? "پنل خورشیدی را بکش و داخل ستون نور بگذار." : "Drag the solar panel into the sunbeam."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7FCB8F", color: "#1B2630", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "بیدار شد! 🤖" : "He's awake! 🤖"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFE28A", "#7FCB8F", "#F7B2CC", "#FFD154"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
