"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 189 — Two Students, One Chair. DOCX: دو دانش‌آموز بر سر یک     */
/* صندلی دعوا می‌کنند / صندلی دوم را از پشت میز بیرون بکش. One chair   */
/* sits between two arguing students; a second chair peeks from       */
/* behind the desk. Drag that chair to the chairless student; wrong   */
/* drops bounce back with a mistake. Both seated = win.               */
/* ------------------------------------------------------------------ */

function StudentSvg({ shirt, hair, skin, pulling }: { shirt: string; hair: string; skin: string; pulling: boolean }) {
  return (
    <svg viewBox="0 0 70 90" className="block w-full" aria-hidden>
      <rect x="20" y="34" width="30" height="32" rx="12" fill={shirt} stroke="#3B2E5A" strokeWidth="2.8" />
      <circle cx="35" cy="20" r="12" fill={skin} stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M23 16 Q25 5 35 5 Q45 5 47 16 Q39 10 35 10 Q31 10 23 16 Z" fill={hair} />
      {pulling ? (
        <>
          <path d="M29 22 l5 -4 M35 24 l5 -4" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M28 28 Q35 24 42 28" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" transform="rotate(180 35 28)" />
        </>
      ) : (
        <>
          <circle cx="30" cy="21" r="2" fill="#3B2E5A" />
          <circle cx="40" cy="21" r="2" fill="#3B2E5A" />
          <path d="M30 26 Q35 22 40 26" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {/* arms reaching forward when pulling */}
      {pulling && <rect x="44" y="40" width="22" height="7" rx="3.5" fill={skin} stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-12 44 40)" />}
    </svg>
  );
}

function ChairSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 60 90" className={`block ${className}`} style={style} aria-hidden>
      <rect x="8" y="8" width="44" height="34" rx="9" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.2" />
      <rect x="12" y="44" width="36" height="12" rx="6" fill="#E86A80" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="14" y="56" width="8" height="28" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
      <rect x="38" y="56" width="8" height="28" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
    </svg>
  );
}

export default function Level189({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [seated, setSeated] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const chairRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || seated) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const c = chairRef.current?.getBoundingClientRect();
    const z = zoneRef.current?.getBoundingClientRect();
    const hit = c && z && c.left + c.width / 2 >= z.left - 14 && c.left + c.width / 2 <= z.right + 14 && c.top + c.height / 2 >= z.top - 14 && c.top + c.height / 2 <= z.bottom + 14;
    setDrag(null);
    if (hit) {
      doneRef.current = true;
      setSeated(true);
      sfx.unlock();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.chime(), 600));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1800)
      );
    } else {
      sfx.fail();
      onMistake(lang === "fa" ? { fa: "صندلی باید کنار دانش‌آموزِ بی‌صندلی برود!", en: "The chair goes next to the chairless student!" } : undefined);
    }
  };

  const fa = lang === "fa";

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* desk in the middle */}
      <div className="absolute" style={{ left: "34%", top: "16%", width: "32%" }}>
        <svg viewBox="0 0 120 100" className="block w-full" aria-hidden>
          <rect x="4" y="14" width="112" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.2" />
          <rect x="12" y="28" width="10" height="56" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          <rect x="98" y="28" width="10" height="56" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
          {/* second chair hiding behind the desk */}
          {!seated && (
            <g opacity="0.9" transform="translate(40 26)">
              <rect x="0" y="0" width="40" height="24" rx="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.8" />
              <rect x="6" y="24" width="7" height="26" rx="3.5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
              <rect x="28" y="24" width="7" height="26" rx="3.5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
            </g>
          )}
        </svg>
        {/* lightning marks: the two are arguing */}
        {!seated && (
          <svg viewBox="0 0 40 24" className="absolute" style={{ left: "34%", top: "-26%", width: "30%" }} aria-hidden>
            <path d="M8 2 L2 12 h6 L4 22 L14 10 h-6 L14 2 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
            <path d="M28 2 L22 12 h6 L24 22 L34 10 h-6 L34 2 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        )}
      </div>

      {/* student A (left, keeps the chair) + his chair */}
      <div className="absolute" style={{ left: "6%", bottom: "12%", width: "20%" }}>
        <StudentSvg shirt="#1EC8CF" hair="#8C5A2B" skin="#FFD9B3" pulling={!seated} />
        <div style={{ width: "84%", margin: "-14% auto 0" }} aria-hidden>
          <ChairSvg className="w-full" />
        </div>
      </div>

      {/* student B (right, chairless) + drop zone */}
      <div className="absolute" style={{ right: "6%", bottom: "12%", width: "20%" }}>
        <div
          ref={zoneRef}
          className="absolute"
          style={{ left: "-30%", bottom: "-16%", width: "150%", height: "120%" }}
          aria-hidden
        />
        <StudentSvg shirt="#FF8C42" hair="#4A2E88" skin="#F2C094" pulling={!seated} />
        {seated && (
          <div style={{ width: "84%", margin: "-14% auto 0", animation: "pop-in .35s ease both" }} aria-hidden>
            <ChairSvg className="w-full" />
          </div>
        )}
      </div>

      {/* the dragged chair (a copy that follows the finger while the hidden one stays) */}
      {!seated && (
        <div
          ref={chairRef}
          role="button"
          aria-label={fa ? "صندلی دوم" : "second chair"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            left: "46%",
            bottom: "26%",
            width: "13%",
            touchAction: "none",
            zIndex: drag ? 50 : 40,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "bob 2.2s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <ChairSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" />
        </div>
      )}

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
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
            <span className="text-sm font-black">{fa ? "هر دو آرام نشستند!" : "Both are sitting calmly!"}</span>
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
