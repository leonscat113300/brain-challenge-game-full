"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 542 — The Letter Chain («زنجیرهٔ حروف»). DOCX (542):             */
/* «کدام رشته حروف الگوی مشخصی دارد؟» — pick the string following the   */
/* sample's rule. Adapted: sample chain A→B→C→D→E (each bead is the     */
/* NEXT letter of the alphabet); the F→G→H→…→J chain has one missing    */
/* bead. Solution: I.                                                   */
/* Mechanic: Alphabet Chain-Gap Drag (easy). Trap Hall.                 */
/* SCENE: sample chain on top with its rule caption; main chain with a  */
/* dashed empty socket; three loose beads (I, K, Z) on a tray below.    */
/* INTERACTION: drag a bead into the socket — only I keeps the          */
/* consecutive-letter rule; wrong beads bounce back = mistake.          */
/* WIN: chain glows bead by bead F→J, banner «زنجیره کامل شد!» +        */
/* confetti. hintPulse: the socket.                                     */
/* DIFFERS from L520 letter-bead counting: pattern-completion drag      */
/* into a chain gap — new mechanism.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const SAMPLE = ["A", "B", "C", "D", "E"];
const SAMPLE_X = [210, 330, 450, 570, 690];
const MAIN = ["F", "G", "H", "?", "J"];
const MAIN_X = [190, 310, 430, 550, 670];
const MAIN_Y = 250;
const SOCKET = { x: 550, y: MAIN_Y };
const TRAY: Array<{ ch: string; x: number; y: number }> = [
  { ch: "I", x: 300, y: 365 },
  { ch: "K", x: 450, y: 365 },
  { ch: "Z", x: 600, y: 365 },
];
const SNAP_R = 62;

export default function Level542({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [beads, setBeads] = useState(() =>
    TRAY.map((t) => ({ ...t, x: solved ? SOCKET.x : t.x, y: solved ? SOCKET.y : t.y, in: solved && t.ch === "I" }))
  );
  const [glowStep, setGlowStep] = useState(() => (solved ? 5 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const activeRef = useRef<{ i: number; dx: number; dy: number } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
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

  function toSvg(clientX: number, clientY: number) {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  function onBeadDown(i: number, e: React.PointerEvent) {
    if (solved || celebrate || beads[i].in) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = toSvg(e.clientX, e.clientY);
    activeRef.current = { i, dx: beads[i].x - p.x, dy: beads[i].y - p.y };
    sfx.tick();
  }

  function onBeadMove(e: React.PointerEvent) {
    if (!activeRef.current) return;
    const { i, dx, dy } = activeRef.current;
    const p = toSvg(e.clientX, e.clientY);
    setBeads((bs) => {
      const next = [...bs];
      next[i] = { ...next[i], x: Math.max(30, Math.min(870, p.x + dx)), y: Math.max(40, Math.min(436, p.y + dy)) };
      return next;
    });
  }

  function onBeadUp(i: number) {
    if (!activeRef.current) return;
    activeRef.current = null;
    const b = beads[i];
    const d = Math.hypot(b.x - SOCKET.x, b.y - SOCKET.y);
    if (d < SNAP_R) {
      if (b.ch === "I") {
        /* snap in and run the glow sequence */
        setBeads((bs) => {
          const next = [...bs];
          next[i] = { ...next[i], x: SOCKET.x, y: SOCKET.y, in: true };
          return next;
        });
        sfx.pop();
        if (!solved) onProgress(0.6);
        for (let s = 0; s <= 5; s++) {
          timers.current.push(window.setTimeout(() => setGlowStep(s), 170 * s));
        }
        timers.current.push(window.setTimeout(() => win(), 1200));
      } else {
        wrong({
          fa: "این مهره الگو را نمی‌شکند! بعد از H، حرف بعدی الفباست.",
          en: "That bead breaks the pattern! After H comes the next letter.",
        });
        setBeads((bs) => {
          const next = [...bs];
          next[i] = { ...next[i], x: TRAY[i].x, y: TRAY[i].y };
          return next;
        });
      }
    }
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const chipGlow = (idx: number): string | undefined => (glowStep > idx ? `l542-glow 1.2s ease-in-out ${((idx % 2) * 0.1).toFixed(1)}s infinite` : undefined);

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l542-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l542-glow { 0%,100% { filter: drop-shadow(0 0 4px #7CB56B); } 50% { filter: drop-shadow(0 0 13px #7CB56B); } }
        @keyframes l542-bounce { 0% { transform: translate(-50%, -50%) scale(1); } 40% { transform: translate(-50%, -50%) scale(1.15); } 100% { transform: translate(-50%, -50%) scale(1); } }
      `}</style>

      {/* backdrop + arrows */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* tray */}
          <rect x="212" y="322" width="476" height="86" rx="18" fill="#F9FCF7" stroke="#7BAF80" strokeWidth="4" />
          {/* sample arrows */}
          {[0, 1, 2, 3].map((i) => (
            <g key={`sa${i}`} stroke="#B5CFB8" strokeWidth="4" fill="none">
              <line x1={SAMPLE_X[i] + 22} y1="100" x2={SAMPLE_X[i + 1] - 22} y2="100" />
              <path d={`M ${SAMPLE_X[i + 1] - 30} 93 l 9 7 -9 7`} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
          {/* main chain arrows */}
          {[0, 1, 2, 3].map((i) => {
            const on = glowStep > i;
            return (
              <g key={`ma${i}`} stroke={on ? "#2E7D32" : "#B5CFB8"} strokeWidth="4.5" fill="none">
                <line x1={MAIN_X[i] + 26} y1={MAIN_Y} x2={MAIN_X[i + 1] - 26} y2={MAIN_Y} />
                <path d={`M ${MAIN_X[i + 1] - 34} ${MAIN_Y - 8} l 10 8 -10 8`} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* rule caption */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: `${pctY(155)}%`, margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #C9A227", color: "#7a5c00" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "قانون نمونه: هر مهره، حرفِ بعدی الفباست" : "Sample rule: each bead is the NEXT letter"}
        </span>
      </div>

      {/* sample chain */}
      {SAMPLE.map((ch, i) => (
        <div key={`sm${i}`} className="pointer-events-none absolute rounded-xl" style={{ left: `${pctX(SAMPLE_X[i])}%`, top: `${pctY(100)}%`, width: 34, height: 26, transform: "translate(-50%, -50%)", background: "#FFFDF5", border: "2.5px solid #B5CFB8", zIndex: 15 }} aria-hidden>
          <span className="block text-center text-[11px] font-black leading-[20px]" style={{ color: "#9AA89B" }} dir="ltr">
            {ch}
          </span>
        </div>
      ))}

      {/* main chain chips */}
      {MAIN.map((ch, i) => {
        const isSocket = i === 3;
        if (isSocket) {
          const filled = beads.some((b) => b.in);
          return (
            <div
              key={`mc${i}`}
              className="absolute rounded-full"
              style={{
                left: `${pctX(MAIN_X[i])}%`,
                top: `${pctY(MAIN_Y)}%`,
                width: 44,
                height: 44,
                transform: "translate(-50%, -50%)",
                background: filled ? "transparent" : "#FFFDF5",
                border: `3px ${filled ? "solid transparent" : "dashed #1B5E20"}`,
                zIndex: 14,
                animation: hl && !filled ? "l542-hint 1.1s ease-in-out infinite" : undefined,
              }}
              role="status"
              aria-label={fa ? "جای خالی زنجیره" : "chain gap"}
            >
              {!filled && <span className="block text-center text-[14px] font-black leading-[36px]" style={{ color: "#1B5E20" }}>{fa ? "؟" : "?"}</span>}
            </div>
          );
        }
        return (
          <div
            key={`mc${i}`}
            className="pointer-events-none absolute rounded-2xl"
            style={{
              left: `${pctX(MAIN_X[i])}%`,
              top: `${pctY(MAIN_Y)}%`,
              width: 40,
              height: 32,
              transform: "translate(-50%, -50%)",
              background: glowStep > i ? "#7CB56B" : "#FFFDF5",
              border: "3px solid #1B5E20",
              zIndex: 15,
              animation: chipGlow(i),
            }}
            aria-hidden
          >
            <span className="block text-center text-[13px] font-black leading-[24px]" style={{ color: glowStep > i ? "#FFFDF5" : "#1B5E20" }} dir="ltr">
              {ch}
            </span>
          </div>
        );
      })}

      {/* draggable beads */}
      {beads.map((b, i) =>
        b.in ? null : (
          <button
            key={`bd${i}`}
            type="button"
            onPointerDown={(e) => onBeadDown(i, e)}
            onPointerMove={onBeadMove}
            onPointerUp={() => onBeadUp(i)}
            onPointerCancel={() => onBeadUp(i)}
            disabled={frozen}
            aria-label={fa ? `مهرهٔ ${b.ch}` : `bead ${b.ch}`}
            className="absolute block rounded-full border-0 p-0 transition-transform active:scale-105"
            style={{
              left: `${pctX(b.x)}%`,
              top: `${pctY(b.y)}%`,
              width: 38,
              height: 38,
              transform: "translate(-50%, -50%)",
              background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 72%)",
              border: "3px solid #C9A227",
              boxShadow: "0 3px 0 #a97f1c",
              zIndex: activeRef.current?.i === i ? 30 : 22,
              cursor: frozen ? "default" : "grab",
              touchAction: "none",
            }}
          >
            <span className="block text-center text-[14px] font-black leading-[30px]" style={{ color: "#5d4700" }} dir="ltr">
              {b.ch}
            </span>
          </button>
        )
      )}
      {/* snapped bead shown in the socket */}
      {beads.map((b, i) =>
        b.in ? (
          <div key={`in${i}`} className="pointer-events-none absolute rounded-full" style={{ left: `${pctX(b.x)}%`, top: `${pctY(b.y)}%`, width: 38, height: 38, transform: "translate(-50%, -50%)", background: "radial-gradient(circle at 34% 30%, #FFE792, #E0A62B 72%)", border: "3px solid #2E7D32", zIndex: 20, animation: celebrate ? undefined : "l542-bounce .4s ease both" }} aria-hidden>
            <span className="block text-center text-[14px] font-black leading-[30px]" style={{ color: "#5d4700" }} dir="ltr">
              {b.ch}
            </span>
          </div>
        ) : null
      )}

      {/* tray label */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(250)}%`, top: `${pctY(340)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-2.5 py-0.5 text-[9px] font-black" style={{ background: "#1B5E20", color: "#FFFDF5" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "مهره‌های آزاد" : "loose beads"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "86%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#2E5B33]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "مهرهٔ I را گذاشتم؛ زنجیرهٔ F تا J کامل شد!"
              : "The bead I completed the chain F→J!"
            : fa
              ? "مهرهٔ درست را بکش و در جای خالی بگذار."
              : "Drag the right bead into the empty socket."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "زنجیره کامل شد!" : "Chain complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
