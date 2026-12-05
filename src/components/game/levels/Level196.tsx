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
      {/* legs + shoes */}
      <rect x="25" y="70" width="8" height="20" rx="4" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="37" y="70" width="8" height="20" rx="4" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="2.6" />
      <rect x="22.5" y="86" width="13" height="8" rx="4" fill="#3B2E5A" />
      <rect x="34.5" y="86" width="13" height="8" rx="4" fill="#3B2E5A" />
      {/* arms (sleeves behind the torso, skin hands) */}
      {happy ? (
        <>
          <path d="M22 52 Q10 48 7 38" fill="none" stroke="#3B2E5A" strokeWidth="11" strokeLinecap="round" />
          <path d="M22 52 Q10 48 7 38" fill="none" stroke="#7B1FA2" strokeWidth="6" strokeLinecap="round" />
          <circle cx="7" cy="37" r="5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M48 52 Q60 48 63 38" fill="none" stroke="#3B2E5A" strokeWidth="11" strokeLinecap="round" />
          <path d="M48 52 Q60 48 63 38" fill="none" stroke="#7B1FA2" strokeWidth="6" strokeLinecap="round" />
          <circle cx="63" cy="37" r="5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
        </>
      ) : (
        <>
          <path d="M22 52 Q12 60 10 70" fill="none" stroke="#3B2E5A" strokeWidth="11" strokeLinecap="round" />
          <path d="M22 52 Q12 60 10 70" fill="none" stroke="#7B1FA2" strokeWidth="6" strokeLinecap="round" />
          <circle cx="10" cy="70" r="5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M48 52 Q58 60 60 70" fill="none" stroke="#3B2E5A" strokeWidth="11" strokeLinecap="round" />
          <path d="M48 52 Q58 60 60 70" fill="none" stroke="#7B1FA2" strokeWidth="6" strokeLinecap="round" />
          <circle cx="60" cy="70" r="5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
        </>
      )}
      {/* neck + torso */}
      <rect x="31" y="36" width="8" height="10" rx="3" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="17" y="44" width="36" height="34" rx="14" fill="#7B1FA2" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <circle cx="35" cy="26" r="15" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      {/* hair: top arc, neat fringe, small bun */}
      <path d="M20 26 A15 15 0 0 1 50 26 Q47 19 42 21 Q39 16 35 16.5 Q31 16 28 21 Q23 19 20 26 Z" fill="#5B3A1E" />
      <circle cx="35" cy="8" r="5.5" fill="#5B3A1E" stroke="#3B2E5A" strokeWidth="2.4" />
      {happy ? (
        <>
          <path d="M27 27 Q30 23 33 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M37 27 Q40 23 43 27" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 33 Q35 39.5 42 33" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="22.5" cy="32" r="3" fill="#F4933F" opacity="0.45" />
          <circle cx="47.5" cy="32" r="3" fill="#F4933F" opacity="0.45" />
        </>
      ) : (
        <>
          <circle cx="27" cy="27" r="5.5" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
          <circle cx="43" cy="27" r="5.5" fill="none" stroke="#3B2E5A" strokeWidth="2.4" />
          <path d="M32.5 27 L37.5 27 M21.5 27 L20 25 M48.5 27 L50 25" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="27" cy="27" r="2.2" fill="#3B2E5A" />
          <circle cx="43" cy="27" r="2.2" fill="#3B2E5A" />
          <path d="M24 20.5 L31 22.5 M46 20.5 L39 22.5" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M29.5 37 L40.5 37" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function SaynaSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 60 90" className="block w-full" aria-hidden>
      {/* ponytail (behind the head) + hair tie */}
      <path d="M19 14 Q8 18 9.5 34 Q10 39 14.5 37 Q12.5 26 20 21 Z" fill="#4A2E88" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
      {/* legs + shoes */}
      <rect x="22.5" y="62" width="7" height="18" rx="3.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="30.5" y="62" width="7" height="18" rx="3.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="20.5" y="76" width="11" height="7.5" rx="3.75" fill="#3B2E5A" />
      <rect x="28.5" y="76" width="11" height="7.5" rx="3.75" fill="#3B2E5A" />
      {/* arms (sleeves behind the torso, skin hands) */}
      {happy ? (
        <>
          <path d="M20 46 Q12 40 9.5 31.5" fill="none" stroke="#3B2E5A" strokeWidth="9.5" strokeLinecap="round" />
          <path d="M20 46 Q12 40 9.5 31.5" fill="none" stroke="#E15A74" strokeWidth="5" strokeLinecap="round" />
          <circle cx="9.5" cy="31" r="4.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.2" />
          <path d="M40 46 Q48 40 50.5 31.5" fill="none" stroke="#3B2E5A" strokeWidth="9.5" strokeLinecap="round" />
          <path d="M40 46 Q48 40 50.5 31.5" fill="none" stroke="#E15A74" strokeWidth="5" strokeLinecap="round" />
          <circle cx="50.5" cy="31" r="4.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.2" />
        </>
      ) : (
        <>
          <path d="M20 47 Q12 54 10 62" fill="none" stroke="#3B2E5A" strokeWidth="9.5" strokeLinecap="round" />
          <path d="M20 47 Q12 54 10 62" fill="none" stroke="#E15A74" strokeWidth="5" strokeLinecap="round" />
          <circle cx="10" cy="62" r="4.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.2" />
          <path d="M40 47 Q48 54 50 62" fill="none" stroke="#3B2E5A" strokeWidth="9.5" strokeLinecap="round" />
          <path d="M40 47 Q48 54 50 62" fill="none" stroke="#E15A74" strokeWidth="5" strokeLinecap="round" />
          <circle cx="50" cy="62" r="4.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.2" />
        </>
      )}
      {/* neck + torso */}
      <rect x="27" y="29" width="6" height="11" rx="2.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="2.2" />
      <rect x="17" y="38" width="26" height="30" rx="11" fill="#E15A74" stroke="#3B2E5A" strokeWidth="3" />
      {/* head */}
      <circle cx="30" cy="21" r="12.5" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      {/* hair: top arc + fringe */}
      <path d="M17.5 21 A12.5 12.5 0 0 1 42.5 21 Q40 15 36 17 Q33 12.5 30 13 Q27 12.5 24 17 Q20 15 17.5 21 Z" fill="#4A2E88" />
      <circle cx="17.5" cy="15.5" r="2.4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" />
      {happy ? (
        <>
          <path d="M23 22 Q26 18 29 22" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 22 Q34 18 37 22" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25.5 27.5 Q30 32.5 34.5 27.5" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="21.5" cy="26.5" r="2.4" fill="#F4933F" opacity="0.45" />
          <circle cx="38.5" cy="26.5" r="2.4" fill="#F4933F" opacity="0.45" />
        </>
      ) : (
        <>
          <circle cx="24.5" cy="21.5" r="1.9" fill="#3B2E5A" />
          <circle cx="35.5" cy="21.5" r="1.9" fill="#3B2E5A" />
          <path d="M26.5 29 Q30 26 33.5 29" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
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
