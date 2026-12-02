"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 345 — Dock Ring Rotation. DOCX: ایستگاه فضایی باید به زمین    */
/* متصل شود. / قطعات اتصال را بچرخان تا همه قفل‌ها روبه‌روی هم قرار    */
/* بگیرند. (چرخاندن) Earth sits left, the space station right, joined  */
/* by a dashed connection track that passes through TWO independent    */
/* rotating dock rings. Each ring carries a small triangle lock on its */
/* rim. Start: ring A's lock points WEST (must end EAST), ring B's     */
/* lock points NORTH (must end WEST). Tapping a ring turns it 90°      */
/* clockwise with a whoosh + smooth CSS transition. When A=EAST AND    */
/* B=WEST at the same moment, an energy beam flows from Earth through  */
/* the rings to the station with traveling sparks → win. Tapping an    */
/* already-aligned ring = mistake + shake (it would break the lock).   */
/* Differs from L323 (continuous dish-angle aiming at one known target */
/* + transmit button) and L326 (single pole flip logic): two separate  */
/* pieces, each rotated in 90° steps toward MUTUAL alignment.          */
/* ------------------------------------------------------------------ */

const A = { x: 330, y: 238 };
const B = { x: 575, y: 238 };
const norm = (r: number) => ((r % 360) + 360) % 360;
/** lock triangle is drawn pointing NORTH; world angle = -90 + rot */
const A_OK = 90; // EAST
const B_OK = 270; // WEST

export default function Level345({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rotA, setRotA] = useState(270); // lock pointing WEST (wrong; must reach EAST = 90)
  const [rotB, setRotB] = useState(0); // NORTH (wrong)
  const [shake, setShake] = useState<"a" | "b" | null>(null);
  const [linked, setLinked] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const aOk = norm(rotA) === A_OK;
  const bOk = norm(rotB) === B_OK;
  const beam = linked || done;

  const win = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLinked(true);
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

  const tap = (which: "a" | "b") => {
    if (solved || doneRef.current || shake) return; // rate-limited while shaking
    const aligned = which === "a" ? aOk : bOk;
    if (aligned) {
      sfx.fail();
      onMistake({
        fa: "این حلقه درست قفل شده؛ حلقهٔ دیگر را بچرخان!",
        en: "This ring is already aligned; turn the other one!",
      });
      setShake(which);
      timers.current.push(setTimeout(() => setShake(null), 500));
      return;
    }
    sfx.whoosh();
    if (which === "a") setRotA(rotA + 90);
    else setRotB(rotB + 90);
    const nA = which === "a" ? norm(rotA + 90) : norm(rotA);
    const nB = which === "b" ? norm(rotB + 90) : norm(rotB);
    onProgress(((nA === A_OK ? 1 : 0) + (nB === B_OK ? 1 : 0)) / 2);
    if (nA === A_OK && nB === B_OK) win();
  };

  const ring = (which: "a" | "b", cx: number, cy: number, rot: number, ok: boolean, label: { fa: string; en: string }) => (
    <button
      onClick={() => tap(which)}
      disabled={solved || done}
      className="absolute rounded-full"
      style={{
        left: `${(cx / 900) * 96 + 2}%`,
        top: `${(cy / 460) * 82 + 2}%`,
        width: `${(116 / 900) * 96}%`,
        aspectRatio: "1 / 1",
        transform: "translate(-50%,-50%)",
        background: "transparent",
        cursor: "pointer",
        filter: ok ? "drop-shadow(0 0 14px rgba(127,203,143,.85))" : hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        zIndex: 20,
      }}
      aria-label={fa ? label.fa : label.en}
    >
      <div className="relative h-full w-full" style={{ animation: shake === which ? "shake-hard .45s ease-in-out" : undefined }}>
        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${rot}deg)`, transition: "transform .45s cubic-bezier(.34,1.3,.64,1)" }}
        >
          <svg viewBox="0 0 120 120" className="block h-full w-full" aria-hidden>
            <circle cx="60" cy="60" r="47" fill="none" stroke="#26343B" strokeWidth="3" />
            <circle cx="60" cy="60" r="40" fill="rgba(6,10,22,.35)" stroke={ok ? "#7FCB8F" : "#FFB74D"} strokeWidth="13" />
            <circle cx="60" cy="60" r="32" fill="none" stroke="#26343B" strokeWidth="3" />
            <circle cx="43" cy="43" r="3.5" fill="#455A64" />
            <circle cx="77" cy="43" r="3.5" fill="#455A64" />
            <circle cx="43" cy="77" r="3.5" fill="#455A64" />
            <circle cx="77" cy="77" r="3.5" fill="#455A64" />
            <path d="M60 4 L70 26 L50 26 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="60" cy="60" r="14" fill="#37474F" stroke="#FFD154" strokeWidth="4" />
          </svg>
        </div>
      </div>
    </button>
  );

  return (
    <Scene bg="linear-gradient(180deg,#0B1024 0%,#1A2340 55%,#0E1528 100%)">
      <style>{`@keyframes beam-spark { 0% { transform: translateX(0); opacity: 1; } 85% { opacity: 1; } 100% { transform: translateX(514px); opacity: 0; } }`}</style>

      {/* twinkling stars */}
      {[
        { l: "8%", t: "8%" }, { l: "24%", t: "5%" }, { l: "40%", t: "10%" }, { l: "56%", t: "6%" },
        { l: "74%", t: "12%" }, { l: "90%", t: "7%" }, { l: "14%", t: "30%" }, { l: "84%", t: "34%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* Earth (cute) */}
          <g transform="translate(110 238)" style={{ filter: beam ? "drop-shadow(0 0 14px #A5D6A7)" : undefined }}>
            <circle r="78" fill="#58A6E8" stroke="#2C639A" strokeWidth="6" />
            <path d="M -52 -34 q 26 -18 52 -4 q 16 14 -8 22 q -34 10 -44 -18 Z" fill="#7FCB8F" opacity="0.9" />
            <path d="M 6 28 q 30 -10 46 8 q 6 14 -14 16 q -28 2 -32 -24 Z" fill="#7FCB8F" opacity="0.9" />
            <circle cx="-24" cy="-12" r="7" fill="#1B3A5E" />
            <circle cx="24" cy="-12" r="7" fill="#1B3A5E" />
            <path d="M -10 16 q 10 10 20 0" fill="none" stroke="#1B3A5E" strokeWidth="5" strokeLinecap="round" />
          </g>

          {/* connection track */}
          <line x1="190" y1="238" x2="704" y2="238" stroke="#5C7AB0" strokeWidth="5" strokeDasharray="14 12" opacity="0.85" />

          {/* space station */}
          <g transform="translate(0 0)" style={{ filter: beam ? "drop-shadow(0 0 14px #A5D6A7)" : undefined }}>
            <rect x="740" y="158" width="70" height="30" rx="6" fill="#5E6BAA" stroke="#3B4A7A" strokeWidth="4" />
            <line x1="764" y1="158" x2="764" y2="188" stroke="#3B4A7A" strokeWidth="3" />
            <line x1="788" y1="158" x2="788" y2="188" stroke="#3B4A7A" strokeWidth="3" />
            <rect x="722" y="200" width="140" height="76" rx="18" fill="#B0BEC5" stroke="#546E7A" strokeWidth="6" />
            <rect x="740" y="288" width="70" height="30" rx="6" fill="#5E6BAA" stroke="#3B4A7A" strokeWidth="4" />
            <line x1="764" y1="288" x2="764" y2="318" stroke="#3B4A7A" strokeWidth="3" />
            <line x1="788" y1="288" x2="788" y2="318" stroke="#3B4A7A" strokeWidth="3" />
            <circle cx="752" cy="226" r="8" fill="#FFD154" opacity="0.9" />
            <circle cx="780" cy="226" r="8" fill="#FFD154" opacity="0.9" />
            <circle cx="808" cy="226" r="8" fill="#FFD154" opacity="0.9" />
            <rect x="742" y="246" width="64" height="16" rx="7" fill="#78909C" />
            {/* dock port on the station's left side */}
            <circle cx="716" cy="238" r="12" fill="#26343B" stroke={beam ? "#7FCB8F" : "#FFD154"} strokeWidth="5" />
          </g>

          {/* energy beam when both locks align */}
          {beam && (
            <g>
              <line x1="190" y1="238" x2="704" y2="238" stroke="#FFD154" strokeWidth="8" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 10px rgba(255,209,84,.9))" }} />
              <line x1="190" y1="238" x2="704" y2="238" stroke="#FFF3C4" strokeWidth="3" strokeLinecap="round" />
              {[0, 1, 2].map((i) => (
                <g key={i} transform="translate(190 238)">
                  <circle r="7" fill="#FFE28A" stroke="#C9A227" strokeWidth="2" style={{ animation: `beam-spark 1.1s ${i * 0.35}s linear infinite` }} />
                </g>
              ))}
              <circle cx="190" cy="238" r="10" fill="#FFE28A" style={{ animation: "breathe 1s ease-in-out infinite" }} />
              <circle cx="704" cy="238" r="10" fill="#FFE28A" style={{ animation: "breathe 1s .3s ease-in-out infinite" }} />
            </g>
          )}
        </svg>
      </div>

      {/* dock rings (rotatable buttons) */}
      {ring("a", A.x, A.y, rotA, aOk, { fa: "حلقهٔ اتصال اول", en: "dock ring one" })}
      {ring("b", B.x, B.y, rotB, bOk, { fa: "حلقهٔ اتصال دوم", en: "dock ring two" })}

      {/* alignment chip with two lock dots */}
      <div className="absolute z-30 flex justify-center" style={{ left: 0, right: 0, bottom: "4.5%" }}>
        <span className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black" style={{ background: beam ? "#7FCB8F" : "#2A3A55", color: beam ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }} aria-hidden>
          {fa ? "قفل‌ها را رو به رو کن!" : "Make the locks face each other!"}
          <span className="inline-block" style={{ width: 11, height: 11, borderRadius: 999, background: aOk ? "#3E8E44" : "#54627E", border: "2px solid #26343B" }} />
          <span className="inline-block" style={{ width: 11, height: 11, borderRadius: 999, background: bOk ? "#3E8E44" : "#54627E", border: "2px solid #26343B" }} />
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "ایستگاه فضایی به زمین متصل شد!" : "The space station is connected to Earth!"
            : linked
              ? fa ? "انرژی در حال عبور است..." : "Energy is flowing..."
              : fa ? "روی حلقه‌ها بزن تا قفل‌ها روبه‌روی هم قرار بگیرند." : "Tap the rings so the locks face each other."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "اتصال برقرار شد! 🛰️" : "Docked! 🛰️"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#7FCB8F", "#FFE28A", "#5C7AB0"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
