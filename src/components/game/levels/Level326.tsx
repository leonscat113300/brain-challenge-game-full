"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 326 — The Magnetic Field. DOCX: سفینه باید از میدان مغناطیسی  */
/* عبور کند. / قطب‌های آهنربا را طوری تنظیم کن که مسیر عبور باز شود.   */
/* (منطق) Two magnet stations flank a corridor: one above, one below   */
/* the gate. Each shows two poles (N red / S purple); tapping flips it */
/* 180°. Facing poles determine the field: same letters = repel (red   */
/* tangled lines, solid gate); opposite = attract (green joined lines, */
/* gate dissolves and the ship cruises through → win). Tapping the     */
/* ship while the field still repels = mistake. Both magnets starting  */
/* N-facing makes every flip a real decision (N-N → S-S still repels). */
/* Differs from L223 (static polarity matching) and L299 (ordered      */
/* switches): an iterative flip system with a physics visualization.   */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const GATE = { x1: 370, x2: 530, y: 280 };
const MAG_TOP = { x: 450, y: 130 };
const MAG_BOT = { x: 450, y: 430 };

function Magnet({
  x, y, flipped, initialTop, onClick, hl,
}: { x: number; y: number; flipped: boolean; initialTop: "N" | "S"; onClick: () => void; hl: boolean }) {
  // letter shown on the TOP half; flipped swaps top/bottom
  const top = flipped ? (initialTop === "N" ? "S" : "N") : initialTop;
  const bot = top === "N" ? "S" : "N";
  const col = (ch: string) => (ch === "N" ? "#EF5350" : "#7E57C2");
  const lite = (ch: string) => (ch === "N" ? "#FFF3D6" : "#B39DDB");
  return (
    <g
      onPointerDown={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{ cursor: "pointer", filter: hl ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
    >
      <g style={{ transform: flipped ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .45s cubic-bezier(.3,1.4,.5,1)", transformOrigin: `${x}px ${y}px` }}>
        <rect x={x - 44} y={y - 40} width="88" height="80" rx="12" fill="#546E7A" stroke="#37474F" strokeWidth="5" />
        <rect x={x - 44} y={y - 40} width="88" height="40" rx="12" fill={col(top)} stroke="#37474F" strokeWidth="5" />
        <text x={x} y={y - 12} textAnchor="middle" fontSize="30" fontWeight="900" fill={lite(top)}>{top}</text>
        <text x={x} y={y + 30} textAnchor="middle" fontSize="30" fontWeight="900" fill={lite(bot)}>{bot}</text>
      </g>
      <circle cx={x} cy={y} r="10" fill="#37474F" stroke="#FFD154" strokeWidth="3" />
    </g>
  );
}

export default function Level326({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [topFlip, setTopFlip] = useState(false); // false → bottom face N
  const [botFlip, setBotFlip] = useState(false); // false → top face N
  const [opened, setOpened] = useState(false);
  const [shipX, setShipX] = useState(120);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const openedRef = useRef(false);
  const fa = lang === "fa";

  const facingTop = topFlip ? "S" : "N"; // bottom face of the top magnet
  const facingBot = botFlip ? "S" : "N"; // top face of the bottom magnet
  const attract = facingTop !== facingBot;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (attract && !openedRef.current && !doneRef.current) {
      timers.current.push(
        setTimeout(() => {
          openedRef.current = true;
          setOpened(true);
          sfx.unlock();
          timers.current.push(setTimeout(() => setShipX(GATE.x1 + 60), 500));
          timers.current.push(setTimeout(() => setShipX(810), 1300));
          timers.current.push(setTimeout(() => sfx.sparkle(), 1400));
          timers.current.push(setTimeout(() => sfx.fanfare(), 1900));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 2500)
          );
        }, 60)
      );
    }
  }, [attract]);

  useEffect(() => {
    if (!doneRef.current) onProgress(attract ? 0.6 : 0.2);
  }, [attract]);

  const flipTop = () => {
    if (solved || doneRef.current || openedRef.current) return;
    sfx.tick();
    setTopFlip((v) => !v);
  };
  const flipBot = () => {
    if (solved || doneRef.current || openedRef.current) return;
    sfx.tick();
    setBotFlip((v) => !v);
  };

  const tryShip = () => {
    if (solved || doneRef.current || openedRef.current) return;
    sfx.fail();
    onMistake({
      fa: "میدان هنوز دفع می‌کند؛ اول قطب‌ها را تنظیم کن!",
      en: "The field still repels; set the poles first!",
    });
  };

  const hl = hintPulse > 0 && !solved && !done && !opened;

  return (
    <Scene bg="linear-gradient(180deg,#101426 0%,#1E2A44 55%,#12182B 100%)">
      {/* stars */}
      {[
        { l: "5%", t: "6%" }, { l: "20%", t: "10%" }, { l: "34%", t: "5%" }, { l: "70%", t: "8%" },
        { l: "88%", t: "6%" }, { l: "12%", t: "84%" }, { l: "80%", t: "86%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.7, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "3%", bottom: "12%" }}>
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* corridor walls */}
          <rect x="0" y="0" width={VW} height="190" fill="#2A2F3E" />
          <rect x="0" y="370" width={VW} height="190" fill="#2A2F3E" />
          <line x1="0" y1="190" x2={VW} y2="190" stroke="#45505E" strokeWidth="8" />
          <line x1="0" y1="370" x2={VW} y2="370" stroke="#45505E" strokeWidth="8" />

          {/* field lines between magnets */}
          <g>
            {attract ? (
              <>
                {[0, 1, 2].map((i) => (
                  <path
                    key={i}
                    d={`M ${MAG_TOP.x - 26 + i * 26} ${MAG_TOP.y + 44} C ${MAG_TOP.x - 30 + i * 26} 220, ${MAG_BOT.x - 30 + i * 26} 340, ${MAG_BOT.x - 26 + i * 26} ${MAG_BOT.y - 44}`}
                    fill="none"
                    stroke="#7FCB8F"
                    strokeWidth="5"
                    strokeLinecap="round"
                    style={{ animation: "breathe 1.2s ease-in-out infinite" }}
                  />
                ))}
              </>
            ) : (
              <>
                {[0, 1].map((i) => (
                  <path
                    key={`a${i}`}
                    d={`M ${MAG_TOP.x - 34 + i * 68} ${MAG_TOP.y + 44} C ${MAG_TOP.x - 60 + i * 90} 230, ${MAG_TOP.x + 10 + i * 80} 250, ${MAG_TOP.x - 20 + i * 76} ${MAG_TOP.y + 128}`}
                    fill="none"
                    stroke="#EF5350"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="10 8"
                    opacity="0.85"
                  />
                ))}
                {[0, 1].map((i) => (
                  <path
                    key={`b${i}`}
                    d={`M ${MAG_BOT.x - 34 + i * 68} ${MAG_BOT.y - 44} C ${MAG_BOT.x - 60 + i * 90} 330, ${MAG_BOT.x + 10 + i * 80} 310, ${MAG_BOT.x - 20 + i * 76} ${MAG_BOT.y - 128}`}
                    fill="none"
                    stroke="#EF5350"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="10 8"
                    opacity="0.85"
                  />
                ))}
                <text x={GATE.x1 + 80} y="265" textAnchor="middle" fontSize="22" fontWeight="900" fill="#EF5350">
                  ⇤⇥
                </text>
              </>
            )}
          </g>

          {/* gate */}
          {!opened ? (
            <g>
              <rect x={GATE.x1} y="196" width={GATE.x2 - GATE.x1} height="168" rx="14" fill={attract ? "#7FCB8F" : "#EF5350"} opacity={attract ? 0.28 : 0.34} />
              <rect x={GATE.x1 + 14} y="208" width={GATE.x2 - GATE.x1 - 28} height="144" rx="10" fill="none" stroke={attract ? "#A5D6A7" : "#EF5350"} strokeWidth="5" strokeDasharray="12 10" style={{ animation: attract ? "breathe 1s ease-in-out infinite" : undefined }} />
              <text x={(GATE.x1 + GATE.x2) / 2} y="288" textAnchor="middle" fontSize="22" fontWeight="900" fill={attract ? "#A5D6A7" : "#FFCDD2"}>
                {attract ? (fa ? "باز شد!" : "OPEN!") : (fa ? "دفع" : "REPEL")}
              </text>
            </g>
          ) : null}

          {/* ship */}
          <g
            onPointerDown={(e) => {
              e.stopPropagation();
              tryShip();
            }}
            style={{ cursor: "pointer", transition: "transform 1.2s cubic-bezier(.4,0,.6,1)", transform: `translateX(${shipX - 120}px)`, filter: done ? "drop-shadow(0 0 14px #FFD154)" : undefined }}
          >
            <g transform={`translate(120 280)`}>
              <path d="M -58 0 Q -30 -26 26 -20 Q 54 -14 54 0 Q 54 14 26 20 Q -30 26 -58 0 Z" fill="#90A4AE" stroke="#546E7A" strokeWidth="5" />
              <circle cx="-4" cy="0" r="10" fill="#B3E5FC" stroke="#546E7A" strokeWidth="4" />
              {opened && <path d="M -58 0 l -26 -10 l 0 20 Z" fill="#FFB74D" stroke="#C9A227" strokeWidth="3" />}
            </g>
          </g>

          {/* magnets */}
          <Magnet x={MAG_TOP.x} y={MAG_TOP.y} flipped={topFlip} initialTop="S" onClick={flipTop} hl={hl} />
          <Magnet x={MAG_BOT.x} y={MAG_BOT.y} flipped={botFlip} initialTop="N" onClick={flipBot} hl={hl} />

          {/* direction hints on walls */}
          <text x="60" y="330" fontSize="20" fontWeight="900" fill="#8A93A5">{fa ? "سفینه" : "SHIP"} →</text>
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "سفینه با موفقیت عبور کرد!" : "The ship passed through!"
            : attract
              ? fa ? "قطب‌ها جذب شدند؛ دروازه باز است!" : "Poles attract; the gate is open!"
              : fa ? "روی آهنرباها بزن تا قطب‌های روبه‌رو مخالف شوند." : "Tap the magnets so facing poles become opposite."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "میدان شکست!" : "Field breached!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#A5D6A7", "#F7B2CC", "#FFB74D"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
