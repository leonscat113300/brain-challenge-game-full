"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, DragState, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 315 — The Space Snack. DOCX: موجود فضایی گرسنه است؛ غذایش را    */
/* پیدا کن / سنگ بنفش را کنار بزن؛ خوراکی فضایی پشت آن پنهان شده است.    */
/* (Hidden Snack + Feed Drag) A hungry alien pats its empty belly.      */
/* Three rocks lie on the ground — the purple one glows faintly. Drag   */
/* the purple rock aside → a glowing star-fruit pops out. Then drag the */
/* fruit to the alien's mouth → chomp, belly fills, happy wiggle → win. */
/* Wrong rocks slide aside harmlessly (empty patch, dust puff).         */
/* Differs from L304 (zoom reveal) and L321 (rope rescue): hidden item  */
/* behind a movable rock followed by a feed-the-character drag.         */
/* ------------------------------------------------------------------ */

const ROCKS = [
  { key: "gray", left: "44%", top: "58%", w: "11%" },
  { key: "blue", left: "58%", top: "66%", w: "10%" },
  { key: "purple", left: "72%", top: "56%", w: "13%" },
];

export default function Level315({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [moved, setMoved] = useState<Record<string, boolean>>({});
  const [snackOut, setSnackOut] = useState(false);
  const [fed, setFed] = useState(false);
  const [eating, setEating] = useState(false);
  const [done, setDone] = useState(false);
  const mouthRef = useRef<HTMLDivElement>(null);
  const rockRefs: Record<string, React.RefObject<HTMLDivElement | null>> = {
    gray: useRef<HTMLDivElement>(null),
    blue: useRef<HTMLDivElement>(null),
    purple: useRef<HTMLDivElement>(null),
  };
  const snackRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const makeRockDrop = (key: string) => (d: DragState, { reset }: { reset: () => void }) => {
    if (doneRef.current || solved || moved[key]) return;
    if (key === "purple") {
      sfx.chime();
      setMoved((m) => ({ ...m, [key]: true }));
      timers.current.push(setTimeout(() => setSnackOut(true), 320));
      timers.current.push(setTimeout(() => sfx.pop(), 400));
      onProgress(0.45);
    } else {
      sfx.shake();
      reset();
      onMistake({
        fa: "این سنگ چیزی ندارد؛ سنگ بنفش را امتحان کن!",
        en: "Nothing under that rock; try the purple one!",
      });
    }
  };

  const rockMovers = {
    gray: useDragMove(makeRockDrop("gray")),
    blue: useDragMove(makeRockDrop("blue")),
    purple: useDragMove(makeRockDrop("purple")),
  };

  const snackMove = useDragMove((d, { reset }) => {
    if (doneRef.current || solved || fed) return;
    if (overElement(snackRef, mouthRef, 8)) {
      setFed(true);
      sfx.pop();
      timers.current.push(setTimeout(() => setEating(true), 350));
      timers.current.push(setTimeout(() => sfx.coin(), 700));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        sfx.sparkle();
      }, 1500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2000));
      timers.current.push(setTimeout(() => onSolved(), 2600));
    } else {
      sfx.whoosh();
      reset();
    }
  });

  const tapAlien = () => {
    if (doneRef.current || solved || eating || fed) return;
    sfx.fail();
    onMistake({
      fa: "معده‌اش خالی است؛ اول خوراکی را پیدا کن!",
      en: "Its belly is empty; find the snack first!",
    });
  };

  const hlPurple = hintPulse > 0 && !solved && !snackOut && !done;
  const hlSnack = hintPulse > 0 && !solved && snackOut && !fed && !done;

  return (
    <Scene bg="linear-gradient(180deg,#1B2432 0%,#2C3A4E 55%,#4E4640 92%,#7A6E62 100%)">
      {/* stars */}
      {[
        { l: "10%", t: "8%" }, { l: "28%", t: "15%" }, { l: "50%", t: "9%" }, { l: "70%", t: "14%" }, { l: "89%", t: "8%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.1 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* hungry alien */}
      <div className="absolute" style={{ left: "6%", top: "22%", width: "24%" }}>
        <button
          onClick={tapAlien}
          disabled={solved || eating || done}
          aria-label={fa ? "موجود فضایی" : "alien"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ animation: eating ? undefined : "bob 1.8s ease-in-out infinite alternate" }}
        >
          <svg viewBox="0 0 100 120" className="block w-full">
            {/* body */}
            <ellipse cx="50" cy="62" rx="34" ry="40" fill="#7FCB8F" stroke="#3E7E50" strokeWidth="4" />
            {/* belly */}
            <ellipse cx="50" cy="74" rx="20" ry="22" fill="#A8DFB8" stroke="#3E7E50" strokeWidth="3" />
            {eating || fed ? (
              <ellipse cx="50" cy="74" rx="12" ry="13" fill="#FFD154" style={{ animation: eating ? "pop-in .5s ease both" : undefined }} />
            ) : (
              <>
                <path d="M42 66 Q50 60 58 66" fill="none" stroke="#3E7E50" strokeWidth="3" strokeLinecap="round" />
                <text x="50" y="80" textAnchor="middle" fontSize="10" fill="#3E7E50" fontWeight="900">~</text>
              </>
            )}
            {/* eyes on stalks */}
            <rect x="34" y="18" width="5" height="16" rx="2.5" fill="#3E7E50" transform="rotate(-10 36 26)" />
            <rect x="61" y="18" width="5" height="16" rx="2.5" fill="#3E7E50" transform="rotate(10 64 26)" />
            <circle cx="33" cy="16" r="8" fill="#FFF" stroke="#3E7E50" strokeWidth="3" />
            <circle cx="67" cy="16" r="8" fill="#FFF" stroke="#3E7E50" strokeWidth="3" />
            <circle cx={eating ? 33 : 34} cy="16" r="3.5" fill="#4A3660" />
            <circle cx={eating ? 67 : 66} cy="16" r="3.5" fill="#4A3660" />
            {/* mouth */}
            {eating ? (
              <ellipse cx="50" cy="40" rx="10" ry="8" fill="#4A3660" style={{ animation: "breathe .5s ease-in-out 3" }} />
            ) : fed ? (
              <path d="M40 38 Q50 48 60 38" fill="#4A3660" />
            ) : (
              <path d="M42 40 Q50 34 58 40" fill="none" stroke="#3E7E50" strokeWidth="3" strokeLinecap="round" />
            )}
            {/* arms */}
            <path d="M18 66 Q6 60 8 50" fill="none" stroke="#3E7E50" strokeWidth="5" strokeLinecap="round" />
            <path d="M82 66 Q94 60 92 50" fill="none" stroke="#3E7E50" strokeWidth="5" strokeLinecap="round" />
          </svg>
          {/* hunger thought bubble */}
          {!snackOut && !fed && !eating && (
            <div className="pointer-events-none absolute" style={{ right: "-30%", top: "-24%", width: "52%", animation: "breathe 1.4s ease-in-out infinite" }} aria-hidden>
              <svg viewBox="0 0 80 60">
                <circle cx="16" cy="50" r="5" fill="#FFF8E6" opacity="0.9" />
                <circle cx="30" cy="40" r="8" fill="#FFF8E6" opacity="0.9" />
                <rect x="36" y="4" width="42" height="30" rx="12" fill="#FFF8E6" />
                <path d="M44 14 Q57 4 70 14 Q57 26 44 14" fill="#FFD154" />
                <rect x="52" y="16" width="8" height="10" rx="3" fill="#C9880E" />
              </svg>
            </div>
          )}
        </button>
      </div>

      {/* drop target at alien mouth */}
      <div ref={mouthRef} className="absolute" style={{ left: "10%", top: "26%", width: "14%", height: "16%" }} aria-hidden />

      {/* hidden snack (appears after purple rock moves) */}
      {snackOut && (
        <div
          ref={snackRef}
          {...(fed ? {} : snackMove.bind)}
          className="absolute"
          style={{
            left: fed ? "12%" : "70%",
            top: fed ? "32%" : "52%",
            width: "11%",
            transform: `translate(${snackMove.x}px, ${snackMove.y}px)`,
            opacity: fed ? 0 : 1,
            transition: fed ? "opacity .25s ease" : undefined,
            cursor: fed ? "default" : snackMove.dragging ? "grabbing" : "grab",
            pointerEvents: fed ? "none" : "auto",
            zIndex: 30,
          }}
        >
          <button
            aria-label={fa ? "خوراکی فضایی" : "space snack"}
            className="block w-full cursor-grab border-none bg-transparent p-0"
            style={{ filter: hlSnack ? "drop-shadow(0 0 14px #FFD154)" : "drop-shadow(0 0 8px rgba(255,210,84,.8))" }}
            tabIndex={fed ? -1 : 0}
          >
            <svg viewBox="0 0 60 70" className="block w-full" style={{ animation: "breathe 1.3s ease-in-out infinite" }}>
              <path d="M30 10 L36 26 L52 28 L40 40 L44 56 L30 46 L16 56 L20 40 L8 28 L24 26 Z" fill="#FFD154" stroke="#C9880E" strokeWidth="3.5" />
              <circle cx="30" cy="34" r="5" fill="#FFF8E6" />
              <rect x="27" y="4" width="6" height="9" rx="3" fill="#3E7E50" />
            </svg>
          </button>
        </div>
      )}

      {/* rocks */}
      {ROCKS.map((r) => {
        const isMoved = moved[r.key];
        const mover = rockMovers[r.key as keyof typeof rockMovers];
        const purple = r.key === "purple";
        return (
          <div
            key={r.key}
            ref={rockRefs[r.key]}
            {...(isMoved ? {} : mover.bind)}
            className="absolute"
            style={{
              left: r.left,
              top: isMoved && purple ? "68%" : r.top,
              width: r.w,
              transform: `translate(${mover.x}px, ${mover.y}px)`,
              cursor: isMoved ? "default" : mover.dragging ? "grabbing" : "grab",
              pointerEvents: isMoved ? "none" : "auto",
              zIndex: 25,
            }}
          >
            <button
              aria-label={fa ? (purple ? "سنگ بنفش" : "سنگ") : purple ? "purple rock" : "rock"}
              className="block w-full cursor-grab border-none bg-transparent p-0"
              style={{ filter: purple && hlPurple ? "drop-shadow(0 0 14px #FFD154)" : purple ? "drop-shadow(0 0 6px rgba(165,116,214,.7))" : undefined }}
              tabIndex={isMoved ? -1 : 0}
            >
              <svg viewBox="0 0 60 50" className="block w-full" style={isMoved ? { opacity: 0.6 } : undefined}>
                <path d="M10 26 Q4 16 14 8 Q24 0 38 6 Q56 10 54 28 Q52 44 34 46 Q16 48 10 26 Z"
                  fill={purple ? "#A574D6" : r.key === "blue" ? "#6FA8DC" : "#9E9E9E"}
                  stroke={purple ? "#7A4FA8" : r.key === "blue" ? "#4A78A8" : "#6E6E6E"} strokeWidth="4" />
                <circle cx="24" cy="20" r="6" fill="#00000022" />
                <circle cx="38" cy="32" r="4.5" fill="#00000022" />
                {purple && !isMoved && (
                  <circle cx="30" cy="24" r="8" fill="#E2C4F7" style={{ animation: "breathe 1.1s ease-in-out infinite" }} />
                )}
              </svg>
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "3%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF3D6]">
          {done
            ? fa ? "نوش جان، موجود فضایی!" : "Yum, happy alien!"
            : eating
              ? fa ? "در حال خوردن..." : "Eating..."
              : fed
                ? ""
                : snackOut
                  ? fa ? "خوراکی را به دهانش بکش!" : "Drag the snack to its mouth!"
                  : fa ? "سنگ‌ها را کنار بزن تا خوراکی پیدا شود." : "Slide the rocks aside to find the snack."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7FCB8F", color: "#1E4B2C", border: "3px solid #3E7E50", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "سیر شد!" : "Fully fed!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#A8DFB8", "#E2C4F7", "#FFF59D"][i]} stroke="#3E7E50" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
