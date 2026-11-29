"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 321 — The Rescue Rope. DOCX: موجود فضایی از سفینه بیرون افتاده   */
/* است / طناب نجات را از محفظه بردار و به لباس فضایی وصل کن. (Drag)      */
/* An alien drifts slowly away from the ship (worried face, then waits  */
/* and bobs — no fail deadline). A coiled rescue rope sits in the ship's*/
/* open container; its glowing hook end is draggable. The hook follows  */
/* the drag offset and the rope renders as a slack bezier from the      */
/* spool. Drop the hook on the alien's suit ring → clip, ship reels the */
/* alien back in → win. Dropping elsewhere springs the hook home.       */
/* Differs from L313 (dress-up boots attach) and L306 (rock clearing):  */
/* a free-follow line whose end must reach a drifting target.           */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const SPOOL = { x: 160, y: 400 };
const HOOK_HOME = { x: 215, y: 425 };

interface Pt {
  x: number;
  y: number;
}

export default function Level321({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [clipped, setClipped] = useState(false);
  const [reeling, setReeling] = useState(false);
  const [alienX, setAlienX] = useState(62);
  const [done, setDone] = useState(false);
  const [sceneW, setSceneW] = useState(0);
  const [sceneH, setSceneH] = useState(0);
  const ringRef = useRef<HTMLDivElement>(null);
  const hookRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const aliensDrift = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  /* measure the scene so pixel drag offsets can be mapped to VW/VH units */
  useEffect(() => {
    const measure = () => {
      const r = measureRef.current?.getBoundingClientRect();
      if (r) {
        setSceneW(r.width);
        setSceneH(r.height);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    if (aliensDrift.current) clearInterval(aliensDrift.current);
  }, []);

  /* slow worried drift until clipped (never escapes; stops at 80%) */
  useEffect(() => {
    if (clipped || done) {
      if (aliensDrift.current) {
        clearInterval(aliensDrift.current);
        aliensDrift.current = null;
      }
      return;
    }
    aliensDrift.current = setInterval(() => {
      setAlienX((x) => Math.min(80, x + 0.35));
    }, 80);
    return () => {
      if (aliensDrift.current) {
        clearInterval(aliensDrift.current);
        aliensDrift.current = null;
      }
    };
  }, [clipped, done]);

  const mover = useDragMove((d, { reset }) => {
    if (doneRef.current || solved || clipped) return;
    if (overElement(hookRef, ringRef, 14)) {
      setClipped(true);
      sfx.unlock();
      onProgress(0.6);
      timers.current.push(setTimeout(() => {
        setReeling(true);
        sfx.whoosh();
      }, 500));
      timers.current.push(setTimeout(() => sfx.chime(), 1900));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        sfx.sparkle();
      }, 2400));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2800));
      timers.current.push(setTimeout(() => onSolved(), 3400));
    } else {
      sfx.whoosh();
      reset();
    }
  });

  const kx = sceneW > 0 ? VW / sceneW : 1;
  const ky = sceneH > 0 ? VH / sceneH : 1;
  const dx = clipped || reeling ? 0 : mover.x;
  const dy = clipped || reeling ? 0 : mover.y;
  const hookPos: Pt = {
    x: HOOK_HOME.x + dx * kx,
    y: HOOK_HOME.y + dy * ky,
  };
  const ropeMid = { x: (SPOOL.x + hookPos.x) / 2 + 30, y: Math.min(SPOOL.y, hookPos.y) - 60 };

  const alienLive = reeling || done ? 30 : Math.min(alienX, 80);

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 55%,#3A2B55 100%)">
      {/* measurement layer */}
      <div ref={measureRef} className="pointer-events-none absolute inset-0" aria-hidden />
      {/* stars */}
      {[
        { l: "8%", t: "10%" }, { l: "24%", t: "18%" }, { l: "44%", t: "8%" }, { l: "62%", t: "22%" },
        { l: "80%", t: "12%" }, { l: "92%", t: "34%" }, { l: "12%", t: "74%" }, { l: "50%", t: "82%" }, { l: "84%", t: "78%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* ship on the left */}
      <div className="pointer-events-none absolute" style={{ left: "2%", top: "24%", width: "26%" }} aria-hidden>
        <svg viewBox="0 0 160 120" className="block w-full">
          <path d="M18 70 Q70 30 130 62 L130 84 Q70 106 18 88 Z" fill="#E8EAF0" stroke="#9E9E9E" strokeWidth="5" />
          <ellipse cx="76" cy="58" rx="20" ry="12" fill="#B3E5FC" stroke="#78909C" strokeWidth="4" />
          <circle cx="118" cy="72" r="7" fill="#EF5350" style={{ animation: "breathe 1s ease-in-out infinite" }} />
          {/* open cargo container */}
          <path d="M120 84 L152 84 L152 112 L120 112 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
          <path d="M120 84 L136 68 L152 84" fill="#6D4C41" stroke="#5D4037" strokeWidth="4" />
          {/* rope spool */}
          <circle cx="136" cy="100" r="9" fill="#C9880E" stroke="#8A5A08" strokeWidth="3" />
        </svg>
      </div>

      {/* rope (bezier from spool to hook) */}
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {!done && (
          <path
            d={`M ${SPOOL.x} ${SPOOL.y} Q ${ropeMid.x} ${ropeMid.y} ${hookPos.x} ${hookPos.y}`}
            fill="none"
            stroke="#C9880E"
            strokeWidth="7"
            strokeLinecap="round"
            opacity={clipped || reeling ? 0.95 : 0.85}
          />
        )}
      </svg>

      {/* invisible drop ring target (follows alien belly) */}
      <div
        ref={ringRef}
        className="absolute"
        style={{
          left: `${alienLive + 9}%`,
          top: reeling || done ? "38%" : "34%",
          width: "8%",
          height: "14%",
          pointerEvents: "none",
        }}
        aria-hidden
      />

      {/* draggable hook end */}
      <div
        ref={hookRef}
        {...(clipped || reeling || done ? {} : mover.bind)}
        className="absolute"
        style={{
          left: `${(HOOK_HOME.x / VW) * 100}%`,
          top: `${(HOOK_HOME.y / VH) * 100}%`,
          width: "5.4%",
          transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px)`,
          touchAction: "none",
          cursor: clipped ? "default" : mover.dragging ? "grabbing" : "grab",
          pointerEvents: clipped || reeling || done ? "none" : "auto",
          zIndex: 40,
          filter: !clipped && hintPulse > 0 && !solved ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 8px rgba(255,210,84,.85))",
        }}
      >
        <button
          aria-label={fa ? "قلاب طناب نجات" : "rescue rope hook"}
          className="block w-full cursor-grab border-none bg-transparent p-0"
          tabIndex={clipped ? -1 : 0}
        >
          <svg viewBox="0 0 40 48" className="block w-full" style={{ animation: !clipped && !done ? "breathe 1.2s ease-in-out infinite" : undefined }}>
            <circle cx="20" cy="10" r="8" fill="none" stroke="#FFD154" strokeWidth="5" />
            <path d="M20 18 L20 34 Q20 44 12 42" fill="none" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* alien drifting right, worried → relieved */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${alienLive}%`,
          top: reeling || done ? "30%" : "26%",
          width: "18%",
          transition: reeling || done ? "left 2.2s ease-in-out, top 1s ease" : "left .12s linear",
          zIndex: 30,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 100 120" className="block w-full" style={{ animation: done ? undefined : "bob 1.7s ease-in-out infinite alternate" }}>
          <ellipse cx="50" cy="62" rx="32" ry="38" fill="#7FCB8F" stroke="#3E7E50" strokeWidth="4" />
          <ellipse cx="50" cy="74" rx="18" ry="20" fill="#A8DFB8" stroke="#3E7E50" strokeWidth="3" />
          {/* suit ring on the belly */}
          <circle cx="50" cy="74" r="12" fill="none" stroke="#FFD154" strokeWidth="5" style={{ animation: !clipped ? "breathe 1.1s ease-in-out infinite" : undefined }} />
          <rect x="34" y="18" width="5" height="16" rx="2.5" fill="#3E7E50" transform="rotate(-10 36 26)" />
          <rect x="61" y="18" width="5" height="16" rx="2.5" fill="#3E7E50" transform="rotate(10 64 26)" />
          <circle cx="33" cy="16" r="8" fill="#FFF" stroke="#3E7E50" strokeWidth="3" />
          <circle cx="67" cy="16" r="8" fill="#FFF" stroke="#3E7E50" strokeWidth="3" />
          {done ? (
            <>
              <path d="M28 12 L36 16 M36 12 L28 16" stroke="#3E7E50" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M62 12 L70 16 M70 12 L62 16" stroke="#3E7E50" strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="34" cy="16" r="3.4" fill="#4A3660" />
              <circle cx="66" cy="16" r="3.4" fill="#4A3660" />
            </>
          )}
          {done ? (
            <path d="M40 38 Q50 48 60 38" fill="#4A3660" />
          ) : (
            <ellipse cx="50" cy="40" rx="9" ry="7" fill="#4A3660" />
          )}
          {/* flailing arms */}
          <path d="M18 66 Q4 58 8 46" fill="none" stroke="#3E7E50" strokeWidth="5" strokeLinecap="round" style={done ? undefined : { animation: "bob .8s ease-in-out infinite alternate" }} />
          <path d="M82 66 Q96 58 92 46" fill="none" stroke="#3E7E50" strokeWidth="5" strokeLinecap="round" style={done ? undefined : { animation: "bob .8s .2s ease-in-out infinite alternate" }} />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "نجات پیدا کرد!" : "Rescued!"
            : reeling
              ? fa ? "در حال کشیدن به سفینه..." : "Reeling in..."
              : clipped
                ? ""
                : fa ? "قلاب را بکش و به حلقهٔ لباس موجود برسان." : "Drag the hook to the ring on the alien's suit."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7FCB8F", color: "#1E4B2C", border: "3px solid #3E7E50", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "مأموریت نجات!" : "Rescue mission!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#B3E5FC", "#FFD154", "#A8DFB8", "#FFF59D"][i]} stroke="#3E7E50" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
