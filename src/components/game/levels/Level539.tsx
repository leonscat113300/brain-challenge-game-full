"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 539 — The Tilted Table («میزِ کج»). DOCX:                       */
/* «یک لیوان آب روی میز است؛ چگونه آب را بدون لمس لیوان بیرون می‌آوری؟» */
/* Solution: tilt the table — the glass slides off and the water spills.*/
/* Mechanic: Table-Tilt Slide Spill (medium). Trap Hall.               */
/* SCENE: a plank table with a glass of water near its right end; a    */
/* pull-handle under the plank center. Table rotates around its left   */
/* leg base as the player drags DOWN; the glass slides downhill along  */
/* the tilted plank (screen-space math), past the edge.                */
/* INTERACTION: drag anywhere on the table zone downward. Dragging the */
/* GLASS itself = mistake («لیوان را لمس نکن!»). At tilt ≥12° the      */
/* glass tips off the edge, water splashes out, puddle forms.          */
/* WIN: splash → banner «آب ریخته شد!» + confetti.                     */
/* hintPulse: the pull-handle. DIFFERS from every drag level: you      */
/* move the ENVIRONMENT, never the object — new mechanism.             */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

const PIVOT = { x: 270, y: 392 };
const FALL_TILT = 12;
const MAX_TILT = 14;

export default function Level539({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [tilt, setTilt] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [fall, setFall] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const dragRef = useRef<{ y0: number; t0: number } | null>(null);
  const fallRef = useRef(solved);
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

  function triggerFall(t: number) {
    if (fallRef.current) return;
    fallRef.current = true;
    setTilt(Math.max(t, FALL_TILT));
    setFall(true);
    sfx.whoosh();
    if (!solved) onProgress(0.6);
    timers.current.push(window.setTimeout(() => sfx.pop(), 500));
    timers.current.push(
      window.setTimeout(() => {
        sfx.pop();
        win();
      }, 1600)
    );
  }

  function onDown(e: React.PointerEvent) {
    if (solved || celebrate || fall) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { y0: e.clientY, t0: tilt };
    setDragging(true);
    sfx.tick();
  }

  function onMove(e: React.PointerEvent) {
    if (!dragRef.current || fall) return;
    const t = Math.max(0, Math.min(MAX_TILT, dragRef.current.t0 + (e.clientY - dragRef.current.y0) / 3.5));
    setTilt(t);
    if (t >= FALL_TILT) triggerFall(t);
  }

  function onUp() {
    dragRef.current = null;
    setDragging(false);
  }

  /* glass slide math: contact point of glass base on the tilted plank */
  const rad = (tilt * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  const gx = fall ? 662 : 560 + tilt * 8.5;
  const lx = gx - PIVOT.x;
  const ly = 248 - PIVOT.y;
  const gsx = PIVOT.x + lx * cs - ly * sn;
  const gsy = PIVOT.y + lx * sn + ly * cs;

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen && !fall;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l539-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l539-fall { 0% { transform: translate(0,0) rotate(0deg); } 55% { transform: translate(34px, 27px) rotate(74deg); } 72% { transform: translate(36px, 30px) rotate(74deg); } 100% { transform: translate(36px, 30px) rotate(74deg); } }
        @keyframes l539-drop { 0% { opacity: 0; transform: translate(0,-8px); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(14px, 26px); } }
        @keyframes l539-puddle { 0% { opacity: 0; transform: scale(.3); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes l539-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* floor */}
          <rect x="30" y="392" width="840" height="40" rx="12" fill="#CFE6D2" stroke="#7BAF80" strokeWidth="4" />
          <path d="M 120 350 q 14 -10 28 0" fill="none" stroke="#B5CFB8" strokeWidth="3" />
          <path d="M 780 344 q 14 -10 28 0" fill="none" stroke="#B5CFB8" strokeWidth="3" />
          {/* puddle after spill */}
          {fall && <ellipse cx="712" cy="400" rx="52" ry="9" fill="#8FC7E8" opacity="0.85" style={{ transformOrigin: "712px 400px", animation: "l539-puddle .6s .5s ease both" }} />}
        </svg>
      </div>

      {/* the table (rotates around left leg base) */}
      <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 14 }} aria-hidden>
        <g transform={`rotate(${tilt} ${PIVOT.x} ${PIVOT.y})`} style={{ transition: dragging ? "none" : "transform .25s ease-out" }}>
          {/* plank */}
          <rect x="250" y="246" width="400" height="16" rx="8" fill="#C9924E" stroke="#8C5A2B" strokeWidth="4" />
          {/* legs */}
          <rect x="272" y="262" width="16" height="130" rx="5" fill="#B27E3E" stroke="#8C5A2B" strokeWidth="4" />
          <rect x="612" y="262" width="16" height="130" rx="5" fill="#B27E3E" stroke="#8C5A2B" strokeWidth="4" />
          {/* pull handle under plank center */}
          <line x1="450" y1="262" x2="450" y2="278" stroke="#35604B" strokeWidth="6" strokeLinecap="round" />
          <circle cx="450" cy="286" r="13" fill="#7CB56B" stroke="#1B5E20" strokeWidth="4" />
        </g>
        {/* droplets during fall */}
        {fall && !frozen && (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={`dr${i}`} cx={690 + i * 9} cy={352} r={4.5} fill="#8FC7E8" stroke="#5E9EC4" strokeWidth="1.6" style={{ animation: `l539-drop .7s ${0.25 + i * 0.08}s ease-in both` }} />
            ))}
          </>
        )}
      </svg>

      {/* the glass (screen-space, slides along plank) */}
      <div className="absolute" style={{ left: `${pctX(gsx)}%`, top: `${pctY(gsy)}%`, width: 30, zIndex: fall ? 20 : 22 }} aria-hidden>
        <div style={{ transform: fall ? undefined : `rotate(${tilt}deg)`, transformOrigin: "50% 100%", animation: fall ? "l539-fall .9s cubic-bezier(.45,0,.55,1) both" : undefined }}>
          <svg viewBox="0 0 44 60" className="block w-full" style={{ height: 40 }}>
            <path d="M 4 2 L 40 2 L 36 56 Q 35 58 32 58 L 12 58 Q 9 58 8 56 Z" fill="#EAF6FC" opacity="0.9" stroke="#7BAF80" strokeWidth="3" />
            {!fall && <path d="M 8 18 L 36 18 L 33.5 54 Q 33 56 31 56 L 13 56 Q 11 56 10.5 54 Z" fill="#8FC7E8" opacity="0.92" />}
          </svg>
        </div>
      </div>

      {/* glass tap catcher (mistake) */}
      {!frozen && !fall && (
        <button
          type="button"
          onClick={() => wrong({ fa: "لیوان را لمس نکن! میز را کج کن.", en: "Don't touch the glass! Tilt the table instead." })}
          aria-label={fa ? "لیوان آب" : "glass of water"}
          className="absolute border-0 bg-transparent p-0"
          style={{ left: `${pctX(gsx)}%`, top: `${pctY(gsy)}%`, width: 44, height: 44, transform: "translate(-50%, -100%)", zIndex: 24, cursor: "not-allowed" }}
        />
      )}

      {/* tilt drag overlay */}
      {!frozen && !fall && (
        <div
          className="absolute"
          style={{ left: `${pctX(230)}%`, top: `${pctY(180)}%`, width: `${pctX(720) - pctX(230)}%`, height: `${pctY(410) - pctY(180)}%`, zIndex: 16, cursor: "grab", touchAction: "none" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="slider"
          aria-label={fa ? "دستگیرهٔ کج‌کردن میز" : "table tilt handle"}
          aria-valuenow={Math.round(tilt)}
        />
      )}

      {/* tilt meter */}
      {!frozen && !fall && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(160)}%`, top: `${pctY(120)}%`, transform: "translate(-50%, -50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #1B5E20", color: "#1B5E20" }} dir="ltr">
            {fa ? `${num(Math.round(tilt * 4), "fa")}°` : `${Math.round(tilt * 4)}°`}
          </span>
        </div>
      )}

      {/* handle hint arrow */}
      {!frozen && !fall && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(330)}%`, transform: "translate(-50%, -50%)", zIndex: 18, animation: hl ? "l539-hint 1.1s ease-in-out infinite" : undefined }} aria-hidden>
          <svg viewBox="0 0 24 24" className="w-6">
            <path d="M 12 4 v 13 M 6 12 l 6 7 6 -7" fill="none" stroke="#35604B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "آب را بدون لمس لیوان، از لیوان بیرون بیاور!" : "Spill the water without touching the glass!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "20%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "میز را کج کردم؛ لیوان سر خورد و آب ریخت!"
              : "I tilted the table; the glass slid off and spilled!"
            : fa
              ? "دستگیرهٔ زیر میز را بگیر و به پایین بکش."
              : "Grab the handle under the table and pull down."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "بدون لمس لیوان!" : "Not a single touch!"}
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
