"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, overElement, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 111 — The Narrow Gap: only the snake fits through the slit in */
/* the stone wall. Select the snake (or just start dragging it), then  */
/* drag it through the slit to the apple tree on the other side.       */
/* ------------------------------------------------------------------ */

function ElephantSvg() {
  return (
    <svg viewBox="0 0 190 130" className="h-auto w-full" aria-hidden>
      {/* tail */}
      <path d="M14 70 Q4 78 10 90" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
      <path d="M14 70 Q4 78 10 90" fill="none" stroke="#B9C6D6" strokeWidth="3" strokeLinecap="round" />
      {/* far legs */}
      <rect x="58" y="104" width="16" height="24" rx="7" fill="#A5B3C7" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="110" y="104" width="16" height="24" rx="7" fill="#A5B3C7" stroke="#3B2E5A" strokeWidth="3.6" />
      {/* wide body */}
      <ellipse cx="76" cy="78" rx="64" ry="42" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* near legs */}
      <rect x="36" y="104" width="16" height="24" rx="7" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="3.8" />
      <rect x="92" y="104" width="16" height="24" rx="7" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="3.8" />
      {/* head */}
      <circle cx="146" cy="52" r="32" fill="#B9C6D6" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ear */}
      <ellipse cx="130" cy="50" rx="20" ry="25" fill="#A5B3C7" stroke="#3B2E5A" strokeWidth="4" />
      {/* trunk */}
      <path d="M170 62 Q182 82 172 100 Q166 110 156 104" fill="none" stroke="#3B2E5A" strokeWidth="12" strokeLinecap="round" />
      <path d="M170 62 Q182 82 172 100 Q166 110 156 104" fill="none" stroke="#B9C6D6" strokeWidth="7" strokeLinecap="round" />
      {/* eye */}
      <circle cx="154" cy="44" r="4" fill="#3B2E5A" />
      <circle cx="155.6" cy="42.6" r="1.4" fill="#FAFAFA" />
      {/* tusk */}
      <path d="M150 76 Q156 84 147 85" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* blush */}
      <circle cx="164" cy="60" r="5" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

function GiraffeSvg() {
  return (
    <svg viewBox="0 0 130 190" className="h-auto w-full" aria-hidden>
      {/* tail */}
      <path d="M10 142 Q0 150 6 160" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      {/* far legs */}
      <rect x="24" y="168" width="10" height="20" rx="5" fill="#E8B23C" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="66" y="168" width="10" height="20" rx="5" fill="#E8B23C" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* body */}
      <ellipse cx="48" cy="150" rx="40" ry="28" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* near legs */}
      <rect x="34" y="168" width="11" height="20" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      <rect x="72" y="168" width="11" height="20" rx="5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* tall neck */}
      <path d="M62 138 Q84 110 88 44" fill="none" stroke="#3B2E5A" strokeWidth="27" strokeLinecap="round" />
      <path d="M62 138 Q84 110 88 44" fill="none" stroke="#FFD154" strokeWidth="20" strokeLinecap="round" />
      {/* mane */}
      <path d="M74 122 Q86 96 86 56" fill="none" stroke="#C98A4B" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      {/* ossicones */}
      <path d="M84 24 L82 11 M92 23 L94 10" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="82" cy="9" r="3.6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="94" cy="8" r="3.6" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="2.4" />
      {/* ear */}
      <ellipse cx="74" cy="26" rx="8" ry="4.6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-30 74 26)" />
      {/* head */}
      <ellipse cx="92" cy="34" rx="17" ry="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="103" cy="38" rx="9" ry="6" fill="#FFC93C" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="104" cy="37" r="1.6" fill="#3B2E5A" />
      {/* eye */}
      <circle cx="88" cy="30" r="3.6" fill="#3B2E5A" />
      <circle cx="89.4" cy="28.8" r="1.2" fill="#FAFAFA" />
      {/* patches */}
      <circle cx="58" cy="142" r="7" fill="#E89B2E" />
      <circle cx="38" cy="158" r="6" fill="#E89B2E" />
      <circle cx="76" cy="102" r="5.5" fill="#E89B2E" />
      <circle cx="83" cy="70" r="5" fill="#E89B2E" />
    </svg>
  );
}

function SnakeSvg({ happy }: { happy: boolean }) {
  const body = "M55 30 C86 48 24 66 55 84 C86 102 24 120 55 138";
  return (
    <svg viewBox="0 0 110 170" className="h-auto w-full" aria-hidden>
      {/* tongue */}
      {happy ? (
        <path d="M55 9 L55 1 M55 4 L49 2 M55 4 L61 2" fill="none" stroke="#FF6B81" strokeWidth="2.8" strokeLinecap="round" />
      ) : (
        <path d="M55 9 L55 1 M55 4 L50 1 M55 4 L60 1" fill="none" stroke="#FF6B81" strokeWidth="2.6" strokeLinecap="round" />
      )}
      {/* wavy body: ink outline then green fill */}
      <path d={body} fill="none" stroke="#3B2E5A" strokeWidth="23" strokeLinecap="round" />
      <path d={body} fill="none" stroke="#4CAF50" strokeWidth="16" strokeLinecap="round" />
      <path d={body} fill="none" stroke="#A5D6A7" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      {/* head */}
      <circle cx="55" cy="24" r="15" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
      {happy ? (
        <>
          <path d="M45 20 Q49 15 53 20" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M57 20 Q61 15 65 20" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M50 30 Q55 34 60 30" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="49" cy="20" r="3.6" fill="#3B2E5A" />
          <circle cx="50.4" cy="18.8" r="1.3" fill="#FAFAFA" />
          <circle cx="61" cy="20" r="3.6" fill="#3B2E5A" />
          <circle cx="62.4" cy="18.8" r="1.3" fill="#FAFAFA" />
          <path d="M50 29 Q55 32 60 29" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      <circle cx="43" cy="27" r="3.4" fill="#FF9FB2" opacity="0.9" />
      <circle cx="67" cy="27" r="3.4" fill="#FF9FB2" opacity="0.9" />
    </svg>
  );
}

function TreeSvg() {
  return (
    <svg viewBox="0 0 200 260" className="h-auto w-full" aria-hidden>
      {/* trunk */}
      <path
        d="M88 120 Q94 190 84 258 L120 258 Q112 190 116 120 Q102 108 88 120 Z"
        fill="#C98A4B"
        stroke="#3B2E5A"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M96 160 Q102 190 98 220" fill="none" stroke="#A96F35" strokeWidth="3.4" strokeLinecap="round" />
      {/* crown */}
      <ellipse cx="100" cy="70" rx="88" ry="52" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="5" />
      <ellipse cx="48" cy="92" rx="40" ry="24" fill="#57B257" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="150" cy="90" rx="42" ry="26" fill="#5CB85C" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="100" cy="104" rx="52" ry="26" fill="#6BC36B" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

function AppleSvg() {
  return (
    <svg viewBox="0 0 40 44" className="h-auto w-full" aria-hidden>
      <path d="M20 12 Q22 5 27 4" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="20" cy="27" r="15" fill="#E5484D" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="14" cy="21" r="3" fill="#FAFAFA" opacity="0.8" />
      <path d="M27 8 Q33 5 35 10 Q31 14 27 12 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

function TuftSvg({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className ?? ""}`} aria-hidden>
      <svg viewBox="0 0 60 36">
        <path
          d="M12 34 Q16 20 12 10 M28 34 Q32 16 28 6 M44 34 Q48 20 44 12"
          fill="none"
          stroke="#57B257"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function Level111({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [selected, setSelected] = useState(false);
  const [crossing, setCrossing] = useState(false);
  const [landed, setLanded] = useState(false);
  const [eaten, setEaten] = useState(false);
  const [snakeT, setSnakeT] = useState({ x: 0, y: 0 });
  const [shakeE, setShakeE] = useState(false);
  const [shakeG, setShakeG] = useState(false);
  const selectedRef = useRef(false);
  const doneRef = useRef(false);
  const snakeRef = useRef<HTMLDivElement>(null);
  const slitRef = useRef<HTMLDivElement>(null);
  const rightSpotRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const snakeDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || crossing) return;
        if (!d.everMoved) {
          api.reset();
          return;
        }
        if (overElement(snakeRef, slitRef)) {
          /* slither through the narrow slit */
          setCrossing(true);
          sfx.whoosh();
          onProgress(1);
          const s = snakeRef.current?.getBoundingClientRect();
          const t = rightSpotRef.current?.getBoundingClientRect();
          if (s && t) {
            const dx = t.left + t.width / 2 - (s.left + s.width / 2);
            const dy = t.top + t.height / 2 - (s.top + s.height / 2);
            setSnakeT({ x: d.x + dx, y: d.y + dy });
          } else {
            setSnakeT({ x: d.x + 300, y: d.y });
          }
          timers.current.push(setTimeout(() => setLanded(true), 1450));
          timers.current.push(
            setTimeout(() => {
              setEaten(true);
              sfx.pop();
            }, 1650)
          );
          timers.current.push(setTimeout(() => sfx.sparkle(), 2050));
          timers.current.push(setTimeout(() => sfx.cheer(), 2400));
          timers.current.push(setTimeout(finish, 3450));
        } else {
          /* springs back — no penalty (the snake stays selected) */
          api.reset();
        }
      },
      [solved, crossing, onProgress, finish]
    )
  );

  /* dragging the snake auto-selects it (forgiving) */
  const snakeBind = {
    ...snakeDrag.bind,
    onPointerDown: (e: React.PointerEvent) => {
      snakeDrag.bind.onPointerDown(e);
      if (solved || crossing) return;
      if (!selectedRef.current) {
        selectedRef.current = true;
        setSelected(true);
        onProgress(0.35);
      }
    },
  };

  const tapSnake = useCallback(() => {
    if (solved || crossing) return;
    if (!selectedRef.current) {
      selectedRef.current = true;
      setSelected(true);
      sfx.sparkle();
      onProgress(0.35);
    } else {
      sfx.click();
    }
  }, [solved, crossing, onProgress]);

  const tapWideAnimal = useCallback(
    (which: "e" | "g") => {
      if (solved || crossing) return;
      if (which === "e") {
        setShakeE(true);
        timers.current.push(setTimeout(() => setShakeE(false), 550));
      } else {
        setShakeG(true);
        timers.current.push(setTimeout(() => setShakeG(false), 550));
      }
      sfx.fail();
      onMistake({
        fa: "بدن پهنش از شکاف تنگ رد نمی‌شود!",
        en: "Its wide body won't fit through the narrow gap!",
      });
    },
    [solved, crossing, onMistake]
  );

  return (
    <Scene bg="linear-gradient(180deg,#E8F6FA 0%,#DFF3E1 60%,#B8E2B0 61%,#8FCF84 100%)">
      {/* apple tree (the goal, right side) with its apples */}
      <div className="absolute right-[1%] top-[6%] z-0 w-[30%]">
        <TreeSvg />
        {!eaten && (
          <div
            className="absolute left-[24%] top-[34%] w-[13%]"
            style={{ animation: "bob 2.6s ease-in-out infinite" }}
            aria-hidden
          >
            <AppleSvg />
          </div>
        )}
        <div
          className="absolute left-[58%] top-[22%] w-[12%]"
          style={{ animation: "bob 2.9s .4s ease-in-out infinite" }}
          aria-hidden
        >
          <AppleSvg />
        </div>
        <div
          className="absolute left-[42%] top-[10%] w-[11%]"
          style={{ animation: "bob 3.2s .8s ease-in-out infinite" }}
          aria-hidden
        >
          <AppleSvg />
        </div>
        {eaten && (
          <div className="absolute left-[26%] top-[28%]" style={{ animation: "float-up 1.4s ease-out infinite" }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-6">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        )}
      </div>
      {/* landing spot for the snake (measured) */}
      <div ref={rightSpotRef} className="pointer-events-none absolute bottom-[9%] left-[71%] h-2 w-2" aria-hidden />

      {/* stone wall with the narrow slit */}
      <div className="absolute left-[41%] top-0 z-10 h-full w-[18%]" aria-hidden>
        <svg viewBox="0 0 120 400" preserveAspectRatio="none" className="h-full w-full">
          {Array.from({ length: 9 }, (_, r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`b${r}-${c}`}
                x={(r % 2 === 0 ? 0 : -30) + c * 60 - 4}
                y={r * 44 + 2}
                width={56}
                height={40}
                rx={8}
                fill={(r + c) % 2 === 0 ? "#D8D4E4" : "#CFCADE"}
                stroke="#3B2E5A"
                strokeWidth={3}
              />
            ))
          )}
          <ellipse cx="60" cy="396" rx="58" ry="7" fill="#3B2E5A" opacity="0.15" />
          {/* the narrow vertical slit */}
          <rect x="52" y="168" width="16" height="124" rx="8" fill="#33205E" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      {/* drop target over the slit */}
      <div ref={slitRef} className="pointer-events-none absolute left-[47%] top-[41%] z-10 h-[33%] w-[8%]" aria-hidden />

      {/* grass tufts */}
      <TuftSvg className="bottom-[2%] left-[6%] w-[9%]" />
      <TuftSvg className="bottom-[3%] left-[26%] w-[8%]" />
      <TuftSvg className="bottom-[2%] right-[5%] w-[9%]" />
      <TuftSvg className="bottom-[4%] right-[26%] w-[7%]" />

      {/* waiting animals on the left */}
      <div className="absolute left-[2%] top-[6%] z-0 w-[27%]">
        <button
          type="button"
          onClick={() => tapWideAnimal("e")}
          aria-label={lang === "fa" ? "فیل" : "elephant"}
          className="block w-full cursor-pointer"
        >
          <div style={{ animation: shakeE ? "shake-hard .5s ease-in-out" : undefined }}>
            <ElephantSvg />
          </div>
        </button>
      </div>
      <div className="absolute left-[5%] top-[30%] z-0 w-[17%]">
        <button
          type="button"
          onClick={() => tapWideAnimal("g")}
          aria-label={lang === "fa" ? "زرافه" : "giraffe"}
          className="block w-full cursor-pointer"
        >
          <div style={{ animation: shakeG ? "shake-hard .5s ease-in-out" : undefined }}>
            <GiraffeSvg />
          </div>
        </button>
      </div>

      {/* the snake — thin enough to slither through */}
      <div
        ref={snakeRef}
        {...snakeBind}
        role="button"
        aria-label={lang === "fa" ? "مار" : "snake"}
        className="absolute bottom-[4%] left-[4%] z-20 w-[24%] cursor-grab active:cursor-grabbing"
        style={{
          transform: `translate(${crossing ? snakeT.x : snakeDrag.x}px, ${crossing ? snakeT.y : snakeDrag.y}px)${crossing ? " scaleX(0.72)" : ""}`,
          transition: crossing && !landed ? "transform 1.4s ease-in-out" : snakeDrag.dragging ? "none" : "transform .4s ease-out",
        }}
        onClick={tapSnake}
      >
        {selected && !crossing && (
          <div
            className="pointer-events-none absolute -inset-3 z-10 rounded-[2.5rem] border-4 border-[#FFD154]"
            style={{ animation: "pulse-ring 1.4s ease-in-out infinite" }}
            aria-hidden
          />
        )}
        <Pulse active={hintPulse > 0 && !crossing && !solved}>
          <SnakeSvg happy={landed} />
        </Pulse>
      </div>
    </Scene>
  );
}
