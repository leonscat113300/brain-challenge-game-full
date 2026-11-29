"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 233 — Robot Bridge. DOCX: ربات باید از روی پل عبور کند. /      */
/* قطعات فلزی را زیر پل قرار بده تا استحکام آن افزایش پیدا کند.         */
/* (Build — Bridge)                                                    */
/* A robot stands on the left cliff; a wooden deck spans the gap but   */
/* sags — three support slots under it are empty. Three metal beams    */
/* sit in a crate at the bottom. Drag each beam into a slot; when all  */
/* three are in, the bridge stiffens and the robot crosses. Dropping   */
/* a beam outside the slots = mistake. Tapping the robot early =       */
/* mistake ("the bridge is too weak!").                                */
/* ------------------------------------------------------------------ */

const SLOT_X = ["26%", "44%", "62%"];

export default function Level233({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState([false, false, false]); // filled slots
  const [used, setUsed] = useState([false, false, false]); // consumed beams (by beam index)
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [crossing, setCrossing] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const beamRefs = [useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null)];
  const slotRefs = [useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null), useRef<HTMLDivElement | null>(null)];
  const robotRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<HTMLDivElement | null>(null);

  const placedCount = placed.filter(Boolean).length;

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
      }, 2000)
    );
  };

  const cross = (p = placed) => {
    if (p.every(Boolean)) {
      onProgress(0.9);
      sfx.whoosh();
      timers.current.push(setTimeout(() => setCrossing(true), 250));
      timers.current.push(setTimeout(() => finish(), 1500));
    }
  };

  const beamHooks = [useDragMove(), useDragMove(), useDragMove()];

  const onBeamUp = (i: number) => () => {
    if (!beamHooks[i].dragging) return;
    const h = beamHooks[i];
    if (h.everMoved && beamRefs[i].current) {
      // find a free slot whose rect contains the beam center
      let hit = -1;
      for (let s = 0; s < 3; s++) {
        if (placed[s]) continue;
        const r = slotRefs[s].current?.getBoundingClientRect();
        const b = beamRefs[i].current?.getBoundingClientRect();
        if (!r || !b) continue;
        const cx = b.left + b.width / 2;
        const cy = b.top + b.height / 2;
        if (cx >= r.left - 14 && cx <= r.right + 14 && cy >= r.top - 14 && cy <= r.bottom + 14) {
          hit = s;
          break;
        }
      }
      if (hit >= 0) {
        const next = [...placed];
        next[hit] = true;
        setPlaced(next);
        const nextUsed = [...used];
        nextUsed[i] = true;
        setUsed(nextUsed);
        sfx.pop();
        onProgress(0.3 + 0.2 * next.filter(Boolean).length);
        h.reset();
        setDragIdx(null);
        cross(next);
        return;
      }
      if (h.everMoved) {
        sfx.fail();
        onMistake({
          fa: "تیر فلزی باید در یکی از سه خانهٔ زیر پل بنشیند!",
          en: "The metal beam must sit in one of the three slots under the bridge!",
        });
      }
    }
    h.reset();
    setDragIdx(null);
  };

  const tapRobot = () => {
    if (solved || doneRef.current || crossing) return;
    if (placedCount < 3) {
      sfx.fail();
      onMistake({
        fa: "پل هنوز ضعیف است! اول تیرهای فلزی را زیرش جا بزن.",
        en: "The bridge is still weak! Slot the metal beams under it first.",
      });
      return;
    }
    cross();
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3E5F5 0%,#E9DBEE 100%)">
      {/* sky + cliffs */}
      <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "72%" }} aria-hidden>
        <rect width="400" height="90" y="170" fill="#B7A6C9" />
        <rect width="130" height="110" y="150" fill="#9F8AB8" stroke="#3B2E5A" strokeWidth="3" />
        <rect x="270" width="130" height="110" y="150" fill="#9F8AB8" stroke="#3B2E5A" strokeWidth="3" />
        <path d="M0 150 h130 M270 150 h130" stroke="#3B2E5A" strokeWidth="4" />
        {/* gap shadow */}
        <rect x="130" y="150" width="140" height="110" fill="#6D5A87" opacity="0.5" />
      </svg>

      {/* bridge deck */}
      <div ref={bridgeRef} className="absolute" style={{ left: "32.5%", top: "38%", width: "35%", height: "9%" }} aria-hidden>
        <svg viewBox="0 0 140 40" className="block w-full" style={{ height: "100%" }}>
          <rect x="2" y="6" width="136" height="16" rx="6" fill="#A5713F" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M20 6 v16 M50 6 v16 M80 6 v16 M110 6 v16" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.5" />
          {/* sagging when un-supported */}
          {!placed.every(Boolean) && <path d="M2 22 Q70 40 138 22" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeDasharray="6 6" />}
        </svg>
      </div>

      {/* support slots under the bridge */}
      {SLOT_X.map((x, i) => (
        <div key={i}>
          <div
            ref={slotRefs[i]}
            className="absolute rounded-lg"
            style={{
              left: x,
              top: "48%",
              width: "14%",
              height: "13%",
              border: placed[i] ? "3px solid #3B2E5A" : "3px dashed #8E24AA",
              background: placed[i] ? "#B0BEC5" : "rgba(255,255,255,0.35)",
            }}
            aria-hidden
          >
            {placed[i] && (
              <svg viewBox="0 0 60 30" className="block h-full w-full">
                <rect x="4" y="8" width="52" height="14" rx="5" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
                <circle cx="16" cy="15" r="3.4" fill="#ECEFF1" />
                <circle cx="30" cy="15" r="3.4" fill="#ECEFF1" />
                <circle cx="44" cy="15" r="3.4" fill="#ECEFF1" />
              </svg>
            )}
          </div>
        </div>
      ))}

      {/* robot */}
      <div
        ref={robotRef}
        className="absolute cursor-pointer"
        style={{
          left: crossing ? "72%" : "6%",
          top: "20%",
          width: "20%",
          transition: "left 1.4s ease-in-out",
        }}
        onClick={tapRobot}
        role="button"
        aria-label={fa ? "ربات" : "robot"}
      >
        <svg viewBox="0 0 90 100" className="block w-full">
          <line x1="45" y1="10" x2="45" y2="24" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="45" cy="8" r="5" fill={crossing || done ? "#4CAF50" : "#B0BEC5"} stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="20" y="24" width="50" height="38" rx="12" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="36" cy="42" r="5.6" fill="#3B2E5A" />
          <circle cx="54" cy="42" r="5.6" fill="#3B2E5A" />
          <path d={crossing || done ? "M35 53 q10 6 20 0" : "M36 55 q9 -4 18 0"} fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="28" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="50" y="66" width="12" height="20" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="12" y="30" width="9" height="22" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="69" y="30" width="9" height="22" rx="4.5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* crate with beams */}
      <div className="absolute" style={{ left: "8%", bottom: "3%", width: "84%", height: "17%" }} aria-hidden>
        <svg viewBox="0 0 360 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-full w-full">
          <rect width="360" height="16" y="34" rx="6" fill="#8D6E63" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        <div className="absolute inset-x-0 top-0 flex items-start justify-around px-[6%]">
          {[0, 1, 2].map((i) =>
            used[i] || dragIdx === i ? null : (
              <div
                key={i}
                ref={beamRefs[i]}
                {...beamHooks[i].bind}
                onPointerUp={onBeamUp(i)}
                className="cursor-grab touch-none"
                style={{
                  width: "22%",
                  transform: `translate(${beamHooks[i].x}px, ${beamHooks[i].y}px)`,
                  filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                  zIndex: dragIdx === i ? 50 : 10,
                }}
                aria-label={fa ? `تیر فلزی ${i + 1}` : `metal beam ${i + 1}`}
                role="button"
              >
                <svg viewBox="0 0 90 30" className="block w-full">
                  <rect x="2" y="6" width="86" height="18" rx="6" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="3.2" />
                  <circle cx="22" cy="15" r="3.6" fill="#ECEFF1" />
                  <circle cx="45" cy="15" r="3.6" fill="#ECEFF1" />
                  <circle cx="68" cy="15" r="3.6" fill="#ECEFF1" />
                </svg>
              </div>
            )
          )}
        </div>
      </div>

      {/* hint bubble before build */}
      {!done && (
        <div
          className="pointer-events-none absolute px-3 py-1"
          style={{ left: "50%", top: "5%", transform: "translateX(-50%)", background: "#fff", border: "2.5px solid #3B2E5A", borderRadius: 12 }}
          aria-hidden
        >
          <span className="text-xs font-black text-[#3B2E5A]">{fa ? `تیرهای جاافتاده: ${placedCount}/۳` : `beams in: ${placedCount}/3`}</span>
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
            <span className="text-sm font-black">{fa ? "ربات از پل گذشت!" : "The robot crossed!"}</span>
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
