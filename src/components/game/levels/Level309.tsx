"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 309 — The Moon Path. DOCX: فضانورد می‌خواهد به ماه برسد /       */
/* موتور سفینه را در جهت مخالف حرکت موردنظر تنظیم کن تا مسیر حرکت        */
/* تغییر کند. (منطق فضایی) The moon sits to the RIGHT; the ship's       */
/* engine nozzle rotates through 4 directions via a rotate button.      */
/* Launch: flame left → ship glides right to the moon (thrust pushes    */
/* opposite the flame) → win. Flame right → ship flies off left (teach  */
/* mistake, returns). Up/down → bounce nudge mistakes.                  */
/* Differs from L286 (compass rotate) and L278 (sign observe): physical */
/* direction logic where opposite = correct, with flight feedback.      */
/* ------------------------------------------------------------------ */

const DIRS = ["right", "down", "left", "up"] as const;
type Dir = (typeof DIRS)[number];

export default function Level309({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dir, setDir] = useState<Dir>("right");
  const [fly, setFly] = useState<"none" | "moon" | "wrong">("none");
  const [nudge, setNudge] = useState<Dir | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const rotate = () => {
    if (doneRef.current || solved || fly !== "none") return;
    setDir((d) => DIRS[(DIRS.indexOf(d) + 1) % 4]);
    sfx.tick();
  };

  const launch = () => {
    if (doneRef.current || solved || fly !== "none") return;
    if (dir === "left") {
      setFly("moon");
      sfx.whoosh();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.sparkle(), 2100));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2400));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2900));
      return;
    }
    setFly("wrong");
    setNudge(dir);
    sfx.fail();
    timers.current.push(setTimeout(() => {
      setFly("none");
      setNudge(null);
    }, 1400));
    onMistake(
      dir === "right"
        ? { fa: "برعکس شد! شعلهٔ موتور باید مخالف جهت حرکت باشد.", en: "It went backwards! The flame must point opposite the motion." }
        : { fa: "مقصد ماه است؛ حرکت باید افقی و به سمت راست باشد.", en: "The moon is the goal; move horizontally to the right." }
    );
  };

  const tapMoon = () => {
    if (doneRef.current || solved) return;
    sfx.fail();
    onMistake({
      fa: "سفینه را به این‌جا برسان؛ موتور را تنظیم کن!",
      en: "Fly the ship here; set the engine first!",
    });
  };

  const hlRotate = hintPulse > 0 && dir !== "left" && !solved && fly === "none";
  const hlLaunch = hintPulse > 0 && dir === "left" && !solved && fly === "none";

  return (
    <Scene bg="linear-gradient(180deg,#171233 0%,#2B2150 60%,#3A2B55 100%)">
      {/* stars */}
      {[
        { l: "8%", t: "12%" }, { l: "20%", t: "24%" }, { l: "36%", t: "10%" }, { l: "50%", t: "20%" },
        { l: "64%", t: "12%" }, { l: "86%", t: "68%" }, { l: "12%", t: "72%" }, { l: "44%", t: "76%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.6%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* moon (destination, right side) */}
      <div className="absolute" style={{ right: "3%", top: "22%", width: "26%" }}>
        <button
          onClick={tapMoon}
          disabled={solved || done}
          aria-label={fa ? "ماه" : "moon"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: done ? "drop-shadow(0 0 16px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 100 100" className="block w-full" style={done ? { animation: "bob 1s ease-in-out infinite alternate" } : undefined}>
            <circle cx="50" cy="50" r="44" fill="#E8DCCE" stroke="#B8A88E" strokeWidth="4" />
            <circle cx="36" cy="38" r="9" fill="#C9BBA4" />
            <circle cx="62" cy="56" r="7" fill="#C9BBA4" />
            <circle cx="46" cy="66" r="5" fill="#C9BBA4" />
            {!done && <path d="M62 30 q6 4 8 10" fill="none" stroke="#FFF3D6" strokeWidth="4" strokeLinecap="round" opacity="0.9" />}
          </svg>
        </button>
        {/* flag planted on success */}
        {done && (
          <div className="pointer-events-none absolute" style={{ left: "40%", top: "-18%", width: "30%", animation: "pop-in .5s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 50">
              <line x1="8" y1="4" x2="8" y2="46" stroke="#8A6D1C" strokeWidth="3" />
              <path d="M8 6 L34 12 L8 20 Z" fill="#EF5350" />
            </svg>
          </div>
        )}
      </div>

      {/* ship (flies right on correct launch) */}
      <div
        className="absolute"
        style={{
          left: fly === "moon" || done ? "62%" : fly === "wrong" && nudge === "right" ? "-16%" : "10%",
          top:
            fly === "moon" || done
              ? "30%"
              : fly === "wrong" && nudge === "up"
                ? "-8%"
                : fly === "wrong" && nudge === "down"
                  ? "76%"
                  : fly === "wrong" && nudge === "right"
                    ? "40%"
                    : "40%",
          width: "24%",
          transition: "left 1.3s ease-in-out, top 1.3s ease-in-out",
          zIndex: 10,
        }}
      >
        <svg viewBox="0 0 140 80" className="block w-full">
          {/* ship body pointing right */}
          <path d="M42 30 Q84 12 122 34 Q84 62 42 50 Q30 40 42 30 Z" fill="#E8EAF0" stroke="#9E9E9E" strokeWidth="5" />
          <ellipse cx="86" cy="34" rx="13" ry="9" fill="#B3E5FC" stroke="#78909C" strokeWidth="3" />
          {/* rotating engine nozzle at the rear */}
          <g style={{ transform: `rotate(${dir === "left" ? 0 : dir === "up" ? -90 : dir === "down" ? 90 : 180}deg)`, transformOrigin: "34px 40px", transition: "transform .4s ease" }}>
            <rect x="8" y="34" width="26" height="12" rx="5" fill="#78909C" stroke="#455A64" strokeWidth="3" />
            <path d="M2 38 Q-6 40 2 44 Q0 47 8 47 L8 35 Z" fill="#FFB74D" style={{ animation: "breathe .5s ease-in-out infinite" }} />
            <path d="M4 39 Q-2 40 4 42" fill="none" stroke="#FFE28A" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      </div>

      {/* rotate button */}
      <div className="absolute" style={{ left: "13%", top: "66%", width: "18%", textAlign: "center" }}>
        <button
          onClick={rotate}
          disabled={solved || done || fly !== "none"}
          aria-label={fa ? "چرخاندن موتور" : "rotate engine"}
          className="inline-block cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hlRotate ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 60 60" className="block w-[46px]">
            <circle cx="30" cy="30" r="26" fill="#FFF8E6" stroke="#8A6D1C" strokeWidth="4" />
            <path d="M18 26 a14 14 0 1 1 4 16" fill="none" stroke="#5E4370" strokeWidth="5" strokeLinecap="round" />
            <path d="M14 16 L18 27 L28 22 Z" fill="#5E4370" />
          </svg>
        </button>
      </div>

      {/* launch button */}
      <div className="absolute" style={{ right: "12%", bottom: "9%", width: "22%", textAlign: "center" }}>
        <button
          onClick={launch}
          disabled={solved || done || fly !== "none"}
          aria-label={fa ? "پرتاب" : "launch"}
          className="inline-block cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hlLaunch ? "drop-shadow(0 0 16px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 90 90" className="block w-[64px]">
            <circle cx="45" cy="45" r="40" fill="#66BB6A" stroke="#3E8E44" strokeWidth="5" />
            <path d="M45 22 L56 40 L52 58 L38 58 L34 40 Z" fill="#FFF" />
            <circle cx="45" cy="40" r="5" fill="#B3E5FC" stroke="#78909C" strokeWidth="2" />
            <path d="M40 62 Q45 70 50 62" fill="none" stroke="#FFB74D" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </button>
        <p className="mt-1 text-center text-[11px] font-black text-[#E8DCCE]" aria-hidden>
          {fa ? "پرتاب" : "Launch"}
        </p>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "24%", bottom: "3%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "به ماه رسیدی!" : "Reached the moon!"
            : fly !== "none"
              ? ""
              : fa ? "شعلهٔ موتور را مخالف جهت حرکت تنظیم کن." : "Set the flame opposite to the desired motion."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#E8DCCE", color: "#4A3660", border: "3px solid #B8A88E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "فرود روی ماه!" : "Moon landing!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#E8DCCE", "#FFB74D", "#B3E5FC", "#FFE28A"][i]} stroke="#B8A88E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
