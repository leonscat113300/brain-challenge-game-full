"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 188 — Which Number Comes Next? DOCX: کدام عدد باید جای         */
/* علامت سؤال قرار بگیرد؟ / عدد ۳۲ را وارد کن؛ هر عدد دو برابر قبلی     */
/* است. The board shows ۲، ۴، ۸، ۱۶، ؟. Drag the correct chalk block  */
/* into the ? slot. Wrong block = bounce back + mistake. Correct →    */
/* the sequence glows and solves.                                      */
/* ------------------------------------------------------------------ */

const SEQ = ["۲", "۴", "۸", "۱۶"];
const BLOCKS = ["۳۲", "۲۴", "۲۰", "۱۸"];

function BlockSvg({ label, color }: { label: string; color: string }) {
  return (
    <svg viewBox="0 0 64 52" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" aria-hidden>
      <rect x="3" y="3" width="58" height="46" rx="10" fill={color} stroke="#3B2E5A" strokeWidth="3" />
      <text x="32" y="35" textAnchor="middle" fontSize="22" fontWeight="900" fill="#3B2E5A">
        {label}
      </text>
    </svg>
  );
}

export default function Level188({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ label: string; dx: number; dy: number } | null>(null);
  const [shakeBlock, setShakeBlock] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const blockRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, label: string) => {
    if (solved || doneRef.current || placed) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ label, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ label: drag.label, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const b = blockRef.current?.getBoundingClientRect();
    const z = slotRef.current?.getBoundingClientRect();
    const hit = b && z && b.left + b.width / 2 >= z.left - 10 && b.left + b.width / 2 <= z.right + 10 && b.top + b.height / 2 >= z.top - 10 && b.top + b.height / 2 <= z.bottom + 10;
    const label = drag.label;
    setDrag(null);
    if (hit && label === "۳۲") {
      doneRef.current = true;
      setPlaced(label);
      sfx.unlock();
      onProgress(0.85);
      timers.current.push(setTimeout(() => sfx.sparkle(), 500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 850));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1700)
      );
    } else if (hit) {
      sfx.fail();
      setShakeBlock(label);
      timers.current.push(setTimeout(() => setShakeBlock(null), 450));
      onMistake(fa ? { fa: "این عدد از قانون الگو پیروی نمی‌کند!", en: "That number breaks the pattern!" } : undefined);
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#2E5E4E 0%,#24503F 100%)">
      {/* chalkboard frame */}
      <div className="absolute rounded-[1.4rem] border-[8px] border-[#8C5A2B] bg-[#2E5E4E] shadow-inner" style={{ inset: "5% 6% 34% 6%" }} />
      {/* sequence row on the board */}
      <div className="absolute flex items-center justify-center gap-1.5" style={{ top: "14%", insetInline: "12%" }} dir="ltr">
        {SEQ.map((n) => (
          <div key={n} className="grid aspect-[5/4] flex-1 place-items-center rounded-xl border-[3px] border-dashed border-[#FAFAFA]/50 bg-white/5">
            <span className="text-2xl font-black text-[#FAFAFA]">{n}</span>
          </div>
        ))}
        <div
          ref={slotRef}
          className="relative grid aspect-[5/4] flex-1 place-items-center rounded-xl border-[3px]"
          style={{ borderColor: placed ? "#FFD154" : "#FAFAFA", borderStyle: "dashed", background: placed ? "rgba(255,209,84,0.25)" : "rgba(255,255,255,0.08)" }}
        >
          {placed ? (
            <span className="text-2xl font-black text-[#FFD154]" style={{ animation: "pop-in .35s ease both" }}>
              ۳۲
            </span>
          ) : (
            <span className="text-2xl font-black text-[#FAFAFA]/60">؟</span>
          )}
        </div>
      </div>

      {/* chalk blocks to drag */}
      <div className="absolute flex w-full items-end justify-center gap-2" style={{ bottom: "9%", insetInline: "8%" }} dir="ltr">
        {BLOCKS.map((label, i) => {
          const gone = placed === label;
          const dragging = drag?.label === label;
          return (
            <div
              key={label}
              ref={dragging ? blockRef : undefined}
              role="button"
              aria-label={`${fa ? "بلوک" : "block"} ${label}`}
              onPointerDown={(e) => onDown(e, label)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              className="cursor-grab"
              style={{
                width: "22%",
                touchAction: "none",
                opacity: gone ? 0 : 1,
                pointerEvents: gone ? "none" : "auto",
                zIndex: dragging ? 50 : 30,
                transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
                transition: dragging ? "none" : "transform .25s ease",
                animation: shakeBlock === label ? "shake-hard .4s ease-in-out" : dragging ? undefined : `bob ${2.2 + i * 0.2}s ease-in-out infinite`,
                filter: hintPulse > 0 && !solved && label === "۳۲" ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              }}
            >
              <BlockSvg label={label} color={["#FFD154", "#FF6B81", "#1EC8CF", "#8BC34A"][i]} />
            </div>
          );
        })}
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "4%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "۲، ۴، ۸، ۱۶، ۳۲ — هر عدد دو برابر!" : "2, 4, 8, 16, 32 — double each time!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "22%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
