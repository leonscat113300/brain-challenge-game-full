"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 141 — The Kind Firefly. A night scene: the little elephant    */
/* shivers beside his pink pillow because he fears the dark. Drag the  */
/* glowing firefly into the dashed zone next to the pillow: a warm     */
/* radial light spreads, the elephant smiles and falls asleep.         */
/* ------------------------------------------------------------------ */

function FireflySvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <circle cx="40" cy="40" r="30" fill="#FFD154" opacity="0.25" />
      <circle cx="40" cy="40" r="18" fill="#FFD154" opacity="0.4" />
      <ellipse cx="18" cy="30" rx="12" ry="7" fill="#DCF7F8" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(-24 18 30)" />
      <ellipse cx="62" cy="30" rx="12" ry="7" fill="#BFE7F5" stroke="#3B2E5A" strokeWidth="2.4" transform="rotate(24 62 30)" />
      <ellipse cx="40" cy="44" rx="16" ry="13" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3.4" />
      <path d="M34 34 L34 54 M46 34 L46 54" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="36" cy="30" r="3" fill="#3B2E5A" />
      <circle cx="46" cy="30" r="3" fill="#3B2E5A" />
    </svg>
  );
}

function ElephantSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 160 140" className="block h-full w-full" aria-hidden>
      {/* tail with tuft */}
      <path d="M134 88 Q146 96 142 112" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
      <path d="M134 88 Q144 96 140 110" fill="none" stroke="#A6A0C3" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="141" cy="114" r="3" fill="#3B2E5A" />
      {/* ears (behind head) with soft inner shading */}
      <ellipse cx="28" cy="46" rx="18" ry="22" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="26" cy="46" rx="10" ry="13" fill="#CFCADF" />
      <ellipse cx="88" cy="46" rx="18" ry="22" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="90" cy="46" rx="10" ry="13" fill="#CFCADF" />
      {/* legs (behind body) */}
      <rect x="50" y="106" width="16" height="24" rx="7" fill="#918BB1" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="94" y="106" width="16" height="24" rx="7" fill="#918BB1" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="66" y="110" width="16" height="22" rx="7" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="110" y="108" width="16" height="23" rx="7" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4" />
      {/* body + subtle belly shading */}
      <ellipse cx="88" cy="90" rx="46" ry="32" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="92" cy="100" rx="28" ry="17" fill="#B5B0CF" />
      {/* head */}
      <circle cx="56" cy="46" r="30" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* outlined trunk with curled tip */}
      <path d="M54 70 Q46 92 54 108 Q60 120 74 116" fill="none" stroke="#3B2E5A" strokeWidth="10" strokeLinecap="round" />
      <path d="M54 70 Q48 92 56 107 Q62 117 72 114" fill="none" stroke="#A6A0C3" strokeWidth="5" strokeLinecap="round" />
      {/* toenails */}
      <ellipse cx="58" cy="127" rx="3" ry="2.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      <ellipse cx="118" cy="127" rx="3" ry="2.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.8" />
      {/* face */}
      {happy ? (
        <>
          <path d="M38 42 Q44 36 50 42" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M62 42 Q68 36 74 42" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M48 56 Q58 64 68 56" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="44" cy="42" r="4.4" fill="#3B2E5A" />
          <circle cx="68" cy="42" r="4.4" fill="#3B2E5A" />
          <circle cx="45.5" cy="40.5" r="1.4" fill="#FAFAFA" />
          <circle cx="69.5" cy="40.5" r="1.4" fill="#FAFAFA" />
          {/* worried brows */}
          <path d="M34 33 L48 36 M78 33 L64 36" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M50 58 Q58 53 66 58" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      )}
      {/* blush when happy */}
      {happy && <circle cx="34" cy="54" r="6" fill="#FFB3C1" opacity="0.8" />}
      {happy && <circle cx="78" cy="54" r="6" fill="#FFB3C1" opacity="0.8" />}
    </svg>
  );
}

function Zzz({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden>
      <text x="4" y="18" fontSize="16" fontWeight="800" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="1">Z</text>
      <text x="18" y="32" fontSize="12" fontWeight="800" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="1">z</text>
    </svg>
  );
}

export default function Level141({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [lit, setLit] = useState(false);
  const [shake, setShake] = useState(false);
  const flyRef = useRef<HTMLDivElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);
  const litRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fly = useDragMove((d, api) => {
    if (litRef.current) return;
    if (overElement(flyRef, zoneRef, 10)) {
      litRef.current = true;
      api.reset();
      setLit(true);
      sfx.sparkle();
      onProgress(0.6);
      timers.current.push(
        setTimeout(() => {
          sfx.fanfare();
          onProgress(1);
        }, 800)
      );
      timers.current.push(setTimeout(() => onSolved(), 1600));
    } else {
      api.reset();
      sfx.boing();
      setShake(true);
      onMistake({ fa: "", en: "" });
      timers.current.push(setTimeout(() => setShake(false), 480));
    }
  });

  return (
    <Scene bg="linear-gradient(180deg,#2E2547 0%,#3B2E5A 100%)">
      {/* moon + stars */}
      <svg viewBox="0 0 60 60" className="absolute right-[6%] top-[5%] w-[11%]" aria-hidden>
        <path d="M38 6 A24 24 0 1 0 52 40 A19 19 0 0 1 38 6 Z" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      </svg>
      {[
        { l: "12%", t: "8%" },
        { l: "30%", t: "5%" },
        { l: "48%", t: "10%" },
        { l: "70%", t: "20%" },
        { l: "88%", t: "34%" },
      ].map((p, i) => (
        <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute w-[3%]" style={{ left: p.l, top: p.t, animation: `glow 2s ${i * 0.35}s ease-in-out infinite` }} aria-hidden>
          <path d="M12 2 L14.6 8.6 L21.5 9.2 L16.2 13.8 L17.9 20.6 L12 17 L6.1 20.6 L7.8 13.8 L2.5 9.2 L9.4 8.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* warm light overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(circle at 58% 66%, rgba(255,209,84,.55) 0%, rgba(255,209,84,.22) 34%, transparent 62%)",
          opacity: lit ? 1 : 0,
          transition: "opacity 1s ease",
        }}
        aria-hidden
      />

      {/* pillow + blanket */}
      <div className="absolute bottom-[6%] w-[22%]" style={{ left: "42%" }} aria-hidden>
        <svg viewBox="0 0 100 60" className="block w-full">
          <rect x="4" y="14" width="92" height="40" rx="18" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="10" y="20" width="80" height="28" rx="14" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* little elephant */}
      <div className="absolute bottom-[4%] left-[52%] w-[40%]" style={{ animation: lit ? undefined : "wobble 2.4s ease-in-out infinite" }}>
        <ElephantSvg happy={lit} />
      </div>
      {lit && <Zzz className="pointer-events-none absolute w-[7%]" style={{ left: "80%", top: "34%", animation: "float-up 2s ease-out infinite" }} />}

      {/* drop zone beside the pillow */}
      <div
        ref={zoneRef}
        className="absolute h-[15%] w-[15%] rounded-full border-[4px] border-dashed"
        style={{ left: "46%", top: "44%", borderColor: lit ? "#FFD154" : "#8A7A99", background: "rgba(255,209,84,.08)", transition: "border-color .4s" }}
        aria-hidden
      />

      {/* draggable firefly */}
      {!lit && (
        <div
          ref={flyRef}
          {...fly.bind}
          role="button"
          aria-label={lang === "fa" ? "" : ""}
          className="absolute cursor-grab"
          style={{
            left: "8%",
            top: "14%",
            width: "17%",
            transform: `translate(${fly.x}px, ${fly.y}px)`,
            zIndex: fly.dragging ? 40 : 10,
            filter: "drop-shadow(0 0 14px rgba(255,209,84,.9))",
            animation: fly.dragging ? undefined : "bob 2s ease-in-out infinite",
            touchAction: "none",
          }}
        >
          <FireflySvg />
        </div>
      )}

      {/* the settled firefly */}
      {lit && (
        <div className="pointer-events-none absolute w-[13%]" style={{ left: "48%", top: "44%", animation: "pop-in .5s ease-out both" }} aria-hidden>
          <div style={{ filter: "drop-shadow(0 0 18px rgba(255,209,84,1))", animation: "bob 2s ease-in-out infinite" }}>
            <FireflySvg />
          </div>
        </div>
      )}

      {/* hearts on success */}
      {lit &&
        [0, 1].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[7%]" style={{ left: `${54 + i * 10}%`, top: "22%", animation: `float-up 1.5s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}

      {/* ground */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[6%] w-full" aria-hidden>
        <path d="M0 40 L0 26 Q25 14 50 26 Q75 14 100 26 Q125 14 150 26 Q175 14 200 26 Q225 14 250 26 Q275 14 300 26 Q325 14 350 26 Q375 14 400 26 L400 40 Z" fill="#4E351C" />
        <path d="M0 26 Q25 14 50 26 Q75 14 100 26 Q125 14 150 26 Q175 14 200 26 Q225 14 250 26 Q275 14 300 26 Q325 14 350 26 Q375 14 400 26" fill="none" stroke="#2A1D10" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
