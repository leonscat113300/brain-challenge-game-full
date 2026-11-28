"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, overElement, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 129 — The Magic Seed: a thirsty seed sits on a soil mound.    */
/* Drag the watering can onto the seed: the can snaps above the mound, */
/* tilts, drops fall, and the seed sprouts into a glowing flower.      */
/* Sun and sparkle pouch are decoys.                                   */
/* ------------------------------------------------------------------ */

type Phase = "idle" | "pour" | "sprout" | "bloom";

function CanSvg() {
  return (
    <svg viewBox="0 0 220 170" className="block h-auto w-full" aria-hidden>
      {/* spout */}
      <path d="M70 62 L20 96 Q12 103 20 111 L38 118 L76 88 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <ellipse cx="22" cy="106" rx="9" ry="7" fill="#17A5AE" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* handle */}
      <path d="M192 50 Q220 58 215 92 Q210 116 190 114" fill="none" stroke="#3B2E5A" strokeWidth="10" strokeLinecap="round" />
      <path d="M192 50 Q217 58 212 90 Q207 112 190 110" fill="none" stroke="#1EC8CF" strokeWidth="5" strokeLinecap="round" />
      {/* body */}
      <path d="M64 28 L64 140 Q64 156 82 156 L178 156 Q196 156 196 140 L196 28 Q196 12 178 12 L82 12 Q64 12 64 28 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      {/* rim */}
      <ellipse cx="130" cy="14" rx="66" ry="9" fill="#17A5AE" stroke="#3B2E5A" strokeWidth="4" />
      {/* details */}
      <ellipse cx="92" cy="66" rx="8" ry="18" fill="#FAFAFA" opacity="0.35" transform="rotate(-12 92 66)" />
      <path d="M130 62 C130 62 118 80 118 91 A12 12 0 0 0 142 91 C142 80 130 62 130 62 Z" fill="#FAFAFA" opacity="0.85" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function SunItemSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-auto w-full" aria-hidden>
      <g stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round">
        <path d="M50 4 V16 M50 84 V96 M4 50 H16 M84 50 H96 M17 17 L26 26 M74 74 L83 83 M83 17 L74 26 M26 74 L17 83" />
      </g>
      <circle cx="50" cy="50" r="26" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
    </svg>
  );
}

function PouchSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-auto w-full" aria-hidden>
      {/* tied top */}
      <path d="M40 34 Q50 26 60 34 L56 22 Q50 16 44 22 Z" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {/* sack body */}
      <path
        d="M42 34 Q20 46 18 66 Q17 86 40 89 Q50 91 60 89 Q83 86 82 66 Q80 46 58 34 Q50 40 42 34 Z"
        fill="#6C4AB6"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* rope */}
      <path d="M38 33 Q50 40 62 33" fill="none" stroke="#E8A81C" strokeWidth="3.4" strokeLinecap="round" />
      {/* highlight + tiny stars */}
      <ellipse cx="36" cy="60" rx="6" ry="11" fill="#FAFAFA" opacity="0.25" />
      <path d="M40 52 L42.2 58 L48 60 L42.2 62 L40 68 L37.8 62 L32 60 L37.8 58 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M60 66 L61.8 71 L67 73 L61.8 75 L60 80 L58.2 75 L53 73 L58.2 71 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M54 46 L55.5 50.5 L60 52 L55.5 53.5 L54 58 L52.5 53.5 L48 52 L52.5 50.5 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function MoundSvg({ wet }: { wet: boolean }) {
  const d = "M12 100 Q16 54 62 42 Q100 32 138 42 Q184 54 188 100 Q190 108 180 108 L20 108 Q10 108 12 100 Z";
  return (
    <svg viewBox="0 0 200 110" className="block h-auto w-full" aria-hidden>
      <path d={d} fill="#B97E42" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <circle cx="60" cy="86" r="5" fill="#9C6A35" />
      <circle cx="100" cy="92" r="5.5" fill="#9C6A35" />
      <circle cx="140" cy="84" r="5" fill="#9C6A35" />
      <circle cx="118" cy="66" r="4.5" fill="#9C6A35" />
      <circle cx="78" cy="64" r="4" fill="#9C6A35" />
      <path d={d} fill="#7A4E22" stroke="none" style={{ opacity: wet ? 0.4 : 0, transition: "opacity .5s ease" }} />
    </svg>
  );
}

function SeedSvg() {
  return (
    <svg viewBox="0 0 60 44" className="block h-auto w-full" aria-hidden>
      <ellipse cx="30" cy="24" rx="21" ry="14" fill="#C68B59" stroke="#3B2E5A" strokeWidth="3.5" />
      <ellipse cx="22" cy="19" rx="4.5" ry="6.5" fill="#FAFAFA" opacity="0.5" transform="rotate(-18 22 19)" />
    </svg>
  );
}

function LeafSvg({ flip }: { flip: boolean }) {
  return (
    <svg viewBox="0 0 60 36" className="block h-auto w-full" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 30 Q10 6 40 6 Q56 8 54 22 Q40 34 4 30 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M10 27 Q28 22 46 14" fill="none" stroke="#2E7D32" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function FlowerSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {[
        [76, 50],
        [63, 72],
        [37, 72],
        [24, 50],
        [37, 28],
        [63, 28],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="17" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" />
      ))}
      <circle cx="50" cy="50" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
      <circle cx="45" cy="45" r="3" fill="#FAFAFA" opacity="0.7" />
    </svg>
  );
}

function FenceSvg() {
  return (
    <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      <rect x="0" y="16" width="400" height="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <rect x="0" y="33" width="400" height="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          d={`M${14 + i * 39} 48 L${14 + i * 39} 14 L${24 + i * 39} 5 L${34 + i * 39} 14 L${34 + i * 39} 48 Z`}
          fill="#FAFAFA"
          stroke="#3B2E5A"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function TuftSvg({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden>
      <svg viewBox="0 0 60 36" className="block h-auto w-full">
        <path d="M12 34 Q16 20 12 10 M28 34 Q32 16 28 6 M44 34 Q48 20 44 12" fill="none" stroke="#6BA84E" strokeWidth="4.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function MiniStar({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 20 20" className={className} style={style} aria-hidden>
      <path d="M10 1 L12.2 7.8 L19 10 L12.2 12.2 L10 19 L7.8 12.2 L1 10 L7.8 7.8 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

export default function Level129({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [sunShake, setSunShake] = useState(false);
  const [fizz, setFizz] = useState(false);
  const doneRef = useRef(false);
  const zoneRef = useRef<HTMLDivElement>(null);
  const canRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const pouchRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const startWatering = () => {
    if (phase !== "idle" || solved) return;
    setPhase("pour");
    sfx.chime();
    onProgress(0.4);
    timers.current.push(
      setTimeout(() => {
        setPhase("sprout");
        sfx.pop();
        onProgress(0.75);
      }, 900)
    );
    timers.current.push(
      setTimeout(() => {
        setPhase("bloom");
        sfx.fanfare();
        onProgress(1);
      }, 1600)
    );
    timers.current.push(setTimeout(finish, 2100));
  };

  const canDrag = useDragMove((d: DragState, api: { reset: () => void }) => {
    if (solved || phase !== "idle" || !d.everMoved) {
      api.reset();
      return;
    }
    if (overElement(canRef, zoneRef, 20)) {
      api.reset();
      startWatering();
    } else {
      sfx.whoosh();
      api.reset();
    }
  });

  const sunDrag = useDragMove((d: DragState, api: { reset: () => void }) => {
    if (solved || phase !== "idle" || !d.everMoved) {
      api.reset();
      return;
    }
    if (overElement(sunRef, zoneRef, 20)) {
      api.reset();
      sfx.fail();
      setSunShake(true);
      onMistake({ fa: "خورشید تنها کافی نیست؛ دانه تشنه است!", en: "Sunlight alone isn't enough; the seed is thirsty!" });
      timers.current.push(setTimeout(() => setSunShake(false), 550));
    } else {
      sfx.whoosh();
      api.reset();
    }
  });

  const pouchDrag = useDragMove((d: DragState, api: { reset: () => void }) => {
    if (solved || phase !== "idle" || !d.everMoved) {
      api.reset();
      return;
    }
    if (overElement(pouchRef, zoneRef, 20)) {
      api.reset();
      sfx.fail();
      setFizz(true);
      onMistake({ fa: "پولک‌ها قشنگ‌اند اما تشنگی را نمی‌گیرند!", en: "Sparkles are pretty, but they don't quench thirst!" });
      timers.current.push(setTimeout(() => setFizz(false), 700));
    } else {
      sfx.whoosh();
      api.reset();
    }
  });

  const frozen = solved || phase !== "idle";

  const cardClass =
    "block w-full cursor-grab rounded-2xl border-[3.5px] border-[#3B2E5A] bg-white p-1.5 shadow-[0_5px_0_rgba(59,46,90,0.25)] active:cursor-grabbing";

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#E9F6DB 100%)">
      <style>{`@keyframes can-tilt { from { transform: rotate(0deg); } to { transform: rotate(-40deg); } }`}</style>

      {/* ground strip + small fence behind the mound */}
      <div className="absolute inset-x-0 bottom-0 z-0 h-[26%] bg-[#A8D97C]" />
      <div className="absolute inset-x-0 top-[62%] z-0 h-[12%]" aria-hidden>
        <FenceSvg />
      </div>

      {/* clouds + small decorative sun (the draggable sun is the card below) */}
      <svg viewBox="0 0 120 60" className="absolute left-[6%] top-[34%] z-0 w-[15%] opacity-90" aria-hidden>
        <ellipse cx="40" cy="38" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="74" cy="28" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      <svg viewBox="0 0 120 60" className="absolute left-[42%] top-[36%] z-0 w-[12%] opacity-80" aria-hidden>
        <ellipse cx="40" cy="38" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      <svg viewBox="0 0 90 90" className="absolute -right-[3%] top-[33%] z-0 w-[13%]" aria-hidden>
        <g stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round">
          <path d="M45 10 V20 M45 70 V80 M10 45 H20 M70 45 H80 M19 19 L26 26 M64 64 L71 71 M71 19 L64 26 M26 64 L19 71" />
        </g>
        <circle cx="45" cy="45" r="18" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      </svg>

      {/* grass tufts */}
      <TuftSvg className="bottom-[1%] left-[6%] w-[9%]" />
      <TuftSvg className="bottom-[2%] left-[18%] w-[8%]" />
      <TuftSvg className="bottom-[1%] right-[8%] w-[9%]" />

      {/* drop zone: soil mound + seed (measured target) */}
      <div ref={zoneRef} className="pointer-events-none absolute z-10" style={{ left: "27%", bottom: "3%", width: "46%", height: "42%" }} aria-hidden>
        <div className="absolute inset-x-0 bottom-0">
          <MoundSvg wet={phase !== "idle"} />
        </div>
        {/* the thirsty seed */}
        <div className="absolute" style={{ left: "40%", bottom: "39%", width: "20%", animation: phase === "pour" ? "wobble .6s ease-in-out" : undefined }}>
          <SeedSvg />
        </div>
        {/* growing stem */}
        <div
          className="absolute rounded-full border-[3px] border-[#3B2E5A] bg-[#4CAF50]"
          style={{ left: "45%", bottom: "51%", width: "10%", height: phase === "idle" ? "0%" : "26%", transition: "height .55s ease-out" }}
        />
        {/* leaves pop in while sprouting */}
        {phase !== "idle" && phase !== "pour" && (
          <>
            <div className="absolute" style={{ left: "22%", bottom: "63%", width: "26%", animation: "pop-in .4s ease-out both" }}>
              <LeafSvg flip={false} />
            </div>
            <div className="absolute" style={{ left: "52%", bottom: "70%", width: "26%", animation: "pop-in .4s .12s ease-out both" }}>
              <LeafSvg flip />
            </div>
          </>
        )}
        {/* blooming flower */}
        {phase === "bloom" && (
          <div
            className="absolute"
            style={{ left: "30%", bottom: "74%", width: "40%", aspectRatio: "1 / 1", animation: "star-pop .55s cubic-bezier(.34,1.56,.64,1) both, glow 1.2s .55s ease-in-out infinite" }}
          >
            <FlowerSvg />
          </div>
        )}
      </div>

      {/* the can snaps above the mound and tilts while pouring */}
      {(phase === "pour" || phase === "sprout") && (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: "30%",
            bottom: "44%",
            width: "26%",
            transformOrigin: "78% 88%",
            animation: "pop-in .3s ease-out both, can-tilt .5s .32s ease-in-out both",
          }}
          aria-hidden
        >
          <CanSvg />
        </div>
      )}
      {/* water drops fall from the spout */}
      {phase === "pour" && (
        <div className="pointer-events-none absolute z-20" style={{ left: "25%", top: "55%", width: "7%" }} aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="mx-auto mb-1 h-3 w-2.5 rounded-full border-2 border-[#3B2E5A] bg-[#4FD1E0]"
              style={{ animation: `drop-fall .55s ${i * 0.12}s linear infinite` }}
            />
          ))}
        </div>
      )}

      {/* draggable items */}
      <div
        ref={canRef}
        className={`absolute ${phase !== "idle" ? "invisible" : ""}`}
        style={{
          left: "4%",
          top: "4%",
          width: "24%",
          transform: `translate(${canDrag.x}px, ${canDrag.y}px)`,
          transition: canDrag.dragging ? "none" : "transform .35s ease-out",
          zIndex: canDrag.dragging ? 50 : 20,
        }}
      >
        <Pulse active={hintPulse > 0 && !solved && phase === "idle"}>
          <button
            type="button"
            {...canDrag.bind}
            onPointerDown={(e) => {
              if (frozen) return;
              canDrag.bind.onPointerDown(e);
            }}
            disabled={frozen}
            aria-label={lang === "fa" ? "قوطی آبپاش" : "watering can"}
            className={cardClass}
            style={{ touchAction: "none" }}
          >
            <CanSvg />
          </button>
        </Pulse>
      </div>

      <div
        ref={sunRef}
        className="absolute"
        style={{
          left: "38%",
          top: "4%",
          width: "24%",
          transform: `translate(${sunDrag.x}px, ${sunDrag.y}px)`,
          transition: sunDrag.dragging ? "none" : "transform .35s ease-out",
          zIndex: sunDrag.dragging ? 50 : 20,
        }}
      >
        <button
          type="button"
          {...sunDrag.bind}
          onPointerDown={(e) => {
            if (frozen) return;
            sunDrag.bind.onPointerDown(e);
          }}
          disabled={frozen}
          aria-label={lang === "fa" ? "خورشید" : "sun"}
          className={cardClass}
          style={{ touchAction: "none", animation: sunShake ? "shake-hard .5s ease-in-out" : undefined }}
        >
          <SunItemSvg />
        </button>
      </div>

      <div
        ref={pouchRef}
        className="absolute"
        style={{
          left: "72%",
          top: "4%",
          width: "24%",
          transform: `translate(${pouchDrag.x}px, ${pouchDrag.y}px)`,
          transition: pouchDrag.dragging ? "none" : "transform .35s ease-out",
          zIndex: pouchDrag.dragging ? 50 : 20,
        }}
      >
        {fizz &&
          [
            { left: "-10%", top: "-22%" },
            { left: "44%", top: "-30%" },
            { left: "88%", top: "-18%" },
          ].map((p, i) => (
            <MiniStar key={i} className="pointer-events-none absolute z-30 w-5" style={{ left: p.left, top: p.top, animation: `star-pop .5s ${i * 0.09}s ease-out both` }} />
          ))}
        <button
          type="button"
          {...pouchDrag.bind}
          onPointerDown={(e) => {
            if (frozen) return;
            pouchDrag.bind.onPointerDown(e);
          }}
          disabled={frozen}
          aria-label={lang === "fa" ? "کیسهٔ ستاره‌ها" : "sparkle pouch"}
          className={cardClass}
          style={{ touchAction: "none", animation: fizz ? "wobble .6s ease-in-out" : undefined }}
        >
          <PouchSvg />
        </button>
      </div>

      {/* win celebration: hearts float up around the flower */}
      {phase === "bloom" &&
        [
          { left: "20%", top: "38%" },
          { left: "50%", top: "30%" },
          { left: "72%", top: "40%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-40"
            style={{ left: p.left, top: p.top, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
