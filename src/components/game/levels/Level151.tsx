"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 151 — The Lost Pencil. The yellow pencil hides behind/under  */
/* the open notebook, its tip peeking out. Slide the notebook aside   */
/* (≥60px) to reveal it, then tap the pencil to fly it to the         */
/* waiting student. DOCX: مداد پشت دفتر باز قرار دارد؛ دفتر را کنار   */
/* بزن.                                                               */
/* ------------------------------------------------------------------ */

function PencilSvg() {
  return (
    <svg viewBox="0 0 130 30" className="block h-full w-full" aria-hidden>
      <rect x="4" y="9" width="96" height="13" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M4 9 L4 22" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="100" y="9" width="14" height="13" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M114 9 L126 15.5 L114 22 Z" fill="#E8D5B5" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M122 13.4 L126 15.5 L122 17.6 Z" fill="#3B2E5A" />
    </svg>
  );
}

function NotebookSvg({ slid }: { slid: boolean }) {
  return (
    <svg viewBox="0 0 150 110" className="block h-full w-full" aria-hidden>
      {/* open notebook */}
      <path d="M10 24 Q40 10 75 20 Q110 30 140 18 L140 92 Q110 102 75 92 Q40 84 10 96 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M75 20 L75 92" stroke="#3B2E5A" strokeWidth="3" />
      {/* ruled lines */}
      <path d="M22 40 Q45 34 66 40 M22 54 Q45 48 66 54 M22 68 Q45 62 66 68 M86 40 Q110 36 130 42 M86 54 Q110 50 130 56" fill="none" stroke="#9FB6E8" strokeWidth="2.4" opacity="0.8" />
      {/* binding rings */}
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx="75" cy={34 + i * 18} r="4" fill="none" stroke="#3B2E5A" strokeWidth="2.6" />
      ))}
      {/* small doodle when slid aside */}
      {slid && <path d="M96 66 Q102 58 108 66 Q114 74 106 78 Q98 80 96 66" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />}
      <ellipse cx="75" cy="103" rx="56" ry="5" fill="#3B2E5A" opacity="0.1" />
    </svg>
  );
}

function BooksSvg() {
  return (
    <svg viewBox="0 0 90 70" className="block h-full w-full" aria-hidden>
      <rect x="8" y="44" width="74" height="18" rx="5" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="14" y="28" width="62" height="17" rx="5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="20" y="12" width="50" height="17" rx="5" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3.6" />
    </svg>
  );
}

function AppleSvg() {
  return (
    <svg viewBox="0 0 60 62" className="block h-full w-full" aria-hidden>
      <path d="M30 22 Q14 14 8 30 Q4 46 18 54 Q26 58 30 52 Q34 58 42 54 Q56 46 52 30 Q46 14 30 22 Z" fill="#FF6B6B" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M30 22 Q30 12 36 8" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="41" cy="8" rx="8" ry="4.4" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-20 41 8)" />
    </svg>
  );
}

function RulerSvg() {
  return (
    <svg viewBox="0 0 120 34" className="block h-full w-full" aria-hidden>
      <rect x="4" y="6" width="112" height="20" rx="6" fill="#7FD6E8" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M18 6 L18 16 M34 6 L34 14 M50 6 L50 16 M66 6 L66 14 M82 6 L82 16 M98 6 L98 14" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function StudentSvg({ worried, happy }: { worried: boolean; happy: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden>
      {/* pigtails */}
      <circle cx="18" cy="42" r="12" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="82" cy="42" r="12" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* head */}
      <circle cx="50" cy="44" r="26" fill="#F6D7B8" stroke="#3B2E5A" strokeWidth="4.4" />
      <path d="M24 40 Q30 18 50 18 Q70 18 76 40 Q60 30 50 32 Q40 30 24 40" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
      {worried ? (
        <>
          <path d="M38 44 Q42 41 46 44 M54 44 Q58 41 62 44" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M44 58 Q50 54 56 58" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : happy ? (
        <>
          <path d="M36 44 Q41 37 46 44 M54 44 Q59 37 64 44" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <path d="M42 56 Q50 63 58 56" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="41" cy="44" r="3.4" fill="#3B2E5A" />
          <circle cx="59" cy="44" r="3.4" fill="#3B2E5A" />
          <path d="M45 57 Q50 60 55 57" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      <circle cx="34" cy="52" r="5" fill="#FF9FB2" opacity="0.85" />
      <circle cx="66" cy="52" r="5" fill="#FF9FB2" opacity="0.85" />
      {/* body */}
      <path d="M34 72 Q50 66 66 72 L70 104 Q50 112 30 104 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4.2" strokeLinejoin="round" />
      <circle cx="50" cy="86" r="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

export default function Level151({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [slid, setSlid] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [fly, setFly] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const slideNotebook = useCallback(
    (d: { x: number; y: number; everMoved: boolean }, reset: () => void) => {
      reset();
      if (solved || doneRef.current || slid) return;
      if (Math.abs(d.x) < 60) {
        if (d.everMoved) {
          sfx.boing();
          onMistake({ fa: "دفتر را بیشتر کنار بکش!", en: "Slide the notebook further aside!" });
        }
        return;
      }
      sfx.whoosh();
      setSlid(true);
      onProgress(0.6);
      timers.current.push(
        setTimeout(() => {
          setRevealed(true);
          sfx.sparkle();
        }, 420)
      );
    },
    [solved, slid, onMistake, onProgress]
  );

  const drag = useDragMove((d, api) => slideNotebook(d, api.reset));

  const takePencil = useCallback(() => {
    if (solved || doneRef.current || !revealed) return;
    doneRef.current = true;
    setFly(true);
    sfx.whoosh();
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setDrawing(true);
        sfx.chime();
      }, 800)
    );
    timers.current.push(
      setTimeout(() => {
        sfx.fanfare();
        onSolved();
      }, 1900)
    );
  }, [solved, revealed, onProgress, onSolved]);

  const tapItem = (key: "apple" | "ruler" | "books" | "student") => {
    if (solved || doneRef.current) return;
    if (key === "student") {
      sfx.click();
      onMistake({ fa: "مدادم کجاست؟", en: "Where is my pencil?" });
      return;
    }
    sfx.fail();
    onMistake(
      key === "apple"
        ? { fa: "سیب‌ها برای خوردن‌اند، نه نقاشی!", en: "Apples are for eating, not drawing!" }
        : key === "ruler"
          ? { fa: "خط‌کش مداد نیست!", en: "A ruler is not a pencil!" }
          : { fa: "کتاب‌ها هم می‌لغزند، اما مداد این‌جا نیست!", en: "The books slide too, but no pencil here!" }
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#F3F0FA 0%,#E8E2F2 62%,#D9CFE8 100%)">
      {/* desk surface */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: "78%", background: "#C98A5B", borderTop: "6px solid #3B2E5A", borderRadius: "18px 18px 0 0" }} aria-hidden>
        <svg className="absolute inset-0 h-full w-full" width="100%" height="100%" aria-hidden>
          <defs>
            <pattern id="wood151" width="60" height="26" patternUnits="userSpaceOnUse">
              <path d="M0 13 Q15 8 30 13 Q45 18 60 13" fill="none" stroke="#A97142" strokeWidth="3" opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#wood151)" />
        </svg>
      </div>

      {/* books */}
      <button onClick={() => tapItem("books")} aria-label={lang === "fa" ? "کتاب‌ها" : "books"} className="absolute" style={{ left: "6%", top: "24%", width: "20%", touchAction: "manipulation", filter: hintPulse > 0 && !solved && !slid ? undefined : undefined }}>
        <BooksSvg />
      </button>

      {/* apple */}
      <button onClick={() => tapItem("apple")} aria-label={lang === "fa" ? "سیب" : "apple"} className="absolute" style={{ left: "34%", top: "22%", width: "11%", touchAction: "manipulation" }}>
        <AppleSvg />
      </button>

      {/* ruler */}
      <button onClick={() => tapItem("ruler")} aria-label={lang === "fa" ? "خط‌کش" : "ruler"} className="absolute" style={{ left: "62%", top: "28%", width: "22%", transform: "rotate(-8deg)", touchAction: "manipulation" }}>
        <RulerSvg />
      </button>

      {/* pencil (hidden under the notebook until slid) */}
      <div
        role="button"
        aria-label={lang === "fa" ? "مداد" : "pencil"}
        onClick={takePencil}
        className="absolute cursor-pointer"
        style={{
          left: "52%",
          top: "50%",
          width: "26%",
          zIndex: revealed || fly ? 30 : 12,
          opacity: 1,
          transform: fly ? "translate(120px,-70px) rotate(-20deg) scale(.85)" : "rotate(-4deg)",
          transition: fly ? "transform .8s ease-in-out" : undefined,
          animation: revealed && !fly ? "pop-in .5s ease-out both" : undefined,
          filter: revealed && !fly ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
      >
        <PencilSvg />
      </div>

      {/* notebook (draggable) */}
      <div
        {...(slid ? {} : drag.bind)}
        role="button"
        aria-label={lang === "fa" ? "دفتر" : "notebook"}
        className={slid ? "pointer-events-none absolute" : "absolute cursor-grab"}
        style={{
          left: slid ? "8%" : "26%",
          top: "40%",
          width: "42%",
          zIndex: 20,
          transform: slid ? undefined : `translate(${drag.x}px, ${drag.y}px)`,
          transition: slid ? "left .4s ease-out" : undefined,
          touchAction: "none",
          filter: hintPulse > 0 && !solved && !slid ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
      >
        <NotebookSvg slid={slid} />
      </div>

      {/* student */}
      <button onClick={() => tapItem("student")} aria-label={lang === "fa" ? "دانش‌آموز" : "student"} className="absolute" style={{ left: "72%", top: "38%", width: "26%", touchAction: "manipulation" }}>
        <StudentSvg worried={!revealed} happy={drawing} />
      </button>

      {/* drawn sun on the paper when finished */}
      {drawing && (
        <svg viewBox="0 0 60 60" className="pointer-events-none absolute z-30 w-[10%]" style={{ left: "58%", top: "58%", animation: "star-pop .7s ease-out both" }} aria-hidden>
          <circle cx="30" cy="30" r="12" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M30 12 L30 4" stroke="#FF9F45" strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${a} 30 30)`} />
          ))}
          <circle cx="26" cy="28" r="1.8" fill="#3B2E5A" />
          <circle cx="34" cy="28" r="1.8" fill="#3B2E5A" />
          <path d="M26 33 Q30 36 34 33" fill="none" stroke="#3B2E5A" strokeWidth="2" />
        </svg>
      )}

      {/* sparkles when revealed */}
      {revealed && !fly &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[4%]" style={{ left: `${34 + i * 9}%`, top: `${54 + i * 6}%`, animation: `drop-fall .7s ${i * 0.12}s ease-in 2` }} aria-hidden>
            <path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
