"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { overElement, Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 224 — The Clearing Filter. DOCX: محلول آبی باید شفاف شود /     */
/* فیلتر را در مسیر خروجی قرار بده و محلول را از آن عبور بده.           */
/* (ترکیب اشیا)                                                        */
/* A flask holds a cloudy blue solution with floating specks; a pipe    */
/* leads to an empty beaker with a dashed filter socket on the way.     */
/* Drag the paper filter into the socket, then tap the valve: the       */
/* solution drips through and lands clear. Pouring without the filter   */
/* = cloudy beaker + mistake.                                           */
/* ------------------------------------------------------------------ */

export default function Level224({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filterIn, setFilterIn] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [fill, setFill] = useState<"none" | "cloudy" | "clear">("none");
  const [done, setDone] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const busyRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const filterDrag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    const ok = overElement(filterRef, socketRef, 20);
    api.reset();
    if (!ok) {
      sfx.pop();
      return;
    }
    if (doneRef.current || filterIn) return;
    setFilterIn(true);
    sfx.unlock();
    onProgress(0.5);
  });

  const tapValve = () => {
    if (solved || doneRef.current || busyRef.current) return;
    busyRef.current = true;
    setPouring(true);
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        setPouring(false);
        if (filterIn) {
          doneRef.current = true;
          setFill("clear");
          sfx.sparkle();
          onProgress(0.95);
          timers.current.push(setTimeout(() => sfx.fanfare(), 800));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 1900)
          );
        } else {
          setFill("cloudy");
          sfx.fail();
          onMistake({
            fa: "بدون فیلتر، حل هنوز کدر است! اول فیلتر را جا بزن.",
            en: "Without the filter the solution is still cloudy! Slot the filter first.",
          });
          timers.current.push(
            setTimeout(() => {
              setFill("none");
              busyRef.current = false;
            }, 1200)
          );
          return;
        }
        busyRef.current = false;
      }, 1100)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#E3DFF0 100%)">
      {/* apparatus diagram */}
      <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {/* flask with cloudy solution */}
        <rect x="58" y="18" width="16" height="46" rx="6" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
        <circle cx="66" cy="100" r="46" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.4" />
        <path d="M32 108 a34 34 0 0 0 68 0 Z" fill="#6B8FB3" opacity={fill === "none" || fill === "cloudy" ? (fill === "none" ? 0.9 : 0.5) : 0.9} style={{ transition: "opacity .6s" }} />
        {fill !== "clear" &&
          [
            { cx: 52, cy: 112 },
            { cx: 70, cy: 120 },
            { cx: 82, cy: 108 },
            { cx: 62, cy: 100 },
          ].map((s, i) => (
            <circle key={i} cx={s.cx} cy={s.cy} r="2.6" fill="#2F4A63" opacity={fill === "none" ? 0.85 : 0.4} />
          ))}
        {/* outlet pipe: down then right then down */}
        <path d="M66 146 v28 h104 v44" fill="none" stroke="#90A4AE" strokeWidth="10" strokeLinecap="round" />
        {/* valve wheel */}
        <g>
          <circle cx="66" cy="140" r="13" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M53 140 h26 M66 127 v26 M57 131 l18 18 M75 131 l-18 18" stroke="#FFF8F0" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        {/* filter socket frame */}
        {!filterIn && <rect x="140" y="146" width="42" height="30" rx="8" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeDasharray="7 6" />}
        {/* filter in place: cone in frame */}
        {filterIn && (
          <g>
            <rect x="140" y="146" width="42" height="30" rx="8" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.2" />
            <path d="M146 152 h30 l-15 20 Z" fill="#F6E7C9" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
          </g>
        )}
        {/* beaker */}
        <path d="M232 190 h56 v34 q0 14 -12 14 h-32 q-12 0 -12 -14 Z" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
        <rect
          x="238"
          y="196"
          width="44"
          height="38"
          fill={fill === "cloudy" ? "#6B8FB3" : fill === "clear" ? "#CFEAF5" : "transparent"}
          style={{
            transformBox: "fill-box",
            transformOrigin: "bottom center",
            transform: fill === "none" ? "scaleY(0)" : "scaleY(1)",
            transition: fill === "clear" ? "transform .9s ease-out, fill .6s ease" : "transform .7s ease-out",
          }}
        />
        {fill === "clear" && <path d="M252 208 q10 6 20 0" stroke="#8FCDE0" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
        {/* pouring stream */}
        {pouring && <path d="M66 150 v24 M104 174 h66 M170 174 v16" stroke="#6B8FB3" strokeWidth="7" strokeLinecap="round" opacity="0.85" strokeDasharray="10 8" />}
        {/* labels */}
        <text x="66" y="215" textAnchor="middle" fontSize="12" fontWeight="900" fill="#546E7A">{fa ? "کدر" : "cloudy"}</text>
        <text x="260" y="252" textAnchor="middle" fontSize="12" fontWeight="900" fill="#546E7A">{fa ? "شفاف" : "clear"}</text>
      </svg>

      {/* valve tap button (over the wheel) */}
      <button
        onClick={tapValve}
        disabled={solved || done}
        aria-label={fa ? "شیر خروجی" : "outlet valve"}
        className="absolute"
        style={{
          left: "11%",
          top: "50%",
          width: "10%",
          aspectRatio: "1",
          filter: hintPulse > 0 && !solved && filterIn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      />

      {/* socket hit zone */}
      <div ref={socketRef} aria-hidden className="absolute" style={{ left: "33%", top: "55%", width: "13%", aspectRatio: "1.4" }} />

      {/* draggable filter on the bench */}
      {!filterIn && (
        <div
          {...filterDrag.bind}
          ref={filterRef}
          role="button"
          aria-label={fa ? "فیلتر کاغذی" : "paper filter"}
          className="absolute z-20 cursor-grab active:cursor-grabbing"
          style={{
            left: "62%",
            bottom: "8%",
            width: "19%",
            touchAction: "none",
            transform: `translate(${filterDrag.x}px, ${filterDrag.y}px)`,
            animation: filterDrag.dragging ? undefined : "bob 2.8s ease-in-out infinite",
            filter: hintPulse > 0 && !solved && !filterIn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 110 90" className="block w-full">
            {/* holder ring */}
            <ellipse cx="55" cy="26" rx="34" ry="12" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3.2" />
            {/* cone */}
            <path d="M23 28 h64 l-32 42 Z" fill="#F6E7C9" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M32 32 h46" stroke="#E8D5A8" strokeWidth="2.4" />
            <circle cx="55" cy="16" r="5" fill="#6B8FB3" opacity="0.8" />
          </svg>
        </div>
      )}

      {/* bench */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
        <rect width="400" height="30" fill="#D9CFC9" />
        <path d="M0 6 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.3" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4DD0E1", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "محلول شفاف شد!" : "The solution is clear!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${16 + i * 21}%`, top: "10%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4DD0E1", "#FFD154", "#8BC34A", "#6B8FB3"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
