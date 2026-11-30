"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 292 — The Flooded Street. DOCX: باران خیابان را پر از آب کرده  */
/* است / دریچه فاضلاب را باز کن تا آب تخلیه شود. (لمس) Rain fills the   */
/* street; the sewer grate lid is jammed shut. Tap the lid three times: */
/* each tap wobbles it (cracks appear after two). The third tap pops    */
/* the lid open, the water swirls down the drain → win. Tapping the     */
/* water elsewhere = mistake to look for the grate.                     */
/* Differs from L283 (drag cover) and L272 (hold elevator): repeated   */
/* jam-busting taps with progressive damage states.                    */
/* ------------------------------------------------------------------ */

const NEEDED = 3;

export default function Level292({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [taps, setTaps] = useState(0);
  const [wobble, setWobble] = useState(0);
  const [open, setOpen] = useState(false);
  const [drained, setDrained] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tapLid = () => {
    if (open || solved || doneRef.current) return;
    const n = taps + 1;
    setTaps(n);
    setWobble((w) => w + 1);
    sfx.shake();
    onProgress((n / NEEDED) * 0.85);
    if (n >= NEEDED) {
      timers.current.push(
        setTimeout(() => {
          setOpen(true);
          sfx.pop();
          sfx.whoosh();
        }, 350)
      );
      timers.current.push(
        setTimeout(() => {
          setDrained(true);
          sfx.sparkle();
        }, 1300)
      );
      timers.current.push(setTimeout(() => sfx.fanfare(), 1800));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2400)
      );
    }
  };

  const tapWater = () => {
    if (open || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "آب را نمی‌شود خاموش کرد؛ دریچهٔ فاضلاب را پیدا کن.",
      en: "You cannot stop the rain; find the sewer grate.",
    });
  };

  const hlLid = hintPulse > 0 && !solved && !open;

  return (
    <Scene bg="linear-gradient(180deg,#9FA8A0 0%,#C4C7B8 34%,#8B8E7A 100%)">
      {/* rain cloud */}
      <svg viewBox="0 0 400 70" className="absolute inset-x-0" style={{ top: 0, width: "100%" }} aria-hidden>
        <ellipse cx="110" cy="26" rx="70" ry="24" fill="#8D9388" />
        <ellipse cx="230" cy="20" rx="80" ry="26" fill="#7E857A" />
        <ellipse cx="340" cy="28" rx="60" ry="22" fill="#8D9388" />
      </svg>

      {/* rain drops */}
      {Array.from({ length: 14 }).map((_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute"
          style={{
            left: `${(i * 7 + 4) % 98}%`,
            top: `${8 + (i % 4) * 6}%`,
            width: 4,
            height: 22,
            borderRadius: 4,
            background: "#BFD8DC",
            opacity: 0.75,
            animation: `confetti-fall ${0.8 + (i % 5) * 0.14}s ${i * 0.12}s linear infinite`,
          }}
          aria-hidden
        />
      ))}

      {/* buildings background */}
      <svg viewBox="0 0 400 90" className="absolute inset-x-0" style={{ top: "9%", width: "100%" }} aria-hidden>
        <rect x="24" y="14" width="70" height="76" fill="#B08968" stroke="#7A5C3D" strokeWidth="4" />
        <rect x="110" y="30" width="58" height="60" fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
        <rect x="290" y="22" width="66" height="68" fill="#B08968" stroke="#7A5C3D" strokeWidth="4" />
        {[40, 62].map((x) => (
          <rect key={x} x={x} y="26" width="14" height="16" fill="#FFE3B3" stroke="#7A5C3D" strokeWidth="2.5" />
        ))}
        <rect x="122" y="40" width="13" height="14" fill="#FFE3B3" stroke="#6D4C41" strokeWidth="2.5" />
        <rect x="146" y="40" width="13" height="14" fill="#FFE3B3" stroke="#6D4C41" strokeWidth="2.5" />
        <rect x="306" y="34" width="14" height="16" fill="#FFE3B3" stroke="#7A5C3D" strokeWidth="2.5" />
        <rect x="330" y="34" width="14" height="16" fill="#FFE3B3" stroke="#7A5C3D" strokeWidth="2.5" />
      </svg>

      {/* road */}
      <div className="absolute inset-x-0" style={{ bottom: 0, height: "42%", background: "#75705E" }} aria-hidden>
        <div className="absolute inset-x-0" style={{ top: "22%", borderBottom: "6px dashed #D9D4C4" }} />
      </div>

      {/* flood water (drains away; tapping it = mistake) */}
      <div
        className="absolute inset-x-0"
        onClick={tapWater}
        style={{
          bottom: 0,
          height: drained ? "6%" : "30%",
          transition: "height 1.4s ease-in-out",
          opacity: drained ? 0.55 : 0.85,
          cursor: open ? "default" : "pointer",
        }}
        aria-hidden
      >
        <div className="absolute inset-x-0 top-0" style={{ height: 12, background: "#7FD4F0", opacity: 0.8, borderRadius: "0 0 40% 40%" }} />
        <div className="absolute inset-x-0" style={{ top: 10, bottom: 0, background: "linear-gradient(180deg,#A8E4F2 0%,#7FCBDD 100%)", opacity: 0.55 }} />
        {[16, 44, 72].map((x, k) => (
          <svg key={k} viewBox="0 0 40 12" className="absolute" style={{ left: `${x}%`, top: "22%", width: "9%", opacity: drained ? 0 : 0.8, transition: "opacity .5s" }}>
            <path d="M2 8 q9 -8 18 0 q9 8 18 0" fill="none" stroke="#5FB3C7" strokeWidth="3.5" strokeLinecap="round" style={{ animation: `breathe ${1.2 + k * 0.3}s ease-in-out infinite` }} />
          </svg>
        ))}
      </div>

      {/* sewer grate (tap x3) */}
      <div className="absolute" style={{ left: "50%", bottom: "9%", width: "26%", transform: "translateX(-50%)" }}>
        <button
          onClick={tapLid}
          disabled={solved || open}
          aria-label={fa ? "دریچهٔ فاضلاب" : "sewer grate"}
          className="relative block w-full cursor-pointer border-none bg-transparent p-0"
          style={{ filter: hlLid ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
        >
          {/* open state: lid tipped aside + dark hole */}
          {open ? (
            <>
              <div className="absolute" style={{ left: "-8%", bottom: 0, width: "116%", height: "130%" }} aria-hidden>
                <svg viewBox="0 0 140 90" className="block h-full w-full">
                  <ellipse cx="70" cy="70" rx="58" ry="16" fill="#26221C" />
                  <path d="M22 70 q48 -14 96 0" fill="none" stroke="#3E3830" strokeWidth="5" />
                  {/* water swirling into the drain */}
                  {!drained && (
                    <g>
                      {[0, 1, 2].map((k) => (
                        <path key={k} d={`M${30 + k * 14} ${30 - k * 6} q8 12 20 18`} fill="none" stroke="#7FD4F0" strokeWidth="4" strokeLinecap="round" style={{ animation: `breathe .8s ${k * 0.15}s ease-in-out infinite` }} />
                      ))}
                    </g>
                  )}
                </svg>
              </div>
              <div
                className="absolute"
                style={{ left: "18%", bottom: "66%", width: "88%", transform: "rotate(-26deg)", transformOrigin: "bottom left", animation: "pop-in .35s ease both" }}
                aria-hidden
              >
                <GrateSvg cracked />
              </div>
            </>
          ) : (
            <div
              key={wobble}
              style={{
                animation: taps > 0 ? "shake-hard .35s ease" : undefined,
                transformOrigin: "center bottom",
              }}
            >
              <GrateSvg cracked={taps >= 2} />
              {/* tap counter */}
              {taps > 0 && taps < NEEDED && (
                <div className="absolute" style={{ left: "50%", top: "-46%", transform: "translateX(-50%)" }} aria-hidden>
                  <span className="whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-black text-white" style={{ background: "#E8A100", border: "2.5px solid #8D5B00" }}>
                    {fa ? `${"!".repeat(NEEDED - taps)} ${NEEDED - taps} ضربه دیگر` : `${NEEDED - taps} more tap${NEEDED - taps > 1 ? "s" : ""}!`}
                  </span>
                </div>
              )}
            </div>
          )}
        </button>
      </div>

      {/* rubber duck floating before drain */}
      {!open && (
        <div className="pointer-events-none absolute" style={{ left: "18%", bottom: "14%", width: "12%" }} aria-hidden>
          <svg viewBox="0 0 70 60" className="block w-full" style={{ animation: "bob 1.6s ease-in-out infinite alternate" }}>
            <ellipse cx="34" cy="40" rx="22" ry="15" fill="#FFD154" stroke="#C99700" strokeWidth="3.5" />
            <circle cx="48" cy="24" r="13" fill="#FFD154" stroke="#C99700" strokeWidth="3.5" />
            <path d="M58 24 l12 3 -12 4 z" fill="#FF8A65" />
            <circle cx="50" cy="20" r="3" fill="#3B2E2A" />
          </svg>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3E3830]">
          {done
            ? fa
              ? "آب تخلیه شد؛ خیابان نجات پیدا کرد!"
              : "The water drained; the street is saved!"
            : drained
              ? fa
                ? "آب دارد فرو می‌رود..."
                : "The water is sinking..."
            : open
              ? fa
                ? "دریچه باز شد!"
                : "The grate is open!"
              : taps === 0
                ? fa
                  ? "دریچهٔ فاضلاب را پیدا کن و سه بار رویش بزن."
                  : "Find the sewer grate and tap it three times."
                : fa
                  ? "دوباره بزن!"
                  : "Keep tapping!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#5E6B45", color: "#fff", border: "3px solid #3E4A2E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "خیابان تخلیه شد!" : "Street drained!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7FD4F0", "#FFD54F", "#66BB6A", "#FFB300"][i]} stroke="#3E4A2E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function GrateSvg({ cracked }: { cracked: boolean }) {
  return (
    <svg viewBox="0 0 140 80" className="block w-full">
      <rect x="4" y="4" width="132" height="72" rx="12" fill="#546E7A" stroke="#37474F" strokeWidth="6" />
      {[26, 46, 66, 86, 106].map((x) => (
        <rect key={x} x={x} y="14" width="10" height="52" rx="4" fill="#37474F" />
      ))}
      {cracked && (
        <>
          <path d="M18 20 l14 16 -8 10 16 14" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" />
          <path d="M104 30 l-12 12 10 12" fill="none" stroke="#263238" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
