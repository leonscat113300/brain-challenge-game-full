"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 558 — The Hidden Word («کلمهٔ پنهان»). DOCX (558):             */
/* «کدام کلمه را می‌توان از ترکیب حروف سه کلمه روی دیوار ساخت؟»         */
/* solution: take the common letters and build the target word ماه.     */
/* Mechanic: Letter-Pool Word Assembly (easy).                          */
/* SCENE: classroom wall — blackboard with three chalk words            */
/* («مهربان»، «شما»، «خانه») + chalk tray; big gold crescent moon with  */
/* stars on the right and 3 dashed slots under it (target: ماه).        */
/* INTERACTION: tap a pool tile (م ه ر ب ا ن ش خ, fixed order) → it     */
/* fills the next empty slot (slots row dir=rtl so slot 0 renders       */
/* rightmost; logical order never reversed). Tap a filled slot to       */
/* return its tile. When 3 slots are filled: judge after 350ms —        */
/* ["م","ا","ه"] → gold flash + win; else mistake + auto-clear 900ms.   */
/* onProgress: .4 after first slot, .7 after second.                    */
/* hintPulse: pool tiles م، ا، ه pulse while not placed.                */
/* DIFFERS from tile-swap anagram boards: tap-to-place pool with        */
/* auto-judge and auto-clear, fully deterministic.                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];
const TILES = ["م", "ه", "ر", "ب", "ا", "ن", "ش", "خ"];
const TARGET = ["م", "ا", "ه"];
const HINT_TILES = [0, 4, 1];
const TILES_WORD_FA = ["مهربان", "شما", "خانه"];
const TILES_WORD_EN = ["MEHRABAN", "SHOMA", "KHANE"];

const star = (cx: number, cy: number, r: number) =>
  `M ${cx} ${cy - r} L ${cx + r * 0.32} ${cy - r * 0.32} L ${cx + r} ${cy} L ${cx + r * 0.32} ${cy + r * 0.32} L ${cx} ${cy + r} L ${cx - r * 0.32} ${cy + r * 0.32} L ${cx - r} ${cy} L ${cx - r * 0.32} ${cy - r * 0.32} Z`;

export default function Level558({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [slots, setSlots] = useState<Array<number | null>>(() => (solved ? [0, 4, 1] : [null, null, null]));
  const [flashGold, setFlashGold] = useState(() => solved);
  const [locking, setLocking] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function judge(seq: number[]) {
    const word = seq.map((i) => TILES[i]);
    const ok = word.every((ch, i) => ch === TARGET[i]);
    if (ok) {
      setFlashGold(true);
      win();
    } else {
      wrong({
        fa: "این کلمه نیست! با حروفِ سه واژهٔ روی دیوار بساز.",
        en: "That's not the word — build it from the three words on the wall!",
      });
      timers.current.push(
        window.setTimeout(() => {
          setSlots([null, null, null]);
          setLocking(false);
        }, 900)
      );
    }
  }

  function tapTile(i: number) {
    if (frozen || locking || slots.includes(i)) return;
    const empty = slots.findIndex((v) => v === null);
    if (empty === -1) return;
    sfx.pop();
    const next = [...slots];
    next[empty] = i;
    const filled = next.filter((v) => v !== null).length;
    if (filled === 1 && !solved && !celebrate) onProgress(0.4);
    if (filled === 2 && !solved && !celebrate) onProgress(0.7);
    if (filled === 3) {
      setSlots(next);
      setLocking(true);
      timers.current.push(
        window.setTimeout(() => judge(next.filter((v): v is number => v !== null)), 350)
      );
    } else {
      setSlots(next);
    }
  }

  function tapSlot(i: number) {
    if (frozen || locking || slots[i] === null) return;
    sfx.tick();
    const next = [...slots];
    next[i] = null;
    setSlots(next);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const placedSet = new Set(slots.filter((v): v is number => v !== null));

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l558-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l558-glow { 0%,100% { box-shadow: 0 0 4px rgba(255,209,84,.5); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l558-star { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
      `}</style>

      {/* classroom wall */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#4A2C6D" strokeWidth="7" />
          {/* blackboard */}
          <rect x="40" y="48" width="520" height="208" rx="16" fill="#37474F" stroke="#4A2C6D" strokeWidth="6" />
          <rect x="52" y="60" width="496" height="184" rx="10" fill="#455A64" />
          {/* chalk words in dashed tiles */}
          {[
            { x: 78, y: 78, w: 168, tx: 162 },
            { x: 280, y: 78, w: 108, tx: 334 },
            { x: 412, y: 78, w: 116, tx: 470 },
          ].map((b, i) => (
            <g key={`wd${i}`}>
              <rect x={b.x} y={b.y} width={b.w} height="56" rx="10" fill="none" stroke="#90A4AE" strokeWidth="2.5" strokeDasharray="6 5" />
              <text x={b.tx} y="114" fontSize="26" fontWeight="800" fill="#ECEFF1" textAnchor="middle">
                {fa ? TILES_WORD_FA[i] : TILES_WORD_EN[i]}
              </text>
            </g>
          ))}
          {/* chalk doodles: crescent + question mark */}
          <path d="M 116 178 A 15 15 0 1 0 116 206 A 11.5 11.5 0 0 1 116 178 Z" fill="#B0BEC5" opacity="0.85" />
          <text x="500" y="200" fontSize="22" fontWeight="900" fill="#90A4AE" textAnchor="middle">
            ؟
          </text>
          {/* chalk tray */}
          <rect x="70" y="258" width="460" height="16" rx="8" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <rect x="120" y="252" width="26" height="9" rx="4" fill="#ECEFF1" />
          <rect x="420" y="252" width="22" height="9" rx="4" fill="#F8BBD0" />
          {/* big moon with face */}
          <path d="M 755 75 A 62 62 0 1 0 755 185 A 58 58 0 0 1 755 75 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="5" strokeLinejoin="round" />
          <path d="M 682 112 Q 689 118 696 112" fill="none" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
          <path d="M 686 134 Q 694 140 700 132" fill="none" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
          {/* twinkling stars */}
          {[
            [636, 84, 8],
            [806, 86, 6],
            [676, 208, 7],
            [818, 206, 5],
          ].map(([sx, sy, sr], i) => (
            <path
              key={`st${i}`}
              d={star(sx, sy, sr)}
              fill="#FFD154"
              stroke="#C9A227"
              strokeWidth="2"
              style={{ animation: `l558-star 1.6s ${i * 0.3}s ease-in-out infinite` }}
            />
          ))}
        </svg>
      </div>

      {/* slots under the moon — dir rtl so slot 0 renders rightmost */}
      <div className="absolute" style={{ left: `${pctX(730)}%`, top: `${pctY(320)}%`, transform: "translate(-50%, -50%)", display: "flex", flexDirection: "row", gap: 8, zIndex: 22 }} dir="rtl">
        {[0, 1, 2].map((i) => {
          const ti = slots[i];
          return (
            <button
              key={`slot${i}`}
              type="button"
              onClick={() => tapSlot(i)}
              disabled={frozen || locking || ti === null}
              aria-label={fa ? (ti === null ? `خانهٔ خالی ${num(i + 1, fa ? "fa" : "en")}` : `خانهٔ ${num(i + 1, fa ? "fa" : "en")}: ${TILES[ti]}`) : ti === null ? `Empty slot ${num(i + 1, fa ? "fa" : "en")}` : `Slot ${num(i + 1, fa ? "fa" : "en")}: ${TILES[ti]}`}
              className="block rounded-2xl border-0 p-0 transition-transform active:scale-105"
              style={{
                width: 56,
                height: 60,
                display: "grid",
                placeItems: "center",
                background: flashGold ? "#FFD154" : ti !== null ? "#EDE7F6" : "rgba(255,255,255,.55)",
                border: flashGold ? "3.5px solid #C9A227" : ti !== null ? "3.5px solid #4A2C6D" : "3px dashed #9575CD",
                boxShadow: flashGold ? "0 0 12px rgba(255,209,84,.8)" : "none",
                fontSize: 26,
                fontWeight: 900,
                color: "#4A2C6D",
                cursor: ti !== null && !frozen && !locking ? "pointer" : "default",
                animation: flashGold ? "l558-glow 1.2s ease-in-out infinite" : undefined,
              }}
            >
              <span dir="rtl">{ti !== null ? TILES[ti] : ""}</span>
            </button>
          );
        })}
      </div>

      {/* hint line under slots */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(730)}%`, top: `${pctY(368)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2 py-0.5 text-[9.5px] font-black" style={{ background: "#EDE7F6", border: "2.5px solid #9575CD", color: "#4A2C6D" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "واژهٔ کنار ماه را بساز!" : "Spell the word shown beside the moon!"}
        </span>
      </div>

      {/* letter tile pool */}
      <div className="absolute" style={{ left: 0, right: 0, top: `${pctY(414)}%`, margin: "0 auto", width: "fit-content", display: "flex", gap: 6, zIndex: 22 }}>
        {TILES.map((t, i) => {
          const consumed = placedSet.has(i);
          return (
            <button
              key={`tl${i}`}
              type="button"
              onClick={() => tapTile(i)}
              disabled={frozen || locking || consumed}
              aria-label={fa ? `حرف ${t}` : `Letter ${t}`}
              className="block rounded-xl border-0 p-0 transition-transform active:scale-105"
              style={{
                width: 44,
                height: 50,
                display: "grid",
                placeItems: "center",
                background: "#FFFFFF",
                border: "3px solid #4A2C6D",
                boxShadow: "0 3px 0 rgba(74,44,109,.3)",
                fontSize: 22,
                fontWeight: 900,
                color: "#4A2C6D",
                opacity: consumed ? 0.15 : 1,
                cursor: consumed ? "default" : "pointer",
                animation: hl && !consumed && HINT_TILES.includes(i) ? "l558-hint 1.1s ease-in-out infinite" : undefined,
              }}
            >
              <span dir="rtl">{t}</span>
            </button>
          );
        })}
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "حروف ماه از دلِ مهربان، شما و خانه درمی‌آیند!"
              : "M-A-H (moon) hides inside the three wall words!"
            : fa
              ? "حرف‌ها را بزن و واژهٔ کنار ماه را بساز."
              : "Tap letters to spell the word beside the moon."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #9575CD", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "واژهٔ پنهان ساخته شد: ماه!" : "The hidden word is spelled: MOON!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#4A2C6D" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
