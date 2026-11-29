"use client";

import { useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 207 — The Wrong Display. DOCX: عدد روی نمایشگر اشتباه است /   */
/* منطق. A lab device shows the wrong number because the colored wire  */
/* plugs are swapped. A notebook maps red→1, green→2, yellow→3. Drag   */
/* each plug into a numbered socket; when all three match the notebook */
/* the display flips to the correct 123. A wrong final mapping pops    */
/* the plugs back out with a mistake.                                  */
/* ------------------------------------------------------------------ */

type WireId = "red" | "green" | "yellow";

const WIRES: Array<{ id: WireId; fa: string; en: string; color: string; dark: string }> = [
  { id: "red", fa: "قرمز", en: "red", color: "#EF5350", dark: "#C62828" },
  { id: "green", fa: "سبز", en: "green", color: "#66BB6A", dark: "#2E7D32" },
  { id: "yellow", fa: "زرد", en: "yellow", color: "#FFD154", dark: "#E8B940" },
];

const TARGET: Record<WireId, number> = { red: 1, green: 2, yellow: 3 };

export default function Level207({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ id: WireId; dx: number; dy: number } | null>(null);
  const [plugs, setPlugs] = useState<Partial<Record<WireId, number>>>({}); // wire -> socket
  const [showRight, setShowRight] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeSocket, setShakeSocket] = useState<number | null>(null);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const socketRefs = useRef<Array<HTMLDivElement | null>>([]);
  const start = useRef({ px: 0, py: 0 });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, id: WireId) => {
    if (solved || doneRef.current || plugs[id] !== undefined) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ id, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const id = drag.id;
    const b = dragRef.current?.getBoundingClientRect();
    let hit = -1;
    socketRefs.current.forEach((s, i) => {
      if (!s || !b) return;
      const r = s.getBoundingClientRect();
      const cx = b.left + b.width / 2;
      const cy = b.top + b.height / 2;
      if (cx >= r.left - 14 && cx <= r.right + 14 && cy >= r.top - 20 && cy <= r.bottom + 20) hit = i;
    });
    const occupied = hit >= 0 && Object.values(plugs).includes(hit + 1);
    setDrag(null);
    if (hit >= 0 && !occupied) {
      const next = { ...plugs, [id]: hit + 1 };
      setPlugs(next);
      sfx.chime();
      onProgress(Object.keys(next).length / 4);
      if (Object.keys(next).length === 3) {
        const ok = WIRES.every((w) => next[w.id] === TARGET[w.id]);
        if (ok) {
          doneRef.current = true;
          timers.current.push(
            setTimeout(() => {
              setShowRight(true);
              sfx.unlock();
              onProgress(0.85);
            }, 500)
          );
          timers.current.push(setTimeout(() => sfx.fanfare(), 1400));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 2100)
          );
        } else {
          sfx.fail();
          timers.current.push(setTimeout(() => setShakeSocket(next[id]! - 1), 350));
          timers.current.push(
            setTimeout(() => {
              setShakeSocket(null);
              setPlugs({});
            }, 900)
          );
          onMistake({
            fa: "دفترچه را دوباره ببین: هر سیم رنگی به شمارهٔ خودش وصل می‌شود!",
            en: "Check the notebook again: every colored wire goes to its own number!",
          });
        }
      }
    } else {
      sfx.fail();
    }
  };

  return (
    <Scene bg="linear-gradient(180deg,#E7F4F2 0%,#DCEDE9 100%)">
      {/* device body with the display */}
      <div className="absolute" style={{ left: "7%", top: "6%", width: "52%" }} aria-hidden>
        <svg viewBox="0 0 260 210" className="block w-full">
          <rect x="4" y="4" width="252" height="202" rx="20" fill="#CFD8DC" stroke="#3B2E5A" strokeWidth="3.4" />
          {/* display window */}
          <rect x="30" y="26" width="200" height="70" rx="12" fill={showRight ? "#C8E6C9" : "#FFCDD2"} stroke="#3B2E5A" strokeWidth="3" style={{ transition: "fill .5s ease" }} />
          <text x="130" y="82" textAnchor="middle" fontSize="46" fontWeight="900" fill={showRight ? "#2E7D32" : "#C62828"} style={{ letterSpacing: "6px" }} className="tabular-nums">
            {showRight ? num(123, lang) : num(321, lang)}
          </text>
          {/* the three numbered sockets */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={44 + i * 66} y="150" width="54" height="44" rx="10" fill={shakeSocket === i ? "#FFCDD2" : "#FFF8F0"} stroke="#3B2E5A" strokeWidth="3" style={{ animation: shakeSocket === i ? "shake-hard .5s ease" : undefined }} />
              <circle cx={44 + i * 66 + 27} cy="172" r="13" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.6" />
              <text x={44 + i * 66 + 27} y="177" textAnchor="middle" fontSize="15" fontWeight="900" fill="#3B2E5A">
                {num(i + 1, lang)}
              </text>
            </g>
          ))}
          {/* socket drop zones are absolutely positioned buttons over these */}
        </svg>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            ref={(el) => {
              socketRefs.current[i] = el;
            }}
            className="absolute"
            style={{ left: `${15 + i * 25}%`, top: "70%", width: "23%", height: "24%" }}
            aria-hidden
          />
        ))}
        {/* wire tails from plugs sitting in sockets */}
        {Object.entries(plugs).map(([wid, socket]) => {
          const w = WIRES.find((x) => x.id === wid)!;
          return <div key={wid} className="absolute" style={{ left: `${13 + (socket - 1) * 25}%`, top: "84%", width: "27%", height: "8%" }} aria-hidden>
            <svg viewBox="0 0 60 20" preserveAspectRatio="none" className="block h-full w-full">
              <path d="M30 2 L30 18" stroke={w.dark} strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>;
        })}
      </div>

      {/* notebook with the color→number mapping */}
      <div className="absolute" style={{ right: "5%", top: "6%", width: "30%" }} aria-hidden>
        <svg viewBox="0 0 130 120" className="block w-full">
          <rect x="4" y="4" width="122" height="112" rx="10" fill="#FFF8F0" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="0" y="4" width="12" height="112" rx="6" fill="#EF6C00" stroke="#3B2E5A" strokeWidth="2.6" />
          <text x="70" y="26" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3B2E5A">
            {fa ? "دفترچه" : "notebook"}
          </text>
          {WIRES.map((w, i) => (
            <g key={w.id}>
              <circle cx="34" cy={44 + i * 26} r="8" fill={w.color} stroke="#3B2E5A" strokeWidth="2.4" />
              <text x="52" y={49 + i * 26} fontSize="13" fontWeight="900" fill="#3B2E5A">
                {`→ ${num(i + 1, lang)}`}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* loose plugs to drag */}
      {WIRES.map((w, i) => {
        if (plugs[w.id] !== undefined) return null;
        const isDragging = drag?.id === w.id;
        return (
          <div
            key={w.id}
            ref={isDragging ? dragRef : undefined}
            role="button"
            aria-label={fa ? `سیم ${w.fa}` : `${w.en} wire`}
            onPointerDown={(e) => onDown(e, w.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: `${58 + i * 13}%`,
              bottom: "10%",
              width: "10%",
              touchAction: "none",
              zIndex: isDragging ? 50 : 30,
              transform: isDragging ? `translate(${drag!.dx}px, ${drag!.dy}px) rotate(${i % 2 ? 8 : -8}deg)` : `rotate(${i % 2 ? 8 : -8}deg)`,
              transition: isDragging ? "none" : "transform .25s ease",
              animation: isDragging ? undefined : "bob 2.6s ease-in-out infinite",
              filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <svg viewBox="0 0 60 70" className="block w-full" aria-hidden>
              <path d="M30 4 q0 22 0 34" stroke={w.dark} strokeWidth="9" strokeLinecap="round" fill="none" />
              <rect x="14" y="36" width="32" height="26" rx="9" fill={w.color} stroke="#3B2E5A" strokeWidth="3" />
              <rect x="20" y="60" width="20" height="8" rx="4" fill="#B0BEC5" stroke="#3B2E5A" strokeWidth="2.2" />
            </svg>
          </div>
        );
      })}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "عدد درست شد!" : "The number is right!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "16%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
