"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, overElement, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 101 — Help the rabbit escape the fox: drag the carrot to the  */
/* far side of the screen so the fox chases it and the rabbit runs.    */
/* ------------------------------------------------------------------ */

function RabbitSvg({ scared, hopping }: { scared: boolean; hopping: boolean }) {
  return (
    <svg viewBox="0 0 110 120" className="h-auto w-full" aria-hidden style={hopping ? { animation: "bob 0.55s ease-in-out infinite" } : undefined}>
      <g style={{ animation: scared ? "l101-tremble 0.3s linear infinite" : undefined }}>
        {/* ears with a periodic idle twitch */}
        <g style={{ animation: "l101-ear-twitch 4.6s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 92%" }}>
          <ellipse cx="40" cy="22" rx="9" ry="19" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-12 40 22)" />
          <ellipse cx="40" cy="23" rx="4" ry="11" fill="#FF6B81" transform="rotate(-12 40 22)" />
          <ellipse cx="62" cy="20" rx="9" ry="19" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" transform="rotate(10 62 20)" />
          <ellipse cx="62" cy="21" rx="4" ry="11" fill="#FF6B81" transform="rotate(10 62 20)" />
        </g>
        {/* body */}
        <ellipse cx="58" cy="88" rx="30" ry="22" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
        {/* hind foot + front paws */}
        <ellipse cx="81" cy="102" rx="13" ry="8" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
        <ellipse cx="42" cy="107" rx="8" ry="5.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="58" cy="109" rx="8" ry="5.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        {/* tail pompom */}
        <circle cx="88" cy="82" r="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        {/* head */}
        <circle cx="52" cy="48" r="24" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
        {/* whiskers */}
        <path d="M30 50 L19 46 M30 56 L19 59 M74 50 L85 46 M74 56 L85 59" stroke="#3B2E5A" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" fill="none" />
        {/* blush cheeks */}
        <circle cx="34" cy="57" r="4.5" fill="#FF9FB2" opacity="0.75" />
        <circle cx="70" cy="57" r="4.5" fill="#FF9FB2" opacity="0.75" />
        {/* face */}
        {scared ? (
          <>
            <circle cx="44" cy="44" r="6.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="62" cy="44" r="6.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
            <circle cx="44.5" cy="43" r="3" fill="#3B2E5A" />
            <circle cx="62.5" cy="43" r="3" fill="#3B2E5A" />
            <circle cx="45.5" cy="41.8" r="1.1" fill="#FAFAFA" />
            <circle cx="63.5" cy="41.8" r="1.1" fill="#FAFAFA" />
            <ellipse cx="52" cy="62" rx="4.5" ry="6" fill="#3B2E5A" />
          </>
        ) : (
          <>
            <path d="M38 45 Q43 40 48 45 M57 45 Q62 40 67 45" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M48 60 Q52 64 56 60" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {/* little pink nose */}
        <path d="M48.5 52 Q52 50 55.5 52 Q55.5 55.5 52 57.5 Q48.5 55.5 48.5 52 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

function FoxSvg({ chasing }: { chasing: boolean }) {
  return (
    <svg viewBox="0 0 130 110" className="h-auto w-full" aria-hidden style={chasing ? { animation: "bob 0.4s ease-in-out infinite" } : undefined}>
      {/* bushy tail with a gentle sway */}
      <g style={{ animation: `l101-tail-sway ${chasing ? "0.9s" : "2.6s"} ease-in-out infinite`, transformBox: "fill-box", transformOrigin: "8% 92%" }}>
        <path d="M96 78 Q122 84 126 62 Q127 46 111 44 Q100 42 98 54 Q106 58 104 66 Q102 74 94 74 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
        {/* white tail tip */}
        <ellipse cx="115" cy="52" rx="8" ry="11" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" transform="rotate(28 115 52)" />
      </g>
      {/* far legs */}
      <rect x="52" y="92" width="9" height="12" rx="4" fill="#DE7A28" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="76" y="92" width="9" height="12" rx="4" fill="#DE7A28" stroke="#3B2E5A" strokeWidth="3" />
      {/* near legs */}
      <rect x="44" y="94" width="10" height="14" rx="4" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" />
      <rect x="84" y="94" width="10" height="14" rx="4" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* body */}
      <ellipse cx="66" cy="80" rx="36" ry="19" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* chest patch */}
      <ellipse cx="46" cy="84" rx="14" ry="11" fill="#FAFAFA" opacity="0.9" />
      {/* head */}
      <circle cx="40" cy="50" r="24" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* cheek fluff */}
      <path d="M22 66 L14 72 L28 72 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* snout */}
      <path d="M24 54 L4 61 L26 67 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <circle cx="6.5" cy="60.5" r="3" fill="#3B2E5A" />
      {/* ears with pale inner fur */}
      <path d="M28 32 L22 10 L42 22 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M52 30 L58 8 L62 28 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M28.5 28 L25 15.5 L35 22 Z" fill="#FAFAFA" opacity="0.85" />
      <path d="M54 26 L57.5 13 L59.5 24 Z" fill="#FAFAFA" opacity="0.85" />
      {/* face */}
      <circle cx="36" cy="48" r="4.6" fill="#3B2E5A" />
      <circle cx="52" cy="48" r="4.6" fill="#3B2E5A" />
      <circle cx="37.4" cy="46.6" r="1.5" fill="#FAFAFA" />
      <circle cx="53.4" cy="46.6" r="1.5" fill="#FAFAFA" />
      {/* blush */}
      <circle cx="30" cy="58" r="4" fill="#FF9FB2" opacity="0.8" />
      <circle cx="57" cy="58" r="4" fill="#FF9FB2" opacity="0.8" />
    </svg>
  );
}

function CarrotSvg() {
  return (
    <svg viewBox="0 0 70 110" className="h-auto w-full" aria-hidden>
      {/* leaves */}
      <path d="M35 26 Q20 8 12 22 Q24 26 32 30" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M35 26 Q50 6 60 18 Q48 26 40 30" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M35 24 L35 8" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <path d="M35 24 L35 8" stroke="#4CAF50" strokeWidth="2.6" strokeLinecap="round" />
      {/* body */}
      <path d="M22 30 Q35 20 48 30 Q52 52 38 92 Q35 102 32 92 Q18 52 22 30 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M28 46 H42 M30 60 H40 M32 74 H38" stroke="#E89B2E" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Level101({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [foxChasing, setFoxChasing] = useState(false);
  const [rabbitFree, setRabbitFree] = useState(false);
  const carrotRef = useRef<HTMLDivElement>(null);
  const farZoneRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const animalEscape = useCallback(() => {
    sfx.sparkle();
    onProgress(1);
  }, [onProgress]);

  const carrotDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || foxChasing) return;
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(carrotRef, farZoneRef, 16)) {
          api.reset();
          setFoxChasing(true);
          sfx.whoosh();
          onProgress(0.7);
          timers.current.push(
            setTimeout(() => {
              setRabbitFree(true);
              animalEscape();
              timers.current.push(setTimeout(() => sfx.cheer(), 1100));
              timers.current.push(setTimeout(onSolved, 2200));
            }, 1200)
          );
          return;
        }
        api.reset();
        sfx.fail();
        onMistake({
          fa: "هویج را تا آن طرفِ صفحه ببر تا روباه کامل منحرف شود!",
          en: "Drag the carrot all the way to the far side to fool the fox!",
        });
      },
      [solved, foxChasing, animalEscape, onMistake, onProgress, onSolved]
    )
  );

  const tapRabbit = useCallback(() => {
    if (solved || rabbitFree) return;
    onMistake({
      fa: "خرگوش می‌لرزد! با هویج حواس روباه را پرت کن.",
      en: "The rabbit is trembling! Distract the fox with the carrot.",
    });
  }, [solved, rabbitFree, onMistake]);

  const tapFox = useCallback(() => {
    if (solved || foxChasing) return;
    onMistake({
      fa: "روباه دارد به خرگوش نگاه می‌کند! هویج را به آن‌سو بکش.",
      en: "The fox is watching the rabbit! Drag the carrot away.",
    });
  }, [solved, foxChasing, onMistake]);

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF6E9 46%,#A8DF9C 48%,#7EC973 72%,#67B25C 100%)">
      <style>{`
        @keyframes l101-ear-twitch {
          0%, 82%, 100% { transform: rotate(0deg); }
          86% { transform: rotate(-8deg); }
          90% { transform: rotate(6deg); }
          94% { transform: rotate(-3deg); }
        }
        @keyframes l101-tail-sway {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(10deg); }
        }
        @keyframes l101-tremble {
          0%, 100% { transform: translate(0px, 0px); }
          25% { transform: translate(1.2px, -0.8px); }
          50% { transform: translate(-1.2px, 0.6px); }
          75% { transform: translate(0.8px, 1px); }
        }
      `}</style>
      {/* sun + clouds */}
      <div className="pointer-events-none absolute left-[8%] top-[6%] w-[16%]" aria-hidden>
        <svg viewBox="0 0 60 60" style={{ animation: "spin 10s linear infinite" }}>
          <circle cx="30" cy="30" r="14" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M30 4 V12 M30 48 V56 M4 30 H12 M48 30 H56" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      <div className="pointer-events-none absolute left-[52%] top-[10%] w-[26%]" aria-hidden>
        <svg viewBox="0 0 90 40">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* rabbit burrow */}
      <div className="absolute bottom-[10%] left-[6%] w-[30%]">
        <div className="relative">
          {/* burrow mound */}
          <div className="absolute bottom-0 left-0 w-full" aria-hidden>
            <svg viewBox="0 0 140 70">
              <path d="M0 66 Q30 6 70 10 Q112 14 138 66 Z" fill="#8a5a2b" stroke="#3B2E5A" strokeWidth="4.5" />
              <ellipse cx="66" cy="62" rx="30" ry="18" fill="#33205E" />
              <path d="M36 62 Q66 40 96 62" fill="none" stroke="#3B2E5A" strokeWidth="4" />
            </svg>
          </div>
          {/* rabbit */}
          <div
            className="relative w-[62%] translate-x-[10%]"
            style={{
              transition: "transform 1.4s cubic-bezier(0.4,0,0.6,1), opacity 1.2s",
              transform: rabbitFree ? "translate(-160%, -6%)" : "translate(10%, 0)",
              opacity: rabbitFree ? 0 : 1,
            }}
          >
            <button type="button" onClick={tapRabbit} aria-label={lang === "fa" ? "خرگوش" : "rabbit"} className="block w-full cursor-pointer">
              <Pulse active={hintPulse > 0 && !foxChasing}>
                <RabbitSvg scared={!rabbitFree} hopping={rabbitFree} />
              </Pulse>
            </button>
          </div>
          {/* freed rabbit hops on the grass */}
          {rabbitFree && (
            <div className="absolute -left-[70%] bottom-2 w-[80%]" style={{ animation: "pop-in 0.5s ease-out both" }} aria-hidden>
              <RabbitSvg scared={false} hopping />
            </div>
          )}
        </div>
      </div>

      {/* fox */}
      <div
        className="absolute bottom-[16%] right-[10%] w-[30%]"
        style={{
          transition: "transform 1.6s cubic-bezier(0.5,0,0.4,1), opacity 1.4s",
          transform: foxChasing ? "translateX(190%) scaleX(-1)" : "scaleX(-1)",
          opacity: foxChasing ? 0 : 1,
        }}
      >
        <button type="button" onClick={tapFox} aria-label={lang === "fa" ? "روباه" : "fox"} className="block w-full cursor-pointer">
          <FoxSvg chasing={foxChasing} />
        </button>
      </div>

      {/* carrot (drag) */}
      {!foxChasing && (
        <div className="absolute bottom-[20%] left-[44%] w-[15%]">
          <div
            ref={carrotRef}
            {...carrotDrag.bind}
            role="button"
            aria-label={lang === "fa" ? "هویج" : "carrot"}
            className="cursor-grab active:cursor-grabbing"
            style={{
              transform: `translate(${carrotDrag.x}px, ${carrotDrag.y}px)`,
              transition: carrotDrag.dragging ? "none" : "transform 0.4s cubic-bezier(0.34,1.4,0.64,1)",
              zIndex: 20,
            }}
          >
            <Pulse active={hintPulse > 0 && !foxChasing}>
              <CarrotSvg />
            </Pulse>
          </div>
        </div>
      )}

      {/* far-side drop zone */}
      <div ref={farZoneRef} className="absolute bottom-[6%] right-[0%] h-[36%] w-[16%] rounded-l-3xl border-[3px] border-dashed border-[#e0e9c0] bg-[#FFF6E0]/40" aria-hidden />

      {/* carrot flying off with the fox */}
      {foxChasing && (
        <div
          className="pointer-events-none absolute bottom-[24%] right-[10%] w-[12%]"
          style={{ transition: "transform 1.6s cubic-bezier(0.5,0,0.4,1), opacity 1.4s", transform: "translateX(210%) scaleX(-1)", opacity: 0 }}
          aria-hidden
        >
          <CarrotSvg />
        </div>
      )}

      {/* happy hearts */}
      {rabbitFree &&
        [
          { l: "18%", t: "34%" },
          { l: "30%", t: "28%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.l, top: p.t, animation: `float-up 1.4s ${i * 0.25}s ease-out infinite` }} aria-hidden>
            <svg viewBox="0 0 24 24" className="w-6">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
    </Scene>
  );
}
