"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 201 — The Scientist's Lamp. DOCX: باتری را به دو سر سیم       */
/* متصل کن و کلید را بزن / ترکیب اشیا. Power is out: drag the battery  */
/* from the shelf into the holder between the two wire ends, then flip */
/* the desk switch. Flipping early = flicker + mistake.                */
/* ------------------------------------------------------------------ */

function BatterySvg() {
  return (
    <svg viewBox="0 0 70 40" className="block w-full" aria-hidden>
      <rect x="6" y="6" width="58" height="28" rx="8" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="58" y="13" width="8" height="14" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.4" />
      <text x="32" y="26" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FAFAFA">
        +
      </text>
      <rect x="12" y="12" width="8" height="16" rx="3" fill="#14808C" />
    </svg>
  );
}

function ScientistSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 70 100" className="block w-full" aria-hidden>
      <rect x="26" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
      <rect x="40" y="80" width="8" height="18" rx="4" fill="#3B2E5A" opacity="0.2" />
      <rect x="18" y="50" width="34" height="34" rx="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="18" y="50" width="34" height="14" rx="7" fill="#E15A74" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="35" cy="28" r="16" fill="#F6C79A" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M20 20 Q24 10 35 10 Q46 10 50 20 L50 26 Q43 18 35 18 Q27 18 20 26 Z" fill="#6B4A2B" />
      {happy ? (
        <>
          <path d="M26 28 Q29 24 32 28 M38 28 Q41 24 44 28" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 35 Q35 41 42 35" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="21" cy="29" r="7.5" fill="none" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="49" cy="29" r="7.5" fill="none" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M28.5 29 L41.5 29" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="21" cy="29" r="2.4" fill="#3B2E5A" />
          <circle cx="49" cy="29" r="2.4" fill="#3B2E5A" />
          <path d="M29 38 Q35 35 41 38" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function Level201({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [connected, setConnected] = useState(false);
  const [lit, setLit] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const batRef = useRef<HTMLDivElement | null>(null);
  const holderRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || connected) return;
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
    const b = batRef.current?.getBoundingClientRect();
    const h = holderRef.current?.getBoundingClientRect();
    const hit = b && h && b.left + b.width / 2 >= h.left - 18 && b.left + b.width / 2 <= h.right + 18 && b.top + b.height / 2 >= h.top - 18 && b.top + b.height / 2 <= h.bottom + 18;
    setDrag(null);
    if (hit) {
      setConnected(true);
      sfx.unlock();
      onProgress(0.55);
    } else {
      sfx.fail();
    }
  };

  const flipSwitch = () => {
    if (solved || doneRef.current || lit) return;
    if (!connected) {
      setFlicker(true);
      sfx.fail();
      timers.current.push(setTimeout(() => setFlicker(false), 800));
      onMistake({ fa: "برق قطع است! اول باتری را بین دو سر سیم جا بزن.", en: "The power is out! Slot the battery between the wires first." });
      return;
    }
    doneRef.current = true;
    setLit(true);
    sfx.sparkle();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.chime(), 700));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1950)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#D5EAE6 100%)">
      {/* shelf with the battery (left) */}
      <div className="absolute" style={{ left: "5%", top: "8%", width: "30%" }}>
        <svg viewBox="0 0 140 96" className="block w-full" aria-hidden>
          <rect x="6" y="58" width="128" height="12" rx="6" fill="#A97142" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="12" y="70" width="10" height="24" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="118" y="70" width="10" height="24" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
          {/* jars as lab decor */}
          <rect x="16" y="36" width="18" height="22" rx="5" fill="#8BC34A" opacity="0.7" stroke="#3B2E5A" strokeWidth="2.4" />
          <rect x="40" y="40" width="16" height="18" rx="5" fill="#D95FA6" opacity="0.7" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
        {!connected && (
          <div
            ref={batRef}
            role="button"
            aria-label={fa ? "باتری" : "battery"}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: "56%",
              top: "18%",
              width: "42%",
              touchAction: "none",
              zIndex: drag ? 50 : 40,
              transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: drag ? "none" : "transform .25s ease",
              animation: drag ? undefined : "bob 2.2s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <BatterySvg />
          </div>
        )}
      </div>

      {/* lamp + circuit (center-right) */}
      <div className="absolute" style={{ right: "6%", top: "5%", width: "52%" }}>
        <svg viewBox="0 0 240 210" className="block w-full" aria-hidden>
          {/* lamp */}
          <path d="M120 6 L104 44 L136 44 Z" fill="#B47B4E" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="112" y="44" width="16" height="12" rx="4" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
          {lit && (
            <>
              <circle cx="120" cy="86" r="30" fill="#FFD154" opacity="0.35" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
              <circle cx="120" cy="86" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
              {Array.from({ length: 6 }).map((_, i) => {
                const a = Math.PI * (0.15 + i * 0.14);
                const x1 = 120 + Math.cos(a) * 26;
                const y1 = 86 + Math.sin(a) * 26;
                const x2 = 120 + Math.cos(a) * 36;
                const y2 = 86 + Math.sin(a) * 36;
                return <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#FFB300" strokeWidth="4" strokeLinecap="round" />;
              })}
            </>
          )}
          {!lit && <circle cx="120" cy="86" r="18" fill={flicker ? "#FFE082" : "#C9C3D8"} stroke="#3B2E5A" strokeWidth="3" style={flicker ? { animation: "wobble .8s ease" } : undefined} />}
          {/* wires: from lamp down to holder gap, then to switch */}
          <path d="M120 104 V128" fill="none" stroke="#3B2E5A" strokeWidth="4.5" />
          <path d="M76 138 H100" fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M144 138 H168" fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
          <path d={connected ? "M168 138 Q186 138 186 120" : "M168 138 H186"} fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M186 120 V170 H206" fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
          {/* switch plate */}
          <rect x="198" y="156" width="26" height="30" rx="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          <path d={lit ? "M204 170 H218" : "M204 176 L216 162"} stroke={connected ? "#4CAF50" : "#9C7BD8"} strokeWidth="4.5" strokeLinecap="round" />
          {/* holder gap highlight */}
          <rect x="98" y="124" width="48" height="28" rx="9" fill={connected ? "#4CAF5033" : "#FFD15455"} stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M100 138 h6 M138 138 h6" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          {connected && (
            <g>
              <rect x="106" y="126" width="32" height="24" rx="6" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.6" />
              <rect x="133" y="132" width="5" height="12" rx="2" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" />
              <path d="M112 138 h12" stroke="#FAFAFA" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </svg>
        {/* invisible holder hit zone */}
        <div ref={holderRef} className="absolute" style={{ left: "36%", top: "56%", width: "24%", height: "18%" }} aria-hidden />
        {/* the switch button (real, tappable) */}
        <button
          onClick={flipSwitch}
          disabled={solved || lit}
          aria-label={fa ? "کلید برق" : "power switch"}
          className="absolute cursor-pointer"
          style={{ right: "6%", top: "68%", width: "16%", filter: connected && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
        >
          <svg viewBox="0 0 40 46" className="block w-full" aria-hidden>
            <rect x="2" y="2" width="36" height="42" rx="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="8" y="8" width="24" height="30" rx="6" fill={connected ? "#E7F4F2" : "#F2E3E5"} stroke="#3B2E5A" strokeWidth="2.4" />
            <path d={lit ? "M14 23 h12" : "M14 28 L26 16"} stroke={connected ? "#4CAF50" : "#9C7BD8"} strokeWidth="4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* the scientist */}
      <div className="absolute" style={{ left: "8%", bottom: "8%", width: "19%" }} aria-hidden>
        <ScientistSvg happy={lit} />
        <div className="mt-0.5 text-center text-[10px] font-black text-[#3B2E5A]">{lit ? (fa ? "روشن شد!" : "it works!") : fa ? "برق قطع است!" : "power is out!"}</div>
      </div>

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
            style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#3B2E5A", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "لامپ روشن شد — علم برنده شد!" : "The lamp is lit — science wins!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "14%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FF6B81", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
