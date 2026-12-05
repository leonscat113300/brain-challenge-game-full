"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 138 — The Penguin Goes Fishing. A fish shadow glides under    */
/* the ice between three holes, pausing at each stop. The cycle is     */
/* [middle, left, middle, right, middle, left, middle, right] so the   */
/* middle hole is fishiest. Tap a cover while the shadow is paused     */
/* under it: the penguin dives and pops up holding the fish. A wrong   */
/* tap makes the fish dart away and costs a life.                      */
/* ------------------------------------------------------------------ */

const HOLES = [
  { l: "18%", dot: 24 },
  { l: "42%", dot: 50 },
  { l: "66%", dot: 76 },
];
const CYCLE = [1, 0, 1, 2, 1, 0, 1, 2]; // hole indexes, middle-heavy
const PAUSE_MS = 1700;
const MOVE_MS = 850;

function FishShadowSvg() {
  return (
    <svg viewBox="0 0 70 34" className="block h-full w-full" aria-hidden>
      <ellipse cx="30" cy="17" rx="24" ry="11" fill="#2E2547" opacity="0.75" />
      <path d="M52 17 L68 6 L64 17 L68 28 Z" fill="#2E2547" opacity="0.75" className="l138-fish-tail" />
    </svg>
  );
}

function PenguinSvg({ mode, lang }: { mode: "idle" | "dive" | "caught" | "miss"; lang: string }) {
  return (
    <svg viewBox="0 0 110 130" className="block h-full w-full" aria-hidden>
      {/* body */}
      <ellipse cx="55" cy="72" rx="38" ry="48" fill="#3B3E52" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="55" cy="82" rx="26" ry="34" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* face patch */}
      <ellipse cx="55" cy="42" rx="24" ry="20" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      {mode === "caught" ? (
        <>
          <circle cx="46" cy="40" r="4" fill="#3B2E5A" />
          <circle cx="64" cy="40" r="4" fill="#3B2E5A" />
          <path d="M48 50 Q55 57 62 50" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : mode === "miss" ? (
        <>
          <path d="M42 42 Q47 38 52 42" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <path d="M58 42 Q63 38 68 42" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="55" cy="52" rx="4" ry="5" fill="#3B2E5A" />
        </>
      ) : (
        <>
          <circle cx="46" cy="40" r="4" fill="#3B2E5A" />
          <circle cx="64" cy="40" r="4" fill="#3B2E5A" />
          <path d="M51 48 L59 48 L55 56 Z" fill="#FFB84D" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
        </>
      )}
      {/* wings */}
      <ellipse cx="17" cy="74" rx="10" ry="22" fill="#3B3E52" stroke="#3B2E5A" strokeWidth="4" transform="rotate(8 17 74)" />
      <ellipse cx="93" cy="74" rx="10" ry="22" fill="#3B3E52" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-8 93 74)" />
      {/* fish in flippers when caught */}
      {mode === "caught" && (
        <g>
          <ellipse cx="24" cy="106" rx="16" ry="8" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M38 106 L50 98 L47 106 L50 114 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="15" cy="104" r="2.2" fill="#3B2E5A" />
        </g>
      )}
      {/* speech bubble on miss */}
      {mode === "miss" && (
        <g>
          <rect x="66" y="8" width="42" height="20" rx="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
          <text x="76" y="22" fontSize="12" fontWeight="800" fill="#3B2E5A">{lang === "fa" ? "دور شد!" : "miss!"}</text>
        </g>
      )}
    </svg>
  );
}

export default function Level138({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [holePos, setHolePos] = useState(1); // fish under which hole
  const [paused, setPaused] = useState(true);
  const [openHole, setOpenHole] = useState<number | null>(null);
  const [penguinMode, setPenguinMode] = useState<"idle" | "dive" | "caught" | "miss">("idle");
  const fishPosRef = useRef(1);
  const pausedRef = useRef(true);
  const stoppedRef = useRef(false);
  const busyRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const seqRef = useRef(0);

  const stepRef = useRef<() => void>(() => {});

  useEffect(() => {
    const step = () => {
      if (stoppedRef.current) return;
      /* pause at current position */
      pausedRef.current = true;
      setPaused(true);
      timers.current.push(
        setTimeout(() => {
          if (stoppedRef.current) return;
          /* glide to the next stop */
          pausedRef.current = false;
          setPaused(false);
          seqRef.current = (seqRef.current + 1) % CYCLE.length;
          fishPosRef.current = CYCLE[seqRef.current];
          setHolePos(CYCLE[seqRef.current]);
          timers.current.push(setTimeout(() => stepRef.current(), MOVE_MS));
        }, PAUSE_MS)
      );
    };
    stepRef.current = step;
    timers.current.push(setTimeout(() => step(), 900));
    return () => {
      stoppedRef.current = true;
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const tapHole = useCallback(
    (i: number) => {
      if (solved || busyRef.current || doneRef.current) return;
      busyRef.current = true;
      setOpenHole(i);
      sfx.whoosh();
      setPenguinMode("dive");
      timers.current.push(
        setTimeout(() => {
          if (pausedRef.current && fishPosRef.current === i) {
            /* caught! */
            doneRef.current = true;
            stoppedRef.current = true;
            sfx.fanfare();
            setPenguinMode("caught");
            onProgress(1);
            timers.current.push(setTimeout(() => onSolved(), 1200));
          } else {
            /* the fish darts away */
            sfx.fail();
            setPenguinMode("miss");
            onMistake({ fa: "ماهی آنجا نبود! صبر کن مکث کند.", en: "The fish wasn't there! Wait for its pause." });
            fishPosRef.current = (i + 2) % 3;
            pausedRef.current = true;
            setHolePos(fishPosRef.current);
            setPaused(true);
            timers.current.push(setTimeout(() => setOpenHole(null), 700));
            timers.current.push(
              setTimeout(() => {
                setPenguinMode("idle");
                busyRef.current = false;
              }, 1200)
            );
          }
        }, 800)
      );
    },
    [solved, onMistake, onProgress, onSolved]
  );

  /* the shadow follows the hole positions on the water line */
  const shadowLeft = paused ? HOLES[holePos].dot - 6 : holePos === 0 ? 2 : holePos === 2 ? 88 : 44;

  return (
    <Scene bg="linear-gradient(180deg,#DCF7F8 0%,#E9F6DB 100%)">
      {/* level-scoped keyframes: the fish's wagging tail (the gentle bob reuses the global `bob`) */}
      <style>{`
        @keyframes l138-fish-wag {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(14deg); }
        }
        .l138-fish-tail {
          transform-box: fill-box;
          transform-origin: 0% 50%;
          animation: l138-fish-wag 0.5s ease-in-out infinite alternate;
        }
      `}</style>

      {/* aurora deco */}
      <svg viewBox="0 0 400 80" className="absolute left-0 top-0 w-full opacity-60" aria-hidden>
        <path d="M0 40 Q80 10 160 40 T400 30" fill="none" stroke="#BFE7F5" strokeWidth="14" strokeLinecap="round" opacity="0.6" />
        <path d="M0 58 Q120 28 240 54 T400 44" fill="none" stroke="#DFF3E1" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
      </svg>

      {/* water under the ice */}
      <div className="absolute inset-x-0" style={{ top: "34%", bottom: "22%", background: "linear-gradient(180deg,#1EC8CF 0%,#2FA898 100%)", borderRadius: 18 }}>
        {/* the moving fish shadow (gentle bob + wagging tail) */}
        <div
          className="absolute w-[16%]"
          style={{
            left: `${shadowLeft}%`,
            top: "18%",
            height: "9%",
            transition: paused ? undefined : `left ${MOVE_MS}ms ease`,
            opacity: openHole !== null ? 0.25 : 1,
          }}
          aria-hidden
        >
          <div className="h-full w-full" style={{ animation: "bob 1.6s ease-in-out infinite" }}>
            <FishShadowSvg />
          </div>
        </div>
      </div>

      {/* ice sheet with the three covered holes */}
      <div className="absolute inset-x-0" style={{ top: "28%", height: "18%" }}>
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="0" y="0" width="400" height="80" fill="#FAFAFA" />
          <rect x="0" y="0" width="400" height="80" fill="none" stroke="#3B2E5A" strokeWidth="6" />
          <path d="M40 60 L90 52 M150 66 L210 58 M260 52 L330 62" stroke="#DFF3F6" strokeWidth="6" strokeLinecap="round" />
        </svg>
        {HOLES.map((h, i) => {
          const open = openHole === i;
          const isHinted = hintPulse > 0 && !solved && i === 1;
          return (
            <div key={i} className="absolute w-[13%]" style={{ left: h.l, top: "18%" }}>
              <Pulse active={isHinted}>
                <button
                  type="button"
                  onClick={() => tapHole(i)}
                  disabled={solved || openHole !== null}
                  aria-label={`${lang === "fa" ? "درِ یخ" : "ice cover"} ${i + 1}`}
                  className="grid w-full place-items-center"
                >
                  <svg viewBox="0 0 60 60" className="block w-full" aria-hidden>
                    <circle cx="30" cy="30" r="26" fill={open ? "#1EC8CF" : "#EAF6F8"} stroke="#3B2E5A" strokeWidth="4" />
                    {!open && <circle cx="30" cy="30" r="16" fill="#DFF3F6" stroke="#9BC8D4" strokeWidth="3" strokeDasharray="5 4" />}
                    {open && (
                      <>
                        <ellipse cx="30" cy="34" rx="18" ry="9" fill="#0E7C80" />
                        <path d="M14 24 Q30 12 46 24" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
                      </>
                    )}
                  </svg>
                </button>
              </Pulse>
            </div>
          );
        })}
      </div>

      {/* penguin on the left ledge */}
      <div
        className="absolute bottom-[4%] left-[2%] w-[24%]"
        style={{
          transform: penguinMode === "dive" ? "translate(60%, -40%) scale(.5)" : undefined,
          opacity: penguinMode === "dive" ? 0.4 : 1,
          transition: "transform .8s ease, opacity .8s ease",
          animation: penguinMode === "idle" ? "bob 2.2s ease-in-out infinite" : undefined,
        }}
      >
        <PenguinSvg mode={penguinMode} lang={lang} />
      </div>

      {/* splash droplets when a cover opens */}
      {openHole !== null &&
        [0, 1, 2].map((i) => (
          <div key={i} className="pointer-events-none absolute w-[3.4%]" style={{ left: `${HOLES[openHole].dot - 6 + i * 4}%`, top: "44%", animation: `drop-fall .6s ${i * 0.1}s ease-in infinite` }} aria-hidden>
            <svg viewBox="0 0 16 20" className="block w-full">
              <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}

      {/* snow ground */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[10%] w-full" aria-hidden>
        <path d="M0 40 L0 18 Q50 6 100 18 T200 18 T300 18 T400 18 L400 40 Z" fill="#FAFAFA" />
        <path d="M0 18 Q50 6 100 18 T200 18 T300 18 T400 18" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
