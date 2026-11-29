"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 265 — The Old Man's Window. DOCX: کدام پنجره متعلق به خانهٔ     */
/* پیرمرد است؟ / پنجره‌ای را انتخاب کن که گلدان و پردهٔ آبی مورد اشاره   */
/* در تصویر را دارد. (مشاهده) Observation: an old man's speech bubble   */
/* shows two icons — a flowerpot and a blue curtain. Four windows:      */
/* A flowerpot+red curtain, B flowerpot only, C blue curtain only,      */
/* D flowerpot+blue curtain (correct). Tapping D → his window glows     */
/* warm and he waves → win. Wrong taps = mistake with a clue message.   */
/* Differs from L254 (taxi route card) & L258 (heights): icon-feature   */
/* matching on a facade.                                                */
/* ------------------------------------------------------------------ */

type WindowSpec = { id: string; pot: boolean; curtain: "red" | "blue" | null; correct: boolean };

const WINDOWS: WindowSpec[] = [
  { id: "a", pot: true, curtain: "red", correct: false },
  { id: "b", pot: true, curtain: null, correct: false },
  { id: "c", pot: false, curtain: "blue", correct: false },
  { id: "d", pot: true, curtain: "blue", correct: true },
];

function WindowSvg({ w, glow }: { w: WindowSpec; glow: boolean }) {
  const curtainColor = w.curtain === "blue" ? "#64B5F6" : w.curtain === "red" ? "#EF9A9A" : null;
  return (
    <svg viewBox="0 0 120 150" className="block w-full">
      {glow && <circle cx="60" cy="75" r="56" fill="#FFE082" opacity="0.35" style={{ animation: "pulse-ring 2s ease-in-out infinite", transformOrigin: "60px 75px" }} />}
      <rect x="8" y="8" width="104" height="134" rx="10" fill={glow ? "#FFF3C4" : "#E3F2FD"} stroke="#4E342E" strokeWidth="6" />
      {/* curtain panels */}
      {curtainColor && (
        <g>
          <path d="M8 8 h34 v134 h-34 Z" fill={curtainColor} opacity="0.85" />
          <path d="M112 8 h-34 v134 h34 Z" fill={curtainColor} opacity="0.85" />
        </g>
      )}
      <line x1="60" y1="8" x2="60" y2="142" stroke="#4E342E" strokeWidth="5" />
      <line x1="8" y1="75" x2="112" y2="75" stroke="#4E342E" strokeWidth="5" />
      {/* flowerpot on sill */}
      {w.pot && (
        <g>
          <path d="M70 96 h16 l-3 12 h-10 Z" fill="#D84315" stroke="#8D2F0B" strokeWidth="2.5" />
          <path d="M78 96 q-1 -10 -7 -14 M78 96 q1 -10 7 -14 M78 96 q0 -12 0 -16" fill="none" stroke="#43A047" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export default function Level265({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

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
      }, 2000)
    );
  };

  const pickWindow = (w: WindowSpec) => {
    if (solved || doneRef.current || picked) return;
    if (w.correct) {
      setPicked(w.id);
      sfx.chime();
      onProgress(0.9);
      timers.current.push(setTimeout(() => sfx.sparkle(), 300));
      timers.current.push(setTimeout(finish, 1700));
    } else {
      sfx.fail();
      onMistake({
        fa: w.pot
          ? "این پنجره پردهٔ آبی ندارد؛ به نشانه‌های حباب گفتار نگاه کن!"
          : "این پنجره گلدان ندارد؛ به نشانه‌های حباب گفتار نگاه کن!",
        en: w.pot
          ? "That one has no blue curtain; check the speech-bubble clues!"
          : "That one has no flowerpot; check the speech-bubble clues!",
      });
    }
  };

  const win = picked === "d";

  return (
    <Scene bg="linear-gradient(180deg,#EDE7F6 0%,#E8DFF0 55%,#D7CCC8 100%)">
      {/* facade */}
      <div className="absolute" style={{ left: "30%", top: "10%", width: "66%" }} aria-hidden>
        <svg viewBox="0 0 320 330" className="block w-full">
          <rect x="6" y="10" width="308" height="320" rx="12" fill="#B0857E" stroke="#6D4C41" strokeWidth="6" />
          <rect x="6" y="10" width="308" height="52" rx="12" fill="#8D6E63" stroke="#6D4C41" strokeWidth="5" />
          <text x="160" y="45" textAnchor="middle" fontSize="22" fontWeight="900" fill="#FFF3E0" opacity="0.85">⌂</text>
        </svg>
        {/* four windows: 2x2 grid */}
        {WINDOWS.map((w, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          return (
            <button
              key={w.id}
              onClick={() => pickWindow(w)}
              disabled={solved || done || picked !== null}
              aria-label={fa ? `پنجره ${fa ? ["الف", "ب", "ج", "د"][i] : ""}` : `Window ${"ABCD"[i]}`}
              className="absolute cursor-pointer"
              style={{
                left: `${12 + col * 48}%`,
                top: `${14 + row * 44}%`,
                width: "36%",
                background: "transparent",
                border: "none",
                filter: hintPulse > 0 && !solved && picked === null && w.correct ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <WindowSvg w={w} glow={w.correct && win} />
            </button>
          );
        })}
      </div>

      {/* old man + speech bubble with icon clues */}
      <div className="absolute" style={{ left: "2%", top: "40%", width: "30%" }} aria-hidden>
        {/* speech bubble */}
        <div
          className="absolute flex items-center justify-center gap-1.5"
          style={{ left: "18%", top: "-16%", width: "84%", padding: "8px 6px", background: "#FFFDE7", border: "3px solid #6D4C41", borderRadius: 14 }}
        >
          <svg viewBox="0 0 26 26" className="w-[26%]">
            <path d="M9 18 h8 l-1.5 6 h-5 Z" fill="#D84315" stroke="#8D2F0B" strokeWidth="1.5" />
            <path d="M13 18 q-1 -8 -5 -11 M13 18 q1 -8 5 -11 M13 18 q0 -9 0 -13" fill="none" stroke="#43A047" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 26 26" className="w-[26%]">
            <rect x="4" y="3" width="18" height="20" rx="3" fill="#E3F2FD" stroke="#6D4C41" strokeWidth="1.5" />
            <path d="M4 3 h6 v20 h-6 Z M22 3 h-6 v20 h6 Z" fill="#64B5F6" />
          </svg>
        </div>
        {/* bubble tail */}
        <svg viewBox="0 0 30 20" className="absolute" style={{ left: "52%", top: "-4.5%", width: "16%" }}>
          <path d="M4 0 L26 0 L10 18 Z" fill="#FFFDE7" stroke="#6D4C41" strokeWidth="3" />
        </svg>
        {/* old man */}
        <svg viewBox="0 0 120 190" className="block w-full" style={{ marginTop: "0%" }}>
          {/* bald head with gray hair sides */}
          <circle cx="60" cy="42" r="26" fill="#FFCC80" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M36 40 a26 26 0 0 1 12 -20 q-4 12 0 20 Z" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.5" />
          <path d="M84 40 a26 26 0 0 0 -12 -20 q4 12 0 20 Z" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="2.5" />
          {/* mustache */}
          <path d="M50 54 q10 -6 20 0" fill="none" stroke="#B0BEC5" strokeWidth="4" strokeLinecap="round" />
          <circle cx="51" cy="42" r="2.2" fill="#3B2E5A" />
          <circle cx="69" cy="42" r="2.2" fill="#3B2E5A" />
          {/* glasses */}
          <circle cx="51" cy="42" r="7" fill="none" stroke="#37474F" strokeWidth="2.5" />
          <circle cx="69" cy="42" r="7" fill="none" stroke="#37474F" strokeWidth="2.5" />
          {/* body + cane */}
          <rect x="40" y="68" width="40" height="52" rx="13" fill="#8E6E95" stroke="#3B2E5A" strokeWidth="3.5" />
          <path d="M46 120 l-4 58 M74 120 l4 58" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
          <line x1="94" y1="86" x2="94" y2="164" stroke="#8D6E63" strokeWidth="5" strokeLinecap="round" />
          <circle cx="94" cy="86" r="5" fill="#5D4037" />
          {/* waving arm when solved */}
          {win ? (
            <path d="M42 76 q-20 -8 -22 -30" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" style={{ animation: "bob 1s ease-in-out infinite" }} />
          ) : (
            <path d="M42 78 q-12 4 -16 14" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
          )}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "12%", bottom: "3%", width: "76%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]">
          {done
            ? fa
              ? "خانهٔ پیرمرد پیدا شد!"
              : "The old man's home is found!"
            : win
              ? fa
                ? "همین پنجره است!"
                : "That's his window!"
              : fa
                ? "پنجرهٔ هم‌نشانه با حباب گفتار را لمس کن."
                : "Tap the window matching the speech-bubble clues."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#8E6E95", color: "#fff", border: "3px solid #5B4470", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پنجرهٔ درست!" : "Right window!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#64B5F6", "#FFD54F", "#7CFFB2", "#8E6E95"][i]} stroke="#5B4470" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
