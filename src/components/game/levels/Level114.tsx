"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bird, Cat, Dog, Fish, PawPrint, Rabbit, Snail, type LucideIcon } from "lucide-react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 114 — «جفت‌های بامزه» / Cute Pairs: a 12-card memory match.   */
/* Flip two cards; find all 6 animal pairs. Mismatches never cost      */
/* lives (no onMistake on purpose).                                    */
/* ------------------------------------------------------------------ */

interface KindCfg {
  Icon: LucideIcon;
  color: string;
  fa: string;
  en: string;
}

const KINDS: KindCfg[] = [
  { Icon: Cat, color: "#FF8C42", fa: "گربه", en: "cat" },
  { Icon: Dog, color: "#E8B88A", fa: "سگ", en: "dog" },
  { Icon: Fish, color: "#1EC8CF", fa: "ماهی", en: "fish" },
  { Icon: Bird, color: "#FF6B81", fa: "پرنده", en: "bird" },
  { Icon: Rabbit, color: "#FFD154", fa: "خرگوش", en: "rabbit" },
  { Icon: Snail, color: "#4CAF50", fa: "حلزون", en: "snail" },
];

/* deterministic face-down deal (indices into KINDS) */
const BOARD = [3, 0, 5, 1, 4, 2, 0, 3, 1, 5, 2, 4];

export default function Level114({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [wrongPair, setWrongPair] = useState<[number, number] | null>(null);
  const [won, setWon] = useState(false);
  const lockRef = useRef(false);
  const matchedRef = useRef<number[]>([]);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const flip = useCallback(
    (i: number) => {
      if (solved || won || lockRef.current) return;
      if (matchedRef.current.includes(BOARD[i])) return;
      if (open.includes(i)) return;
      sfx.click();
      const next = [...open, i];
      setOpen(next);
      if (next.length < 2) return;
      lockRef.current = true;
      const [a, b] = next;
      setMoves((m) => m + 1);
      if (BOARD[a] === BOARD[b]) {
        /* match! */
        timers.current.push(
          setTimeout(() => {
            matchedRef.current = [...matchedRef.current, BOARD[a]];
            setMatched(matchedRef.current);
            setOpen([]);
            sfx.sparkle();
            onProgress((matchedRef.current.length / 6) * 0.9);
            lockRef.current = false;
            if (matchedRef.current.length === 6) {
              timers.current.push(
                setTimeout(() => {
                  sfx.cheer();
                  setWon(true);
                  timers.current.push(setTimeout(finish, 1100));
                }, 900)
              );
            }
          }, 420)
        );
      } else {
        /* mismatch: boing + shake, flip back after 750ms — no penalty */
        sfx.boing();
        setWrongPair([a, b]);
        timers.current.push(
          setTimeout(() => {
            setOpen([]);
            setWrongPair(null);
            lockRef.current = false;
          }, 750)
        );
      }
    },
    [solved, won, open, onProgress, finish]
  );

  /* hint: first still-hidden card of the first incomplete pair */
  const firstIncomplete = KINDS.findIndex((_, ki) => !matched.includes(ki));
  const hintIndex =
    firstIncomplete >= 0 ? BOARD.findIndex((kd, i) => kd === firstIncomplete && !open.includes(i)) : -1;

  return (
    <Scene bg="linear-gradient(180deg,#FAFAFA 0%,#F3F0FA 100%)">
      {/* moves counter chip */}
      <div className="absolute end-3 top-3 z-20 flex items-center gap-1.5 rounded-full border-2 border-[#3B2E5A] bg-white px-3 py-1 text-xs font-black text-[#3B2E5A] shadow-[0_3px_0_rgba(59,46,90,0.25)]">
        <span>{lang === "fa" ? "حرکت‌ها" : "Moves"}</span>
        <span dir="ltr">{num(moves, lang)}</span>
      </div>

      <div className="absolute inset-0 flex items-center justify-center px-2">
        <div
          className="grid w-[min(92%,340px)] grid-cols-4 gap-2.5"
          style={{ animation: won ? "wobble .8s ease-in-out" : undefined }}
        >
          {BOARD.map((kind, i) => {
            const k = KINDS[kind];
            const isOpen = open.includes(i) || matched.includes(kind);
            const isMatched = matched.includes(kind);
            const isWrong = wrongPair !== null && (wrongPair[0] === i || wrongPair[1] === i);
            const cell = (
              <motion.button
                type="button"
                onClick={() => flip(i)}
                disabled={solved || won}
                aria-label={lang === "fa" ? `کارت ${num(i + 1, lang)}` : `card ${num(i + 1, lang)}`}
                className="relative block aspect-square w-full cursor-pointer"
                animate={{ rotateY: isOpen ? 180 : 0 }}
                transition={{ duration: 0.35 }}
                style={{ transformStyle: "preserve-3d", transformPerspective: 700 }}
              >
                {/* face shown while closed */}
                <span
                  className="absolute inset-0 flex items-center justify-center rounded-2xl border-[3px] border-[#3B2E5A] bg-[#6C4AB6]"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <PawPrint size={30} color="#FAFAFA" strokeWidth={2.2} style={{ opacity: 0.45 }} />
                </span>
                {/* face shown while open */}
                <span
                  className="absolute inset-0 flex items-center justify-center rounded-2xl border-[3px] border-[#3B2E5A] bg-white"
                  style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                >
                  <k.Icon size={30} color={k.color} strokeWidth={2.2} />
                </span>
              </motion.button>
            );
            return (
              <div
                key={i}
                className={`relative ${isMatched ? "rounded-2xl ring-4 ring-[#4CAF50]" : ""}`}
                style={{
                  perspective: "700px",
                  animation: isMatched
                    ? "breathe 2.2s ease-in-out infinite"
                    : isWrong
                      ? "shake-hard .5s ease-in-out"
                      : undefined,
                }}
              >
                {i === hintIndex ? (
                  <Pulse active={hintPulse > 0 && !solved && !won}>{cell}</Pulse>
                ) : (
                  cell
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Scene>
  );
}
