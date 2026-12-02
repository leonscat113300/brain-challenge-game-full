"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 486 — Zero Gravity («گرانش صفر»). World 51:                      */
/* «سفینه در جاذبه صفر گیر کرده است.» — a cargo bay drifting in cosmos.  */
/* The rocket floats tilted -16° with a slow bob; a golden hook ring     */
/* hangs under its belly (450,290); a blue teardrop anchor weight with   */
/* a chain link waits at (735,372). Drag the weight onto the hook: it    */
/* snaps in, a short chain appears, the ship straightens to 0° over      */
/* .8s, stops bobbing, a star-burst ring pops → win «تعادل برقرار شد!».  */
/* Drop elsewhere → spring back + «وزنه را به قلاب زیر سفینه وصل کن!».   */
/* Tap ship → «سفینه را نمی‌شود گرفت؛ وزنه را وصل کن!»; tap hook →       */
/* «قلاب این‌جاست؛ وزنه را بکش!». Mechanic: Counterweight-Balance        */
/* Drag (medium).                                                        */
/* SCENE: bg #141B2A with twinkling stars; porthole window (150,120);    */
/* rocket (450,225) w13%; hook ring (450,290); weight (735,372) w8.5%.   */
/* hintPulse: 1→glow ship; 2→glow weight; 3→glow hook.                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const SHIP = { x: 450, y: 225 };
const HOOK = { x: 450, y: 290 };
const WEIGHT = { x: 735, y: 372 };

/* cute rocket ship, gently steering upward */
function ShipArt() {
  return (
    <svg viewBox="0 0 120 170" className="block h-full w-full" aria-hidden>
      {/* nose cone */}
      <path d="M 60 6 Q 88 34 90 62 L 30 62 Q 32 34 60 6 Z" fill="#D9A05B" stroke="#A8742F" strokeWidth="5" />
      {/* body */}
      <path d="M 30 62 Q 22 110 34 138 L 86 138 Q 98 110 90 62 Z" fill="#FFF3DC" stroke="#C9A876" strokeWidth="5" />
      {/* porthole */}
      <circle cx="60" cy="82" r="17" fill="#8FB8D9" stroke="#A8742F" strokeWidth="5" />
      <circle cx="54" cy="76" r="5" fill="#FFFDF5" opacity="0.8" />
      {/* sleepy panel lights */}
      <circle cx="46" cy="114" r="3.5" fill="#FFB74D" />
      <circle cx="60" cy="118" r="3.5" fill="#F48FB1" />
      <circle cx="74" cy="114" r="3.5" fill="#7CB56B" />
      {/* fins */}
      <path d="M 30 96 Q 10 116 16 142 L 34 132 Z" fill="#C25E5E" stroke="#A84444" strokeWidth="4" />
      <path d="M 90 96 Q 110 116 104 142 L 86 132 Z" fill="#C25E5E" stroke="#A84444" strokeWidth="4" />
      {/* thruster ring + idle puffs */}
      <rect x="40" y="138" width="40" height="12" rx="6" fill="#A8742F" />
      <circle cx="52" cy="156" r="4" fill="#B0C4DE" opacity="0.6" />
      <circle cx="64" cy="161" r="3" fill="#B0C4DE" opacity="0.45" />
      <circle cx="73" cy="155" r="3.5" fill="#B0C4DE" opacity="0.5" />
    </svg>
  );
}

/* blue teardrop anchor weight with a chain link on top */
function WeightArt() {
  return (
    <svg viewBox="0 0 90 110" className="block h-full w-full" aria-hidden>
      {/* chain link */}
      <circle cx="45" cy="12" r="8" fill="none" stroke="#D9A441" strokeWidth="6" />
      {/* teardrop */}
      <path d="M 45 24 Q 62 44 70 66 Q 78 92 45 100 Q 12 92 20 66 Q 28 44 45 24 Z" fill="#64B5F6" stroke="#3D8BD4" strokeWidth="5" />
      <path d="M 38 42 Q 30 58 30 72" fill="none" stroke="#FFFDF5" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
      <circle cx="38" cy="56" r="5" fill="#FFFDF5" opacity="0.35" />
      <circle cx="45" cy="72" r="4" fill="#1B4F8A" opacity="0.4" />
    </svg>
  );
}

/* golden hook ring */
function HookArt() {
  return (
    <svg viewBox="0 0 44 44" className="block h-full w-full" aria-hidden>
      <circle cx="22" cy="22" r="13" fill="none" stroke="#FFD154" strokeWidth="7" />
      <circle cx="22" cy="22" r="13" fill="none" stroke="#B8860B" strokeWidth="2" strokeDasharray="4 7" />
    </svg>
  );
}

/* round porthole window */
function PortholeArt() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <circle cx="50" cy="50" r="42" fill="#8B5A2B" />
      <circle cx="50" cy="50" r="32" fill="#10182B" stroke="#D9A05B" strokeWidth="5" />
      <circle cx="40" cy="42" r="3" fill="#E5D7F5" />
      <circle cx="62" cy="58" r="2.5" fill="#E5D7F5" />
      <circle cx="56" cy="36" r="2" fill="#E5D7F5" opacity="0.8" />
      {[0, 90, 180, 270].map((a) => {
        const rad = (a * Math.PI) / 180;
        return <circle key={`rv${a}`} cx={50 + Math.cos(rad) * 37} cy={50 + Math.sin(rad) * 37} r="3.5" fill="#FFE9B8" stroke="#8B5A2B" strokeWidth="1.5" />;
      })}
    </svg>
  );
}

export default function Level486({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [attached, setAttached] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const hookRef = useRef<HTMLDivElement | null>(null);
  const weightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* weight drag: snap onto the hook under the ship */
  const weightDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate) return;
    if (!d.everMoved) return;
    if (overElement(weightRef, hookRef, 30)) {
      setAttached(true);
      sfx.click();
      onProgress(0.5);
      timers.current.push(window.setTimeout(() => winSequence(), 700));
    } else {
      wrong({ fa: "وزنه را به قلاب زیر سفینه وصل کن!", en: "Clip the weight to the hook under the ship!" });
    }
  });

  function tapShip() {
    if (winRef.current || solved || celebrate || attached) return;
    wrong({ fa: "سفینه را نمی‌شود گرفت؛ وزنه را وصل کن!", en: "You can't grab the ship; attach the weight!" });
  }

  function tapHook() {
    if (winRef.current || solved || celebrate || attached) return;
    wrong({ fa: "قلاب این‌جاست؛ وزنه را بکش!", en: "That's the hook; drag the weight!" });
  }

  const frozen = solved || celebrate;
  const balanced = attached || frozen;
  const hlShip = hintPulse === 1 && !frozen;
  const hlWeight = hintPulse === 2 && !frozen;
  const hlHook = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#141B2A">
      <style>{`
        @keyframes l486-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l486-bob { 0%,100% { transform: translateY(-6px) rotate(2deg); } 50% { transform: translateY(6px) rotate(-2deg); } }
        @keyframes l486-twinkle { 0% { opacity: .25; } 100% { opacity: .95; } }
        @keyframes l486-ring { 0% { transform: translate(-50%, -50%) scale(.4); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(2.6); opacity: 0; } }
      `}</style>

      {/* cosmos scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#141B2A" stroke="#2A3654" strokeWidth="7" />
          <ellipse cx="260" cy="120" rx="150" ry="46" fill="#1C2742" opacity="0.6" />
          <ellipse cx="700" cy="360" rx="130" ry="44" fill="#1C2742" opacity="0.55" />
          {(
            [
              [110, 210, 4],
              [240, 330, 4],
              [330, 70, 3],
              [560, 60, 4],
              [620, 180, 3],
              [700, 90, 4],
              [840, 170, 4],
              [860, 300, 3],
              [80, 330, 3],
              [180, 420, 3],
              [640, 420, 3],
              [820, 420, 4],
              [420, 200, 3],
              [500, 340, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#C9D6F2" style={{ animation: `l486-twinkle ${1.4 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* porthole window */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(150)}%`, top: `${pctY(120)}%`, width: "8%", minWidth: 54, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 8, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.4))" }}>
        <PortholeArt />
      </div>

      {/* golden hook ring (tap → that's-the-hook mistake) */}
      <div
        ref={(el) => {
          hookRef.current = el;
        }}
        role="button"
        aria-label={fa ? "قلاب زیر سفینه" : "hook under the ship"}
        onClick={tapHook}
        style={{
          position: "absolute",
          left: `${pctX(HOOK.x)}%`,
          top: `${pctY(HOOK.y)}%`,
          width: "4.6%",
          minWidth: 30,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: attached ? 16 : 22,
          cursor: frozen ? "default" : "pointer",
          animation: !balanced && hlHook ? "l486-hint 1.1s ease-in-out infinite" : undefined,
          filter: balanced ? undefined : "drop-shadow(0 2px 4px rgba(0,0,0,.4))",
        }}
      >
        <HookArt />
      </div>

      {/* short chain appearing between ship belly and hook */}
      {balanced && (
        <svg viewBox="0 0 20 34" className="absolute" aria-hidden style={{ left: `${pctX(HOOK.x)}%`, top: `${pctY(HOOK.y - 22)}%`, width: "2%", minWidth: 14, aspectRatio: "20 / 34", transform: "translate(-50%, -50%)", zIndex: 17, animation: "pop-in .4s ease both" }}>
          <g fill="none" stroke="#D9A441" strokeWidth="4">
            <ellipse cx="10" cy="7" rx="5" ry="7" />
            <ellipse cx="10" cy="19" rx="5" ry="7" transform="rotate(90 10 19)" />
            <ellipse cx="10" cy="30" rx="5" ry="6" />
          </g>
        </svg>
      )}

      {/* rocket ship: tilted + bobbing until the weight balances it */}
      <div
        role="button"
        aria-label={fa ? "سفینهٔ فضایی" : "rocket ship"}
        onClick={tapShip}
        style={{
          position: "absolute",
          left: `${pctX(SHIP.x)}%`,
          top: `${pctY(SHIP.y)}%`,
          width: "13%",
          minWidth: 96,
          aspectRatio: "120 / 170",
          transform: `translate(-50%, -50%) rotate(${balanced ? 0 : -16}deg)`,
          transition: "transform .8s cubic-bezier(.5,1.2,.4,1)",
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
          animation: !balanced && hlShip ? "l486-hint 1.1s ease-in-out infinite" : undefined,
          filter: balanced ? "drop-shadow(0 0 14px rgba(255,209,84,.6))" : "drop-shadow(0 8px 10px rgba(0,0,0,.45))",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            animation: balanced ? undefined : `l486-bob ${weightDrag.dragging ? 1.8 : 3}s ease-in-out infinite`,
          }}
        >
          <ShipArt />
        </div>
      </div>

      {/* the blue teardrop anchor weight */}
      <div
        ref={(el) => {
          weightRef.current = el;
        }}
        role="button"
        aria-label={fa ? "وزنهٔ لنگر آبی" : "blue anchor weight"}
        {...(frozen || attached ? {} : weightDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(attached ? HOOK.x : WEIGHT.x)}%`,
          top: `${pctY(attached ? HOOK.y : WEIGHT.y)}%`,
          width: "8.5%",
          minWidth: 60,
          aspectRatio: "90 / 110",
          transform: `translate(calc(-50% + ${attached ? 0 : weightDrag.x}px), calc(-50% + ${attached ? 0 : weightDrag.y}px))`,
          zIndex: weightDrag.dragging ? 32 : 24,
          cursor: frozen || attached ? "default" : weightDrag.dragging ? "grabbing" : "grab",
          touchAction: "none",
          transition: weightDrag.dragging ? "none" : "left .45s cubic-bezier(.5,1.6,.4,1), top .45s cubic-bezier(.5,1.6,.4,1), transform .45s cubic-bezier(.5,1.6,.4,1)",
          animation: !balanced && hlWeight ? `l486-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: weightDrag.dragging ? "drop-shadow(0 9px 11px rgba(0,0,0,.45))" : "drop-shadow(0 4px 6px rgba(0,0,0,.4))",
        }}
      >
        <WeightArt />
      </div>

      {/* star-burst sparkle ring on attach */}
      {celebrate && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(HOOK.x)}%`, top: `${pctY(HOOK.y)}%`, width: "15%", minWidth: 100, aspectRatio: "1 / 1", border: "4px solid #FFD154", borderRadius: "50%", zIndex: 28, animation: "l486-ring 1s ease-out forwards" }} />
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9D6F2]" style={{ textShadow: "0 1px 3px rgba(4,8,20,.9)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "وزنه را به زیر سفینه وصل کردم؛ سفینه بالانس شد و آرام در مسیر خود شناور گشت."
              : "I clipped the weight under the ship; it balanced and floated gently on course."
            : fa
              ? "سفینه در جاذبه صفر گیر کرده است."
              : "The spaceship is stuck in zero gravity."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #2A3654", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "تعادل برقرار شد!" : "Balance restored!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#2A3654" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
