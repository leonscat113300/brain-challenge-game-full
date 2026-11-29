"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 206 — Cool It Down. DOCX: دانشمند می‌خواهد یک ماده را سرد     */
/* کند / ظرف را داخل محفظه یخ قرار بده / Drag. A steaming hot bowl     */
/* sits on the bench; an open ice box waits in the corner. Drag the    */
/* bowl into the chamber (±20px) → steam fades, the substance turns    */
/* icy blue with sparkle. Tapping the hot bowl is a mistake.           */
/* ------------------------------------------------------------------ */

function BowlSvg({ cooled, fa }: { cooled: boolean; fa: boolean }) {
  return (
    <svg viewBox="0 0 110 80" className="block w-full" aria-hidden>
      {/* steam wisps — only while hot */}
      {!cooled && (
        <g opacity="0.85">
          <path d="M36 26 q-6 -10 0 -18 q6 -8 0 -6" fill="none" stroke="#B0BEC5" strokeWidth="5" strokeLinecap="round" style={{ animation: "bob 1.6s ease-in-out infinite" }} />
          <path d="M55 30 q6 -12 0 -20 q-6 -8 0 -8" fill="none" stroke="#B0BEC5" strokeWidth="5" strokeLinecap="round" style={{ animation: "bob 2s .3s ease-in-out infinite" }} />
          <path d="M74 26 q-6 -10 0 -18 q6 -8 0 -6" fill="none" stroke="#B0BEC5" strokeWidth="5" strokeLinecap="round" style={{ animation: "bob 1.8s .6s ease-in-out infinite" }} />
        </g>
      )}
      {cooled && (
        <g>
          <path d="M30 10 l10 0 M35 5 l0 10 M69 14 l9 0 M73.5 9.5 l0 9" stroke="#4DD0E1" strokeWidth="3" strokeLinecap="round" style={{ animation: "breathe 1.2s ease-in-out infinite" }} />
        </g>
      )}
      {/* substance */}
      <path d="M22 34 h66 q0 20 -14 20 h-38 q-14 0 -14 -20 Z" fill={cooled ? "#4DD0E1" : "#FF7043"} stroke="#3B2E5A" strokeWidth="3" style={{ transition: "fill .6s ease" }} />
      {/* bowl */}
      <path d="M12 32 h86 q0 30 -24 34 h-38 q-24 -4 -24 -34 Z" fill={cooled ? "#B2EBF2" : "#8D6E63"} stroke="#3B2E5A" strokeWidth="3.2" style={{ transition: "fill .6s ease" }} />
      <rect x="2" y="38" width="16" height="11" rx="5.5" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="2.8" />
      <rect x="92" y="38" width="16" height="11" rx="5.5" fill="#6D4C41" stroke="#3B2E5A" strokeWidth="2.8" />
      <text x="55" y="62" textAnchor="middle" fontSize="13" fontWeight="900" fill={cooled ? "#006064" : "#FFF8F0"}>
        {cooled ? (fa ? "خنک!" : "cold!") : fa ? "داغ!" : "hot!"}
      </text>
    </svg>
  );
}

export default function Level206({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [cooled, setCooled] = useState(false);
  const [done, setDone] = useState(false);
  const [bowlShake, setBowlShake] = useState(false);
  const bowlRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const isFa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || cooled) return;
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
    const moved = Math.abs(drag.dx) + Math.abs(drag.dy);
    if (moved < 8) {
      /* a plain tap: decoy feedback */
      setDrag(null);
      sfx.boing();
      setBowlShake(true);
      timers.current.push(setTimeout(() => setBowlShake(false), 600));
      onMistake({ fa: "ظرف خیلی داغ است! آن را داخل یخ بگذار.", en: "The bowl is boiling hot! Put it in the ice." });
      return;
    }
    const b = bowlRef.current?.getBoundingClientRect();
    const z = zoneRef.current?.getBoundingClientRect();
    const hit = b && z && b.left + b.width / 2 >= z.left - 20 && b.left + b.width / 2 <= z.right + 20 && b.top + b.height / 2 >= z.top - 20 && b.top + b.height / 2 <= z.bottom + 20;
    setDrag(null);
    if (hit) {
      doneRef.current = true;
      setCooled(true);
      sfx.unlock();
      onProgress(0.6);
      timers.current.push(setTimeout(() => sfx.sparkle(), 800));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 2100)
      );
    } else {
      sfx.fail();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#DCEDE9 100%)">
      {/* scientist with goggles */}
      <div className="absolute" style={{ left: "4%", top: "8%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 60 92" className="block w-full">
          <rect x="20" y="66" width="7" height="22" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="33" y="66" width="7" height="22" rx="3.5" fill="#3B2E5A" opacity="0.2" />
          <rect x="14" y="34" width="32" height="36" rx="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="19" r="13" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="16" y="12" width="28" height="10" rx="5" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.4" />
          <circle cx="25" cy="22" r="2.3" fill="#3B2E5A" />
          <circle cx="35" cy="22" r="2.3" fill="#3B2E5A" />
          <path d="M26 28 q4 4 8 0" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>

      {/* bench + hot bowl — drag it into the ice box (tap = decoy) */}
      {!cooled && (
        <div
          ref={bowlRef}
          role="button"
          aria-label={isFa ? "ظرف بخار" : "steaming bowl"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            left: "30%",
            top: "14%",
            width: "30%",
            touchAction: "none",
            zIndex: drag ? 50 : 20,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : bowlShake ? "shake-hard .5s ease" : "bob 2.4s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <BowlSvg cooled={cooled} fa={isFa} />
        </div>
      )}
      {/* bench under the bowl */}
      <svg viewBox="0 0 160 26" preserveAspectRatio="none" className="absolute" style={{ left: "28%", top: "46%", width: "34%", height: "9%" }} aria-hidden>
        <rect x="0" y="2" width="160" height="10" rx="5" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
        <rect x="18" y="12" width="10" height="14" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
        <rect x="132" y="12" width="10" height="14" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.4" />
      </svg>

      {/* ice chamber (drop target) */}
      <div className="absolute" style={{ right: "6%", bottom: "8%", width: "34%" }} aria-hidden>
        <svg viewBox="0 0 170 120" className="block w-full">
          {/* freezer box */}
          <rect x="6" y="34" width="158" height="80" rx="14" fill="#E1F5FE" stroke="#3B2E5A" strokeWidth="3.2" />
          <rect x="6" y="34" width="158" height="26" rx="12" fill="#B3E5FC" stroke="#3B2E5A" strokeWidth="2.8" />
          <text x="85" y="52" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2E5A">
            {isFa ? "محفظهٔ یخ" : "ice box"}
          </text>
          {/* ice cubes */}
          <rect x="26" y="72" width="30" height="30" rx="7" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-8 41 87)" />
          <rect x="70" y="70" width="32" height="32" rx="7" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(6 86 86)" />
          <rect x="114" y="74" width="28" height="28" rx="7" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-5 128 88)" />
          {/* snowflake */}
          <path d="M85 22 l0 16 M77 26 l16 8 M93 26 l-16 8" stroke="#4DD0E1" strokeWidth="3" strokeLinecap="round" style={{ animation: "breathe 1.8s ease-in-out infinite" }} />
        </svg>
        <div ref={zoneRef} className="absolute" style={{ left: "6%", top: "28%", width: "88%", height: "66%" }} />
        {/* bowl resting inside after the drop */}
        {cooled && (
          <div className="absolute" style={{ left: "18%", top: "38%", width: "52%", animation: "pop-in .4s ease both" }} aria-hidden>
            <BowlSvg cooled fa={isFa} />
          </div>
        )}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{isFa ? "ماده خنک شد!" : "Cooled down!"}</span>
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
