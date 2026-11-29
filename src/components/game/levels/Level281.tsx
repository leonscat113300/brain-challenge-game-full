"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 281 — The Pothole Street. DOCX: خیابان پر از چاله است /        */
/* قطعات آسفالت را روی چاله‌های هم‌شکل قرار بده. (تطبیق) The road has   */
/* three potholes (circle, square, triangle) and a tray of three       */
/* asphalt patches with the same shapes. Drag each patch onto its      */
/* matching pothole → it fills in. Wrong hole = snap back + mistake.   */
/* When all three are filled, a road roller drives across and smooths  */
/* the street → win.                                                   */
/* Differs from L271 (letters by number) and L230 (shadows): geometric */
/* shape-to-hole matching on the road itself, plus a roller finale.    */
/* ------------------------------------------------------------------ */

type Shape = "circle" | "square" | "triangle";

const SHAPES: Shape[] = ["circle", "square", "triangle"];

export default function Level281({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<Record<Shape, boolean>>({ circle: false, square: false, triangle: false });
  const [rolling, setRolling] = useState(false);
  const [done, setDone] = useState(false);
  const holeRefs: Record<Shape, React.RefObject<HTMLDivElement | null>> = {
    circle: useRef<HTMLDivElement | null>(null),
    square: useRef<HTMLDivElement | null>(null),
    triangle: useRef<HTMLDivElement | null>(null),
  };
  const patchRefs: Record<Shape, React.RefObject<HTMLDivElement | null>> = {
    circle: useRef<HTMLDivElement | null>(null),
    square: useRef<HTMLDivElement | null>(null),
    triangle: useRef<HTMLDivElement | null>(null),
  };
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const allFilled = (Object.values(filled) as boolean[]).every(Boolean);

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

  const tryDrop = (shape: Shape, api: { reset: () => void }) => {
    if (filled[shape] || doneRef.current) return;
    const patchRef = patchRefs[shape];
    let matched = false;
    let wrong = false;
    for (const s of SHAPES) {
      if (overElement(patchRef, holeRefs[s], 24)) {
        if (s === shape) matched = true;
        else wrong = true;
        break;
      }
    }
    if (matched) {
      api.reset();
      const n = Object.values({ ...filled, [shape]: true }).filter(Boolean).length;
      setFilled((prev) => ({ ...prev, [shape]: true }));
      onProgress((n / 3) * 0.8);
      if (n === 3 && !doneRef.current) {
        setRolling(true);
        sfx.whoosh();
        timers.current.push(
          setTimeout(() => {
            sfx.cheer();
            timers.current.push(setTimeout(finish, 1400));
          }, 2100)
        );
      }
      sfx.pop();
    } else if (wrong) {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "شکل قطعه با این چاله جور نیست؛ قطعهٔ هم‌شکل را پیدا کن.",
        en: "That patch shape doesn't fit this hole; find the matching one.",
      });
    } else {
      api.reset();
    }
  };

  const dragCircle = useDragMove((d, api) => tryDrop("circle", api));
  const dragSquare = useDragMove((d, api) => tryDrop("square", api));
  const dragTriangle = useDragMove((d, api) => tryDrop("triangle", api));
  const drags: Record<Shape, ReturnType<typeof useDragMove>> = { circle: dragCircle, square: dragSquare, triangle: dragTriangle };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const holePos: Record<Shape, { left: string }> = { circle: { left: "14%" }, square: { left: "42%" }, triangle: { left: "70%" } };
  const patchPos: Record<Shape, { left: string }> = { circle: { left: "10%" }, square: { left: "38%" }, triangle: { left: "66%" } };
  const hlPatches = hintPulse > 0 && !solved && !allFilled;

  const holeShapeSvg = (shape: Shape, filledNow: boolean) => {
    const fill = filledNow ? "#5D4A32" : "#263238";
    const stroke = filledNow ? "#3B2E1E" : "#11181D";
    const dash = filledNow ? undefined : "9 7";
    if (shape === "circle")
      return (
        <svg viewBox="0 0 90 80" className="block h-full w-full">
          <circle cx="45" cy="40" r="30" fill={fill} stroke={stroke} strokeWidth="5" strokeDasharray={dash} />
        </svg>
      );
    if (shape === "square")
      return (
        <svg viewBox="0 0 90 80" className="block h-full w-full">
          <rect x="14" y="10" width="62" height="60" rx="8" fill={fill} stroke={stroke} strokeWidth="5" strokeDasharray={dash} />
        </svg>
      );
    return (
      <svg viewBox="0 0 90 80" className="block h-full w-full">
        <polygon points="45,8 80,72 10,72" fill={fill} stroke={stroke} strokeWidth="5" strokeDasharray={dash} />
      </svg>
    );
  };

  const patchShapeSvg = (shape: Shape) => {
    if (shape === "circle")
      return (
        <svg viewBox="0 0 90 80" className="block h-full w-full">
          <circle cx="45" cy="40" r="30" fill="#616161" stroke="#3B3B3B" strokeWidth="5" />
          <circle cx="34" cy="28" r="3" fill="#8D8D8D" />
          <circle cx="54" cy="44" r="3" fill="#8D8D8D" />
          <circle cx="44" cy="56" r="2.6" fill="#8D8D8D" />
        </svg>
      );
    if (shape === "square")
      return (
        <svg viewBox="0 0 90 80" className="block h-full w-full">
          <rect x="14" y="10" width="62" height="60" rx="8" fill="#616161" stroke="#3B3B3B" strokeWidth="5" />
          <circle cx="30" cy="26" r="3" fill="#8D8D8D" />
          <circle cx="56" cy="42" r="3" fill="#8D8D8D" />
          <circle cx="40" cy="56" r="2.6" fill="#8D8D8D" />
        </svg>
      );
    return (
      <svg viewBox="0 0 90 80" className="block h-full w-full">
        <polygon points="45,8 80,72 10,72" fill="#616161" stroke="#3B3B3B" strokeWidth="5" />
        <circle cx="44" cy="30" r="3" fill="#8D8D8D" />
        <circle cx="52" cy="48" r="3" fill="#8D8D8D" />
        <circle cx="38" cy="54" r="2.6" fill="#8D8D8D" />
      </svg>
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFE7C4 0%,#FFF5E0 38%,#EAD9B8 100%)">
      {/* patches tray */}
      <div className="absolute" style={{ left: "6%", top: "3%", width: "88%", height: "22%", borderRadius: 16, background: "rgba(255,247,232,.75)", border: "3px dashed #B7A98C" }} aria-hidden />
      {SHAPES.map(
        (shape) =>
          !filled[shape] && (
            <div
              key={shape}
              ref={patchRefs[shape]}
              {...drags[shape].bind}
              className="absolute cursor-grab touch-none"
              style={{
                left: patchPos[shape].left,
                top: "5%",
                width: "16%",
                height: "17%",
                touchAction: "none",
                transform: `translate(${drags[shape].x}px, ${drags[shape].y}px)`,
                filter: hlPatches ? "drop-shadow(0 0 12px #FFD154)" : undefined,
                zIndex: 7,
              }}
              aria-hidden
            >
              {patchShapeSvg(shape)}
            </div>
          )
      )}

      {/* road */}
      <div className="absolute inset-x-0" style={{ top: "36%", height: "42%", background: "#78868F", borderTop: "8px solid #5D6B74", borderBottom: "8px solid #5D6B74" }} aria-hidden>
        <div className="absolute inset-x-0" style={{ top: "47%", borderBottom: "6px dashed #FFF7E8" }} />
      </div>
      {/* sidewalk */}
      <div className="absolute inset-x-0 bottom-0 h-[18%]" style={{ background: "#C9B896", borderTop: "6px solid #9C8A66" }} aria-hidden />

      {/* potholes */}
      {SHAPES.map((shape) => (
        <div key={shape} ref={holeRefs[shape]} className="absolute" style={{ left: holePos[shape].left, top: "44%", width: "16%", height: "24%" }} aria-hidden>
          {holeShapeSvg(shape, filled[shape])}
        </div>
      ))}

      {/* road roller crosses when all filled */}
      {rolling && (
        <div
          className="pointer-events-none absolute"
          style={{ left: "-18%", top: "58%", width: "20%", animation: "drive-by 2.2s linear forwards", zIndex: 8 }}
          aria-hidden
        >
          <svg viewBox="0 0 110 80" className="block w-full">
            <rect x="26" y="14" width="56" height="30" rx="8" fill="#FFB300" stroke="#8D5B00" strokeWidth="4" />
            <rect x="34" y="20" width="24" height="16" rx="4" fill="#FFF7E8" stroke="#8D5B00" strokeWidth="3" />
            <circle cx="30" cy="58" r="15" fill="#546E7A" stroke="#263238" strokeWidth="4" />
            <circle cx="76" cy="62" r="11" fill="#37474F" stroke="#263238" strokeWidth="4" />
            <line x1="18" y1="58" x2="42" y2="58" stroke="#263238" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* counter chip */}
      <div className="absolute" style={{ right: "4%", top: "3%" }} aria-hidden>
        <div className="rounded-full px-4 py-1 text-xs font-black" style={{ background: "#546E7A", color: "#fff", border: "3px solid #37474F" }}>
          {fa ? "چاله‌ها: " : "Potholes: "}
          {Object.values(filled).filter(Boolean).length}/3
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4A32]">
          {done
            ? fa
              ? "خیابان صاف شد!"
              : "The street is smooth!"
            : rolling
              ? ""
              : allFilled
                ? fa
                  ? "غلتک می‌آید تا خیابان را صاف کند!"
                  : "The roller is coming to smooth the street!"
                : fa
                  ? "هر قطعهٔ آسفالت را روی چالهٔ هم‌شکلش بکش."
                  : "Drag each asphalt patch onto its matching hole."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#455A64", color: "#fff", border: "3px solid #263238", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "جادهٔ بی‌چاله!" : "No more potholes!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#455A64", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#263238" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
