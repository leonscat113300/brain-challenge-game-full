"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 181 — Unscramble the Word. DOCX: کدام کلمه از حروف             */
/* به‌هم‌ریخته ساخته می‌شود؟ / حروف را مرتب کن تا کلمه «کتاب» ساخته      */
/* شود. Four letter tiles (ب ت ا ک) are scattered on the desk. Drag    */
/* each tile into the slot that expects it; the word reads ک ت ا ب     */
/* from right to left (Persian order). A wrong slot bounces the tile   */
/* back with a mistake. Completing the word makes the book pop and     */
/* solves the level.                                                   */
/* ------------------------------------------------------------------ */

/** the target word, in Persian reading order (right to left) */
const WORD = ["ک", "ت", "ا", "ب"];
const TILES = [
  { letter: "ب", home: { left: "14%", bottom: "10%" } },
  { letter: "ک", home: { left: "38%", bottom: "16%" } },
  { letter: "ا", home: { left: "60%", bottom: "8%" } },
  { letter: "ت", home: { left: "78%", bottom: "14%" } },
];

function TileSvg({ letter, color }: { letter: string; color: string }) {
  return (
    <svg viewBox="0 0 64 64" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" aria-hidden>
      <rect x="4" y="4" width="56" height="56" rx="12" fill={color} stroke="#3B2E5A" strokeWidth="3.2" />
      <text x="32" y="42" textAnchor="middle" fontSize="30" fontWeight="900" fill="#3B2E5A">
        {letter}
      </text>
    </svg>
  );
}

const TILE_COLORS: Record<string, string> = { ک: "#FFD154", ت: "#FF6B81", ا: "#1EC8CF", ب: "#8BC34A" };

export default function Level181({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [locked, setLocked] = useState<string[]>([]); // letters locked into their correct slot, in WORD order filled
  const [drag, setDrag] = useState<{ letter: string; dx: number; dy: number } | null>(null);
  const [shakeTile, setShakeTile] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const tileRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, letter: string) => {
    if (solved || doneRef.current || locked.includes(letter)) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ letter, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ letter: drag.letter, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const t = tileRef.current?.getBoundingClientRect();
    let slot = -1;
    slotRefs.current.forEach((z, i) => {
      const r = z?.getBoundingClientRect();
      if (t && r && t.left + t.width / 2 >= r.left - 8 && t.left + t.width / 2 <= r.right + 8 && t.top + t.height / 2 >= r.top - 8 && t.top + t.height / 2 <= r.bottom + 8) {
        slot = i;
      }
    });
    const letter = drag.letter;
    setDrag(null);
    if (slot >= 0 && WORD[slot] === letter) {
      const next = [...locked, letter];
      setLocked(next);
      sfx.unlock();
      onProgress(next.length / WORD.length);
      if (next.length === WORD.length) {
        timers.current.push(setTimeout(() => sfx.sparkle(), 500));
        timers.current.push(setTimeout(() => sfx.fanfare(), 850));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1700)
        );
      }
    } else if (slot >= 0) {
      sfx.fail();
      setShakeTile(letter);
      timers.current.push(setTimeout(() => setShakeTile(null), 450));
      onMistake(fa ? { fa: "این حرف جای درستی نیست!", en: "This letter does not belong here!" } : undefined);
    }
  };

  /* the next expected letter pulses as the hint */
  const nextLetter = WORD.find((l) => !locked.includes(l)) ?? null;

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#F3E2C0 100%)">
      {/* picture card: a book — the thing we read in class */}
      <div className="absolute card-chunky grid place-items-center bg-white" style={{ left: "50%", top: "5%", width: "22%", aspectRatio: "1 / 1", transform: "translateX(-50%)" }}>
        <svg viewBox="0 0 60 60" className="block w-3/4" style={done ? { animation: "star-pop .5s ease both" } : undefined} aria-hidden>
          <path d="M8 14 Q22 6 30 14 Q38 6 52 14 V46 Q38 40 30 46 Q22 40 8 46 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M30 14 V46" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M13 22 q8 -4 13 -1 M13 30 q8 -4 13 -1 M34 21 q8 -3 13 0 M34 29 q8 -3 13 0" stroke="#FAFAFA" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* slots (Persian reading order: first letter on the right) */}
      <div className="absolute flex w-full justify-center gap-2" style={{ top: "24%", insetInline: 0 }} dir="rtl">
        {WORD.map((expected, i) => {
          const filled = locked.includes(expected);
          return (
            <div
              key={i}
              ref={(el) => {
                slotRefs.current[i] = el;
              }}
              className="grid place-items-center rounded-2xl border-[3px]"
              style={{
                width: "16%",
                aspectRatio: "1 / 1",
                borderColor: "#3B2E5A",
                borderStyle: filled ? "solid" : "dashed",
                background: filled ? "#DFF3E1" : "rgba(255,255,255,0.75)",
              }}
            >
              {filled ? (
                <span className="text-4xl font-black text-[#3B2E5A]" style={{ animation: "pop-in .3s ease both" }}>
                  {expected}
                </span>
              ) : (
                <span className="text-2xl font-black text-[#C9C3D8]">?</span>
              )}
            </div>
          );
        })}
      </div>

      {/* completed word banner */}
      {done && (
        <div className="absolute z-30 w-full text-center" style={{ top: "38%" }}>
          <span className="rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154] px-4 py-1 text-xl font-black text-[#3B2E5A]" style={{ animation: "pop-in .4s ease both" }}>
            {fa ? "کتاب!" : "کتاب (book)!"}
          </span>
        </div>
      )}

      {/* letter tiles scattered on the desk */}
      {TILES.map((tile) => {
        const isLocked = locked.includes(tile.letter);
        const dragging = drag?.letter === tile.letter;
        return (
          <div
            key={tile.letter}
            ref={dragging ? tileRef : undefined}
            role="button"
            aria-label={`${fa ? "حرف" : "letter"} ${tile.letter}`}
            onPointerDown={(e) => onDown(e, tile.letter)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: isLocked ? undefined : tile.home.left,
              bottom: isLocked ? undefined : tile.home.bottom,
              top: isLocked ? "24.5%" : undefined,
              width: isLocked ? "13%" : "16%",
              touchAction: "none",
              zIndex: dragging ? 50 : isLocked ? 10 : 20,
              visibility: isLocked && !dragging ? "hidden" : "visible",
              transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: dragging ? "none" : "transform .25s ease",
              animation: shakeTile === tile.letter ? "shake-hard .4s ease-in-out" : dragging ? undefined : "bob 2.6s ease-in-out infinite",
              filter: hintPulse > 0 && !solved && nextLetter === tile.letter ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              pointerEvents: isLocked ? "none" : "auto",
            }}
          >
            <TileSvg letter={tile.letter} color={TILE_COLORS[tile.letter]} />
          </div>
        );
      })}

      {/* desk floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "7%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* celebration */}
      {done && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "52%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
