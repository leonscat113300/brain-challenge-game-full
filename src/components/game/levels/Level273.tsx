"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 273 — The Rooftop Cat. DOCX: گربه روی پشت‌بام گیر کرده است /   */
/* نردبان را به دیوار تکیه بده و گربه را به سمت پایین هدایت کن.         */
/* (Drag) Two phases: (1) drag the lying ladder and lean it against    */
/* the wall below the roof — it snaps upright against the wall;        */
/* (2) tap the cat → it climbs down the ladder rung by rung, lands,    */
/* purrs → win. Tapping the cat before the ladder is leaned = mistake. */
/* Differs from L267 (unload truck roof by removing loads) and L255    */
/* (pull-down balloon): here a tool is first positioned, then used.    */
/* ------------------------------------------------------------------ */

export default function Level273({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [descending, setDescending] = useState(false);
  const [down, setDown] = useState(false);
  const [done, setDone] = useState(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const wallRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const drag = useDragMove((d, api) => {
    if (placed || doneRef.current) return;
    if (overElement(dragRef, wallRef, 40)) {
      api.reset();
      setPlaced(true);
      sfx.unlock();
      onProgress(0.5);
      timers.current.push(setTimeout(() => sfx.chime(), 350));
    } else {
      api.reset();
    }
  });

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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

  const tapCat = () => {
    if (solved || doneRef.current || descending || down) return;
    if (!placed) {
      sfx.fail();
      onMistake({
        fa: "گربه نمی‌تواند بپرد؛ اول نردبان را به دیوار تکیه بده.",
        en: "The cat can't jump; first lean the ladder on the wall.",
      });
      return;
    }
    setDescending(true);
    sfx.tick();
    timers.current.push(setTimeout(() => sfx.pop(), 700));
    timers.current.push(setTimeout(() => sfx.tick(), 1300));
    timers.current.push(
      setTimeout(() => {
        setDown(true);
        sfx.cheer();
        onProgress(0.9);
        timers.current.push(setTimeout(finish, 1400));
      }, 2000)
    );
  };

  const hlLadder = hintPulse > 0 && !solved && !placed;
  const hlCat = hintPulse > 0 && !solved && placed && !descending;

  return (
    <Scene bg="linear-gradient(180deg,#FFE9C7 0%,#FFF6E3 45%,#E8DFC8 100%)">
      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[14%]" style={{ background: "#8D9B6A", borderTop: "6px solid #6B7A4E" }} aria-hidden />

      {/* house */}
      <div className="absolute" style={{ left: "6%", top: "16%", width: "44%" }} aria-hidden>
        <svg viewBox="0 0 220 260" className="block w-full">
          {/* wall */}
          <rect x="30" y="70" width="150" height="180" rx="6" fill="#F2B279" stroke="#8C5A2B" strokeWidth="5" />
          {/* roof */}
          <polygon points="14,78 105,16 196,78" fill="#D95F43" stroke="#8C3A22" strokeWidth="5" />
          {/* chimney */}
          <rect x="150" y="30" width="20" height="34" rx="3" fill="#B06046" stroke="#8C3A22" strokeWidth="4" />
          {/* window */}
          <rect x="52" y="110" width="40" height="40" rx="6" fill="#FFE9B0" stroke="#8C5A2B" strokeWidth="4" />
          <line x1="72" y1="110" x2="72" y2="150" stroke="#8C5A2B" strokeWidth="3" />
          <line x1="52" y1="130" x2="92" y2="130" stroke="#8C5A2B" strokeWidth="3" />
          {/* door */}
          <rect x="128" y="180" width="34" height="70" rx="6" fill="#8C5A2B" stroke="#5D3A17" strokeWidth="4" />
          <circle cx="156" cy="216" r="3.4" fill="#FFD154" />
          {/* roof edge */}
          <line x1="14" y1="80" x2="196" y2="80" stroke="#8C3A22" strokeWidth="6" />
        </svg>
        {/* meow bubble before rescue */}
        {!down && !done && (
          <div className="absolute" style={{ left: "62%", top: "-9%", width: "38%" }} aria-hidden>
            <svg viewBox="0 0 90 64" className="block w-full">
              <ellipse cx="45" cy="24" rx="40" ry="22" fill="#fff" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M32 44 l6 14 12 -14 z" fill="#fff" stroke="#3B2E5A" strokeWidth="3" />
              <text x="45" y="30" textAnchor="middle" fontSize="16" fontWeight="900" fill="#3B2E5A">
                {fa ? "میو!" : "Meow!"}
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* cat on roof / descending / on ground */}
      <div
        className="absolute"
        style={{
          left: descending || down ? "30%" : "36%",
          top: down ? "72%" : descending ? "40%" : "14%",
          width: "13%",
          transition: descending ? "top 1.9s ease-in-out, left 1.9s ease-in-out" : "top .4s",
          zIndex: 5,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 80 92" className="block w-full" style={{ animation: down && !done ? "bob 0.8s ease-in-out 2" : undefined }}>
          {/* tail */}
          <path d="M60 66 q16 2 14 -20" fill="none" stroke="#5A4632" strokeWidth="6" strokeLinecap="round" />
          {/* body */}
          <ellipse cx="38" cy="62" rx="26" ry="20" fill="#8C6E4A" stroke="#3B2E5A" strokeWidth="3" />
          {/* head */}
          <circle cx="38" cy="30" r="19" fill="#A07C55" stroke="#3B2E5A" strokeWidth="3" />
          {/* ears */}
          <polygon points="22,18 26,2 34,14" fill="#A07C55" stroke="#3B2E5A" strokeWidth="3" />
          <polygon points="54,18 50,2 42,14" fill="#A07C55" stroke="#3B2E5A" strokeWidth="3" />
          {/* face */}
          {down ? (
            <>
              <path d="M28 30 q3 -4 7 0" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M42 30 q3 -4 7 0" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
              <ellipse cx="36" cy="37" rx="3.4" ry="2.6" fill="#E36262" />
            </>
          ) : (
            <>
              <circle cx="31" cy="28" r="2.6" fill="#3B2E5A" />
              <circle cx="45" cy="28" r="2.6" fill="#3B2E5A" />
              <ellipse cx="38" cy="36" rx="3.4" ry="2.6" fill="#E36262" />
              <path d="M33 42 q5 4 10 0" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}
          {/* stripes */}
          <path d="M50 50 q6 4 4 12 M56 46 q6 6 2 14" stroke="#5A4632" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* drop target zone (invisible) — the wall under the roof */}
      <div ref={wallRef} className="absolute" style={{ left: "24%", top: "28%", width: "18%", height: "60%" }} aria-hidden />

      {/* ladder: lying on the ground → leaning on the wall */}
      {!placed ? (
        <div
          ref={dragRef}
          {...drag.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "58%",
            top: "70%",
            width: "32%",
            touchAction: "none",
            transform: `translate(${drag.x}px, ${drag.y}px)`,
            filter: hlLadder ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 170 46" className="block w-full">
            <rect x="4" y="6" width="162" height="8" rx="4" fill="#B98A4E" stroke="#6B4A1F" strokeWidth="3" />
            <rect x="4" y="32" width="162" height="8" rx="4" fill="#B98A4E" stroke="#6B4A1F" strokeWidth="3" />
            {[26, 52, 78, 104, 130].map((x) => (
              <line key={x} x1={x} y1="10" x2={x} y2="36" stroke="#8C6239" strokeWidth="6" strokeLinecap="round" />
            ))}
          </svg>
        </div>
      ) : (
        <div className="absolute" style={{ left: "34%", top: "22%", width: "10%", height: "66%" }} aria-hidden>
          <svg viewBox="0 0 44 170" className="block h-full w-full" style={{ transform: "rotate(9deg)" }}>
            <rect x="4" y="4" width="8" height="162" rx="4" fill="#B98A4E" stroke="#6B4A1F" strokeWidth="3" />
            <rect x="32" y="4" width="8" height="162" rx="4" fill="#B98A4E" stroke="#6B4A1F" strokeWidth="3" />
            {[22, 48, 74, 100, 126, 150].map((y) => (
              <line key={y} x1="10" y1={y} x2="34" y2={y} stroke="#8C6239" strokeWidth="6" strokeLinecap="round" />
            ))}
          </svg>
        </div>
      )}

      {/* cat tap zone */}
      <button
        onClick={tapCat}
        disabled={solved || done || descending || down}
        aria-label={fa ? "گربه" : "the cat"}
        className="absolute cursor-pointer"
        style={{
          left: descending || down ? "29%" : "35%",
          top: down ? "70%" : descending ? "38%" : "12%",
          width: "15%",
          height: "26%",
          background: "transparent",
          border: "none",
          filter: hlCat ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6B4A1F]">
          {done
            ? fa
              ? "گربه نجات پیدا کرد!"
              : "The cat is rescued!"
            : down
              ? fa
                ? "گربه روی زمین امن است!"
                : "The cat is safely on the ground!"
              : descending
                ? fa
                  ? "گربه دارد از نردبان پایین می‌آید..."
                  : "The cat is climbing down the ladder..."
                : placed
                  ? fa
                    ? "حالا روی گربه بزن تا پایین بیاید."
                    : "Now tap the cat to bring it down."
                  : fa
                    ? "نردبان را به دیوار زیر پشت‌بام تکیه بده."
                    : "Drag the ladder and lean it on the wall."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#D95F43", color: "#fff", border: "3px solid #8C3A22", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "گربه نجات شد!" : "Cat rescued!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#D95F43", "#FFD54F", "#9CCC65", "#EC407A"][i]} stroke="#8C3A22" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
