"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, overElement, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 108 — Penguin and the Fish: drag the floating ice floe into   */
/* the gap between the two ice ledges; the penguin then hops across    */
/* the floe and reaches its fish friend.                               */
/* ------------------------------------------------------------------ */

function PenguinSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className="h-auto w-full" aria-hidden>
      {/* raised flippers */}
      <ellipse cx="20" cy="84" rx="8" ry="20" fill="#3A3A50" stroke="#3B2E5A" strokeWidth="4" transform="rotate(18 20 84)" />
      <ellipse cx="100" cy="82" rx="8" ry="20" fill="#3A3A50" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-24 100 82)" />
      {/* orange feet */}
      <ellipse cx="47" cy="142" rx="13" ry="6.5" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="74" cy="142" rx="13" ry="6.5" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* egg-shaped body */}
      <path
        d="M60 10 Q96 12 98 60 Q100 92 96 118 Q90 140 60 140 Q30 140 24 118 Q20 92 22 60 Q24 12 60 10 Z"
        fill="#3A3A50"
        stroke="#3B2E5A"
        strokeWidth="4.5"
      />
      {/* belly */}
      <ellipse cx="60" cy="94" rx="28" ry="37" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* white face patch */}
      <ellipse cx="60" cy="44" rx="23" ry="17" fill="#FAFAFA" />
      {/* little hair tuft */}
      <path d="M55 12 Q60 3 66 10" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* hopeful eyes looking right */}
      {happy ? (
        <>
          <path d="M45 39 Q51 32 57 39" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M63 39 Q69 32 75 39" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="51" cy="40" r="5" fill="#3B2E5A" />
          <circle cx="53" cy="38" r="1.8" fill="#FAFAFA" />
          <circle cx="69" cy="40" r="5" fill="#3B2E5A" />
          <circle cx="71" cy="38" r="1.8" fill="#FAFAFA" />
        </>
      )}
      {/* blush */}
      <circle cx="42" cy="52" r="4.6" fill="#FF9FB2" opacity="0.9" />
      <circle cx="79" cy="52" r="4.6" fill="#FF9FB2" opacity="0.9" />
      {/* orange beak pointing right */}
      <path d="M60 50 L82 56 L60 63 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
    </svg>
  );
}

function FishSvg({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 130 84" className="h-auto w-full" aria-hidden>
      {/* tail */}
      <path d="M82 44 L110 26 L106 44 L110 62 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* top fin */}
      <path d="M44 24 Q52 8 62 22" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.5" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="52" cy="44" rx="32" ry="22" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* side fin */}
      <path d="M50 50 Q58 56 54 64 Q46 60 46 52 Z" fill="#17A9B3" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      {/* eye */}
      <circle cx="36" cy="38" r="4.5" fill="#3B2E5A" />
      <circle cx="37.6" cy="36.4" r="1.6" fill="#FAFAFA" />
      {/* blush */}
      <circle cx="27" cy="49" r="4" fill="#FF9FB2" opacity="0.85" />
      {/* mouth */}
      {happy ? (
        <path d="M30 51 Q37 58 45 51" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M30 52 Q36 49 42 52" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
}

function IceLedgeSvg() {
  return (
    <svg viewBox="0 0 200 110" className="h-auto w-full" aria-hidden>
      {/* snow top */}
      <rect x="4" y="8" width="192" height="34" rx="17" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ice body below the surface */}
      <path
        d="M18 42 L182 42 L170 92 Q166 104 152 104 L48 104 Q34 104 30 92 Z"
        fill="#DFF3F8"
        stroke="#3B2E5A"
        strokeWidth="4"
      />
      {/* cracks */}
      <path d="M62 50 L76 64 M122 48 L134 62" fill="none" stroke="#BFE4EE" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

function FloeSvg() {
  return (
    <svg viewBox="0 0 160 70" className="h-auto w-full" aria-hidden>
      {/* snow platform */}
      <rect x="8" y="12" width="144" height="26" rx="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* under-ice */}
      <path
        d="M20 38 L140 38 L128 60 Q124 66 116 66 L44 66 Q36 66 32 60 Z"
        fill="#DFF3F8"
        stroke="#3B2E5A"
        strokeWidth="4"
      />
      <ellipse cx="52" cy="13" rx="17" ry="5.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

export default function Level108({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [landed, setLanded] = useState(false);
  const [flying, setFlying] = useState(false);
  const [penT, setPenT] = useState({ x: 0, y: 0 });
  const [penWobble, setPenWobble] = useState(false);
  const [fishWobble, setFishWobble] = useState(false);
  const penPos = useRef({ x: 0, y: 0 });
  const doneRef = useRef(false);
  const penRef = useRef<HTMLDivElement>(null);
  const floeRef = useRef<HTMLDivElement>(null);
  const gapRef = useRef<HTMLDivElement>(null);
  const floeSpotRef = useRef<HTMLDivElement>(null);
  const landSpotRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  /** one bouncy hop toward the center of a target marker */
  const hopTo = useCallback((target: React.RefObject<HTMLElement | null>, done: () => void) => {
    const p = penRef.current?.getBoundingClientRect();
    const t = target.current?.getBoundingClientRect();
    if (!p || !t) {
      done();
      return;
    }
    const dx = t.left + t.width / 2 - (p.left + p.width / 2);
    const dy = t.top + t.height / 2 - (p.top + p.height / 2);
    /* lift */
    setPenT({ x: penPos.current.x, y: penPos.current.y - 46 });
    /* land */
    timers.current.push(
      setTimeout(() => {
        penPos.current = { x: penPos.current.x + dx, y: penPos.current.y + dy };
        setPenT({ ...penPos.current });
      }, 340)
    );
    timers.current.push(setTimeout(done, 700));
  }, []);

  const floeDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || placed) return;
        if (!d.everMoved) {
          api.reset();
          return;
        }
        if (overElement(floeRef, gapRef)) {
          api.reset();
          setPlaced(true);
          sfx.unlock();
          timers.current.push(setTimeout(() => sfx.coin(), 170));
          onProgress(0.55);
          /* penguin hops: floe first, then the far ledge */
          timers.current.push(
            setTimeout(() => {
              setFlying(true);
              hopTo(floeSpotRef, () => {
                sfx.tick();
                timers.current.push(
                  setTimeout(() => {
                    hopTo(landSpotRef, () => {
                      setFlying(false);
                      setLanded(true);
                      onProgress(1);
                      sfx.pop();
                      timers.current.push(setTimeout(() => sfx.sparkle(), 250));
                      timers.current.push(setTimeout(() => sfx.cheer(), 620));
                      timers.current.push(setTimeout(finish, 1900));
                    });
                  }, 250)
                );
              });
            }, 500)
          );
        } else {
          /* released elsewhere: drift back, no penalty */
          api.reset();
          sfx.tick();
        }
      },
      [solved, placed, onProgress, hopTo, finish]
    )
  );

  const tapPenguin = useCallback(() => {
    if (solved || placed) return;
    setPenWobble(true);
    timers.current.push(setTimeout(() => setPenWobble(false), 520));
    onMistake({
      fa: "پنگوئن بدون یخ وارد آب نمی‌شود!",
      en: "The penguin won't step into the water without ice!",
    });
  }, [solved, placed, onMistake]);

  const tapFish = useCallback(() => {
    if (solved || placed) return;
    setFishWobble(true);
    timers.current.push(setTimeout(() => setFishWobble(false), 520));
    onMistake({
      fa: "ماهی آن‌سو است؛ اول مسیر را بساز!",
      en: "The fish is over there; build the path first!",
    });
  }, [solved, placed, onMistake]);

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#E4F6FA 60%,#7FC6DB 61%,#5FB3C9 100%)">
      {/* soft clouds */}
      <div className="pointer-events-none absolute left-[6%] top-[6%] w-[22%]" aria-hidden>
        <svg viewBox="0 0 90 40">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[10%] top-[10%] w-[17%]" aria-hidden>
        <svg viewBox="0 0 90 40">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>

      {/* wave arcs in the water gap */}
      <div className="pointer-events-none absolute bottom-[36%] left-[31%] w-[38%]" aria-hidden>
        <svg viewBox="0 0 200 40">
          <path
            d="M0 22 Q14 10 28 22 T56 22 T84 22 T112 22 T140 22 T168 22 T196 22"
            fill="none"
            stroke="#FAFAFA"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M0 31 Q14 21 28 31 T56 31 T84 31 T112 31 T140 31 T168 31 T196 31"
            fill="none"
            stroke="#5FB3C9"
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      </div>
      {/* little bubbles */}
      <div className="pointer-events-none absolute bottom-[12%] left-[36%] w-[4%]" aria-hidden>
        <svg viewBox="0 0 20 20" style={{ animation: "bob 3s ease-in-out infinite" }}>
          <circle cx="10" cy="10" r="6" fill="none" stroke="#FAFAFA" strokeWidth="3" opacity="0.6" />
        </svg>
      </div>
      <div className="pointer-events-none absolute bottom-[8%] left-[62%] w-[3%]" aria-hidden>
        <svg viewBox="0 0 20 20" style={{ animation: "bob 3.6s .6s ease-in-out infinite" }}>
          <circle cx="10" cy="10" r="6" fill="none" stroke="#FAFAFA" strokeWidth="3" opacity="0.5" />
        </svg>
      </div>

      {/* left ice ledge with the penguin */}
      <div className="absolute bottom-[26%] left-[-1%] z-10 w-[30%]" aria-hidden>
        <IceLedgeSvg />
      </div>

      {/* right smaller ledge + fish */}
      <div className="absolute bottom-[29%] right-[-1%] z-10 w-[24%]" aria-hidden>
        <IceLedgeSvg />
      </div>
      <button
        type="button"
        onClick={tapFish}
        aria-label={lang === "fa" ? "ماهی" : "fish"}
        className="absolute bottom-[41%] right-[4%] z-10 block w-[12%] cursor-pointer"
      >
        <div style={{ animation: "bob 1.7s ease-in-out infinite" }}>
          <div style={{ animation: fishWobble ? "wobble .5s ease-in-out" : undefined }}>
            <FishSvg happy={landed} />
          </div>
        </div>
      </button>

      {/* invisible drop target covering the gap at water level */}
      <div ref={gapRef} className="pointer-events-none absolute bottom-[20%] left-[29%] h-[26%] w-[46%]" aria-hidden />

      {/* locked floe (rendered once placed) */}
      {placed && (
        <div className="absolute bottom-[33%] left-[33%] z-20 w-[24%]" style={{ animation: "pop-in .45s ease-out both" }} aria-hidden>
          <div style={{ animation: "bob 2.4s ease-in-out infinite" }}>
            <FloeSvg />
          </div>
        </div>
      )}
      {/* landing markers (measured for the hop) */}
      <div ref={floeSpotRef} className="pointer-events-none absolute bottom-[53%] left-[44.5%] z-20 h-2 w-2" aria-hidden />
      <div ref={landSpotRef} className="pointer-events-none absolute bottom-[52%] left-[75%] z-20 h-2 w-2" aria-hidden />

      {/* penguin — layer above the floe so it stands on it while hopping */}
      <div
        ref={penRef}
        className="absolute bottom-[41%] left-[2%] z-30 w-[18%]"
        style={{
          transform: `translate(${penT.x}px, ${penT.y}px)`,
          transition: "transform .34s cubic-bezier(0.34,1.2,0.64,1)",
        }}
      >
        <button
          type="button"
          onClick={tapPenguin}
          aria-label={lang === "fa" ? "پنگوئن" : "penguin"}
          className="block w-full cursor-pointer"
        >
          <div style={{ animation: flying ? "wobble .68s ease-in-out" : penWobble ? "wobble .5s ease-in-out" : undefined }}>
            <PenguinSvg happy={landed} />
          </div>
        </button>
      </div>

      {/* draggable floating ice floe */}
      {!placed && (
        <div
          ref={floeRef}
          {...floeDrag.bind}
          role="button"
          aria-label={lang === "fa" ? "قطعه یخ شناور" : "floating ice floe"}
          className="absolute bottom-[5%] left-[41%] z-20 w-[17%] cursor-grab active:cursor-grabbing"
          style={{
            transform: `translate(${floeDrag.x}px, ${floeDrag.y}px)`,
            transition: floeDrag.dragging ? "none" : "transform .5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !placed && !solved}>
            <div style={{ animation: "bob 2.2s ease-in-out infinite" }}>
              <FloeSvg />
            </div>
          </Pulse>
        </div>
      )}

      {/* celebration hearts */}
      {landed &&
        [
          { l: "58%", b: "50%" },
          { l: "70%", b: "56%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, bottom: p.b, animation: `float-up 1.4s ${i * 0.25}s ease-out infinite` }}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" className="w-6">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
    </Scene>
  );
}
