"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 250 — The Lab Machine. DOCX: ماشین آزمایشگاه را فعال کن! /     */
/* باتری، چرخ‌دنده و قطعه گمشده را در محل صحیح قرار بده و اهرم اصلی را  */
/* بکش. (چندمرحله‌ای) A tray holds a battery, a gear and a chip; the    */
/* machine has three shaped sockets. Drag each piece to ITS socket      */
/* (wrong socket = snap back + teaching mistake). Once all three are    */
/* seated the main lever arms — pull the lever handle to start the      */
/* machine: gears spin, lights chase, steam whistles → win.             */
/* ------------------------------------------------------------------ */

type PieceId = "battery" | "gear" | "chip";
const SOCKET_FOR: Record<PieceId, string> = { battery: "socket-battery", gear: "socket-gear", chip: "socket-chip" };
const PIECE_NAMES = {
  fa: { battery: "باتری", gear: "چرخ‌دنده", chip: "قطعه" },
  en: { battery: "battery", gear: "gear", chip: "chip" },
};

function PieceSvg({ id }: { id: PieceId }) {
    if (id === "battery") {
      return (
        <svg viewBox="0 0 60 76" className="block w-full">
          <rect x="8" y="12" width="44" height="56" rx="10" fill="#66BB6A" stroke="#3B2E5A" strokeWidth="4.5" />
          <rect x="20" y="2" width="20" height="12" rx="4" fill="#A5D6A7" stroke="#3B2E5A" strokeWidth="4" />
          <text x="30" y="48" textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff">
            +
          </text>
          <text x="30" y="62" textAnchor="middle" fontSize="16" fontWeight="900" fill="#1B5E20">
            −
          </text>
        </svg>
      );
    }
    if (id === "gear") {
      return (
        <svg viewBox="0 0 70 70" className="block w-full">
          <circle cx="35" cy="35" r="20" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="4.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="31.5" y="8" width="7" height="10" rx="2" fill="#FFA726" stroke="#3B2E5A" strokeWidth="2.6" transform={`rotate(${a} 35 35)`} />
          ))}
          <circle cx="35" cy="35" r="8" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3.5" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 60 60" className="block w-full">
        <rect x="6" y="14" width="48" height="34" rx="6" fill="#4FA3E3" stroke="#3B2E5A" strokeWidth="4.5" />
        <rect x="14" y="22" width="14" height="10" rx="2" fill="#BBDEFB" />
        <rect x="32" y="22" width="14" height="18" rx="2" fill="#BBDEFB" />
        <path d="M14 40 h12 M32 40 h14" stroke="#1B6FB8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

export default function Level250({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [seated, setSeated] = useState<Record<PieceId, boolean>>({ battery: false, gear: false, chip: false });
  const [armed, setArmed] = useState(false);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const socketRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dragRefs = useRef<Record<PieceId, HTMLDivElement | null>>({ battery: null, gear: null, chip: null });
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
      }, 1900)
    );
  };

  const dropPiece = (id: PieceId, moved: boolean, reset: () => void) => {
    if (!moved || doneRef.current || running || seated[id]) {
      reset();
      return;
    }
    const dragEl = dragRefs.current[id];
    const target = socketRefs.current[SOCKET_FOR[id]];
    const onTarget = !!target && !!dragEl && overElement(dragEl, target, 16);
    const landedOnOther = Object.entries(socketRefs.current).some(
      ([key, el]) => key !== SOCKET_FOR[id] && el && dragEl && overElement(dragEl, el, 10)
    );
    reset();
    if (onTarget) {
      const next = { ...seated, [id]: true };
      setSeated(next);
      sfx.pop();
      const count = Object.values(next).filter(Boolean).length;
      onProgress(0.25 + count * 0.18);
      if (count === 3) {
        timers.current.push(
          setTimeout(() => {
            setArmed(true);
            sfx.chime();
          }, 350)
        );
      }
      return;
    }
    sfx.fail();
    onMistake(
      landedOnOther
        ? {
            fa: `شکلِ این خانه جور قطعهٔ ${PIECE_NAMES.fa[id]} نیست؛ هر قطعه خانهٔ خودش را دارد.`,
            en: `That socket's shape doesn't fit the ${PIECE_NAMES.en[id]}; each piece has its own socket.`,
          }
        : {
            fa: "قطعه را بکش و در خانهٔ هم‌شکل خودش روی ماشین بگذار.",
            en: "Drag the piece onto its matching socket on the machine.",
          }
    );
  };

  const batteryDrag = useDragMove((d, api) => dropPiece("battery", d.everMoved, api.reset));
  const gearDrag = useDragMove((d, api) => dropPiece("gear", d.everMoved, api.reset));
  const chipDrag = useDragMove((d, api) => dropPiece("chip", d.everMoved, api.reset));
  const dragMap: Record<PieceId, ReturnType<typeof useDragMove>> = {
    battery: batteryDrag,
    gear: gearDrag,
    chip: chipDrag,
  };

  const pullLever = () => {
    if (!armed || running || doneRef.current) return;
    setRunning(true);
    sfx.whoosh();
    timers.current.push(setTimeout(() => sfx.tick(), 300));
    timers.current.push(setTimeout(() => sfx.coin(), 700));
    timers.current.push(setTimeout(finish, 1500));
  };

  const allIn = Object.values(seated).every(Boolean);
  const highlightTray = hintPulse > 0 && !solved && !allIn;
  const highlightLever = hintPulse > 0 && !solved && armed && !done;

  const pieceHome: Record<PieceId, { left: string; top: string; w: string }> = {
    battery: { left: "7%", top: "62%", w: "10%" },
    gear: { left: "21%", top: "63%", w: "11%" },
    chip: { left: "37%", top: "64%", w: "10%" },
  };

  /** socket drop zones, as percentages OF the machine container */
  const socketBox: Record<PieceId, { left: string; top: string; w: string }> = {
    battery: { left: "32%", top: "50.5%", w: "20%" },
    gear: { left: "53.5%", top: "54%", w: "19.5%" },
    chip: { left: "75.8%", top: "56.5%", w: "13.8%" },
  };

  /** seated piece placement (machine container %), centered on each socket */
  const seatBox: Record<PieceId, { left: string; top: string; w: string }> = {
    battery: { left: "35.5%", top: "54%", w: "13%" },
    gear: { left: "55.5%", top: "57%", w: "14%" },
    chip: { left: "76.5%", top: "58.5%", w: "11.5%" },
  };

  return (
    <Scene bg="linear-gradient(180deg,#ECEFF1 0%,#DDE6E9 100%)">
      {/* machine body */}
      <div className="absolute" style={{ left: "4%", top: "9%", width: "62%" }} aria-hidden>
        <svg viewBox="0 0 260 220" className="block w-full">
          <rect x="6" y="6" width="248" height="208" rx="22" fill="#78909C" stroke="#3B2E5A" strokeWidth="5" />
          <rect x="20" y="20" width="220" height="60" rx="14" fill="#546E7A" stroke="#3B2E5A" strokeWidth="4" />
          {/* screen */}
          <rect x="34" y="30" width="88" height="40" rx="8" fill="#0B1E24" />
          <text x="78" y="57" textAnchor="middle" fontSize="15" fontWeight="900" fill={running || done ? "#7CFFB2" : "#FFD154"} style={{ fontFamily: "monospace" }}>
            {running || done ? (fa ? "روشن!" : "ON!") : fa ? "آماده؟" : "ready?"}
          </text>
          {/* chase lights */}
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={140 + i * 24}
              cy="50"
              r="7"
              fill={running || done ? "#66BB6A" : "#37474F"}
              stroke="#0B1E24"
              strokeWidth="2.5"
              style={running || done ? { animation: `breathe ${0.7 + i * 0.12}s ease-in-out infinite` } : undefined}
            />
          ))}
          {/* spinning gear window */}
          <g style={{ transformOrigin: "46px 148px", animation: running || done ? "spin 1.6s linear infinite" : undefined }}>
            <circle cx="46" cy="148" r="20" fill="#FFB74D" stroke="#3B2E5A" strokeWidth="4" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x="42.8" y="124" width="6.4" height="8" rx="2" fill="#FFA726" stroke="#3B2E5A" strokeWidth="2.2" transform={`rotate(${a} 46 148)`} />
            ))}
            <circle cx="46" cy="148" r="6.5" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3" />
          </g>
          {/* steam whistle */}
          {(running || done) && (
            <g>
              <circle cx="52" cy="112" r="6.5" fill="#ECEFF1" opacity="0.9" style={{ animation: "float-up 1.4s ease-out infinite", transformOrigin: "52px 112px" }} />
              <circle cx="64" cy="106" r="5" fill="#ECEFF1" opacity="0.9" style={{ animation: "float-up 1.7s .3s ease-out infinite", transformOrigin: "64px 106px" }} />
            </g>
          )}
          {/* sockets (dashed outlines) */}
          <rect x={158} y={126} width={52} height={62} rx="10" fill={seated.battery ? "#A5D6A7" : "#455A64"} stroke="#FFD54F" strokeWidth="3.5" strokeDasharray={seated.battery ? undefined : "8 6"} />
          <text x={110} y={152} textAnchor="middle" fontSize="20" fontWeight="900" fill="#2E4136">
            ±
          </text>
          <circle cx={164} cy={145} r={25} fill={seated.gear ? "#FFE0B2" : "#455A64"} stroke="#FFD54F" strokeWidth="3.5" strokeDasharray={seated.gear ? undefined : "8 6"} />
          <rect x={198} y={126} width={34} height={34} rx={5} fill={seated.chip ? "#BBDEFB" : "#455A64"} stroke="#FFD54F" strokeWidth="3.5" strokeDasharray={seated.chip ? undefined : "8 6"} />
          {/* lever (right side) */}
          <g style={{ transformOrigin: "240px 122px", transform: running || done ? "rotate(48deg)" : "rotate(0deg)", transition: "transform .5s cubic-bezier(.4,1.6,.6,1)" }}>
            <rect x="236" y="72" width="10" height="52" rx="5" fill="#90A4AE" stroke="#3B2E5A" strokeWidth="3" />
            <circle cx="241" cy="70" r="11" fill={armed ? "#7CFFB2" : "#546E7A"} stroke="#3B2E5A" strokeWidth="4" />
          </g>
          <rect x="228" y="118" width="22" height="10" rx="5" fill="#546E7A" stroke="#3B2E5A" strokeWidth="3" />
        </svg>

        {/* socket drop zones */}
        {(["battery", "gear", "chip"] as PieceId[]).map((id) => (
          <div
            key={id}
            ref={(el) => {
              socketRefs.current[SOCKET_FOR[id]] = el;
            }}
            className="absolute"
            style={{ left: socketBox[id].left, top: socketBox[id].top, width: socketBox[id].w, height: "26%" }}
            aria-hidden
          />
        ))}

        {/* lever pull zone */}
        <button
          onClick={pullLever}
          disabled={solved || done || !armed || running}
          aria-label={fa ? "اهرم اصلی" : "main lever"}
          className="absolute cursor-grab"
          style={{
            left: "82%",
            top: "18%",
            width: "20%",
            height: "48%",
            background: "transparent",
            border: "none",
            filter: highlightLever ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        />

        {/* seated pieces rendered inside sockets (machine-container %) */}
        {(["battery", "gear", "chip"] as PieceId[])
          .filter((id) => seated[id])
          .map((id) => (
            <div key={id} className="pointer-events-none absolute" style={{ left: seatBox[id].left, top: seatBox[id].top, width: seatBox[id].w }} aria-hidden>
              <PieceSvg id={id} />
            </div>
          ))}
      </div>

      {/* tray */}
      <div className="absolute" style={{ left: "4%", top: "80%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 260 60" className="block w-full">
          <rect x="0" y="4" width="260" height="48" rx="14" fill="#BCAAA4" stroke="#3B2E5A" strokeWidth="4.5" />
          <text x="130" y="34" textAnchor="middle" fontSize="14" fontWeight="900" fill="#5D4037">
            {fa ? "قطعه‌ها را جا بزن" : "fit the pieces"}
          </text>
        </svg>
      </div>

      {/* draggable pieces (not yet seated) */}
      {(["battery", "gear", "chip"] as PieceId[])
        .filter((id) => !seated[id])
        .map((id) => (
          <div
            key={id}
            ref={(el) => {
              dragRefs.current[id] = el;
            }}
            {...dragMap[id].bind}
            aria-label={fa ? PIECE_NAMES.fa[id] : PIECE_NAMES.en[id]}
            className="absolute cursor-grab"
            style={{ left: pieceHome[id].left, top: pieceHome[id].top, width: pieceHome[id].w, transform: `translate(${dragMap[id].x}px, ${dragMap[id].y}px)`, touchAction: "none", filter: highlightTray ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
          >
            <PieceSvg id={id} />
          </div>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "2.5%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#456]">
          {allIn && !running && !done
            ? fa
              ? "همهٔ قطعه‌ها جا افتاد؛ حالا اهرم را بکش!"
              : "All pieces seated; now pull the lever!"
            : running || done
              ? fa
                ? "ماشین روشن شد!"
                : "The machine is alive!"
              : fa
                ? "هر قطعه را در خانهٔ هم‌شکل خودش بگذار."
                : "Place each piece into its matching socket."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7CFFB2", color: "#1B5E20", border: "3px solid #2E7D32", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "ماشین آزمایشگاه فعال شد!" : "Lab machine activated!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#FFD154", "#FFB74D", "#4FA3E3"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
