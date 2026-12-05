"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 276 — The Full Bin. DOCX: سطل زباله پر شده؛ شهر را تمیز کن /   */
/* زباله‌ها را داخل سطل مناسب بینداز و در آن را ببند. (Drag) Three      */
/* pieces of litter lie on the pavement. Drag each into the bin mouth  */
/* → it pops inside (counter 0→3). When all three are in, tap the lid  */
/* to close it → the street sparkles → win. Tapping the lid early =    */
/* mistake; dropping litter off-target = silent snap back.             */
/* Differs from L271 (letters matched by number) and L281 (shape       */
/* patches): category drag into one container + a closing action.      */
/* ------------------------------------------------------------------ */

type BinItem = "peel" | "can" | "paper";

export default function Level276({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [inBin, setInBin] = useState<Record<BinItem, boolean>>({ peel: false, can: false, paper: false });
  const [lidClosed, setLidClosed] = useState(false);
  const [done, setDone] = useState(false);
  const binRef = useRef<HTMLDivElement | null>(null);
  const peelRef = useRef<HTMLDivElement | null>(null);
  const canRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const allIn = (Object.values(inBin) as boolean[]).every(Boolean);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1800)
    );
  };

  const tryDrop = (item: BinItem, hostRef: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => {
    if (inBin[item] || doneRef.current) return;
    if (overElement(hostRef, binRef, 26)) {
      api.reset();
      const nextCount = Object.values({ ...inBin, [item]: true }).filter(Boolean).length;
      setInBin((prev) => ({ ...prev, [item]: true }));
      onProgress((nextCount / 3) * 0.85);
      sfx.pop();
    } else {
      api.reset();
    }
  };

  const dragPeel = useDragMove((d, api) => tryDrop("peel", peelRef, api));
  const dragCan = useDragMove((d, api) => tryDrop("can", canRef, api));
  const dragPaper = useDragMove((d, api) => tryDrop("paper", paperRef, api));

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapLid = () => {
    if (solved || doneRef.current || lidClosed || done) return;
    if (!allIn) {
      sfx.fail();
      onMistake({
        fa: "اول همهٔ زباله‌ها را داخل سطل بینداز.",
        en: "First drop all the litter into the bin.",
      });
      return;
    }
    setLidClosed(true);
    sfx.whoosh();
    onProgress(0.95);
    timers.current.push(setTimeout(finish, 1200));
  };

  const litterPos: Record<BinItem, { left: string; top: string; w: string }> = {
    peel: { left: "8%", top: "62%", w: "17%" },
    can: { left: "22%", top: "76%", w: "11%" },
    paper: { left: "34%", top: "60%", w: "13%" },
  };
  const litterRefs: Record<BinItem, React.RefObject<HTMLDivElement | null>> = { peel: peelRef, can: canRef, paper: paperRef };
  const drags: Record<BinItem, ReturnType<typeof useDragMove>> = { peel: dragPeel, can: dragCan, paper: dragPaper };

  const hlLitter = hintPulse > 0 && !solved && !allIn;
  const hlLid = hintPulse > 0 && !solved && allIn && !lidClosed;

  return (
    <Scene bg="linear-gradient(180deg,#FFEDC9 0%,#FFF8E6 48%,#D7CBA9 100%)">
      {/* pavement */}
      <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ background: "#B7A98C", borderTop: "6px solid #8C7B5A" }} aria-hidden>
        {[14, 38, 62, 86].map((x) => (
          <div key={x} className="absolute top-0 h-full" style={{ left: `${x}%`, borderLeft: "4px solid rgba(140,123,90,.45)" }} />
        ))}
      </div>
      {/* hedge backdrop */}
      <svg viewBox="0 0 400 80" className="absolute" style={{ left: 0, top: "10%", width: "100%" }} aria-hidden>
        <ellipse cx="60" cy="60" rx="70" ry="34" fill="#8BC34A" stroke="#558B2F" strokeWidth="4" />
        <ellipse cx="180" cy="66" rx="80" ry="30" fill="#9CCC65" stroke="#558B2F" strokeWidth="4" />
        <ellipse cx="320" cy="58" rx="75" ry="36" fill="#8BC34A" stroke="#558B2F" strokeWidth="4" />
      </svg>

      {/* trash bin + lid */}
      <div className="absolute" style={{ left: "68%", top: "38%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 130 190" className="block w-full">
          {!lidClosed && !done && (
            <g style={{ transition: "transform .5s", transformOrigin: "95px 30px", transform: "rotate(-58deg)" }}>
              <ellipse cx="95" cy="30" rx="52" ry="14" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
            </g>
          )}
          {(lidClosed || done) && (
            <g style={{ transition: "transform .5s" }}>
              <ellipse cx="65" cy="30" rx="52" ry="14" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
              <rect x="58" y="10" width="14" height="8" rx="3" fill="#78909C" stroke="#546E7A" strokeWidth="3" />
            </g>
          )}
          <path d="M28 44 h74 l-8 132 q-1 10 -11 10 h-36 q-10 0 -11 -10 z" fill="#78909C" stroke="#37474F" strokeWidth="5" />
          {[46, 64, 82, 100].map((y) => (
            <line key={y} x1="34" y1={y} x2="96" y2={y} stroke="#546E7A" strokeWidth="4" />
          ))}
          {/* small leaf already resting inside the full bin */}
          <path d="M64 152 Q70 142 84 146 Q82 156 68 156 Q65 155 64 152 Z" fill="#9CCC65" stroke="#33691E" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M68 151 Q76 147 81 148" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* three big leaves (complete, unclipped, distinct shapes + veins) appear as litter is dropped in */}
          {inBin.peel && (
            <g>
              <path d="M32 80 Q40 56 66 60 Q68 82 44 88 Q36 88 32 80 Z" fill="#8BC34A" stroke="#33691E" strokeWidth="3" strokeLinejoin="round" />
              <path d="M38 78 Q52 68 62 62" stroke="#33691E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <path d="M46 72 L47 78" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M54 66 L55 72" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}
          {inBin.can && (
            <g>
              <path d="M56 102 Q56 84 76 84 Q94 86 90 104 Q74 112 56 102 Z" fill="#7CB342" stroke="#33691E" strokeWidth="3" strokeLinejoin="round" />
              <path d="M62 98 Q78 90 86 90" stroke="#33691E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <path d="M72 91 L73 99" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M80 92 L80 100" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}
          {inBin.paper && (
            <g>
              <path d="M34 134 Q44 110 64 118 Q60 140 42 142 Q36 141 34 134 Z" fill="#AED581" stroke="#33691E" strokeWidth="3" strokeLinejoin="round" />
              <path d="M40 130 Q52 120 60 121" stroke="#33691E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <path d="M48 122 L49 129" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
              <path d="M55 122 L54 130" stroke="#33691E" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}
        </svg>
        {/* lid tap zone */}
        <button
          onClick={tapLid}
          disabled={solved || done || lidClosed}
          aria-label={fa ? "درِ سطل" : "bin lid"}
          className="absolute cursor-pointer"
          style={{ left: "-6%", top: "-14%", width: "86%", height: "34%", background: "transparent", border: "none", filter: hlLid ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        />
      </div>

      {/* litter items */}
      {(["peel", "can", "paper"] as BinItem[]).map((item) =>
        inBin[item] ? null : (
              <div
                key={item}
                ref={litterRefs[item]}
                {...drags[item].bind}
                className="absolute cursor-grab touch-none"
                style={{
                  left: litterPos[item].left,
                  top: litterPos[item].top,
                  width: litterPos[item].w,
                  touchAction: "none",
                  transform: `translate(${drags[item].x}px, ${drags[item].y}px)`,
                  filter: hlLitter ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                  zIndex: 6,
                }}
                aria-hidden
              >
                {item === "peel" && (
                  <svg viewBox="0 0 90 60" className="block w-full">
                    <path d="M12 46 q16 -30 34 -12 q16 16 32 -8 q4 26 -22 34 q-24 8 -32 -6 q-8 -10 -0 -8 z" fill="#C0CA33" stroke="#827717" strokeWidth="3.5" />
                    <path d="M28 30 q10 6 22 4" stroke="#827717" strokeWidth="2.5" fill="none" />
                  </svg>
                )}
                {item === "can" && (
                  <svg viewBox="0 0 60 74" className="block w-full">
                    <rect x="8" y="6" width="44" height="60" rx="8" fill="#EC9BB4" stroke="#96405D" strokeWidth="3.5" />
                    <line x1="8" y1="22" x2="52" y2="22" stroke="#96405D" strokeWidth="3" />
                    <line x1="8" y1="50" x2="52" y2="50" stroke="#96405D" strokeWidth="3" />
                    <ellipse cx="30" cy="8" rx="18" ry="5" fill="#D95FA6" stroke="#96405D" strokeWidth="3" />
                  </svg>
                )}
                {item === "paper" && (
                  <svg viewBox="0 0 70 62" className="block w-full">
                    <path d="M10 34 q6 -22 26 -14 q4 -16 20 -8 q16 -6 12 12 q10 6 -2 16 q2 12 -14 12 q-8 10 -20 4 q-18 6 -16 -8 q-8 -6 -6 -14 z" fill="#FFF7E8" stroke="#8C7B5A" strokeWidth="3" />
                    <path d="M22 26 q12 -6 26 0 M24 36 q10 6 22 2" stroke="#B7A98C" strokeWidth="2.4" fill="none" />
                  </svg>
                )}
              </div>
            )
          )}

      {/* bin drop zone (invisible) */}
      <div ref={binRef} className="absolute" style={{ left: "66%", top: "42%", width: "28%", height: "40%" }} aria-hidden />

      {/* counter chip */}
      <div className="absolute" style={{ left: "50%", top: "3%", transform: "translateX(-50%)" }} aria-hidden>
        <div className="rounded-full px-4 py-1 text-xs font-black" style={{ background: "#546E7A", color: "#fff", border: "3px solid #37474F" }}>
          {fa ? "زباله‌ها: " : "Litter: "}
          {Object.values(inBin).filter(Boolean).length}/3
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#558B2F", color: "#fff", border: "3px solid #33691E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "شهری تمیز!" : "Clean city!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#558B2F", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#33691E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
