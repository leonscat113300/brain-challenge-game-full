"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, useDragMove, overElement, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 267 — The Truck & Tunnel. DOCX: کامیون نمی‌تواند از تونل عبور  */
/* کند / بارهای بلند روی سقف کامیون را بردار تا ارتفاع آن کم شود.       */
/* (Drag) The truck is loaded with three tall loads: a ladder, a pipe   */
/* bundle and a tall crate. A dashed clearance bar hangs at the tunnel  */
/* mouth. Drag each load down onto the ground zone (dashed outline on   */
/* the left); each removed load lowers the truck's height marker. When  */
/* all three are off, the truck drives through the tunnel → win.        */
/* Dropping a load outside the ground zone = tick mistake; tapping the  */
/* truck = mistake hint. Differs from L263 (crate aside + deliver):     */
/* here multiple loads must be moved OFF the roof to clear a height     */
/* limit — a clearance-bar comparison finale.                           */
/* ------------------------------------------------------------------ */

type LoadId = "ladder" | "pipes" | "crate";
const LOADS: Array<{ id: LoadId; labelFa: string; labelEn: string }> = [
  { id: "ladder", labelFa: "نردبان", labelEn: "ladder" },
  { id: "pipes", labelFa: "لوله‌ها", labelEn: "pipes" },
  { id: "crate", labelFa: "جعبهٔ بلند", labelEn: "tall crate" },
];

export default function Level267({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [removed, setRemoved] = useState<LoadId[]>([]);
  const [driving, setDriving] = useState(false);
  const [through, setThrough] = useState(false);
  const [done, setDone] = useState(false);
  const dragRefs = useRef<Partial<Record<LoadId, HTMLDivElement | null>>>({});
  const groundRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const allOff = removed.length === LOADS.length;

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
      }, 2100)
    );
  };

  const removeLoad = (id: LoadId, ok: boolean, failMsg: { fa: string; en: string }) => {
    if (doneRef.current || driving || removed.includes(id)) return;
    if (!ok) {
      sfx.tick();
      onMistake(failMsg);
      return;
    }
    const next = [...removed, id];
    setRemoved(next);
    sfx.pop();
    onProgress((next.length / LOADS.length) * 0.85);
    if (next.length === LOADS.length) {
      timers.current.push(
        setTimeout(() => {
          setDriving(true);
          sfx.whoosh();
          timers.current.push(
            setTimeout(() => {
              setThrough(true);
              timers.current.push(setTimeout(() => sfx.chime(), 500));
              timers.current.push(setTimeout(finish, 1600));
            }, 1500)
          );
        }, 500)
      );
    }
  };

  const ladderDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!dragRefs.current.ladder && !!groundRef.current && overElement(dragRefs.current.ladder!, groundRef, 26);
    removeLoad(
      "ladder",
      ok,
      ok ? { fa: "", en: "" } : { fa: "نردبان را به پایین و روی زمین کنار جاده بکش!", en: "Drag the ladder down onto the roadside ground!" }
    );
  });
  const pipesDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!dragRefs.current.pipes && !!groundRef.current && overElement(dragRefs.current.pipes!, groundRef, 26);
    removeLoad(
      "pipes",
      ok,
      ok ? { fa: "", en: "" } : { fa: "لوله‌ها را به پایین و روی زمین کنار جاده بکش!", en: "Drag the pipes down onto the roadside ground!" }
    );
  });
  const crateDrag = useDragMove((d, api) => {
    api.reset();
    if (!d.everMoved) return;
    const ok = !!dragRefs.current.crate && !!groundRef.current && overElement(dragRefs.current.crate!, groundRef, 26);
    removeLoad(
      "crate",
      ok,
      ok ? { fa: "", en: "" } : { fa: "جعبهٔ بلند را به پایین و روی زمین کنار جاده بکش!", en: "Drag the tall crate down onto the roadside ground!" }
    );
  });
  const dragFor = (id: LoadId) => (id === "ladder" ? ladderDrag : id === "pipes" ? pipesDrag : crateDrag);

  const tapTruck = () => {
    if (solved || doneRef.current || driving || through) return;
    sfx.fail();
    onMistake({
      fa: allOff
        ? "کامیون آماده است؛ از تونل می‌گذرد!"
        : "کامیون از میلهٔ ارتفاع بلندتر است؛ بارهای روی سقف را بردار!",
      en: allOff
        ? "The truck is ready — it fits through now!"
        : "The truck is taller than the clearance bar; unload the roof!",
    });
  };

  const highlightAll = hintPulse > 0 && !solved && !allOff;

  /* load positions sitting on the truck roof */
  const pos: Record<LoadId, { left: string; top: string }> = {
    ladder: { left: "3%", top: "-16%" },
    pipes: { left: "30%", top: "-12%" },
    crate: { left: "58%", top: "-20%" },
  };

  return (
    <Scene bg="linear-gradient(180deg,#ECEFF1 0%,#D7E3EA 58%,#B0BEC5 100%)">
      {/* mountain + tunnel */}
      <div className="absolute" style={{ right: "0%", top: "16%", width: "46%" }} aria-hidden>
        <svg viewBox="0 0 220 260" className="block w-full">
          <path d="M0 260 L0 120 Q110 -40 220 120 L220 260 Z" fill="#78909C" stroke="#455A64" strokeWidth="5" />
          {/* tunnel arch */}
          <path d="M62 260 L62 170 Q110 116 158 170 L158 260 Z" fill="#37474F" stroke="#263238" strokeWidth="5" />
          <path d="M74 260 L74 176 Q110 132 146 176 L146 260 Z" fill="#10161A" />
          {/* clearance bar */}
          <line x1="58" y1="172" x2="162" y2="172" stroke="#E53935" strokeWidth="4" strokeDasharray="8 7" />
          <circle cx="58" cy="172" r="4" fill="#E53935" />
          <circle cx="162" cy="172" r="4" fill="#E53935" />
          {/* arrow through tunnel */}
          {driving && !through && (
            <path d="M96 216 h28 m-8 -7 l8 7 -8 7" fill="none" stroke="#7CFFB2" strokeWidth="5" strokeLinecap="round" style={{ animation: "bob 0.8s ease-in-out infinite" }} />
          )}
        </svg>
      </div>

      {/* ground drop zone */}
      <div
        ref={groundRef}
        aria-hidden
        className="absolute"
        style={{ left: "3%", top: "80%", width: "34%", height: "14%" }}
      >
        <svg viewBox="0 0 180 60" className="block h-full w-full">
          <rect x="3" y="4" width="174" height="52" rx="10" fill="none" stroke="#8D6E63" strokeWidth="4" strokeDasharray="9 8" />
          <text x="90" y="37" textAnchor="middle" fontSize="17" fontWeight="900" fill="#8D6E63">{fa ? "این‌جا بگذار" : "drop here"}</text>
        </svg>
        {/* parked loads */}
        {removed.length > 0 && (
          <div className="absolute inset-0 flex items-center justify-center gap-1" aria-hidden>
            {removed.map((id) => (
              <svg key={id} viewBox="0 0 40 40" className="h-[72%]">
                {id === "ladder" && (
                  <g transform="rotate(-90 20 20)">
                    <rect x="10" y="4" width="20" height="32" rx="3" fill="#FFB74D" stroke="#8D5B00" strokeWidth="2.5" />
                    <line x1="14" y1="6" x2="14" y2="34" stroke="#8D5B00" strokeWidth="2" />
                    <line x1="26" y1="6" x2="26" y2="34" stroke="#8D5B00" strokeWidth="2" />
                    <line x1="14" y1="12" x2="26" y2="12" stroke="#8D5B00" strokeWidth="2" />
                    <line x1="14" y1="24" x2="26" y2="24" stroke="#8D5B00" strokeWidth="2" />
                  </g>
                )}
                {id === "pipes" && (
                  <g>
                    <rect x="4" y="12" width="32" height="7" rx="3.5" fill="#78909C" stroke="#37474F" strokeWidth="2" />
                    <rect x="4" y="22" width="32" height="7" rx="3.5" fill="#78909C" stroke="#37474F" strokeWidth="2" />
                  </g>
                )}
                {id === "crate" && <rect x="6" y="6" width="28" height="28" rx="4" fill="#A1887F" stroke="#5D4037" strokeWidth="2.5" />}
              </svg>
            ))}
          </div>
        )}
      </div>

      {/* truck */}
      <div className="absolute cursor-pointer" style={{ left: "6%", top: "42%", width: "44%" }} onClick={tapTruck} aria-hidden>
        <svg viewBox="0 0 230 190" className="block w-full" style={{ transform: driving || through ? `translateX(${through ? "150%" : "95%"})` : "translateX(0)", transition: "transform 1.5s ease-in-out" }}>
          {/* clearance ghost line at truck height */}
          {!driving && !through && (
            <line x1="10" y1={allOff ? "58" : "6"} x2="220" y2={allOff ? "58" : "6"} stroke="#E53935" strokeWidth="3" strokeDasharray="7 6" opacity="0.65" style={{ transition: "all .4s ease" }} />
          )}
          {/* cab */}
          <rect x="24" y={allOff || driving || through ? "64" : "40"} width="66" height="70" rx="9" fill="#FB8C00" stroke="#3E2723" strokeWidth="4.5" style={{ transition: "all .4s ease" }} />
          <rect x="34" y={allOff || driving || through ? "72" : "48"} width="30" height="26" rx="5" fill="#B3E5FC" stroke="#3E2723" strokeWidth="3" style={{ transition: "all .4s ease" }} />
          {/* trailer */}
          <rect x="92" y={allOff || driving || through ? "62" : "36"} width="118" height="72" rx="8" fill="#F5F5F5" stroke="#3E2723" strokeWidth="4.5" style={{ transition: "all .4s ease" }} />
          <text x="151" y={allOff || driving || through ? "105" : "80"} textAnchor="middle" fontSize="15" fontWeight="900" fill="#EF6C00" style={{ transition: "all .4s ease" }}>CITY</text>
          {/* wheels */}
          <circle cx="52" cy="140" r="20" fill="#37474F" stroke="#10161A" strokeWidth="4" />
          <circle cx="52" cy="140" r="8" fill="#90A4AE" />
          <circle cx="178" cy="140" r="20" fill="#37474F" stroke="#10161A" strokeWidth="4" />
          <circle cx="178" cy="140" r="8" fill="#90A4AE" />
        </svg>
        {/* roof loads (pre-removal) — HTML overlay above the truck svg */}
        {!driving && !through && LOADS.filter((l) => !removed.includes(l.id)).map((l) => {
          const p = pos[l.id];
          const drag = dragFor(l.id);
          return (
            <div
              key={l.id}
              ref={(el) => {
                dragRefs.current[l.id] = el;
              }}
              {...drag.bind}
              aria-label={fa ? l.labelFa : l.labelEn}
              onClick={(e) => e.stopPropagation()}
              className="absolute cursor-grab"
              style={{ left: p.left, top: p.top, width: "36%", transform: `translate(${drag.x}px, ${drag.y}px)`, touchAction: "none", filter: highlightAll ? "drop-shadow(0 0 12px #FFD154)" : undefined, zIndex: 2 }}
            >
              <svg viewBox="0 0 70 60" className="block w-full">
                {l.id === "ladder" && (
                  <g transform="rotate(-18 35 30)">
                    <rect x="16" y="2" width="38" height="56" rx="3" fill="#FFB74D" stroke="#8D5B00" strokeWidth="3.5" />
                    <line x1="24" y1="4" x2="24" y2="56" stroke="#8D5B00" strokeWidth="3" />
                    <line x1="46" y1="4" x2="46" y2="56" stroke="#8D5B00" strokeWidth="3" />
                    <line x1="24" y1="14" x2="46" y2="14" stroke="#8D5B00" strokeWidth="3" />
                    <line x1="24" y1="30" x2="46" y2="30" stroke="#8D5B00" strokeWidth="3" />
                    <line x1="24" y1="46" x2="46" y2="46" stroke="#8D5B00" strokeWidth="3" />
                  </g>
                )}
                {l.id === "pipes" && (
                  <g>
                    <rect x="6" y="8" width="58" height="13" rx="6.5" fill="#78909C" stroke="#37474F" strokeWidth="3" />
                    <rect x="6" y="24" width="58" height="13" rx="6.5" fill="#78909C" stroke="#37474F" strokeWidth="3" />
                    <rect x="6" y="40" width="58" height="13" rx="6.5" fill="#78909C" stroke="#37474F" strokeWidth="3" />
                  </g>
                )}
                {l.id === "crate" && (
                  <g>
                    <rect x="12" y="4" width="46" height="52" rx="5" fill="#A1887F" stroke="#5D4037" strokeWidth="3.5" />
                    <line x1="12" y1="22" x2="58" y2="22" stroke="#5D4037" strokeWidth="2.5" />
                    <line x1="12" y1="38" x2="58" y2="38" stroke="#5D4037" strokeWidth="2.5" />
                  </g>
                )}
              </svg>
            </div>
          );
        })}
      </div>

      {/* height status chip */}
      <div className="absolute" style={{ left: "42%", top: "9%" }} aria-hidden>
        <div
          className="px-3 py-1 text-xs font-black"
          style={{
            background: allOff ? "#C8E6C9" : "#FFCDD2",
            color: allOff ? "#1B5E20" : "#B71C1C",
            border: `3px solid ${allOff ? "#2E7D32" : "#C62828"}`,
            borderRadius: 999,
            whiteSpace: "nowrap",
            animation: "pop-in .3s ease both",
          }}
        >
          {allOff ? (fa ? "ارتفاع مناسب ✓" : "Height OK ✓") : fa ? "خیلی بلند!" : "Too tall!"}
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#37474F]">
          {done
            ? fa
              ? "کامیون از تونل گذشت!"
              : "The truck made it through!"
            : through
              ? fa
                ? "خسته نباشی؛ رد شد!"
                : "It fits — through it goes!"
              : driving
                ? fa
                  ? "کامیون راه افتاد..."
                  : "The truck is rolling..."
                : allOff
                  ? fa
                    ? "کامیون کوتاه شد؛ حالا عبور کن!"
                    : "The truck is short now — off it goes!"
                  : fa
                    ? "بارهای بلند سقف را یکی‌یکی روی زمین بکش."
                    : "Drag each tall roof load down to the ground."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#FB8C00", color: "#fff", border: "3px solid #E65100", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "عبور موفق!" : "Through the tunnel!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FB8C00", "#FFD54F", "#7CFFB2", "#78909C"][i]} stroke="#E65100" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
