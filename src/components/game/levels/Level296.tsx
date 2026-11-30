"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 296 — The Mailbox. DOCX: کدام صندوق پستی پر است؟ / صندوقی را    */
/* انتخاب کن که نامه‌ها از دهانه آن بیرون زده‌اند. (مشاهده) Three        */
/* mailboxes stand on the sidewalk; only the middle one has letter      */
/* corners poking out of its slot. Tap it → the door swings open,       */
/* letters burst out → win. Tapping an empty box = mistake.             */
/* Differs from L282/L290/L293: a peek-at-the-slot observation choice   */
/* with a decoy flag on another box.                                    */
/* ------------------------------------------------------------------ */

const CORRECT = 1; // middle mailbox

export default function Level296({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [wrongShake, setWrongShake] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pick = (idx: number) => {
    if (open || solved || doneRef.current) return;
    if (idx === CORRECT) {
      setOpen(true);
      sfx.pop();
      onProgress(0.6);
      timers.current.push(setTimeout(() => sfx.sparkle(), 700));
      timers.current.push(setTimeout(() => sfx.cheer(), 1200));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1700));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2300)
      );
    } else {
      sfx.fail();
      setWrongShake((w) => w + 1);
      onMistake({
        fa: "این صندوق خالی است؛ دهانهٔ صندوق‌ها را خوب ببین.",
        en: "This mailbox is empty; look closely at the slots.",
      });
    }
  };

  const hlCorrect = hintPulse > 0 && !solved && !open;

  return (
    <Scene bg="linear-gradient(180deg,#DDEFF9 0%,#DCEAF3 48%,#CFC6B8 48%,#C2B6A4 100%)">
      {/* sky band + wall (decor) */}
      <svg viewBox="0 0 400 90" className="absolute inset-x-0" style={{ top: "4%", width: "100%" }} aria-hidden>
        <ellipse cx="90" cy="22" rx="42" ry="14" fill="#FFFFFF" opacity="0.85" />
        <ellipse cx="300" cy="30" rx="50" ry="15" fill="#FFFFFF" opacity="0.75" />
        <rect x="24" y="34" width="72" height="52" rx="6" fill="#E8DCCE" stroke="#B7A88F" strokeWidth="3.5" />
        <rect x="316" y="40" width="64" height="46" rx="6" fill="#E8DCCE" stroke="#B7A88F" strokeWidth="3.5" />
        <rect x="44" y="48" width="14" height="16" fill="#BFD8DC" stroke="#B7A88F" strokeWidth="2.5" />
        <rect x="66" y="48" width="14" height="16" fill="#BFD8DC" stroke="#B7A88F" strokeWidth="2.5" />
      </svg>

      {/* three mailboxes */}
      <div className="absolute inset-x-0 flex items-end justify-center" style={{ bottom: "22%", gap: "6%", height: "52%" }}>
        {[
          { body: "#EF5350", dark: "#B23C39", flagUp: true, letters: false },
          { body: "#26A69A", dark: "#1B776E", flagUp: false, letters: true },
          { body: "#FFCA28", dark: "#B28700", flagUp: false, letters: false },
        ].map((m, idx) => (
          <button
            key={idx}
            onClick={() => pick(idx)}
            disabled={open || solved}
            aria-label={fa ? `صندوق پستی ${idx + 1}` : `mailbox ${idx + 1}`}
            className="relative cursor-pointer border-none bg-transparent p-0"
            style={{
              width: "20%",
              animation: wrongShake > 0 && idx !== CORRECT && !open ? `shake-hard .4s ease ${idx * 0.08}s` : undefined,
            }}
          >
            <MailboxSvg body={m.body} dark={m.dark} flagUp={m.flagUp} letters={m.letters} highlighted={hlCorrect && idx === CORRECT} opened={open && idx === CORRECT} />
          </button>
        ))}
      </div>

      {/* letters bursting out of the correct box */}
      {open && (
        <div className="pointer-events-none absolute" style={{ left: "50%", top: "40%", transform: "translateX(-50%)", width: "26%" }} aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute" style={{ left: `${8 + i * 22}%`, top: `${8 + (i % 2) * 26}%`, width: "26%", animation: `pop-in .5s ${i * 0.12}s ease both, bob ${1.1 + i * 0.2}s ${0.5 + i * 0.12}s ease-in-out infinite alternate` }}>
              <svg viewBox="0 0 40 28">
                <rect x="2" y="2" width="36" height="24" rx="4" fill="#FFFFFF" stroke="#B7A88F" strokeWidth="3" />
                <path d="M2 4 L20 15 L38 4" fill="none" stroke="#B7A88F" strokeWidth="2.5" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* postman note (decor) */}
      <div className="pointer-events-none absolute" style={{ left: "6%", bottom: "6%", width: "11%" }} aria-hidden>
        <svg viewBox="0 0 60 60" className="block w-full">
          <rect x="8" y="18" width="44" height="30" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <circle cx="22" cy="34" r="6" fill="#FFE3B3" stroke="#5D4037" strokeWidth="2.5" />
          <circle cx="38" cy="34" r="6" fill="#FFE3B3" stroke="#5D4037" strokeWidth="2.5" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D5342]">
          {done
            ? fa ? "نامه‌ها پیدا شدند؛ صندوق پر بود!" : "The letters are found; the box was full!"
            : open
              ? fa ? "در صندوق باز شد..." : "The box door opened..."
              : fa ? "کدام دهانه نامه‌های بیرون‌زده دارد؟" : "Which slot has letters poking out?"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#1B776E", color: "#fff", border: "3px solid #12544E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "صندوق پر پیدا شد!" : "Full mailbox found!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFFFFF", "#FFD54F", "#26A69A", "#EF5350"][i]} stroke="#12544E" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function MailboxSvg({ body, dark, flagUp, letters, highlighted, opened }: { body: string; dark: string; flagUp: boolean; letters: boolean; highlighted: boolean; opened: boolean }) {
  return (
    <svg viewBox="0 0 110 170" className="block w-full">
      {/* post */}
      <rect x="48" y="96" width="14" height="66" rx="5" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
      <rect x="34" y="156" width="42" height="10" rx="4" fill="#5D4037" />
      {/* box */}
      <path d="M14 44 Q14 16 55 16 Q96 16 96 44 L96 92 Q96 100 88 100 L22 100 Q14 100 14 92 Z" fill={body} stroke={dark} strokeWidth="5" />
      {/* slot */}
      <rect x="34" y="56" width="42" height="9" rx="4" fill="#3E3830" />
      {/* letters poking out (only the full box) */}
      {letters && !opened && (
        <g style={{ animation: "breathe 1.6s ease-in-out infinite" }}>
          <rect x="52" y="46" width="9" height="14" rx="2" fill="#FFFFFF" stroke="#B7A88F" strokeWidth="2" transform="rotate(-8 56 53)" />
          <rect x="62" y="44" width="8" height="13" rx="2" fill="#FFF8E1" stroke="#B7A88F" strokeWidth="2" transform="rotate(7 66 50)" />
        </g>
      )}
      {/* flag */}
      <rect x="88" y="30" width="5" height="26" rx="2.5" fill={flagUp ? "#EF5350" : "#CFD8DC"} stroke={dark} strokeWidth="2" />
      {flagUp && <path d="M93 30 l14 6 -14 6 z" fill="#EF5350" />}
      {/* door opens on win */}
      {opened && (
        <g style={{ animation: "pop-in .4s ease both", transformOrigin: "55px 92px" }}>
          <rect x="30" y="60" width="50" height="34" rx="6" fill="#E3EBEE" stroke={dark} strokeWidth="4" />
        </g>
      )}
      {highlighted && <rect x="8" y="10" width="94" height="96" rx="16" fill="none" stroke="#FFD154" strokeWidth="5" strokeDasharray="10 8" />}
    </svg>
  );
}
