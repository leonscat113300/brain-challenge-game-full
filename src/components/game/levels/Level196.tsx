"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 196 — Escape the Exam. DOCX: در را باز کن؛ اما اول برگه        */
/* امتحان را تحویل بده! / چندمرحله‌ای. Order matters: dragging the      */
/* paper onto the teacher's desk stamps it (unlocking the door); then  */
/* tapping the door opens it and Sayna runs out happily. Tapping the   */
/* locked door early = the teacher catches you (mistake).              */
/* ------------------------------------------------------------------ */

function PaperSvg({ stamped }: { stamped: boolean }) {
  return (
    <svg viewBox="0 0 54 68" className="block w-full" aria-hidden>
      <rect x="4" y="4" width="46" height="60" rx="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M10 16 h34 M10 26 h34 M10 36 h22" stroke="#C9C3D8" strokeWidth="2.4" strokeLinecap="round" />
      {stamped ? (
        <>
          <circle cx="27" cy="52" r="10" fill="none" stroke="#4CAF50" strokeWidth="3.4" />
          <path d="M22 52 L26 56 L33 48" fill="none" stroke="#4CAF50" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <path d="M12 44 h30 M12 52 h18" stroke="#C9C3D8" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

function TeacherSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 70 100" className="block w-full" aria-hidden>
      <rect x="26" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
      <rect x="40" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
      <rect x="18" y="50" width="34" height="34" rx="13" fill="#7B1FA2" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="35" cy="28" r="16" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M19 22 Q22 8 35 8 Q48 8 51 22 L51 32 Q44 22 35 22 Q26 22 19 32 Z" fill="#5B3A1E" />
      {happy ? (
        <>
          <path d="M26 27 Q29 23 32 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M38 27 Q41 23 44 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 34 Q35 41 42 34" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="28" cy="27" r="2.5" fill="#3B2E5A" />
          <circle cx="42" cy="27" r="2.5" fill="#3B2E5A" />
          <circle cx="21" cy="23" r="6.5" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
          <circle cx="49" cy="23" r="6.5" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M27.5 23 L20 18 M42.5 23 L50 18" stroke="#3B2E5A" strokeWidth="2.2" />
          <path d="M28 37 L42 37" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function SaynaSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 60 90" className="block w-full" aria-hidden>
      <rect x="26" y="70" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
      <rect x="15" y="44" width="30" height="32" rx="12" fill="#E15A74" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="30" cy="22" r="14" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M16 18 Q18 5 30 5 Q42 5 44 18 L44 30 Q40 22 30 22 Q24 22 16 30 Z" fill="#4A2E88" />
      <path d="M14 26 L14 40" stroke="#4A2E88" strokeWidth="6" strokeLinecap="round" />
      {happy ? (
        <>
          <path d="M22 21 Q25 17 28 21" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 21 Q35 17 38 21" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 27 Q30 33 36 27" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24" cy="21" r="2.4" fill="#3B2E5A" />
          <circle cx="36" cy="21" r="2.4" fill="#3B2E5A" />
          <path d="M26 28 Q30 24 34 28" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level196({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [stamped, setStamped] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const deskZoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || stamped) return;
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
    const b = paperRef.current?.getBoundingClientRect();
    const z = deskZoneRef.current?.getBoundingClientRect();
    const hit = b && z && b.left + b.width / 2 >= z.left - 18 && b.left + b.width / 2 <= z.right + 18 && b.top + b.height / 2 >= z.top - 18 && b.top + b.height / 2 <= z.bottom + 18;
    setDrag(null);
    if (hit) {
      setStamped(true);
      sfx.unlock();
      onProgress(0.55);
    } else {
      sfx.fail();
    }
  };

  const tapDoor = () => {
    if (solved || doneRef.current) return;
    if (!stamped) {
      sfx.fail();
      onMistake({ fa: "خانم معلم گیرت آورد! اول برگه را تحویل بده.", en: "The teacher caught you! Hand in the paper first." });
      return;
    }
    doneRef.current = true;
    setDoorOpen(true);
    sfx.unlock();
    onProgress(0.9);
    timers.current.push(setTimeout(() => sfx.chime(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2100)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3F1 0%,#CBE6E1 100%)">
      {/* teacher + desk zone on the left */}
      <div className="absolute" style={{ left: "4%", top: "18%", width: "22%" }}>
        <TeacherSvg happy={stamped} />
        <div ref={deskZoneRef} className="absolute" style={{ left: "-14%", top: "58%", width: "128%", height: "56%" }} aria-hidden />
        <svg viewBox="0 0 130 60" className="absolute block w-full" style={{ left: "-8%", top: "64%" }} aria-hidden>
          <rect x="4" y="8" width="122" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="16" y="22" width="11" height="34" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="103" y="22" width="11" height="34" rx="5" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
        </svg>
        {/* stamped paper resting on the desk */}
        {stamped && (
          <div className="absolute" style={{ left: "8%", top: "38%", width: "34%", zIndex: 5, animation: "pop-in .4s ease both" }} aria-hidden>
            <PaperSvg stamped />
          </div>
        )}
        {stamped && (
          <div className="absolute" style={{ left: "20%", top: "-6%", width: "60%", animation: "pop-in .4s .2s ease both" }} aria-hidden>
            <svg viewBox="0 0 40 26" className="block w-full" aria-hidden>
              <rect x="2" y="2" width="36" height="22" rx="8" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" />
              <text x="20" y="17" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">
                {fa ? "قبول!" : "OK!"}
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* Sayna at her desk in the middle, holding the paper until stamped */}
      <div className="absolute" style={{ left: "37%", bottom: "16%", width: "20%" }}>
        <SaynaSvg happy={stamped} />
        {!stamped && (
          <div
            ref={paperRef}
            role="button"
            aria-label={fa ? "برگهٔ امتحان" : "exam paper"}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              right: "-30%",
              top: "-42%",
              width: "52%",
              touchAction: "none",
              zIndex: drag ? 50 : 40,
              transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: drag ? "none" : "transform .25s ease",
              animation: drag ? undefined : "bob 2.2s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <PaperSvg stamped={false} />
          </div>
        )}
        {/* her little desk */}
        <svg viewBox="0 0 90 46" className="absolute block w-full" style={{ left: "-14%", bottom: "-38%" }} aria-hidden>
          <rect x="4" y="6" width="82" height="11" rx="5.5" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="12" y="17" width="9" height="26" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
          <rect x="69" y="17" width="9" height="26" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
      </div>

      {/* the locked door on the right */}
      <button
        onClick={tapDoor}
        disabled={solved}
        aria-label={fa ? "در کلاس" : "classroom door"}
        className="absolute block w-[24%] cursor-pointer"
        style={{ right: "6%", bottom: "14%", filter: stamped && !solved ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
      >
        <svg viewBox="0 0 110 170" className="block w-full" aria-hidden>
          <rect x="4" y="4" width="102" height="162" rx="10" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="3.4" />
          <g style={{ transform: doorOpen ? "rotateY(72deg)" : undefined, transformOrigin: "10px 85px", transition: "transform .8s ease" }}>
            <rect x="12" y="12" width="86" height="146" rx="8" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="22" y="24" width="66" height="52" rx="7" fill="#B47B4E" stroke="#3B2E5A" strokeWidth="2.6" />
            <rect x="22" y="88" width="66" height="58" rx="7" fill="#B47B4E" stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="88" cy="86" r="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
          </g>
          {!doorOpen && (
            <>
              <rect x="80" y="76" width="16" height="20" rx="6" fill={stamped ? "#4CAF50" : "#E02B4E"} stroke="#3B2E5A" strokeWidth="2.6" />
              <circle cx="88" cy="84" r="3.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
              <path d={stamped ? "M84 90 L88 93 L93 86" : "M85 84 v6 M91 84 v6"} stroke="#FAFAFA" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </>
          )}
          {doorOpen && (
            <rect x="0" y="0" width="110" height="170" fill="#FFF7D6" opacity="0.55" rx="10" />
          )}
        </svg>
        <div className="mt-1 text-center text-[11px] font-black text-[#3B2E5A]" aria-hidden>
          {fa ? (doorOpen ? "باز شد!" : "در قفل است") : doorOpen ? "open!" : "locked"}
        </div>
      </button>

      {/* Sayna runs out through the open door */}
      {doorOpen && (
        <div className="absolute pointer-events-none" style={{ right: "10%", bottom: "16%", width: "18%", animation: "walk-out 1.6s ease-in forwards", zIndex: 45 }} aria-hidden>
          <SaynaSvg happy />
        </div>
      )}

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
            <span className="text-sm font-black">{fa ? "برگه تحویل شد و سینا رفت!" : "Paper handed in — Sayna is free!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
