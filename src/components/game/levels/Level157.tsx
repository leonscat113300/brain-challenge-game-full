"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 157 — Wake Him Up! DOCX: پرده را کنار بزن تا نور خورشید به    */
/* صورتش بتابد. Drag the curtain aside; a sunlight beam fades in with  */
/* the opening. Past 80% open the student snaps awake (eyes open,      */
/* stretch, sparkles) and the level is solved.                         */
/* ------------------------------------------------------------------ */

function StudentSvg({ awake }: { awake: boolean }) {
  return (
    <svg viewBox="0 0 150 120" className="block w-full" aria-hidden>
      <ellipse cx="75" cy="114" rx="52" ry="4.6" fill="#3B2E5A" opacity="0.12" />
      {/* desk */}
      <rect x="8" y="84" width="134" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="18" y="98" width="10" height="16" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="122" y="98" width="10" height="16" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
      {awake ? (
        <>
          {/* sitting up, stretching */}
          <circle cx="75" cy="44" r="24" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.6" />
          <path d="M51 40 Q54 20 75 20 Q96 20 99 40 Q88 30 75 31 Q62 30 51 40 Z" fill="#3B2E5A" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="66" cy="46" r="4" fill="#3B2E5A" />
          <circle cx="84" cy="46" r="4" fill="#3B2E5A" />
          <path d="M68 56 Q75 62 82 56" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="55" y="68" width="40" height="18" rx="9" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.2" />
          <path d="M52 72 Q40 66 38 56" fill="none" stroke="#FFD9B3" strokeWidth="8" strokeLinecap="round" />
          <path d="M52 72 Q40 66 38 56" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
          <path d="M98 72 Q110 66 112 56" fill="none" stroke="#FFD9B3" strokeWidth="8" strokeLinecap="round" />
          <path d="M98 72 Q110 66 112 56" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
          <path d="M104 44 L110 34 M112 46 L120 38" stroke="#FFD154" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* sleeping on the desk */}
          <ellipse cx="70" cy="80" rx="26" ry="10" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="72" cy="58" r="23" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3.6" />
          <path d="M49 56 Q52 36 72 36 Q92 36 95 56 Q84 46 72 47 Q60 46 49 56 Z" fill="#3B2E5A" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M62 58 Q66 62 70 58" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M78 58 Q82 62 86 58" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="74" cy="68" rx="3.6" ry="2.8" fill="#3B2E5A" />
          {/* folded arms */}
          <ellipse cx="46" cy="84" rx="12" ry="7" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

export default function Level157({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [awake, setAwake] = useState(false);
  const [snap, setSnap] = useState(false);
  const [snore, setSnore] = useState(false);
  const [done, setDone] = useState(false);
  /* curtain slide range measured once (62% of window width), kept in state */
  const [maxPx, setMaxPx] = useState(0);
  const doneRef = useRef(false);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const measure = () => {
      const w = windowRef.current?.getBoundingClientRect().width ?? 0;
      setMaxPx(w * 0.62);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* drag controller first, then pure values derived from state */
  const curtain = useDragMove((_d, api) => {
    if (solved || doneRef.current) return;
    const w = windowRef.current?.getBoundingClientRect().width ?? 0;
    const mp = w * 0.62;
    const cx = Math.min(0, Math.max(-mp, _d.x));
    if (mp > 0 && -cx >= mp * 0.8) {
      doneRef.current = true;
      api.setPos(-mp, 0);
      setMaxPx(mp);
      setSnap(true);
      setAwake(true);
      setDone(true);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.cheer(), 500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(setTimeout(() => onSolved(), 1600));
    }
  });

  /* pure values derived from state (no ref access during render) */
  const clampedX = Math.min(0, Math.max(-maxPx, curtain.x));
  const openness = maxPx > 0 ? Math.min(1, -clampedX / maxPx) : 0;

  const pokeStudent = () => {
    if (solved || doneRef.current) return;
    sfx.pop();
    setSnore(true);
    timers.current.push(setTimeout(() => setSnore(false), 700));
    onMistake(lang === "fa" ? { fa: "هنوز خواب است! نور را برسان", en: "Still asleep! Bring the light" } : undefined);
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F6DFC0 100%)">
      {/* window with sunny sky */}
      <div
        ref={windowRef}
        className="absolute overflow-hidden rounded-[14px] border-[5px] border-[#3B2E5A]"
        style={{ left: "48%", top: "12%", width: "44%", height: "58%", background: "linear-gradient(180deg,#8FD8F5 0%,#C6ECFA 100%)" }}
      >
        <svg viewBox="0 0 200 140" className="absolute inset-0 block h-full w-full" aria-hidden>
          <circle cx="56" cy="42" r="22" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="82" y="39" width="12" height="6" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" transform={`rotate(${a} 56 42)`} />
          ))}
          <ellipse cx="140" cy="38" rx="26" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="166" cy="46" rx="18" ry="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          {/* cross bars */}
          <path d="M100 0 L100 140 M0 70 L200 70" stroke="#3B2E5A" strokeWidth="5" opacity="0.85" />
        </svg>
      </div>

      {/* sunbeam (grows with the opening) */}
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <polygon
          points="310,110 310,210 160,240 96,170 150,110"
          fill="#FFE9A8"
          opacity={awake ? 0.85 : openness * 0.7}
          style={{ transition: "opacity .3s ease" }}
        />
      </svg>

      {/* curtain (draggable) */}
      <div
        {...curtain.bind}
        role="button"
        aria-label={lang === "fa" ? "پرده" : "curtain"}
        className="absolute cursor-grab"
        style={{
          left: "48%",
          top: "12%",
          width: "44%",
          height: "58%",
          touchAction: "none",
          zIndex: 20,
          transform: `translateX(${clampedX}px)`,
          transition: snap ? "transform .45s ease" : undefined,
          filter: hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 200 140" className="block h-full w-full drop-shadow-[0_4px_0_rgba(59,46,90,0.18)]" preserveAspectRatio="none" aria-hidden>
          <rect x="0" y="0" width="200" height="140" fill="#6C4AB6" />
          <rect x="0" y="0" width="200" height="16" fill="#5A3D9E" />
          {[18, 52, 86, 120, 154, 184].map((x) => (
            <path key={x} d={`M${x} 16 Q${x + 8} 70 ${x} 140`} stroke="#8A6ED1" strokeWidth="7" fill="none" />
          ))}
          <path d="M0 0 L200 0" stroke="#3B2E5A" strokeWidth="7" />
        </svg>
        {/* pull arrow hint */}
        {!snap && openness < 0.2 && (
          <svg viewBox="0 0 60 30" className="pointer-events-none absolute" style={{ left: "18%", top: "44%", width: "30%", animation: "bob 1.2s ease-in-out infinite" }} aria-hidden>
            <path d="M52 15 L14 15 M24 6 L14 15 L24 24" fill="none" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      {/* sleeping student */}
      <button
        onClick={pokeStudent}
        aria-label={lang === "fa" ? "دانش‌آموز خواب" : "sleeping student"}
        className="absolute cursor-pointer"
        style={{ left: "5%", bottom: "8%", width: "32%", touchAction: "manipulation" }}
      >
        <StudentSvg awake={awake} />
        {!awake && (
          <span
            className="pointer-events-none absolute font-black text-[#6C4AB6]"
            style={{ right: "-8%", top: "-30%", fontSize: "clamp(14px,4vw,24px)", animation: "float-up 1.6s ease-out infinite" }}
            aria-hidden
          >
            ز ز ز
          </span>
        )}
        {snore && (
          <span
            className="pointer-events-none absolute w-fit rounded-full border-2 border-[#3B2E5A] bg-white px-2 py-0.5 text-[11px] font-black text-[#3B2E5A]"
            style={{ left: "30%", top: "-42%", animation: "pop-in .3s ease both" }}
            aria-hidden
          >
            {lang === "fa" ? "خرررر..." : "Zzzz..."}
          </span>
        )}
      </button>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "بیدار شد! صبح بخیر" : "He's up! Good morning"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${20 + i * 20}%`, top: "34%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#1EC8CF", "#8BC34A", "#FF6B81"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
