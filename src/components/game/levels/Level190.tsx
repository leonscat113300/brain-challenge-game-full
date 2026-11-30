"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 190 — The Teacher Cannot Reach the Board. DOCX: معلم به تخته  */
/* دسترسی ندارد / میز جلوی تخته را کنار بکش. A desk blocks the aisle   */
/* in front of the blackboard. Drag the desk to the corner (the zone   */
/* beside the plant); wrong drops bounce back with a mistake. Once     */
/* clear, the teacher walks to the board and writes the lesson.        */
/* ------------------------------------------------------------------ */

function TeacherSvg({ mood }: { mood: "wait" | "write" | "happy" }) {
  return (
    <svg viewBox="0 0 70 110" className="block w-full" aria-hidden>
      <rect x="24" y="60" width="24" height="34" rx="10" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="2.8" />
      <circle cx="36" cy="38" r="17" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M19 34 Q21 16 36 16 Q51 16 53 34 Q44 24 36 24 Q28 24 19 34 Z" fill="#4A2E88" />
      <path d="M19 34 Q13 40 16 50 Q23 46 25 38 Z" fill="#4A2E88" />
      <path d="M53 34 Q59 40 56 50 Q49 46 47 38 Z" fill="#4A2E88" />
      {/* round glasses */}
      <circle cx="29" cy="38" r="6" fill="rgba(255,255,255,0.5)" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="43" cy="38" r="6" fill="rgba(255,255,255,0.5)" stroke="#3B2E5A" strokeWidth="2.2" />
      <path d="M35 38 h2" stroke="#3B2E5A" strokeWidth="2.2" />
      {mood === "happy" ? (
        <path d="M29 48 Q36 55 43 48" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <path d="M30 49 Q36 46 42 49" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {/* writing arm toward the board */}
      {mood === "write" && <rect x="46" y="52" width="22" height="8" rx="4" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-24 46 52)" />}
    </svg>
  );
}

export default function Level190({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [moved, setMoved] = useState(false);
  const [writing, setWriting] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const deskRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || moved) return;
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
    const d = deskRef.current?.getBoundingClientRect();
    const z = zoneRef.current?.getBoundingClientRect();
    const hit = d && z && d.left + d.width / 2 >= z.left - 16 && d.left + d.width / 2 <= z.right + 16 && d.top + d.height / 2 >= z.top - 16 && d.top + d.height / 2 <= z.bottom + 16;
    setDrag(null);
    if (hit) {
      doneRef.current = true;
      setMoved(true);
      sfx.unlock();
      onProgress(0.6);
      timers.current.push(setTimeout(() => setWriting(true), 700));
      timers.current.push(setTimeout(() => sfx.chime(), 1500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 2100));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2700)
      );
    } else {
      sfx.fail();
      onMistake(fa ? { fa: "میز باید کنار راه بگذاشته شود!", en: "The desk has to go out of the way!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* blackboard with the lesson appearing once the teacher writes */}
      <div className="absolute rounded-2xl border-[6px] border-[#8C5A2B] bg-[#2E5E4E]" style={{ left: "6%", top: "5%", width: "88%", height: "34%" }}>
        <div className="grid h-full place-items-center">
          <svg viewBox="0 0 160 60" className="block h-full w-full" aria-hidden>
            <path d="M24 24 h36 M24 36 h30" stroke="#FAFAFA" strokeWidth="3.6" strokeLinecap="round" opacity={writing ? 1 : 0.25} style={{ transition: "opacity .6s ease" }} />
            <text x="96" y="38" fontSize="22" fontWeight="900" fill="#FAFAFA" opacity={writing ? 1 : 0.12} style={{ transition: "opacity .6s ease", direction: "ltr" }}>
              ۲+۲=۴
            </text>
          </svg>
        </div>
        {writing && (
          <svg viewBox="0 0 24 24" className="absolute" style={{ left: "56%", top: "46%", width: "10%", animation: "star-pop .5s ease both" }} aria-hidden>
            <path d="M12 2 L15 10 L24 10 L17 15 L20 23 L12 18 L4 23 L7 15 L0 10 L9 10 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        )}
      </div>

      {/* teacher on the left */}
      <div className="absolute" style={{ left: "8%", top: "42%", width: "17%" }}>
        <TeacherSvg mood={writing ? "write" : done ? "happy" : "wait"} />
        {!moved && (
          <div className="absolute" style={{ right: "-20%", top: "-40%", width: "62%", animation: "bob 2.2s ease-in-out infinite" }} aria-hidden>
            <svg viewBox="0 0 50 40" className="block w-full">
              <ellipse cx="25" cy="16" rx="21" ry="14" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.4" />
              <text x="25" y="22" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2E5A">
                ؟!
              </text>
              <circle cx="10" cy="34" r="2.6" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        )}
      </div>

      {/* plant in the left-bottom corner + drop zone beside it */}
      <div className="absolute" style={{ left: "5%", bottom: "5%", width: "14%" }}>
        <div
          ref={zoneRef}
          className="absolute"
          style={{ left: "80%", bottom: "-20%", width: "160%", height: "130%" }}
          aria-hidden
        />
        <svg viewBox="0 0 60 100" className="block w-full" aria-hidden>
          <path d="M30 46 Q8 34 12 12 Q30 24 30 46 Q52 34 48 12 Q30 24 30 46" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M30 48 q-12 6 -10 22 M30 48 q12 6 10 22 M30 48 v24" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M12 70 h36 l-4 28 h-28 Z" fill="#E07A5F" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      </div>

      {/* blocking desk in the middle aisle */}
      {!moved && (
        <div
          ref={deskRef}
          role="button"
          aria-label={fa ? "میز" : "desk"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            left: "38%",
            bottom: "12%",
            width: "30%",
            touchAction: "none",
            zIndex: drag ? 50 : 40,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "breathe 2.2s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 140 90" className="block w-full drop-shadow-[0_4px_0_rgba(59,46,90,0.3)]" aria-hidden>
            <rect x="4" y="12" width="132" height="16" rx="8" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.2" />
            <rect x="16" y="28" width="12" height="52" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
            <rect x="112" y="28" width="12" height="52" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
            <rect x="36" y="34" width="68" height="20" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="2.8" />
            {/* a book left on the desk */}
            <rect x="94" y="0" width="26" height="14" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
          </svg>
        </div>
      )}
      {moved && (
        <div className="absolute" style={{ left: "7%", bottom: "26%", width: "26%", transform: "rotate(-4deg)", animation: "pop-in .4s ease both" }} aria-hidden>
          <svg viewBox="0 0 140 90" className="block w-full" aria-hidden>
            <rect x="4" y="12" width="132" height="16" rx="8" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.2" />
            <rect x="16" y="28" width="12" height="52" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
            <rect x="112" y="28" width="12" height="52" rx="6" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.8" />
            <rect x="36" y="34" width="68" height="20" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="2.8" />
            <rect x="94" y="0" width="26" height="14" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
          </svg>
        </div>
      )}

      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "6%" }} aria-hidden>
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
            <span className="text-sm font-black">{fa ? "معلم درس را نوشت!" : "The teacher wrote the lesson!"}</span>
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
