"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 178 — Whose Shoes Are Swapped? DOCX: کدام دانش‌آموز کفش‌هایش   */
/* را اشتباه پوشیده؟ / دانش‌آموزی را انتخاب کن که کفش چپ و راستش       */
/* جابه‌جا شده است. Four kids sit on the bench in identical red        */
/* sneakers. Worn correctly the toes point outward; the third kid's   */
/* toes point toward each other (left/right swapped). Tap him;        */
/* tapping the others is a mistake.                                   */
/* ------------------------------------------------------------------ */

type KidId = "a" | "b" | "c" | "d";
/** "out" = toes point away from each other (correct), "in" = toes cross (wrong) */
const KIDS: { id: KidId; shirt: string; hair: string; skin: string; fit: "out" | "in" }[] = [
  { id: "a", shirt: "#1EC8CF", hair: "#8C5A2B", skin: "#FFD9B3", fit: "out" },
  { id: "b", shirt: "#FFD154", hair: "#4A2E88", skin: "#F2C094", fit: "out" },
  { id: "c", shirt: "#4CAF50", hair: "#3B2E5A", skin: "#FFD9B3", fit: "in" },
  { id: "d", shirt: "#FF8C42", hair: "#8C5A2B", skin: "#F2C094", fit: "out" },
];

/** one red sneaker; toe points left or right */
function Shoe({ toe, flip = false }: { toe: "left" | "right"; flip?: boolean }) {
  const d =
    toe === "left"
      ? "M10 26 q0 -10 12 -10 h14 q6 0 6 6 v6 q0 4 -6 4 H14 q-4 0 -4 -6 Z"
      : "M46 26 q0 -10 -12 -10 h-14 q-6 0 -6 6 v6 q0 4 6 4 h22 q4 0 4 -6 Z";
  return (
    <svg viewBox="0 0 56 32" className="block w-full" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <path d={d} fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M6 26 h44" stroke="#B02E44" strokeWidth="3" strokeLinecap="round" />
      <circle cx={toe === "left" ? 14 : 42} cy="14" r="2.6" fill="#FAFAFA" />
    </svg>
  );
}

function SittingKid({ kid, win, dead }: { kid: (typeof KIDS)[number]; win: boolean; dead: boolean }) {
  const stroke = "#3B2E5A";
  return (
    <svg viewBox="0 0 100 130" className="block w-full" aria-hidden>
      {/* torso */}
      <rect x="26" y="42" width="48" height="46" rx="18" fill={kid.shirt} stroke={stroke} strokeWidth="3.2" opacity={dead ? 0.45 : 1} style={{ transition: "opacity .3s ease" }} />
      {/* arms resting on knees */}
      <rect x="16" y="52" width="9" height="34" rx="4.5" fill={kid.skin} stroke={stroke} strokeWidth="2.6" opacity={dead ? 0.45 : 1} />
      <rect x="75" y="52" width="9" height="34" rx="4.5" fill={kid.skin} stroke={stroke} strokeWidth="2.6" opacity={dead ? 0.45 : 1} />
      {/* head */}
      <circle cx="50" cy="24" r="18" fill={kid.skin} stroke={stroke} strokeWidth="3.2" opacity={dead ? 0.45 : 1} />
      <path d="M32 20 Q34 4 50 4 Q66 4 68 20 Q58 11 50 11 Q42 11 32 20 Z" fill={kid.hair} opacity={dead ? 0.45 : 1} />
      {/* eyes + mouth */}
      {!win ? (
        <>
          <circle cx="43" cy="25" r="2.6" fill={stroke} opacity={dead ? 0.45 : 1} />
          <circle cx="57" cy="25" r="2.6" fill={stroke} opacity={dead ? 0.45 : 1} />
          <path d="M44 32 q6 3 12 0" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" opacity={dead ? 0.45 : 1} />
        </>
      ) : (
        <>
          <path d="M39 24 q4 -4 8 0" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M53 24 q4 -4 8 0" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M42 32 q8 8 16 0" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {/* legs stretched forward (sitting) */}
      <rect x="30" y="86" width="9" height="26" rx="4.5" fill="#6C4AB6" stroke={stroke} strokeWidth="2.6" />
      <rect x="61" y="86" width="9" height="26" rx="4.5" fill="#6C4AB6" stroke={stroke} strokeWidth="2.6" />
      {/* shoes: correct = toes outward, wrong = toes cross inward */}
      {kid.fit === "out" ? (
        <>
          <g opacity={dead ? 0.45 : 1}>
            <Shoe toe="left" />
          </g>
          <g opacity={dead ? 0.45 : 1}>
            <Shoe toe="right" />
          </g>
        </>
      ) : (
        <>
          <g opacity={win ? 1 : 1}>
            <Shoe toe="right" />
          </g>
          <g>
            <Shoe toe="left" />
          </g>
        </>
      )}
    </svg>
  );
}

export default function Level178({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [picked, setPicked] = useState<KidId | null>(null);
  const [shake, setShake] = useState<KidId | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = (id: KidId) => {
    if (solved || doneRef.current) return;
    if (id === "c") {
      doneRef.current = true;
      setPicked("c");
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.sparkle(), 550));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else {
      sfx.pop();
      setShake(id);
      timers.current.push(setTimeout(() => setShake(null), 450));
      onMistake(lang === "fa" ? { fa: "کفش‌های او درست پوشیده شده!", en: "Their shoes are worn correctly!" } : undefined);
    }
  };

  const dim = (id: KidId) => done || (picked !== null && picked !== id);

  return (
    <Scene bg="linear-gradient(180deg,#EFE3F7 0%,#DFD0F0 100%)">
      {/* wall clock decoration */}
      <svg viewBox="0 0 40 40" className="absolute" style={{ left: "6%", top: "4%", width: "9%" }} aria-hidden>
        <circle cx="20" cy="20" r="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
        <path d="M20 12 v8 l6 4" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      </svg>

      {/* bench */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute w-full" style={{ top: "38%", height: "10%" }} aria-hidden>
        <rect x="10" y="10" width="380" height="20" rx="9" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="40" y="30" width="16" height="10" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
        <rect x="344" y="30" width="16" height="10" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      </svg>

      {/* four kids on the bench */}
      <div className="absolute flex w-full justify-center gap-1" style={{ top: "12%", insetInline: 0, paddingInline: "4%" }} dir="ltr">
        {KIDS.map((kid) => {
          const isDead = dim(kid.id);
          return (
            <button
              key={kid.id}
              aria-label={lang === "fa" ? `دانش‌آموز ${kid.id.toUpperCase()}` : `student ${kid.id.toUpperCase()}`}
              onClick={() => tap(kid.id)}
              disabled={solved}
              className="relative w-1/4 cursor-pointer rounded-2xl p-1 transition-all duration-300"
              style={{
                opacity: isDead ? 0.35 : 1,
                transform: picked === kid.id ? "scale(1.1)" : undefined,
                animation: shake === kid.id ? "shake-hard .4s ease-in-out" : undefined,
                filter: hintPulse > 0 && !solved && kid.id === "c" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <SittingKid kid={kid} win={picked === "c" && kid.id === "c"} dead={isDead} />
            </button>
          );
        })}
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "8%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کفش‌ها را عوضی پوشیده بود!" : "His shoes were on the wrong feet!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
