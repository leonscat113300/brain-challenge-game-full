"use client";

import React, { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 249 — The Final Code. DOCX: رمز نهایی آزمایشگاه چیست؟ /        */
/* اعداد روی سه نمایشگر را جمع کن و حاصل را وارد کن. (محاسبه)           */
/* Three screens above the lab door show 4, 2 and 7 (Persian digits in  */
/* fa mode). The player must add them (sum = 13) and type the result on */
/* a keypad — a TWO-digit entry, unlike L84/L152/L220 single answers.   */
/* OK checks the code: correct → bolt slides, door opens → win; wrong → */
/* teaching mistake and the entry clears.                               */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const VALUES = [4, 2, 7];
const SUM = VALUES.reduce((a, b) => a + b, 0); // 13

export default function Level249({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [entry, setEntry] = useState("");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    sfx.unlock();
    timers.current.push(setTimeout(() => sfx.sparkle(), 450));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1900)
    );
  };

  const pressKey = (n: number) => () => {
    if (solved || doneRef.current || open) return;
    if (entry.length >= 2) return;
    const next = entry + String(n);
    setEntry(next);
    sfx.tick();
    onProgress(Math.min(0.6, 0.3 + next.length * 0.15));
  };

  const submit = () => {
    if (solved || doneRef.current || open || entry.length === 0) return;
    if (Number(entry) === SUM) {
      setOpen(true);
      sfx.unlock();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.chime(), 400));
      timers.current.push(setTimeout(finish, 1500));
      return;
    }
    sfx.fail();
    onMistake({
      fa: `عدد درست نیست! سه نمایشگر را جمع کن: ${fa ? FA_DIGITS[VALUES[0]] : VALUES[0]} + ${fa ? FA_DIGITS[VALUES[1]] : VALUES[1]} + ${fa ? FA_DIGITS[VALUES[2]] : VALUES[2]}.`,
      en: `Not the code! Add the three displays: ${VALUES[0]} + ${VALUES[1]} + ${VALUES[2]}.`,
    });
    timers.current.push(setTimeout(() => setEntry(""), 700));
  };

  const clearEntry = () => {
    if (solved || doneRef.current || open) return;
    setEntry("");
    sfx.tick();
  };

  const highlightScreens = hintPulse > 0 && !solved && entry.length === 0;
  const highlightKeys = hintPulse > 0 && !solved && entry.length > 0;

  return (
    <Scene bg="linear-gradient(180deg,#E8EAF6 0%,#D5DBEA 100%)">
      {/* door + device */}
      <div className="absolute" style={{ left: "18%", top: "6%", width: "64%" }} aria-hidden>
        <svg viewBox="0 0 340 250" className="block w-full">
          {/* door frame */}
          <rect x="8" y="8" width="324" height="234" rx="22" fill="#9FA8DA" stroke="#3B2E5A" strokeWidth="5" />
          {/* safe door slab (slides when open) — redesigned: shading, panel, hinges, dial, spoked handle */}
          <g style={{ transform: open ? "translateX(120px)" : "translateX(0)", transition: "transform .9s ease-in-out", opacity: open ? 0.55 : 1 }}>
            {/* slab base with subtle top-light / bottom-shade */}
            <rect x="34" y="30" width="180" height="204" rx="16" fill="#7986CB" stroke="#3B2E5A" strokeWidth="5" />
            <rect x="42" y="38" width="164" height="11" rx="5.5" fill="#A5B2F3" opacity="0.8" />
            <rect x="42" y="211" width="164" height="14" rx="7" fill="#5C6BC0" opacity="0.55" />
            {/* recessed inner panel */}
            <rect x="52" y="58" width="140" height="160" rx="14" fill="#6C78C7" stroke="#3B2E5A" strokeWidth="3.5" />
            <rect x="60" y="66" width="124" height="144" rx="10" fill="none" stroke="#4A55A4" strokeWidth="3" opacity="0.7" />
            {/* corner rivets */}
            <g fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="2">
              <circle cx="64" cy="70" r="3.4" />
              <circle cx="180" cy="70" r="3.4" />
              <circle cx="64" cy="206" r="3.4" />
              <circle cx="180" cy="206" r="3.4" />
            </g>
            {/* hinges on the door's left edge */}
            <g>
              <rect x="26" y="64" width="16" height="36" rx="6" fill="#5C6BC0" stroke="#3B2E5A" strokeWidth="3.5" />
              <circle cx="34" cy="73" r="2.6" fill="#DCDCE6" />
              <circle cx="34" cy="91" r="2.6" fill="#DCDCE6" />
              <rect x="26" y="162" width="16" height="36" rx="6" fill="#5C6BC0" stroke="#3B2E5A" strokeWidth="3.5" />
              <circle cx="34" cy="171" r="2.6" fill="#DCDCE6" />
              <circle cx="34" cy="189" r="2.6" fill="#DCDCE6" />
            </g>
            {/* combination dial */}
            <g>
              <circle cx="100" cy="104" r="27" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="4" />
              <circle cx="100" cy="104" r="17" fill="#A5B2F3" stroke="#3B2E5A" strokeWidth="3" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line key={a} x1="100" y1="79" x2="100" y2="85" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 100 104)`} />
              ))}
              <circle cx="100" cy="104" r="5.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
              <path d="M95 68 h10 l-5 9 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" />
            </g>
            {/* spoked safe handle */}
            <g>
              <circle cx="100" cy="176" r="20" fill="none" stroke="#3B2E5A" strokeWidth="10" />
              <circle cx="100" cy="176" r="20" fill="none" stroke="#DCDCE6" strokeWidth="5" />
              {[0, 120, 240].map((a) => (
                <g key={a} transform={`rotate(${a} 100 176)`}>
                  <rect x="97" y="156" width="6" height="22" rx="3" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="2.6" />
                  <circle cx="100" cy="155" r="4.5" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="2.6" />
                </g>
              ))}
              <circle cx="100" cy="176" r="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            </g>
          </g>
          {/* bolt */}
          <rect
            x="216"
            y="120"
            width={open ? 14 : 40}
            height="18"
            rx="7"
            fill={open ? "#7CFFB2" : "#546E7A"}
            stroke="#3B2E5A"
            strokeWidth="3.5"
            style={{ transition: "all .6s ease" }}
          />
          {/* three display screens */}
          {VALUES.map((v, i) => (
            <g key={i}>
              <rect x={232 + i * 34} y="52" width="30" height="40" rx="7" fill="#0B1E24" stroke="#263238" strokeWidth="3" />
              <text x={247 + i * 34} y="82" textAnchor="middle" fontSize="26" fontWeight="900" fill="#7CFFB2" style={{ fontFamily: "monospace" }}>
                {fa ? FA_DIGITS[v] : v}
              </text>
            </g>
          ))}
          {/* addition guide pill — centered in the middle of the scene so it is clearly visible */}
          <g>
            <rect x="132" y="96" width="76" height="30" rx="15" fill="#FFF3DC" stroke="#3B2E5A" strokeWidth="3.5" />
            <text x="170" y="117" textAnchor="middle" fontSize="16" fontWeight="900" fill="#3B2E5A">
              {fa ? "+ + ؟" : "+ + ?"}
            </text>
          </g>
          {/* lock display */}
          <rect x="234" y="132" width="92" height="34" rx="9" fill="#0B1E24" stroke="#263238" strokeWidth="3.5" />
          <text x="280" y="157" textAnchor="middle" fontSize="20" fontWeight="900" fill={open ? "#7CFFB2" : "#FFD54F"} style={{ fontFamily: "monospace" }}>
            {entry.length === 0 ? (fa ? "رمز؟" : "code?") : fa ? FA_DIGITS[Number(entry)] ?? entry.split("").map((d) => FA_DIGITS[Number(d)]).join("") : entry}
          </text>
        </svg>
      </div>

      {/* keypad */}
      <div className="absolute" style={{ left: "26%", top: "66%", width: "48%" }} aria-hidden={false}>
        <div className="grid grid-cols-5 gap-1.5" aria-label={fa ? "صفحه‌کلید رمز" : "code keypad"}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
            <button
              key={n}
              onClick={pressKey(n)}
              disabled={solved || done || open}
              aria-label={fa ? `عدد ${FA_DIGITS[n]}` : `digit ${n}`}
              className="btn-chunky cursor-pointer py-2 text-base font-black"
              style={{
                background: "#FFF3DC",
                color: "#3B2E5A",
                border: "3px solid #3B2E5A",
                filter: highlightKeys ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              }}
            >
              {fa ? FA_DIGITS[n] : n}
            </button>
          ))}
          <button
            onClick={clearEntry}
            disabled={solved || done || open}
            aria-label={fa ? "پاک کردن" : "clear"}
            className="btn-chunky col-span-2 cursor-pointer py-2 text-sm font-black"
            style={{ background: "#EF9A9A", color: "#3B2E5A", border: "3px solid #3B2E5A" }}
          >
            {fa ? "پاک" : "clear"}
          </button>
          <button
            onClick={submit}
            disabled={solved || done || open || entry.length === 0}
            aria-label={fa ? "تأیید رمز" : "submit code"}
            className="btn-chunky col-span-3 cursor-pointer py-2 text-sm font-black disabled:opacity-50"
            style={{ background: "#7CFFB2", color: "#1B5E20", border: "3px solid #3B2E5A" }}
          >
            {fa ? "تأیید" : "OK"}
          </button>
        </div>
      </div>
      {/* screens hint highlight zone */}
      {highlightScreens && (
        <div className="pointer-events-none absolute" style={{ left: "58%", top: "14%", width: "30%", height: "18%", filter: "drop-shadow(0 0 12px #FFD154)" }} aria-hidden />
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7CFFB2", color: "#1B5E20", border: "3px solid #2E7D32", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "رمز درست؛ در آزمایشگاه باز شد!" : "Correct code — the lab door is open!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#FFD154", "#9FA8DA", "#4DB6AC"][i]} stroke="#2E7D32" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
