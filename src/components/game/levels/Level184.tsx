"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 184 — Which Bottle Is Fuller? DOCX: کدام بطری آب پرتر است؟    */
/* / بطری‌ها را کمی کج کن و سطح واقعی آب را مقایسه کن. Three bottles  */
/* with deceptive shapes. Tap a bottle to tilt it: the outline tips   */
/* over but the water surface stays level, revealing the REAL amount. */
/* After all three are tilted, tap the fullest one (the wide middle   */
/* bottle). Tapping the wrong bottle is a mistake.                    */
/* ------------------------------------------------------------------ */

type BottleId = "a" | "b" | "c";

const BOTTLES: { id: BottleId; look: string; appear: number; real: number }[] = [
  { id: "a", look: "#FF8C42", appear: 0.78, real: 0.55 },
  { id: "b", look: "#1EC8CF", appear: 0.42, real: 0.84 },
  { id: "c", look: "#FFD154", appear: 0.7, real: 0.38 },
];

/** one bottle: outline tips over, water stays level through the clip */
function BottleSvg({ id, color, level, tilted, glow }: { id: string; color: string; level: number; tilted: boolean; glow: boolean }) {
  const clip = `bottle-clip-${id}`;
  const body = "M24 8 h22 v8 q0 6 6 12 q6 6 6 16 v46 q0 12 -12 12 h-22 q-12 0 -12 -12 v-46 q0 -10 6 -16 q6 -6 6 -12 Z";
  const cap = "M24 8 h22 v-4 h-22 Z";
  return (
    <svg viewBox="0 0 90 130" className="block w-full" style={glow ? { filter: "drop-shadow(0 0 10px #FFD154)" } : undefined} aria-hidden>
      <defs>
        <clipPath id={clip}>
          <path d={body} transform={tilted ? "rotate(-30 45 75)" : undefined} />
        </clipPath>
      </defs>
      {/* level water surface, clipped by the (rotated) bottle body */}
      <g clipPath={`url(#${clip})`}>
        <rect x="-20" y={130 - level * 108} width="130" height="140" fill="#9FE3F0" stroke="#12869C" strokeWidth="3" />
        <rect x="-20" y={130 - level * 108} width="130" height="6" fill="#1EC8CF" />
      </g>
      {/* bottle outline (tips over when tilted) */}
      <g transform={tilted ? "rotate(-30 45 75)" : undefined} style={{ transition: "transform .5s ease" }}>
        <path d={body} fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
        <path d={cap} fill="#12869C" stroke="#3B2E5A" strokeWidth="2.6" />
        <path d="M28 60 q6 -4 12 0 M50 60 q6 -4 12 0" stroke="#FAFAFA" strokeWidth="2.4" fill="none" opacity="0.5" />
      </g>
    </svg>
  );
}

export default function Level184({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [tilted, setTilted] = useState<BottleId[]>([]);
  const [picked, setPicked] = useState<BottleId | null>(null);
  const [shake, setShake] = useState<BottleId | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";
  const allTilted = tilted.length === BOTTLES.length;

  const tap = (id: BottleId) => {
    if (solved || doneRef.current) return;
    if (!allTilted) {
      if (!tilted.includes(id)) {
        const next = [...tilted, id];
        setTilted(next);
        sfx.unlock();
        onProgress(next.length / BOTTLES.length * 0.6);
      }
      return;
    }
    /* all tilted: now select the fullest */
    if (id === "b") {
      doneRef.current = true;
      setPicked("b");
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.sparkle(), 550));
      timers.current.push(setTimeout(() => sfx.fanfare(), 900));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else {
      sfx.pop();
      setShake(id);
      timers.current.push(setTimeout(() => setShake(null), 450));
      onMistake(fa ? { fa: "این بطری پرترین نیست!", en: "That bottle is not the fullest!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F3E2C0 100%)">
      {/* table */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "10%" }} aria-hidden>
        <rect width="400" height="40" fill="#B57748" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.5" />
      </svg>

      {/* three bottles on the table */}
      <div className="absolute flex w-full items-end justify-center gap-2" style={{ bottom: "12%", insetInline: 0, paddingInline: "4%" }} dir="ltr">
        {BOTTLES.map((b) => {
          const isTilted = tilted.includes(b.id);
          const level = isTilted ? b.real : b.appear;
          return (
            <button
              key={b.id}
              aria-label={fa ? `بطری ${b.id.toUpperCase()}` : `bottle ${b.id.toUpperCase()}`}
              onClick={() => tap(b.id)}
              disabled={solved}
              className="relative cursor-pointer transition-all duration-300"
              style={{
                width: b.id === "b" ? "30%" : "24%",
                transform: picked === b.id ? "scale(1.12)" : undefined,
                opacity: done && picked !== b.id ? 0.35 : 1,
                animation: shake === b.id ? "shake-hard .4s ease-in-out" : isTilted ? undefined : "breathe 2.4s ease-in-out infinite",
                filter: hintPulse > 0 && !solved && (allTilted ? b.id === "b" : !isTilted) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <BottleSvg id={b.id} color={b.look} level={level} tilted={isTilted} glow={false} />
              {isTilted && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#3B2E5A] bg-white px-1.5 text-[10px] font-black text-[#12869C]" dir="ltr">
                  {Math.round(b.real * 100)}٪
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* helper caption */}
      {!allTilted && !done && (
        <p className="absolute w-full text-center text-xs font-bold text-[#6B6584]" style={{ bottom: "2%" }} aria-hidden>
          {fa ? "روی هر بطری بزن تا کج شود…" : "Tap each bottle to tilt it…"}
        </p>
      )}
      {allTilted && !done && (
        <p className="absolute w-full text-center text-xs font-black text-[#12869C]" style={{ bottom: "2%", animation: "breathe 1.6s ease-in-out infinite" }} aria-hidden>
          {fa ? "حالا پرترین بطری را لمس کن!" : "Now tap the fullest bottle!"}
        </p>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "بطری وسطی پرترین بود!" : "The middle bottle was fullest!"}</span>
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
