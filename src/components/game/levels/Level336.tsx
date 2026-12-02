"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 336 — Emergency Power. DOCX: چراغ‌های سفینه خاموش شده‌اند. /   */
/* پنل برق اضطراری را باز کن و سه فیوز را در جای درست قرار بده.        */
/* (تطبیق) A dark cabin with a closed panel door on the wall. Step 1:  */
/* tap the door → it swings open revealing 3 shaped/colored slots      */
/* (triangle-red, square-yellow, circle-green) plus 3 loose fuses.     */
/* Step 2: drag each fuse into its matching slot → click. When all 3   */
/* are seated, ceiling lights pop on with rays → win.                  */
/* Differs from L327 (cable plugs) and L300 (hidden trio + gate):      */
/* panel-door opener + shape-matching fuse seating that lights lamps.  */
/* ------------------------------------------------------------------ */

type Shape = "tri" | "square" | "circle";

const SLOTS: { shape: Shape; color: string; dark: string; x: number; y: number }[] = [
  { shape: "tri", color: "#EF5350", dark: "#B23832", x: 300, y: 250 },
  { shape: "square", color: "#FFD154", dark: "#C9A227", x: 450, y: 250 },
  { shape: "circle", color: "#7FCB8F", dark: "#3E8E52", x: 600, y: 250 },
];
const FUSE_HOME: Record<Shape, { x: number; y: number }> = {
  tri: { x: 200, y: 460 },
  square: { x: 450, y: 470 },
  circle: { x: 700, y: 460 },
};

function FuseGlyph({ shape, color, dark, size = 46 }: { shape: Shape; color: string; dark: string; size?: number }) {
  const s = size;
  return (
    <svg viewBox="0 0 48 48" width={s} height={s} aria-hidden>
      {/* fuse body */}
      <rect x="14" y="8" width="20" height="32" rx="6" fill="#E8EAF0" stroke="#8C99A8" strokeWidth="3" />
      <rect x="19" y="2" width="10" height="8" rx="2" fill="#8C99A8" />
      <rect x="19" y="38" width="10" height="8" rx="2" fill="#8C99A8" />
      {shape === "tri" && <path d="M24 16 L32 30 L16 30 Z" fill={color} stroke={dark} strokeWidth="2.4" />}
      {shape === "square" && <rect x="17" y="17" width="14" height="14" rx="2.5" fill={color} stroke={dark} strokeWidth="2.4" />}
      {shape === "circle" && <circle cx="24" cy="24" r="8" fill={color} stroke={dark} strokeWidth="2.4" />}
    </svg>
  );
}

function SlotGlyph({ shape, color, dark }: { shape: Shape; color: string; dark: string }) {
  return (
    <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden>
      {shape === "tri" && <path d="M24 8 L40 36 L8 36 Z" fill="none" stroke={color} strokeWidth="5" strokeDasharray="7 7" strokeLinecap="round" />}
      {shape === "square" && <rect x="9" y="9" width="30" height="30" rx="5" fill="none" stroke={color} strokeWidth="5" strokeDasharray="7 7" strokeLinecap="round" />}
      {shape === "circle" && <circle cx="24" cy="24" r="16" fill="none" stroke={color} strokeWidth="5" strokeDasharray="7 7" strokeLinecap="round" />}
      <circle cx="24" cy="24" r="3" fill={dark} opacity="0.4" />
    </svg>
  );
}

export default function Level336({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState<Partial<Record<Shape, boolean>>>({});
  const [pos, setPos] = useState<Record<Shape, { x: number; y: number }>>({ ...FUSE_HOME });
  const [drag, setDrag] = useState<Shape | null>(null);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * 900, y: ((e.clientY - rect.top) / rect.height) * 560 };
  };

  const openPanel = () => {
    if (open || solved || doneRef.current) return;
    setOpen(true);
    sfx.whoosh();
    onProgress(0.15);
  };

  const onDown = (e: React.PointerEvent, shape: Shape) => {
    if (!open || placed[shape] || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (Math.hypot(p.x - pos[shape].x, p.y - pos[shape].y) > 70) return;
    setDrag(shape);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag || solved || doneRef.current) return;
    const p = toLocal(e);
    if (p) setPos((s) => ({ ...s, [drag]: { x: p.x, y: p.y } }));
  };

  const onUp = () => {
    if (!drag) return;
    const shape = drag;
    setDrag(null);
    const slot = SLOTS.find((s) => s.shape === shape)!;
    const near = Math.hypot(pos[shape].x - slot.x, pos[shape].y - slot.y) < 46;
    if (near) {
      setPos((s) => ({ ...s, [shape]: { x: slot.x, y: slot.y } }));
      setPlaced((p) => ({ ...p, [shape]: true }));
      sfx.click();
      const total = Object.keys({ ...placed, [shape]: true }).length;
      onProgress(0.15 + 0.28 * total);
      if (total === 3) {
        doneRef.current = true;
        timers.current.push(setTimeout(() => sfx.unlock(), 350));
        timers.current.push(setTimeout(() => sfx.sparkle(), 700));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1600)
        );
      }
    } else {
      setPos((s) => ({ ...s, [shape]: { ...FUSE_HOME[shape] } }));
      sfx.tick();
    }
  };

  const wrongTap = () => {
    if (solved || doneRef.current || open) return;
    // tapping cabin wall before opening = gentle nudge, not mistake
    sfx.tick();
  };

  const hlDoor = hintPulse > 0 && !open && !solved;
  const hlFuses = hintPulse > 0 && open && Object.keys(placed).length < 3 && !solved;
  const allIn = Object.keys(placed).length === 3;

  return (
    <Scene bg={allIn || done ? "linear-gradient(180deg,#1C2A3A 0%,#2E4256 55%,#1B2A38 100%)" : "linear-gradient(180deg,#0E1620 0%,#1A2836 55%,#0B131B 100%)"}>
      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "2%", bottom: "16%", touchAction: "none", cursor: drag ? "grabbing" : "default" }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={wrongTap}
      >
        <svg viewBox="0 0 900 560" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* cabin wall */}
          <rect x="0" y="0" width="900" height="470" fill="#22374A" />
          <rect x="0" y="470" width="900" height="90" fill="#182734" />
          {/* rivet rows */}
          {[40, 130, 340, 420].map((y, i) => (
            <g key={i}>
              {[60, 780, 840].map((x, j) => (
                <circle key={j} cx={x} cy={y} r="5" fill="#1B2C3C" />
              ))}
            </g>
          ))}

          {/* ceiling lamps — off / on */}
          {[220, 450, 680].map((x, i) => {
            const on = allIn || done;
            return (
              <g key={i} style={{ filter: on ? "drop-shadow(0 0 18px #FFE082)" : undefined }}>
                <line x1={x} y1="0" x2={x} y2="40" stroke="#3B5268" strokeWidth="6" />
                <path d={`M ${x - 30} 58 L ${x + 30} 58 L ${x + 22} 40 L ${x - 22} 40 Z`} fill={on ? "#FFE082" : "#41586E"} stroke="#2A3E52" strokeWidth="4" />
                {on && [0, 1, 2].map((k) => (
                  <path key={k} d={`M ${x - 20 + k * 20} 66 L ${x - 28 + k * 20} 96`} stroke="#FFE082" strokeWidth="6" strokeLinecap="round" opacity={0.85 - k * 0.18} style={{ animation: `breathe 1s ${k * 0.2}s ease-in-out infinite` }} />
                ))}
                {on && <circle cx={x} cy="70" r="16" fill="#FFF3C4" opacity="0.6" />}
              </g>
            );
          })}

          {/* panel frame on wall */}
          <g transform="translate(450 250)">
            <rect x="-210" y="-120" width="420" height="240" rx="18" fill="#2C4459" stroke="#3E5A75" strokeWidth="7" />
            <text x="0" y="-92" textAnchor="middle" fontSize="24" fontWeight="900" fill="#9FB9CE" fontFamily="inherit">
              {fa ? "پنل برق اضطراری" : "EMERGENCY POWER"}
            </text>

            {/* slots (visible when open) */}
            {open && SLOTS.map((s, i) => (
              <g key={i} transform={`translate(${s.x - 450} ${s.y - 250})`} opacity={placed[s.shape] ? 0 : 1}>
                <rect x="-34" y="-34" width="68" height="68" rx="12" fill="#1D3140" stroke="#3E5A75" strokeWidth="4" />
                <SlotGlyph shape={s.shape} color={s.color} dark={s.dark} />
              </g>
            ))}

            {/* panel door (swings up-left when open) */}
            <g
              style={{
                transform: open ? "translate(-150px,-40px) rotate(-72deg)" : "none",
                transformOrigin: "-180px -100px",
                transition: "transform .55s ease",
                transformBox: "fill-box",
                filter: hlDoor ? "drop-shadow(0 0 14px #FFD154)" : undefined,
              }}
            >
              <rect x="-190" y="-104" width="380" height="208" rx="14" fill="#38566F" stroke="#22384B" strokeWidth="6" />
              <rect x="-150" y="-64" width="300" height="128" rx="10" fill="#2C4459" stroke="#22384B" strokeWidth="4" />
              {/* handle */}
              <circle cx="140" cy="0" r="14" fill="#FFD154" stroke="#C9A227" strokeWidth="4" />
              {/* warning stripe */}
              <path d="M -170 76 L -60 76" stroke="#FFB74D" strokeWidth="10" strokeDasharray="16 10" strokeLinecap="round" />
              {!open && (
                <text x="0" y="10" textAnchor="middle" fontSize="34" fontWeight="900" fill="#9FB9CE">
                  {fa ? "بزن تا باز شود" : "TAP TO OPEN"}
                </text>
              )}
            </g>
          </g>

          {/* placed fuse glyphs sit in slots */}
          {open && SLOTS.map((s, i) => (
            placed[s.shape] ? (
              <g key={`pf${i}`} transform={`translate(${s.x} ${s.y})`} style={{ animation: "pop-in .3s ease both" }}>
                <FuseGlyph shape={s.shape} color={s.color} dark={s.dark} size={54} />
              </g>
            ) : null
          ))}

          {/* loose fuses */}
          {open && (Object.keys(placed) as Shape[]).length < 3 && (["tri", "square", "circle"] as Shape[]).filter((s) => !placed[s]).map((s) => {
            const slot = SLOTS.find((x) => x.shape === s)!;
            return (
              <g
                key={s}
                transform={`translate(${pos[s].x} ${pos[s].y})`}
                style={{ cursor: "grab", filter: hlFuses ? "drop-shadow(0 0 10px #FFD154)" : undefined, transition: drag === s ? "none" : "transform .2s ease" }}
                onPointerDown={(e) => onDown(e, s)}
              >
                <FuseGlyph shape={s} color={slot.color} dark={slot.dark} size={58} />
              </g>
            );
          })}
        </svg>
      </div>

      {/* open-panel tap layer (only before opening) */}
      {!open && (
        <button
          onClick={openPanel}
          className="absolute z-30 rounded-2xl"
          style={{ left: "50%", top: "44%", transform: "translate(-50%,-50%)", width: "42%", height: "38%", background: "transparent", cursor: "pointer" }}
          aria-label={fa ? "باز کردن پنل برق" : "Open the power panel"}
        />
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "چراغ‌ها روشن شدند! سفینه جان گرفت." : "The lights are on! The ship is alive again."
            : allIn
              ? fa ? "در حال روشن شدن…" : "Powering up…"
              : open
                ? fa ? "هر فیوز را به جای هم‌شکل و هم‌رنگش بکش." : "Drag each fuse to its matching slot."
                : fa ? "پنل برق اضطراری را باز کن." : "Open the emergency power panel."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "برق وصل شد! 💡" : "Power restored! 💡"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#EF5350", "#7FCB8F", "#F48FB1"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
