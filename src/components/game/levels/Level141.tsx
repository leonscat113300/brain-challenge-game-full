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
      {/* ears */}
      <ellipse cx="38" cy="46" rx="22" ry="28" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="118" cy="46" rx="22" ry="28" fill="#B5B0CF" stroke="#3B2E5A" strokeWidth="4" />
      {/* head */}
      <circle cx="78" cy="56" r="40" fill="#A6A0C3" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* trunk */}
      <path d="M66 84 Q60 106 70 122 Q76 130 86 126" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M68 84 Q63 104 72 118" fill="none" stroke="#A6A0C3" strokeWidth="10" strokeLinecap="round" />
      {happy ? (
        <>
          <path d="M58 50 Q64 44 70 50" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M86 50 Q92 44 98 50" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M70 66 Q78 72 86 66" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="64" cy="50" r="4.4" fill="#3B2E5A" />
          <circle cx="92" cy="50" r="4.4" fill="#3B2E5A" />
          <path d="M62 40 Q66 36 70 40 M86 40 Q90 36 94 40" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M70 68 Q78 63 86 68" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          {/* worried brows */}
          <path d="M56 42 L68 45 M104 42 L92 45" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {/* blush when happy */}
      {happy && <circle cx="52" cy="62" r="6" fill="#FFB3C1" opacity="0.8" />}
      {happy && <circle cx="104" cy="62" r="6" fill="#FFB3C1" opacity="0.8" />}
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
      onMistake({ fa: "کرم شب‌تاب را کنار فیل کوچولو بگذار!", en: "Put the firefly next to the little elephant!" });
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
          aria-label={lang === "fa" ? "کرم شب‌تاب را بکش" : "drag the firefly"}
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
