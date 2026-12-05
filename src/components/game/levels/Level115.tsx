"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 115 — «مسیر زنبور» / The Bee's Path: guide the bee across a   */
/* 5×5 grid from its hive corner to the big flower, avoiding spider    */
/* webs. The bee must first sip the little orange flower in the        */
/* bottom-right corner — the big flower stays closed until then.       */
/* Tap adjacent cells to build the path; tap the bee to backtrack.     */
/* ------------------------------------------------------------------ */

interface Cell {
  r: number;
  c: number;
}

const WEBS: Array<[number, number]> = [
  [3, 1],
  [2, 1],
  [2, 3],
  [1, 3],
  [4, 2],
];
const START: Cell = { r: 4, c: 0 };
const GOAL: Cell = { r: 0, c: 4 };
const NECTAR: Cell = { r: 4, c: 4 }; // little flower: a required nectar stop before home
const ROWS = [0, 1, 2, 3, 4];
const COLS = [0, 1, 2, 3, 4];

function isWeb(r: number, c: number) {
  return WEBS.some(([wr, wc]) => wr === r && wc === c);
}

function WebSvg() {
  return (
    <svg viewBox="0 0 60 60" className="h-auto w-full" aria-hidden>
      <circle cx="30" cy="30" r="24" fill="none" stroke="#B9B4C7" strokeWidth="3" />
      <line x1="30" y1="6" x2="30" y2="54" stroke="#B9B4C7" strokeWidth="3" />
      <line x1="6" y1="30" x2="54" y2="30" stroke="#B9B4C7" strokeWidth="3" />
      <line x1="13" y1="13" x2="47" y2="47" stroke="#B9B4C7" strokeWidth="3" />
      <line x1="47" y1="13" x2="13" y2="47" stroke="#B9B4C7" strokeWidth="3" />
      <path d="M30 30 Q38 30 38 38 Q38 44 30 44 Q20 44 20 34 Q20 22 30 20" fill="none" stroke="#B9B4C7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function FlowerSvg() {
  return (
    <svg viewBox="0 0 70 74" className="h-auto w-full" aria-hidden>
      {/* stem + leaf */}
      <path d="M35 44 L35 66" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="52" cy="58" rx="9" ry="5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-24 52 58)" />
      {/* 5 pink petals */}
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="35" cy="13" rx="9" ry="13" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" transform={`rotate(${a} 35 34)`} />
      ))}
      {/* yellow center */}
      <circle cx="35" cy="34" r="10" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function NectarSvg({ collected }: { collected: boolean }) {
  return (
    <svg viewBox="0 0 70 74" className="h-auto w-full" aria-hidden style={{ opacity: collected ? 0.45 : 1 }}>
      {/* stem + leaf */}
      <path d="M35 46 L35 66" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="19" cy="58" rx="8" ry="4.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(24 19 58)" />
      {/* 6 orange petals */}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="35" cy="15" rx="8" ry="11.5" fill="#F4933F" stroke="#3B2E5A" strokeWidth="3" transform={`rotate(${a} 35 34)`} />
      ))}
      {/* yellow center */}
      <circle cx="35" cy="34" r="9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function BeeSvg() {
  return (
    <svg viewBox="0 0 72 64" className="h-auto w-full" aria-hidden>
      {/* wings: white + teal */}
      <ellipse cx="27" cy="12" rx="12" ry="8.5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-26 27 12)" />
      <ellipse cx="47" cy="12" rx="12" ry="8.5" fill="#BDEDF2" stroke="#3B2E5A" strokeWidth="3" transform="rotate(26 47 12)" />
      {/* antennae */}
      <path d="M29 16 Q26 9 21 7" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <path d="M43 16 Q46 9 51 7" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="20" cy="6.5" r="2.6" fill="#3B2E5A" />
      <circle cx="52" cy="6.5" r="2.6" fill="#3B2E5A" />
      {/* round striped body */}
      <circle cx="36" cy="38" r="23" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.2" />
      <path d="M22 22 Q19 38 22 54" fill="none" stroke="#8B5E3C" strokeWidth="6" strokeLinecap="round" />
      <path d="M30 18 Q27 38 30 58" fill="none" stroke="#8B5E3C" strokeWidth="6" strokeLinecap="round" />
      {/* face */}
      <circle cx="43" cy="34" r="3.4" fill="#3B2E5A" />
      <circle cx="44.2" cy="32.8" r="1.2" fill="#FAFAFA" />
      <circle cx="52" cy="34" r="3.4" fill="#3B2E5A" />
      <circle cx="53.2" cy="32.8" r="1.2" fill="#FAFAFA" />
      <path d="M45 42 Q48.5 46 52 41.5" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="40" cy="42" r="3" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

export default function Level115({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [path, setPath] = useState<Cell[]>([START]);
  const [won, setWon] = useState(false);
  const [nectar, setNectar] = useState(false);
  const [hearts, setHearts] = useState(false);
  const [shake, setShake] = useState<{ r: number; c: number; k: number } | null>(null);
  const [wiggle, setWiggle] = useState<{ r: number; c: number; k: number } | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapCell = useCallback(
    (r: number, c: number) => {
      if (solved || won) return;
      if (isWeb(r, c)) {
        setShake((s) => ({ r, c, k: (s && s.r === r && s.c === c ? s.k : 0) + 1 }));
        sfx.boing();
        onMistake({ fa: "اوه! تار عنکبوت!", en: "Oops! A spider web!" });
        return;
      }
      const idx = path.findIndex((p) => p.r === r && p.c === c);
      const headIdx = path.length - 1;
      if (idx === headIdx) {
        /* tapped the bee: backtrack one step */
        if (path.length > 1) {
          sfx.click();
          setPath(path.slice(0, -1));
        } else {
          setWiggle((w) => ({ r, c, k: (w && w.r === r && w.c === c ? w.k : 0) + 1 }));
        }
        return;
      }
      if (idx >= 0) {
        /* already on the path: tiny wiggle */
        setWiggle((w) => ({ r, c, k: (w && w.r === r && w.c === c ? w.k : 0) + 1 }));
        return;
      }
      const head = path[headIdx];
      if (Math.abs(head.r - r) + Math.abs(head.c - c) !== 1) {
        /* not adjacent: wiggle only, no mistake */
        setWiggle((w) => ({ r, c, k: (w && w.r === r && w.c === c ? w.k : 0) + 1 }));
        return;
      }
      if (r === GOAL.r && c === GOAL.c && !nectar) {
        /* the big flower stays closed until the bee has sipped the little one */
        setWiggle((w) => ({ r, c, k: (w && w.r === r && w.c === c ? w.k : 0) + 1 }));
        sfx.boing();
        onMistake({ fa: "زنبور باید اول شهد گل کوچک را بخورد!", en: "The bee must sip the little flower first!" });
        return;
      }
      const next = [...path, { r, c }];
      setPath(next);
      sfx.pop();
      if (r === NECTAR.r && c === NECTAR.c) {
        setNectar(true);
        sfx.sparkle();
      }
      onProgress(Math.min(0.85, next.length / 17));
      if (r === GOAL.r && c === GOAL.c) {
        setWon(true);
        setHearts(true);
        sfx.cheer();
        onProgress(0.9);
        timers.current.push(setTimeout(finish, 1200));
      }
    },
    [solved, won, path, nectar, onMistake, onProgress, finish]
  );

  const reset = useCallback(() => {
    if (solved || won) return;
    sfx.whoosh();
    setPath([START]);
    setNectar(false);
  }, [solved, won]);

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF3E1 60%,#A8DF9C 100%)">
      {/* decor: two clouds + sun */}
      <div className="pointer-events-none absolute left-[6%] top-[6%] w-[19%]" aria-hidden>
        <svg viewBox="0 0 120 50">
          <ellipse cx="38" cy="30" rx="26" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
          <ellipse cx="74" cy="24" rx="30" ry="15" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
        </svg>
      </div>
      <div className="pointer-events-none absolute left-[32%] top-[10%] w-[11%]" aria-hidden>
        <svg viewBox="0 0 90 40">
          <ellipse cx="45" cy="22" rx="30" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[6%] top-[5%] w-[13%]" aria-hidden>
        <svg viewBox="0 0 100 100">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="50" y1="14" x2="50" y2="3" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="24" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="43" cy="46" r="2.4" fill="#3B2E5A" />
          <circle cx="57" cy="46" r="2.4" fill="#3B2E5A" />
          <path d="M44 55 Q50 61 56 55" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>

      {/* reset button */}
      <button
        type="button"
        onClick={reset}
        disabled={solved || won}
        aria-label={lang === "fa" ? "شروع دوباره" : "reset path"}
        className="absolute end-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#3B2E5A] bg-white text-[#3B2E5A] shadow-[0_4px_0_rgba(59,46,90,0.3)] transition-transform active:translate-y-0.5 disabled:opacity-60"
      >
        <RotateCcw size={20} strokeWidth={2.6} />
      </button>

      {/* hearts on success */}
      {hearts &&
        [
          { l: "68%", t: "20%", d: 0 },
          { l: "78%", t: "16%", d: 0.2 },
          { l: "82%", t: "25%", d: 0.4 },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, top: p.t, animation: `float-up 1.3s ${p.d}s ease-out infinite` }}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}

      {/* 5×5 grid */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="grid w-[min(86%,320px)] grid-cols-5 gap-[6px]">
          {ROWS.flatMap((r) => COLS.map((c) => ({ r, c }))).map(({ r, c }) => {
            const goal = r === GOAL.r && c === GOAL.c;
            const nectarCell = r === NECTAR.r && c === NECTAR.c;
            const idx = path.findIndex((p) => p.r === r && p.c === c);
            const inPath = idx >= 0;
            const isHead = idx === path.length - 1;
            const shakeK = shake && shake.r === r && shake.c === c ? shake.k : 0;
            const wiggleK = wiggle && wiggle.r === r && wiggle.c === c ? wiggle.k : 0;
            let label: string;
            if (isWeb(r, c)) label = lang === "fa" ? "تار عنکبوت" : "spider web";
            else if (goal) label = lang === "fa" ? "گل" : "flower";
            else if (nectarCell) label = lang === "fa" ? "گل کوچک" : "little flower";
            else if (isHead) label = lang === "fa" ? "زنبور" : "bee";
            else label = lang === "fa" ? "خانه خالی" : "empty cell";
            return (
              <button
                key={`${r}-${c}-${wiggleK}`}
                type="button"
                onClick={() => tapCell(r, c)}
                disabled={solved || won}
                aria-label={label}
                className={`relative flex aspect-square items-center justify-center rounded-xl border-2 border-[#3B2E5A]/40 ${inPath ? "bg-[#FFD9E8]" : "bg-white/70"}`}
                style={{ animation: wiggleK > 0 ? "wobble .4s ease-in-out" : undefined }}
              >
                {isWeb(r, c) && (
                  <div
                    key={`web-${shakeK}`}
                    className="flex w-[82%] items-center justify-center"
                    style={{ animation: shakeK > 0 ? "shake-hard .5s ease-in-out" : undefined }}
                  >
                    <WebSvg />
                  </div>
                )}
                {goal && (
                  <Pulse active={hintPulse > 0 && !solved && !won && nectar} className="flex h-full w-full items-center justify-center">
                    <div
                      className="flex w-[80%] items-center justify-center"
                      style={{ animation: won ? "wobble .6s ease-in-out, glow 1.4s ease-in-out infinite" : undefined }}
                    >
                      <FlowerSvg />
                    </div>
                  </Pulse>
                )}
                {nectarCell && (
                  <Pulse active={hintPulse > 0 && !solved && !won && !nectar} className="flex h-full w-full items-center justify-center">
                    <div
                      className="flex w-[74%] items-center justify-center"
                      style={{ animation: nectar ? "wobble .6s ease-in-out" : undefined }}
                    >
                      <NectarSvg collected={nectar} />
                    </div>
                  </Pulse>
                )}
                {inPath && !isHead && !goal && (
                  <span className="pointer-events-none absolute h-2 w-2 rounded-full bg-[#E86A8A]" aria-hidden />
                )}
                {isHead && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
                    <span className="block w-[72%]" style={{ animation: won ? "bob .45s ease-in-out 3" : undefined }}>
                      <BeeSvg />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Scene>
  );
}
