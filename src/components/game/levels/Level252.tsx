"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 252 — The Traffic Light. DOCX: چراغ راهنمایی خراب شده است /    */
/* چراغ‌های قرمز، زرد و سبز را به ترتیب صحیح در جای خود قرار بده.        */
/* (مرتب‌سازی) A dark traffic-light housing with three dashed sockets   */
/* (top/middle/bottom); three loose lamps lie scrambled in a tray       */
/* (green, yellow, red). Drag each lamp into a socket: its correct      */
/* socket is red→top, yellow→middle, green→bottom; a wrong socket snaps */
/* it back with a teaching mistake. When all three are seated the lamps */
/* light up one by one (red, yellow, green) and a tiny car stops-then-  */
/* goes below → win. Differs from L94/L156 sorting levels: order-by-    */
/* position into fixed slots, not ordering a row.                       */
/* ------------------------------------------------------------------ */

type LampId = "red" | "yellow" | "green";
const CORRECT_SOCKET: Record<LampId, number> = { red: 0, yellow: 1, green: 2 }; // socket index by position
const SOCKET_TOP = ["4%", "35%", "66%"];
const TRAY_ORDER: LampId[] = ["green", "red", "yellow"]; // scrambled on purpose
const TRAY_LEFT: Record<LampId, string> = { green: "8%", red: "34%", yellow: "60%" };
const LAMP_COLOR: Record<LampId, string> = { red: "#EF5350", yellow: "#FFD154", green: "#66BB6A" };
const LAMP_FA: Record<LampId, string> = { red: "قرمز", yellow: "زرد", green: "سبز" };

function LampSvg({ id, isLit }: { id: LampId; isLit: boolean }) {
    const color = LAMP_COLOR[id];
    return (
      <svg viewBox="0 0 70 70" className="block w-full">
        <circle cx="35" cy="35" r="26" fill={isLit ? color : color} stroke="#3B2E5A" strokeWidth="5" opacity={isLit ? 1 : 0.95} />
        {isLit && (
          <g style={{ animation: "breathe 1.1s ease-in-out infinite", transformOrigin: "35px 35px" }}>
            <circle cx="35" cy="35" r="33" fill="none" stroke={color} strokeWidth="4" opacity="0.6" />
          </g>
        )}
        <circle cx="27" cy="26" r="7" fill="#fff" opacity="0.5" />
        <rect x="26" y="0" width="18" height="12" rx="5" fill="#78909C" stroke="#3B2E5A" strokeWidth="3.5" />
      </svg>
    );
  }

export default function Level252({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [seated, setSeated] = useState<Partial<Record<LampId, number>>>({}); // lampId -> socket idx
  const [lit, setLit] = useState<LampId[]>([]);
  const [done, setDone] = useState(false);
  const socketRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const dragRefs = useRef<Partial<Record<LampId, HTMLDivElement | null>>>({});
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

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
      }, 2000)
    );
  };

  const allSeated = (["red", "yellow", "green"] as LampId[]).every((id) => seated[id] === CORRECT_SOCKET[id]);

  const runSequence = () => {
    (["red", "yellow", "green"] as LampId[]).forEach((id, i) => {
      timers.current.push(
        setTimeout(() => {
          setLit((l) => [...l, id]);
          sfx.tick();
        }, 500 + i * 650)
      );
    });
    timers.current.push(setTimeout(finish, 2600));
  };

  const dropLamp = (id: LampId, moved: boolean, reset: () => void) => {
    if (!moved || doneRef.current || allSeated || seated[id] !== undefined) {
      reset();
      return;
    }
    const dragEl = dragRefs.current[id];
    const hitIdx = socketRefs.current.findIndex((el) => el && dragEl && overElement(dragEl, el, 12));
    reset();
    if (hitIdx === -1) {
      if (moved) sfx.tick();
      return;
    }
    if (hitIdx === CORRECT_SOCKET[id]) {
      const next = { ...seated, [id]: hitIdx };
      setSeated(next);
      sfx.pop();
      onProgress(0.3 + Object.keys(next).length * 0.18);
      const complete = (["red", "yellow", "green"] as LampId[]).every((k) => next[k] === CORRECT_SOCKET[k]);
      if (complete) {
        timers.current.push(
          setTimeout(() => {
            sfx.chime();
            runSequence();
          }, 400)
        );
      }
      return;
    }
    sfx.fail();
    onMistake({
      fa: `${LAMP_FA[id] === "قرمز" ? "چراغ قرمز" : LAMP_FA[id] === "زرد" ? "چراغ زرد" : "چراغ سبز"} اینجا نیست! قرمز بالا، زرد وسط و سبز پایین.`,
      en: `The ${id} lamp doesn't belong here! Red on top, yellow in the middle, green at the bottom.`,
    });
  };

  const redDrag = useDragMove((d, api) => dropLamp("red", d.everMoved, api.reset));
  const yellowDrag = useDragMove((d, api) => dropLamp("yellow", d.everMoved, api.reset));
  const greenDrag = useDragMove((d, api) => dropLamp("green", d.everMoved, api.reset));
  const dragMap: Record<LampId, ReturnType<typeof useDragMove>> = { red: redDrag, yellow: yellowDrag, green: greenDrag };

  const highlightTray = hintPulse > 0 && !solved && !allSeated;
  const highlightPole = hintPulse > 0 && !solved && Object.keys(seated).length > 0;

  return (
    <Scene bg="linear-gradient(180deg,#E1F5FE 0%,#CFE8F0 100%)">
      {/* housing pole */}
      <div className="absolute" style={{ left: "34%", top: "8%", width: "32%" }} aria-hidden>
        <svg viewBox="0 0 190 260" className="block w-full">
          <rect x="30" y="4" width="130" height="216" rx="24" fill="#37474F" stroke="#263238" strokeWidth="6" />
          {/* three sockets */}
          {SOCKET_TOP.map((t, i) => (
            <g key={i}>
              <circle cx="95" cy={38 + i * 66} r="30" fill={Object.values(seated).includes(i) ? "#263238" : "#455A64"} stroke="#FFD54F" strokeWidth="3.5" strokeDasharray={Object.values(seated).includes(i) ? undefined : "8 6"} />
              {/* invisible position hint numbers */}
              <text x="95" y={44 + i * 66} textAnchor="middle" fontSize="16" fontWeight="900" fill="#78909C">
                {i + 1}
              </text>
            </g>
          ))}
          {/* pole stem */}
          <rect x="80" y="220" width="30" height="38" rx="8" fill="#546E7A" stroke="#263238" strokeWidth="4" />
        </svg>
        {/* socket drop zones */}
        {SOCKET_TOP.map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              socketRefs.current[i] = el;
            }}
            className="absolute"
            style={{ left: "10%", top: t2(i), width: "80%", height: "26%" }}
            aria-hidden
          />
        ))}
        {/* seated lamps inside sockets */}
        {(Object.keys(seated) as LampId[]).map((id) => {
          const idx = seated[id];
          if (idx === undefined) return null;
          return (
            <div key={id} className="pointer-events-none absolute" style={{ left: "26%", top: t2(idx), width: "48%" }} aria-hidden>
              <LampSvg id={id} isLit={lit.includes(id)} />
            </div>
          );
        })}
      </div>

      {/* tray with loose lamps */}
      <div className="absolute" style={{ left: "8%", top: "74%", width: "84%" }} aria-hidden>
        <svg viewBox="0 0 420 80" className="block w-full">
          <rect x="0" y="6" width="420" height="62" rx="16" fill="#BCAAA4" stroke="#3B2E5A" strokeWidth="4.5" />
          <text x="210" y="42" textAnchor="middle" fontSize="15" fontWeight="900" fill="#5D4037">
            {fa ? "چراغ‌ها را سر جای خودشان بگذار" : "put the lamps in their places"}
          </text>
        </svg>
      </div>

      {/* loose draggable lamps */}
      {TRAY_ORDER.filter((id) => seated[id] === undefined).map((id) => (
        <div
          key={id}
          ref={(el) => {
            dragRefs.current[id] = el;
          }}
          {...dragMap[id].bind}
          aria-label={fa ? `چراغ ${LAMP_FA[id]}` : `${id} lamp`}
          className="absolute cursor-grab"
          style={{ left: TRAY_LEFT[id], top: "58%", width: "12%", transform: `translate(${dragMap[id].x}px, ${dragMap[id].y}px)`, touchAction: "none", filter: highlightTray ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <LampSvg id={id} isLit={lit.includes(id)} />
        </div>
      ))}

      {/* tiny car below (stops then goes when lit) */}
      <div className="absolute pointer-events-none" style={{ left: "70%", top: "38%", width: "22%" }} aria-hidden>
        <svg viewBox="0 0 130 66" className="block w-full" style={{ animation: done ? "walk-out 1.2s 1.4s ease-in forwards" : lit.length >= 3 ? undefined : "bob 1.2s ease-in-out infinite" }}>
          <rect x="6" y="24" width="100" height="30" rx="12" fill="#4FA3E3" stroke="#263238" strokeWidth="4.5" />
          <path d="M34 24 l14 -14 h26 l12 14 Z" fill="#90CAF9" stroke="#263238" strokeWidth="4" />
          <circle cx="30" cy="56" r="9" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
          <circle cx="86" cy="56" r="9" fill="#37474F" stroke="#263238" strokeWidth="3.5" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "2.5%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#37474F]">
          {allSeated && !done
            ? fa
              ? "ترتیب درست بود؛ چراغ‌ها یکی‌یکی روشن می‌شوند!"
              : "Right order — the lamps light up one by one!"
            : done
              ? fa
                ? "چراغ راهنمایی دوباره کار می‌کند!"
                : "The traffic light works again!"
              : fa
                ? "قرمز بالا، زرد وسط، سبز پایین."
                : "Red on top, yellow in the middle, green at the bottom."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #2E7D32", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ترتیب درست؛ چراغ راهنمایی سالم شد!" : "Correct order — traffic light fixed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#66BB6A", "#4FA3E3"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/** socket drop-zone top as percentage of housing height (aligns with svg circles) */
function t2(i: number): string {
  return ["1%", "26.5%", "52%"][i];
}
