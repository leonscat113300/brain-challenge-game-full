"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, overElement, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 110 — The Cat Fight: drag the ball of yarn out of its basket  */
/* and drop it exactly between the two angry cats. They get curious,   */
/* then happy, and start playing together.                             */
/* ------------------------------------------------------------------ */

type Mood = "angry" | "surprised" | "happy";

function CatSvg({ color, muzzle, mood }: { color: string; muzzle: string; mood: Mood }) {
  return (
    <svg viewBox="0 0 190 150" className="h-auto w-full" aria-hidden>
      {/* puffed / happy tail */}
      {mood === "happy" ? (
        <>
          <path d="M26 116 Q6 112 10 96 Q4 78 22 70" fill="none" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" />
          <path d="M26 116 Q6 112 10 96 Q4 78 22 70" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M26 116 Q4 108 12 92 Q0 84 12 72 Q6 60 20 58" fill="none" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" />
          <path d="M26 116 Q4 108 12 92 Q0 84 12 72 Q6 60 20 58" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" />
        </>
      )}
      {/* legs */}
      <rect x="52" y="126" width="13" height="20" rx="6" fill={color} stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="94" y="126" width="13" height="20" rx="6" fill={color} stroke="#3B2E5A" strokeWidth="3.6" />
      {/* body */}
      <ellipse cx="76" cy="104" rx="52" ry="34" fill={color} stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ears */}
      <path d="M96 30 L88 4 L116 20 Z" fill={color} stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M138 24 L152 2 L158 30 Z" fill={color} stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* head */}
      <circle cx="124" cy="56" r="36" fill={color} stroke="#3B2E5A" strokeWidth="4.5" />
      {/* muzzle */}
      <ellipse cx="134" cy="68" rx="16" ry="11" fill={muzzle} />
      {/* whiskers */}
      <path d="M104 62 L84 58 M104 70 L86 70 M152 62 L172 58 M152 70 L172 70" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* nose */}
      <path d="M131 60 L137 60 L134 65 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
      {/* face by mood */}
      {mood === "angry" && (
        <>
          <path d="M108 40 L120 48" fill="none" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M142 40 L130 48" fill="none" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="112" cy="54" r="4" fill="#3B2E5A" />
          <circle cx="113.6" cy="52.6" r="1.4" fill="#FAFAFA" />
          <circle cx="136" cy="54" r="4" fill="#3B2E5A" />
          <circle cx="137.6" cy="52.6" r="1.4" fill="#FAFAFA" />
          <ellipse cx="132" cy="80" rx="9" ry="7" fill="#B14A5A" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* anger spark */}
          <g transform="translate(112,0)">
            <path d="M6 12 L2 5 M12 12 L12 3 M18 12 L22 5 M9 9 L5 2 M15 9 L19 2" fill="none" stroke="#FF5A6E" strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="12" cy="14" r="3" fill="#FF5A6E" stroke="#3B2E5A" strokeWidth="2.2" />
          </g>
        </>
      )}
      {mood === "surprised" && (
        <>
          <circle cx="112" cy="52" r="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="112" cy="52" r="3" fill="#3B2E5A" />
          <circle cx="136" cy="52" r="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="136" cy="52" r="3" fill="#3B2E5A" />
          <circle cx="132" cy="80" r="5" fill="#B14A5A" stroke="#3B2E5A" strokeWidth="3" />
        </>
      )}
      {mood === "happy" && (
        <>
          <path d="M106 52 Q112 45 118 52" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M130 52 Q136 45 142 52" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M120 76 Q132 86 144 76" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="100" cy="64" r="5" fill="#FF9FB2" opacity="0.9" />
          <circle cx="148" cy="64" r="5" fill="#FF9FB2" opacity="0.9" />
        </>
      )}
    </svg>
  );
}

function YarnSvg() {
  return (
    <svg viewBox="0 0 80 80" className="h-auto w-full" aria-hidden>
      <circle cx="40" cy="40" r="30" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M14 30 Q40 18 66 32 M12 46 Q40 36 68 48 M18 58 Q42 52 62 60" fill="none" stroke="#C94A5E" strokeWidth="3" strokeLinecap="round" />
      <path d="M66 52 Q80 60 74 72" fill="none" stroke="#FF9FB2" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="30" cy="28" r="4" fill="#FF9FB2" opacity="0.8" />
    </svg>
  );
}

function BasketSvg() {
  return (
    <svg viewBox="0 0 140 90" className="h-auto w-full" aria-hidden>
      <path
        d="M14 20 L126 20 L114 84 Q112 88 106 88 L34 88 Q28 88 26 84 Z"
        fill="#C98A4B"
        stroke="#3B2E5A"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <rect x="8" y="12" width="124" height="16" rx="8" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4.5" />
      <path d="M22 42 Q70 50 118 42 M24 62 Q70 70 116 62" fill="none" stroke="#A96F35" strokeWidth="3" strokeLinecap="round" />
      <path d="M48 24 L46 82 M70 24 L70 82 M92 24 L94 82" fill="none" stroke="#A96F35" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function BangSvg() {
  return (
    <svg viewBox="0 0 20 34" className="w-5" aria-hidden>
      <rect x="7" y="2" width="6" height="18" rx="3" fill="#FF5A6E" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="10" cy="28" r="3.4" fill="#FF5A6E" stroke="#3B2E5A" strokeWidth="2.2" />
    </svg>
  );
}

function Heart({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`pointer-events-none absolute ${className ?? ""}`} style={style} aria-hidden>
      <svg viewBox="0 0 24 24" className="w-6">
        <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
      </svg>
    </div>
  );
}

export default function Level110({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [phase, setPhase] = useState<Mood>("angry");
  const [placed, setPlaced] = useState(false);
  const [shakeA, setShakeA] = useState(false);
  const [shakeB, setShakeB] = useState(false);
  const grabbedRef = useRef(false);
  const doneRef = useRef(false);
  const yarnRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const busy = phase !== "angry";

  const yarnDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || busy) return;
        if (!d.everMoved) {
          api.reset();
          return;
        }
        if (overElement(yarnRef, zoneRef)) {
          api.reset();
          setPlaced(true);
          setPhase("surprised");
          sfx.pop();
          onProgress(1);
          timers.current.push(setTimeout(() => setPhase("happy"), 450));
          timers.current.push(setTimeout(() => sfx.sparkle(), 650));
          timers.current.push(setTimeout(() => sfx.cheer(), 1050));
          timers.current.push(setTimeout(finish, 2000));
        } else {
          /* rolls back to the basket — no penalty */
          api.reset();
          sfx.boing();
        }
      },
      [solved, busy, onProgress, finish]
    )
  );

  /* grabbing the yarn reports partial progress */
  const yarnBind = {
    ...yarnDrag.bind,
    onPointerDown: (e: React.PointerEvent) => {
      yarnDrag.bind.onPointerDown(e);
      if (solved || busy) return;
      if (!grabbedRef.current) {
        grabbedRef.current = true;
        sfx.click();
        onProgress(0.3);
      }
    },
  };

  const tapCat = useCallback(
    (which: "a" | "b") => {
      if (solved || busy) return;
      if (which === "a") {
        setShakeA(true);
        timers.current.push(setTimeout(() => setShakeA(false), 550));
      } else {
        setShakeB(true);
        timers.current.push(setTimeout(() => setShakeB(false), 550));
      }
      onMistake({
        fa: "گربه‌ها عصبانی‌اند؛ چیزی برای بازی به آن‌ها بده!",
        en: "The cats are angry; give them something to play with!",
      });
    },
    [solved, busy, onMistake]
  );

  const lean = phase === "angry" ? "rotate(4deg)" : phase === "surprised" ? "rotate(0deg)" : "rotate(2deg)";

  return (
    <Scene bg="linear-gradient(180deg,#FAF3E0 0%,#F0E2C4 100%)">
      {/* soft rug in the center */}
      <div className="pointer-events-none absolute bottom-[3%] left-[17%] w-[66%]" aria-hidden>
        <svg viewBox="0 0 220 90">
          <ellipse cx="110" cy="45" rx="105" ry="40" fill="#E8B88A" stroke="#C98A4B" strokeWidth="5" />
          <ellipse cx="110" cy="45" rx="78" ry="28" fill="none" stroke="#C98A4B" strokeWidth="4" strokeDasharray="10 8" />
          <ellipse cx="110" cy="45" rx="40" ry="14" fill="#F6D99A" stroke="#C98A4B" strokeWidth="3.5" />
        </svg>
      </div>

      {/* cat A (orange, left) */}
      <div className="absolute bottom-[15%] left-[1%] z-10 w-[28%]">
        {phase === "surprised" && (
          <div className="absolute -top-4 left-1/2 z-20 -translate-x-1/2" style={{ animation: "pop-in .3s ease-out both" }} aria-hidden>
            <BangSvg />
          </div>
        )}
        <button
          type="button"
          onClick={() => tapCat("a")}
          aria-label={lang === "fa" ? "گربهٔ نارنجی" : "orange cat"}
          className="block w-full cursor-pointer"
        >
          <div style={{ transform: lean, transition: "transform .4s ease" }}>
            <div style={{ animation: shakeA ? "shake-hard .5s ease-in-out" : undefined }}>
              <CatSvg color="#FF8C42" muzzle="#FFB07A" mood={phase} />
            </div>
          </div>
        </button>
      </div>

      {/* cat B (gray, right, mirrored) */}
      <div className="absolute bottom-[15%] right-[1%] z-10 w-[28%]" style={{ transform: "scaleX(-1)" }}>
        {phase === "surprised" && (
          <div className="absolute -top-4 left-1/2 z-20 -translate-x-1/2" style={{ animation: "pop-in .3s ease-out both" }} aria-hidden>
            <BangSvg />
          </div>
        )}
        <button
          type="button"
          onClick={() => tapCat("b")}
          aria-label={lang === "fa" ? "گربهٔ خاکستری" : "gray cat"}
          className="block w-full cursor-pointer"
        >
          <div style={{ transform: lean, transition: "transform .4s ease" }}>
            <div style={{ animation: shakeB ? "shake-hard .5s ease-in-out" : undefined }}>
              <CatSvg color="#B9C6D6" muzzle="#D6DFEA" mood={phase} />
            </div>
          </div>
        </button>
      </div>

      {/* yarn basket */}
      <div className="absolute bottom-[2%] left-[2%] z-10 w-[21%]" aria-hidden>
        <BasketSvg />
      </div>

      {/* center drop zone (invisible) */}
      <div ref={zoneRef} className="pointer-events-none absolute bottom-[18%] left-[38%] h-[36%] w-[24%]" aria-hidden />

      {/* the yarn ball, resting in the basket until grabbed */}
      {!placed && (
        <div
          ref={yarnRef}
          {...yarnBind}
          role="button"
          aria-label={lang === "fa" ? "توپ کاموا" : "ball of yarn"}
          className="absolute bottom-[8%] left-[5.5%] z-20 w-[14%] cursor-grab active:cursor-grabbing"
          style={{
            transform: `translate(${yarnDrag.x}px, ${yarnDrag.y}px)`,
            transition: yarnDrag.dragging ? "none" : "transform .5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !busy && !solved}>
            <YarnSvg />
          </Pulse>
        </div>
      )}

      {/* the yarn placed between the cats */}
      {placed && (
        <div
          className="absolute bottom-[28%] left-[44%] z-20 w-[13%]"
          style={{ animation: "pop-in .4s ease-out both" }}
          aria-hidden
        >
          <div style={{ animation: "wobble 1.2s ease-in-out .2s 2" }}>
            <YarnSvg />
          </div>
        </div>
      )}

      {/* happy hearts over the yarn */}
      {phase === "happy" && (
        <>
          <Heart className="z-30" style={{ left: "48%", bottom: "44%", animation: "float-up 1.4s 0s ease-out infinite" }} />
          <Heart className="z-30" style={{ left: "56%", bottom: "40%", animation: "float-up 1.4s .3s ease-out infinite" }} />
        </>
      )}
    </Scene>
  );
}
