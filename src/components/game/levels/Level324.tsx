"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 324 — The Lost Parts. DOCX: فضانورد سه قطعه از سفینه را گم    */
/* کرده است. / قطعات را زیر سطح ماه، پشت سنگ و داخل جعبه ابزار پیدا    */
/* کن. (Hidden Object) Three hiding spots, each with its OWN gesture:  */
/* ① floor panel — drag UP to lift (engine part), ② boulder — drag     */
/* LEFT to slide (wing part), ③ toolbox — tap to flip the lid open     */
/* (antenna part). Each revealed part flies onto the ship silhouette   */
/* and snaps into its slot. Tapping the flag or the crater (decoys)    */
/* = mistake. All three collected → ship glows and wins.               */
/* Differs from L266/L283/L289/L300/L315 (single-gesture reveals):     */
/* three distinct gesture types + auto-assembly onto slot targets.     */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;

const PANEL = { x: 150, y: 468, w: 140, h: 30 };
const ROCK = { x: 420, y: 452 };
const TOOLBOX = { x: 600, y: 452 };
const SHIP = { x: 745, y: 235 };
const SLOTS = {
  engine: { x: SHIP.x - 62, y: SHIP.y + 96 },
  wing: { x: SHIP.x + 62, y: SHIP.y + 30 },
  antenna: { x: SHIP.x, y: SHIP.y - 88 },
};

type PartKey = "engine" | "wing" | "antenna";

export default function Level324({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [opened, setOpened] = useState<Record<PartKey, boolean>>({ engine: false, wing: false, antenna: false });
  const [landed, setLanded] = useState<Record<PartKey, boolean>>({ engine: false, wing: false, antenna: false });
  const [drag, setDrag] = useState<null | "panel" | "rock">(null);
  const [badFlash, setBadFlash] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const startPt = useRef({ x: 0, y: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const landedRef = useRef({ engine: false, wing: false, antenna: false });
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const foundCount = Object.values(landed).filter(Boolean).length;

  const collect = (key: PartKey) => {
    setOpened((o) => ({ ...o, [key]: true }));
    sfx.pop();
    timers.current.push(
      setTimeout(() => {
        sfx.sparkle();
        setLanded((l) => {
          const next = { ...l, [key]: true };
          landedRef.current = next;
          const n = Object.values(next).filter(Boolean).length;
          onProgress(Math.min(0.95, n / 3));
          if (n === 3 && !doneRef.current) {
            doneRef.current = true;
            sfx.unlock();
            timers.current.push(setTimeout(() => sfx.fanfare(), 700));
            timers.current.push(
              setTimeout(() => {
                onProgress(1);
                setDone(true);
                onSolved();
              }, 1500)
            );
          }
          return next;
        });
      }, 820)
    );
  };

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || badFlash) return;
    const p = toLocal(e);
    if (!p) return;
    startPt.current = p;
    if (
      !opened.engine &&
      p.x > PANEL.x - 14 && p.x < PANEL.x + PANEL.w + 14 && p.y > PANEL.y - 34 && p.y < PANEL.y + PANEL.h + 20
    ) {
      setDrag("panel");
      sfx.tick();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    if (!opened.wing && Math.hypot(p.x - ROCK.x, p.y - ROCK.y) < 62) {
      setDrag("rock");
      sfx.tick();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }
    // tap targets: toolbox + decoys
    if (!opened.antenna && Math.hypot(p.x - (TOOLBOX.x + 26), p.y - (TOOLBOX.y + 12)) < 58) {
      collect("antenna");
      return;
    }
    if (Math.hypot(p.x - 320, p.y - 350) < 46) {
      sfx.fail();
      onMistake({ fa: "این فقط پرچم است؛ اینجا قطعه‌ای نیست!", en: "That's just a flag; nothing hidden here!" });
      setBadFlash(true);
      timers.current.push(setTimeout(() => setBadFlash(false), 460));
      return;
    }
    if (Math.hypot(p.x - 505, p.y - 520) < 40) {
      sfx.fail();
      onMistake({ fa: "دهانهٔ خالی است؛ جایی دیگر را بگرد!", en: "Just an empty crater; search elsewhere!" });
      setBadFlash(true);
      timers.current.push(setTimeout(() => setBadFlash(false), 460));
    }
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    if (drag === "panel") {
      const lifted = startPt.current.y - p.y;
      if (lifted > 44 && !opened.engine) collect("engine");
    } else {
      const slid = startPt.current.x - p.x;
      if (slid > 46 && !opened.wing) collect("wing");
    }
  };

  const onUp = () => setDrag(null);

  const hl = hintPulse > 0 && !solved && !done;

  const partPos = (key: PartKey, i: number) => {
    const slot = SLOTS[key];
    return landed[key] ? { x: slot.x, y: slot.y } : { x: [PANEL.x + 70, ROCK.x, TOOLBOX.x + 26][i], y: [PANEL.y - 36, ROCK.y - 78, TOOLBOX.y - 46][i] };
  };

  return (
    <Scene bg="linear-gradient(180deg,#14102A 0%,#251D3E 45%,#3A2E28 100%)">
      {/* stars */}
      {[
        { l: "6%", t: "8%" }, { l: "22%", t: "5%" }, { l: "40%", t: "9%" }, { l: "60%", t: "6%" }, { l: "84%", t: "8%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "12%", touchAction: "none", cursor: drag ? "grabbing" : "default" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* moon ground */}
          <path d={`M0 470 Q 220 440 450 468 T 900 462 L 900 560 L 0 560 Z`} fill="#B7A99A" stroke="#8D7B6C" strokeWidth="6" />
          <ellipse cx="505" cy="522" rx="42" ry="14" fill="#8D7B6C" opacity="0.8" />
          <ellipse cx="90" cy="530" rx="34" ry="12" fill="#8D7B6C" opacity="0.8" />

          {/* flag decoy */}
          <g>
            <line x1="320" y1="350" x2="320" y2="410" stroke="#5D4037" strokeWidth="6" strokeLinecap="round" />
            <path d="M320 350 L362 362 L320 374 Z" fill="#EF5350" stroke="#B23B39" strokeWidth="3" />
          </g>

          {/* ship silhouette + slots */}
          <g style={{ filter: done ? "drop-shadow(0 0 16px #FFD154)" : undefined }}>
            <path d={`M ${SHIP.x - 90} ${SHIP.y + 60} Q ${SHIP.x - 70} ${SHIP.y - 40} ${SHIP.x} ${SHIP.y - 58} Q ${SHIP.x + 70} ${SHIP.y - 40} ${SHIP.x + 90} ${SHIP.y + 60} Z`} fill="#90A4AE" stroke="#546E7A" strokeWidth="6" />
            <circle cx={SHIP.x - 26} cy={SHIP.y - 6} r="10" fill="#37474F" />
            <circle cx={SHIP.x + 26} cy={SHIP.y - 6} r="10" fill="#37474F" />
            {/* dashed slot outlines */}
            <circle cx={SLOTS.antenna.x} cy={SLOTS.antenna.y} r="20" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="6 6" opacity={landed.antenna ? 0 : 0.9} />
            <rect x={SLOTS.wing.x - 6} y={SLOTS.wing.y - 22} width="40" height="44" rx="10" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="6 6" opacity={landed.wing ? 0 : 0.9} />
            <rect x={SLOTS.engine.x - 24} y={SLOTS.engine.y - 4} width="48" height="34" rx="10" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="6 6" opacity={landed.engine ? 0 : 0.9} />
          </g>

          {/* floor panel (drag up) */}
          <g style={{ transform: opened.engine ? "translateY(-52px)" : "translateY(0)", transition: "transform .5s cubic-bezier(.2,.8,.2,1)" }}>
            <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx="8" fill="#7E8A96" stroke="#546E7A" strokeWidth="5" />
            <circle cx={PANEL.x + 18} cy={PANEL.y + 15} r="4" fill="#546E7A" />
            <circle cx={PANEL.x + PANEL.w - 18} cy={PANEL.y + 15} r="4" fill="#546E7A" />
            {!opened.engine && <path d={`M ${PANEL.x + 62} ${PANEL.y - 14} l 8 -12 l 8 12`} fill="none" stroke="#FFF3D6" strokeWidth="5" strokeLinecap="round" opacity={hl ? 0.95 : 0.5} />}
          </g>

          {/* boulder (drag left) */}
          <g style={{ transform: opened.wing ? "translateX(-84px)" : "translateX(0)", transition: "transform .5s cubic-bezier(.2,.8,.2,1)" }}>
            <path d={`M ${ROCK.x - 52} ${ROCK.y + 26} Q ${ROCK.x - 62} ${ROCK.y - 18} ${ROCK.x - 18} ${ROCK.y - 34} Q ${ROCK.x + 36} ${ROCK.y - 44} ${ROCK.x + 54} ${ROCK.y - 6} Q ${ROCK.x + 64} ${ROCK.y + 20} ${ROCK.x + 22} ${ROCK.y + 30} Q ${ROCK.x - 20} ${ROCK.y + 38} ${ROCK.x - 52} ${ROCK.y + 26} Z`} fill="#9E9E9E" stroke="#6E6E6E" strokeWidth="5" />
            <circle cx={ROCK.x - 10} cy={ROCK.y - 8} r="7" fill="#7A7A7A" />
            {!opened.wing && <path d={`M ${ROCK.x - 16} ${ROCK.y - 54} l -12 -4 l 12 -6`} fill="none" stroke="#FFF3D6" strokeWidth="5" strokeLinecap="round" opacity={hl ? 0.95 : 0.5} />}
          </g>

          {/* toolbox (tap to open) */}
          <g>
            <rect x={TOOLBOX.x - 26} y={TOOLBOX.y} width="104" height="56" rx="10" fill="#FFB74D" stroke="#C9A227" strokeWidth="5" />
            <rect x={TOOLBOX.x - 26} y={TOOLBOX.y - (opened.antenna ? 30 : 0)} width="104" height="22" rx="10" fill="#FFD154" stroke="#C9A227" strokeWidth="5" style={{ transition: "transform .35s ease" }} />
            <rect x={TOOLBOX.x + 18} y={TOOLBOX.y + 22} width="16" height="14" rx="4" fill="#C9A227" />
            {!opened.antenna && <circle cx={TOOLBOX.x + 26} cy={TOOLBOX.y - 24} r="8" fill="#FFF3D6" opacity={hl ? 0.95 : 0.55} style={{ animation: "breathe 1.2s ease-in-out infinite" }} />}
          </g>

          {/* flying parts */}
          {(["engine", "wing", "antenna"] as PartKey[]).map((key, i) =>
            opened[key] ? (
              <g key={key} style={{ transform: `translate(${partPos(key, i).x}px, ${partPos(key, i).y}px)`, transition: "transform .8s cubic-bezier(.2,.8,.2,1)" }}>
                {key === "engine" && (
                  <g>
                    <path d="M -20 -12 L 20 -12 L 12 16 L -12 16 Z" fill="#EF9A9A" stroke="#E53935" strokeWidth="4" />
                    <path d="M -10 16 q 10 14 20 0" fill="#FFB74D" opacity="0.9" />
                  </g>
                )}
                {key === "wing" && (
                  <g>
                    <path d="M -22 14 Q -6 -22 24 -16 Q 8 0 18 16 Z" fill="#B3E5FC" stroke="#4E6E8E" strokeWidth="4" />
                  </g>
                )}
                {key === "antenna" && (
                  <g>
                    <line x1="0" y1="16" x2="0" y2="-14" stroke="#546E7A" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="0" cy="-18" r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
                  </g>
                )}
              </g>
            ) : null
          )}

          {badFlash && <rect x="0" y="0" width={VW} height={VH} fill="#EF5350" opacity="0.18" />}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سفینه دوباره کامل شد!" : "The ship is whole again!"
            : `${fa ? "قطعه‌های پیدا شده" : "Parts found"}: ${foundCount}/3`}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "همهٔ قطعات سوار شد!" : "All parts mounted!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
