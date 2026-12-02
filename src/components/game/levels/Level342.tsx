"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 342 — The Squeezed Robot. DOCX: ربات نمی‌تواند از شکاف عبور   */
/* کند. / بازوهای ربات را جمع کن تا باریک شود. (تغییر شکل) A chunky    */
/* robot stands left of a wall with a narrow slot: both arms stick     */
/* out sideways and its antenna points up. Drag each arm tip onto its  */
/* body → it folds down with a pop; drag the antenna ball down → it    */
/* tucks too. Once all 3 parts are tucked the robot is slim (a glow    */
/* badge says "slim!"). Drag the robot right: if any part is still     */
/* out when its nose hits the wall → bump, shake + mistake, robot      */
/* pushed back; if slim → it slides through the gap → win.             */
/* Differs from L34 (Transform Legs) and L298 (Rotate piece into slot) */
/* and L306 (clear path): multi-part tuck transform plus a pass/bump   */
/* wall test.                                                          */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const WALL_X = 640;
const SLOT_TOP = 150;
const SLOT_BOTTOM = 430;
const ROBOT_HOME_X = 210;
const PASS_X = WALL_X + 170;

export default function Level342({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [robotX, setRobotX] = useState(ROBOT_HOME_X);
  const [arms, setArms] = useState<"out" | "tucked">("out");
  const [antenna, setAntenna] = useState<"up" | "tucked">("up");
  const [dragging, setDragging] = useState<"robot" | "armL" | "armR" | "antenna" | null>(null);
  const [bump, setBump] = useState(false);
  const [passed, setPassed] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const slim = arms === "tucked" && antenna === "tucked";

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const tuckPart = (part: "arms" | "antenna") => {
    sfx.pop();
    if (part === "arms") setArms("tucked");
    else setAntenna("tucked");
    const after = part === "arms" ? true : arms === "tucked";
    const afterAnt = part === "antenna" ? true : antenna === "tucked";
    const frac = ((after ? 1 : 0) + (afterAnt ? 1 : 0)) / 3;
    onProgress(0.1 + frac * 0.5);
    if (after && afterAnt) {
      timers.current.push(setTimeout(() => sfx.unlock(), 300));
    }
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    const cy = 380;
    // arm tips
    if (arms === "out" && Math.hypot(p.x - (robotX - 120), p.y - (cy - 60)) < 46) {
      setDragging("armL");
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    if (arms === "out" && Math.hypot(p.x - (robotX + 120), p.y - (cy - 60)) < 46) {
      setDragging("armR");
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    // antenna ball
    if (antenna === "up" && Math.hypot(p.x - robotX, p.y - (cy - 210)) < 46) {
      setDragging("antenna");
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    // robot body
    if (Math.abs(p.x - robotX) < 80 && Math.abs(p.y - cy) < 120) {
      setDragging("robot");
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (dragging === "robot") {
      setRobotX(Math.max(ROBOT_HOME_X, Math.min(passed ? PASS_X : WALL_X + 60, p.x)));
    }
    // arm/antenna drags just snap on release
  };

  const onUp = () => {
    if (!dragging) return;
    const d = dragging;
    setDragging(null);
    if (d === "armL" || d === "armR") {
      tuckPart("arms");
      return;
    }
    if (d === "antenna") {
      tuckPart("antenna");
      return;
    }
    // robot move: check wall collision at the slot
    if (robotX + 78 >= WALL_X && !slim) {
      // bump!
      sfx.fail();
      onMistake({
        fa: "ضخ! دست‌ها و آنتن هنوز بیرون‌اند؛ اول جمعشان کن.",
        en: "Thud! The arms and antenna still stick out; tuck them first.",
      });
      setBump(true);
      setRobotX(ROBOT_HOME_X);
      timers.current.push(setTimeout(() => setBump(false), 550));
    } else if (slim && robotX > WALL_X + 40) {
      doneRef.current = true;
      setPassed(true);
      sfx.whoosh();
      timers.current.push(setTimeout(() => sfx.sparkle(), 350));
      timers.current.push(setTimeout(() => sfx.fanfare(), 950));
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1300)
      );
    }
  };

  const hlParts = hintPulse > 0 && !slim && !solved;
  const hlRobot = hintPulse > 0 && slim && !passed && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#1A1030 0%,#2C1D4E 55%,#1C1233 100%)">
      {/* stars */}
      {[{ l: "6%", t: "8%" }, { l: "20%", t: "5%" }, { l: "36%", t: "11%" }, { l: "88%", t: "8%" }, { l: "76%", t: "5%" }].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + i * 0.25}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none", cursor: dragging ? "grabbing" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* floor */}
          <rect x="0" y="470" width={VW} height="90" fill="#241B44" />
          <rect x="0" y="470" width={VW} height="10" fill="#31265C" />

          {/* wall with slot */}
          <g style={{ filter: slim && !passed ? "drop-shadow(0 0 10px #A5D6A7)" : undefined }}>
            <path
              d={`M ${WALL_X} 0 L ${WALL_X + 46} 0 L ${WALL_X + 46} ${SLOT_TOP} L ${WALL_X} ${SLOT_TOP} Z M ${WALL_X} ${SLOT_BOTTOM} L ${WALL_X + 46} ${SLOT_BOTTOM} L ${WALL_X + 46} ${VH} L ${WALL_X} ${VH} Z`}
              fill="#3B2C68"
              stroke="#4E3B85"
              strokeWidth="5"
            />
            {/* slot glow arrows when slim */}
            {slim && !passed && [0, 1].map((i) => (
              <path key={i} d={`M ${WALL_X + 10 + i * 18} 240 l 14 14 l -14 14`} fill="none" stroke="#7FCB8F" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" style={{ animation: `breathe 1s ${i * 0.2}s ease-in-out infinite` }} />
            ))}
          </g>

          {/* robot */}
          <g
            transform={`translate(${robotX + (passed ? 240 : 0)} 380)`}
            style={{
              cursor: "grab",
              transition: dragging === "robot" || passed ? (passed ? "transform 1s ease" : "none") : "transform .3s ease",
              animation: bump ? "shake-hard .45s ease-in-out" : undefined,
              filter: hlRobot || passed ? "drop-shadow(0 0 14px #A5D6A7)" : hlParts ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            {/* antenna */}
            {antenna === "up" ? (
              <g style={{ cursor: "grab" }}>
                <line x1="0" y1="-88" x2="0" y2="-138" stroke="#9AA5B1" strokeWidth="8" strokeLinecap="round" />
                <circle cx="0" cy="-150" r="16" fill="#FF6B81" stroke="#C24356" strokeWidth="4" />
              </g>
            ) : (
              <g>
                <line x1="0" y1="-88" x2="0" y2="-104" stroke="#9AA5B1" strokeWidth="8" strokeLinecap="round" />
                <circle cx="0" cy="-110" r="13" fill="#C24356" stroke="#9A3344" strokeWidth="3" />
              </g>
            )}
            {/* head */}
            <rect x="-46" y="-92" width="92" height="62" rx="18" fill="#7FCB8F" stroke="#3E8E52" strokeWidth="5" />
            {/* eyes */}
            <circle cx="-16" cy="-62" r="9" fill="#10241A" />
            <circle cx="16" cy="-62" r="9" fill="#10241A" />
            <circle cx="-14" cy="-65" r="3" fill="#fff" />
            <circle cx="18" cy="-65" r="3" fill="#fff" />
            <path d="M -10 -46 q 10 8 20 0" fill="none" stroke="#10241A" strokeWidth="4" strokeLinecap="round" />
            {/* body */}
            <rect x="-52" y="-30" width="104" height="112" rx="24" fill="#57B868" stroke="#2F7A3E" strokeWidth="5" />
            <rect x="-24" y="-8" width="48" height="34" rx="10" fill="#2F7A3E" />
            <circle cx="-12" cy="9" r="7" fill="#FFD154" />
            <circle cx="12" cy="9" r="7" fill="#FFD154" />
            {/* arms */}
            {arms === "out" ? (
              <g>
                <line x1="-52" y1="6" x2="-110" y2="-52" stroke="#57B868" strokeWidth="20" strokeLinecap="round" />
                <line x1="-52" y1="6" x2="-110" y2="-52" stroke="#2F7A3E" strokeWidth="6" strokeLinecap="round" />
                <circle cx="-118" cy="-60" r="18" fill="#FFD154" stroke="#C9A227" strokeWidth="4" style={{ cursor: "grab" }} />
                <line x1="52" y1="6" x2="110" y2="-52" stroke="#57B868" strokeWidth="20" strokeLinecap="round" />
                <line x1="52" y1="6" x2="110" y2="-52" stroke="#2F7A3E" strokeWidth="6" strokeLinecap="round" />
                <circle cx="118" cy="-60" r="18" fill="#FFD154" stroke="#C9A227" strokeWidth="4" style={{ cursor: "grab" }} />
              </g>
            ) : (
              <g>
                <line x1="-52" y1="0" x2="-30" y2="20" stroke="#57B868" strokeWidth="20" strokeLinecap="round" />
                <circle cx="-26" cy="24" r="14" fill="#C9A227" stroke="#9A7A18" strokeWidth="3" />
                <line x1="52" y1="0" x2="30" y2="20" stroke="#57B868" strokeWidth="20" strokeLinecap="round" />
                <circle cx="26" cy="24" r="14" fill="#C9A227" stroke="#9A7A18" strokeWidth="3" />
              </g>
            )}
            {/* legs */}
            <rect x="-38" y="82" width="22" height="34" rx="9" fill="#3E8E52" />
            <rect x="16" y="82" width="22" height="34" rx="9" fill="#3E8E52" />
            {/* slim badge */}
            {slim && (
              <g transform="translate(0 -178)" style={{ animation: "pop-in .35s ease both" }}>
                <rect x="-52" y="-20" width="104" height="34" rx="17" fill="#7FCB8F" stroke="#3E8E52" strokeWidth="3" />
                <text x="0" y="4" textAnchor="middle" fontSize="17" fontWeight="900" fill="#10241A" fontFamily="inherit">
                  {fa ? "باریک شد!" : "Slim!"}
                </text>
              </g>
            )}
          </g>

          {/* bump star */}
          {bump && (
            <g transform={`translate(${WALL_X - 6} 300)`} style={{ animation: "pop-in .25s ease both" }}>
              <path d="M0 -28 L6 -8 L26 -4 L6 6 L0 26 L-6 6 L-26 -4 L-6 -8 Z" fill="#EF5350" />
              <path d="M0 -14 L3 -4 L13 -2 L3 4 L0 14 L-3 4 L-13 -2 L-3 -4 Z" fill="#FFD154" />
            </g>
          )}
        </svg>
      </div>

      {/* tuck checklist */}
      <div className="absolute z-30 flex items-center justify-center gap-3" style={{ left: 0, right: 0, bottom: "4%" }} aria-hidden>
        <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: arms === "tucked" ? "#7FCB8F" : "#2A3A55", color: arms === "tucked" ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }}>
          {fa ? (arms === "tucked" ? "دست‌ها: جمع شد ✓" : "دست‌ها: بیرون") : arms === "tucked" ? "Arms: tucked ✓" : "Arms: out"}
        </span>
        <span className="rounded-full px-3 py-1 text-xs font-black" style={{ background: antenna === "tucked" ? "#7FCB8F" : "#2A3A55", color: antenna === "tucked" ? "#1B2630" : "#E8DCCE", border: "2px solid #26343B" }}>
          {fa ? (antenna === "tucked" ? "آنتن: جمع شد ✓" : "آنتن: بالا") : antenna === "tucked" ? "Antenna: tucked ✓" : "Antenna: up"}
        </span>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "ربات از شکاف عبور کرد!" : "The robot squeezed through the gap!"
            : passed
              ? fa ? "رسید به آن‌طرف!" : "Made it across!"
              : slim
                ? fa ? "ربات باریک شد؛ حالا او را از شکاف عبور بده." : "The robot is slim; now slide it through the gap."
                : fa ? "نوک دست‌ها و آنتن را بگیر و به بدنش بچسبان." : "Grab the arm tips and the antenna; tuck them in."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "عبور موفق! 🤖" : "Through! 🤖"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#57B868", "#7FCB8F", "#FF6B81"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
