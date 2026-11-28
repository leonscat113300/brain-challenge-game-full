"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 199 — Silence the Class! DOCX: زنگ کوچک روی میز را به صدا     */
/* دربیاور / لمس. Four noisy students wiggle with noise bubbles; the   */
/* small golden bell sits on the teacher's desk. Tapping a student     */
/* makes them louder (mistake); tapping the bell rings once and the    */
/* whole class goes quiet.                                             */
/* ------------------------------------------------------------------ */

interface NoisyKid {
  id: number;
  body: string;
  hair: string;
  noise: string;
  noiseEn: string;
}

const KIDS: NoisyKid[] = [
  { id: 0, body: "#E15A74", hair: "#4A2E88", noise: "لا‌لا‌لا!", noiseEn: "na na na!" },
  { id: 1, body: "#2BAE9C", hair: "#5B3A1E", noise: "ha ha ha!", noiseEn: "ha ha ha!" },
  { id: 2, body: "#F2A93B", hair: "#7A2830", noise: "لَلا‌لَلا!", noiseEn: "la la la!" },
  { id: 3, body: "#8E5AC8", hair: "#2C2C2C", noise: "هی‌هی‌هی!", noiseEn: "hee hee hee!" },
];

function KidSvg({ k, quiet, loud }: { k: NoisyKid; quiet: boolean; loud: boolean }) {
  return (
    <svg viewBox="0 0 60 82" className="block w-full" aria-hidden>
      <rect x="26" y="62" width="8" height="16" rx="4" fill="#3B2E5A" opacity="0.18" />
      <rect x="15" y="42" width="30" height="32" rx="12" fill={k.body} stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="30" cy="20" r="14" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M16 16 Q18 4 30 4 Q42 4 44 16 Q37 9 30 9 Q23 9 16 16 Z" fill={k.hair} />
      {quiet ? (
        <>
          <path d="M22 19 Q25 15 28 19 M32 19 Q35 15 38 19" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 26 Q30 30 35 26" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M40 24 Q46 20 44 14" fill="none" stroke="#F6C79A" strokeWidth="4.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24" cy="19" r="2.4" fill="#3B2E5A" />
          <circle cx="36" cy="19" r="2.4" fill="#3B2E5A" />
          <ellipse cx="30" cy="27" rx="6" ry={loud ? 5 : 3.4} fill="#3B2E5A" />
        </>
      )}
    </svg>
  );
}

function BellSvg({ ringing }: { ringing: boolean }) {
  return (
    <svg viewBox="0 0 70 70" className="block w-full" aria-hidden>
      <rect x="24" y="4" width="22" height="7" rx="3.5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <path
        d="M35 11 Q52 16 53 40 L58 48 L12 48 L17 40 Q18 16 35 11 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="3"
        strokeLinejoin="round"
        style={{ transformOrigin: "35px 8px", animation: ringing ? "wobble .9s ease" : undefined }}
      />
      <circle cx="35" cy="53" r="5" fill="#E8A20C" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="8" y="48" width="54" height="7" rx="3.5" fill="#E8A20C" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

export default function Level199({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [quiet, setQuiet] = useState(false);
  const [ringing, setRinging] = useState(false);
  const [done, setDone] = useState(false);
  const [loudKid, setLoudKid] = useState<number | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const tapKid = (id: number) => {
    if (solved || doneRef.current || quiet) return;
    sfx.laugh();
    setLoudKid(id);
    timers.current.push(setTimeout(() => setLoudKid(null), 800));
    onMistake({ fa: "بچه‌ها بلندتر شدند! زنگ معلم را به صدا دربیاور.", en: "They got louder! Ring the teacher's bell instead." });
  };

  const ringBell = () => {
    if (solved || doneRef.current || quiet) return;
    doneRef.current = true;
    setRinging(true);
    sfx.chime();
    onProgress(0.5);
    timers.current.push(
      setTimeout(() => {
        setQuiet(true);
        sfx.sparkle();
        onProgress(0.85);
      }, 900)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2300)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* teacher at the front, frustrated until quiet */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "5%", width: "17%" }} aria-hidden>
        <svg viewBox="0 0 70 100" className="block w-full">
          <rect x="26" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
          <rect x="40" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
          <rect x="18" y="50" width="34" height="34" rx="13" fill="#7B1FA2" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="35" cy="28" r="16" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M19 22 Q22 8 35 8 Q48 8 51 22 L51 32 Q44 22 35 22 Q26 22 19 32 Z" fill="#5B3A1E" />
          {quiet ? (
            <>
              <path d="M26 27 Q29 23 32 27 M38 27 Q41 23 44 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M28 35 Q35 41 42 35" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="28" cy="27" r="2.5" fill="#3B2E5A" />
              <circle cx="42" cy="27" r="2.5" fill="#3B2E5A" />
              <path d="M27 37 Q35 31 43 37" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
            </>
          )}
          {!quiet && (
            <path d="M12 40 Q2 46 8 56 M58 40 Q68 46 62 56" fill="none" stroke="#F6C79A" strokeWidth="5" strokeLinecap="round" />
          )}
        </svg>
        <div className="mt-0.5 text-center text-[10px] font-black text-[#3B2E5A]">{quiet ? (fa ? "مرسی بچه‌ها!" : "thanks, kids!") : fa ? "سکوت لطفاً!" : "quiet, please!"}</div>
      </div>

      {/* teacher desk with THE bell */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: "40%", width: "34%" }}>
        <svg viewBox="0 0 170 74" className="block w-full" aria-hidden>
          <rect x="4" y="10" width="162" height="16" rx="8" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.2" />
          <rect x="18" y="26" width="12" height="44" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="140" y="26" width="12" height="44" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          {/* open book on the desk */}
          <path d="M96 12 Q110 6 124 12 L124 22 Q110 16 96 22 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
        <button
          onClick={ringBell}
          disabled={solved || quiet}
          aria-label={fa ? "زنگ کوچک" : "small bell"}
          className="absolute block cursor-pointer"
          style={{
            left: "8%",
            top: "-84%",
            width: "26%",
            touchAction: "manipulation",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined,
          }}
        >
          <BellSvg ringing={ringing} />
        </button>
        {/* ding! ring waves */}
        {ringing && (
          <>
            <span className="pointer-events-none absolute" style={{ left: "4%", top: "-110%", width: "34%", aspectRatio: "1", borderRadius: "999px", border: "3px solid #FFD154", animation: "pop-in .5s ease both" }} aria-hidden />
            <span className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ top: "-150%", animation: "pop-in .4s .1s ease both" }} aria-hidden>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-[#E8A20C]" style={{ border: "2.5px solid #3B2E5A" }}>
                {fa ? "دینگ!" : "ding!"}
              </span>
            </span>
          </>
        )}
      </div>

      {/* noisy students along the bottom */}
      <div className="absolute inset-x-0 flex items-end justify-center gap-[3%]" style={{ bottom: "4%", padding: "0 6%" }}>
        {KIDS.map((k, i) => {
          const isQuiet = quiet;
          const isLoud = loudKid === k.id;
          return (
            <button
              key={k.id}
              onClick={() => tapKid(k.id)}
              disabled={solved || isQuiet}
              aria-label={fa ? "دانش‌آموز" : "student"}
              className="relative block w-[19%] cursor-pointer"
              style={{
                animation: isQuiet ? undefined : `wobble ${1.1 + i * 0.13}s ease-in-out infinite`,
                filter: isLoud ? "drop-shadow(0 0 10px #FF6B81)" : undefined,
              }}
            >
              <KidSvg k={k} quiet={isQuiet} loud={isLoud} />
              {/* noise bubble / quiet mark */}
              {!isQuiet ? (
                <span
                  className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-black text-[#3B2E5A]"
                  style={{ border: "2px solid #3B2E5A", transform: isLoud ? "scale(1.35)" : undefined, transition: "transform .2s ease", whiteSpace: "nowrap" }}
                  aria-hidden
                >
                  {fa ? (isLoud ? `${k.noise} !!` : k.noise) : isLoud ? `${k.noiseEn} !!` : k.noiseEn}
                </span>
              ) : (
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-black text-[#4CAF50]" style={{ border: "2px solid #3B2E5A", animation: "star-pop .5s ease both", whiteSpace: "nowrap" }} aria-hidden>
                  {fa ? "ساکت…" : "shh…"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "5%" }} aria-hidden>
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
            <span className="text-sm font-black">{fa ? "دینگ! کلاس ساکت شد." : "Ding! The class is silent."}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FF6B81", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
