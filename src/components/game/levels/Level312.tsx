"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 312 — The Locked Ship Door. DOCX: درِ سفینه از داخل قفل شده      */
/* است / سه دکمه را با ترتیب رنگی نمایشگر فشار بده تا قفل آزاد شود.      */
/* (ترتیب) A ship door is locked; the lock panel's display shows three  */
/* colors in order (red → yellow → green) with the next target subtly   */
/* breathing. Three physical buttons sit scrambled (green, red,         */
/* yellow). Press in display order; progress LEDs fill; one slip resets */
/* with a teaching mistake. Full sequence → lock glows green, door      */
/* slides open → win.                                                   */
/* Differs from L220 (counting code) and L299 (ordered pole switches):  */
/* a persistent color-sequence display matched on scrambled buttons.    */
/* ------------------------------------------------------------------ */

const EXPECT = ["red", "yellow", "green"] as const;
const BTN_ORDER = ["green", "red", "yellow"] as const;
const COLORS: Record<string, { main: string; dark: string }> = {
  red: { main: "#EF5350", dark: "#B23B39" },
  yellow: { main: "#FFD154", dark: "#C9A227" },
  green: { main: "#66BB6A", dark: "#3E8E44" },
};

export default function Level312({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [progress, setProgress] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [done, setDone] = useState(false);
  const [panelShake, setPanelShake] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const press = (c: (typeof EXPECT)[number]) => {
    if (doneRef.current || solved || unlocked) return;
    if (c === EXPECT[progress]) {
      const np = progress + 1;
      setProgress(np);
      sfx.tick();
      if (np >= 3) {
        setUnlocked(true);
        sfx.unlock();
        onProgress(0.85);
        timers.current.push(setTimeout(() => sfx.chime(), 600));
        timers.current.push(setTimeout(() => sfx.sparkle(), 1500));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1900));
        timers.current.push(setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2500));
      } else {
        onProgress(0.3 * np);
      }
    } else {
      setProgress(0);
      setPanelShake(true);
      sfx.fail();
      timers.current.push(setTimeout(() => setPanelShake(false), 600));
      onMistake({
        fa: "ترتیب نمایشگر را رعایت کن؛ از اول شروع کن!",
        en: "Follow the display's order; start over!",
      });
    }
  };

  const tapDoor = () => {
    if (doneRef.current || solved || unlocked) return;
    sfx.fail();
    onMistake({
      fa: "در قفل است؛ اول ترتیب رنگ‌ها را بزن!",
      en: "The door is locked; enter the color order first!",
    });
  };

  return (
    <Scene bg="linear-gradient(180deg,#2B3440 0%,#3A4656 55%,#2B3440 100%)">
      {/* interior wall grid */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 36px, transparent 36px 72px)" }} aria-hidden />

      {/* ship door */}
      <div className="absolute" style={{ left: "6%", top: "12%", width: "38%", height: "76%" }}>
        <div className="absolute inset-0" style={{ background: "#1C262B", borderRadius: 14, border: "4px solid #78909C" }} aria-hidden />
        {/* door leaf slides up on unlock */}
        <div
          className="absolute overflow-hidden"
          style={{
            left: "6%",
            right: "6%",
            top: "5%",
            bottom: "5%",
            borderRadius: 10,
            border: "3px solid #455A64",
            background: "#5E6BAA",
            transition: "transform 1s ease-in-out",
            transform: unlocked ? "translateY(-92%)" : "translateY(0)",
          }}
          aria-hidden
        >
          <div className="absolute" style={{ left: "28%", top: "26%", width: "44%", height: "22%", background: "#B3E5FC", borderRadius: 999, opacity: 0.75 }} />
          <div className="absolute" style={{ left: "42%", top: "62%", width: "16%", height: "18%", background: "#E8DCCE", borderRadius: "50%" }} />
          {/* hazard stripes */}
          <div className="absolute inset-x-0" style={{ bottom: "8%", height: "10%", background: "repeating-linear-gradient(45deg, #FFD154 0 10px, #4A3660 10px 20px)", opacity: 0.8 }} />
        </div>
        {/* light behind door */}
        {unlocked && (
          <div className="absolute inset-x-[10%] inset-y-[10%]" style={{ background: "radial-gradient(circle, #FFF3D6 0%, rgba(255,243,214,0.25) 60%, transparent 100%)", animation: "pop-in .6s ease both" }} aria-hidden />
        )}
        <button
          onClick={tapDoor}
          disabled={solved || unlocked}
          aria-label={fa ? "درِ سفینه" : "ship door"}
          className="absolute inset-0 cursor-pointer border-none bg-transparent p-0"
        >
          <span className="sr-only">{fa ? "در" : "door"}</span>
        </button>
      </div>

      {/* lock panel */}
      <div
        className="absolute"
        style={{
          left: "50%",
          top: "16%",
          width: "42%",
          height: "62%",
          background: "#37474F",
          borderRadius: 16,
          border: "4px solid #1E6B66",
          boxShadow: unlocked ? "0 0 16px #66BB6A" : undefined,
          animation: panelShake ? "shake-hard .5s ease" : undefined,
        }}
      >
        {/* display with the color order */}
        <div
          className="absolute"
          style={{
            left: "7%",
            top: "6%",
            width: "86%",
            height: "40%",
            background: "#0E1417",
            borderRadius: 12,
            border: "3px solid #455A64",
            filter: hintPulse > 0 && progress === 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
          aria-hidden
        >
          <div className="flex h-full items-center justify-around px-2">
            {EXPECT.map((c, i) => {
              const isNext = i === progress && !unlocked;
              const filledLed = i < progress || unlocked;
              return (
                <div key={c} className="relative" style={{ width: "22%", aspectRatio: "1 / 1" }}>
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      background: filledLed ? COLORS[c].main : "transparent",
                      border: `3px ${isNext ? "solid" : "dashed"} ${COLORS[c].main}`,
                      opacity: filledLed ? 1 : isNext ? 1 : 0.4,
                      animation: isNext ? "breathe .9s ease-in-out infinite" : undefined,
                    }}
                  />
                </div>
              );
            })}
          </div>
          <span className="absolute" style={{ left: "50%", bottom: "4%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 900, color: "#607D8B", whiteSpace: "nowrap" }}>
            {fa ? "ترتیب رنگ‌ها" : "color order"}
          </span>
        </div>

        {/* progress LEDs */}
        <div className="absolute flex justify-center gap-2" style={{ left: 0, right: 0, top: "50%" }} aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: "9%", aspectRatio: "1 / 1", borderRadius: "50%", background: i < progress ? "#66BB6A" : "#26343B", border: "2px solid #455A64", transition: "background .3s ease" }} />
          ))}
        </div>

        {/* scrambled physical buttons */}
        <div className="absolute flex items-center justify-between" style={{ left: "7%", right: "7%", top: "62%", bottom: "6%" }}>
          {BTN_ORDER.map((c) => (
            <button
              key={c}
              onClick={() => press(c)}
              disabled={solved || unlocked || done}
              aria-label={fa ? `دکمهٔ ${c === "red" ? "قرمز" : c === "yellow" ? "زرد" : "سبز"}` : `${c} button`}
              className="relative block cursor-pointer border-none bg-transparent p-0"
              style={{ width: "28%", aspectRatio: "1 / 1", filter: hintPulse > 0 && EXPECT[progress] === c && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
            >
              <svg viewBox="0 0 40 40" className="block w-full" style={{ transition: "transform .15s ease" }}>
                <circle cx="20" cy="20" r="18" fill={COLORS[c].main} stroke={COLORS[c].dark} strokeWidth="4" />
                <ellipse cx="14" cy="14" rx="6" ry="4" fill="#FFF" opacity="0.5" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "قفل باز شد و در باز شد!" : "Unlocked and opened!"
            : unlocked
              ? ""
              : fa ? "دکمه‌ها را با ترتیب رنگی نمایشگر بزن." : "Press the buttons in the display's color order."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#66BB6A", color: "#fff", border: "3px solid #3E8E44", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "قفل آزاد شد!" : "Unlocked!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#EF5350", "#FFD154", "#66BB6A", "#B3E5FC"][i]} stroke="#3E8E44" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
