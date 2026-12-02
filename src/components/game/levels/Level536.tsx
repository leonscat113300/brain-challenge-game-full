"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 536 — The Upside-Down Box («جعبهٔ وارونه»). DOCX:               */
/* «یک توپ در جعبه‌ای بسته قرار دارد؛ بدون باز کردن در آن را خارج کن.»  */
/* Solution: flip the box upside down; mid-flip the ball drops out of  */
/* the bottom slit. The door never opens.                              */
/* Mechanic: Drag-Rotate Box Flip (easy). Trap Hall.                   */
/* SCENE: cardboard box on the floor; closed door with tag «بسته»,     */
/* a slit on the bottom face and a porthole showing the ball inside;   */
/* drag knob with a down-arrow beside the box.                         */
/* INTERACTION: drag the knob downward → box rotates clockwise around  */
/* its center while arcing upward (0..170°). Past 100° the ball slips  */
/* out of the slit and bounces on the floor (progress 0.7). On release */
/* ≥95° → snap-flip to 180°; otherwise the box springs back.           */
/* Tapping the door itself = mistake reminder (door stays shut).       */
/* WIN: ball on the floor → banner «توپ آزاد شد!» + confetti.          */
/* hintPulse: the drag knob.                                           */
/* DIFFERS from the old Flip & Shake level: continuous drag-rotation   */
/* with gravity release — new mechanism.                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#1B5E20", "#FFD154", "#F48FB1", "#7CB56B"];

/* box geometry in scene coords */
const BOX = { x: 400, y: 200, w: 190, h: 150 }; /* top-left + size */
const FLOOR_Y = 392; /* floor top in scene coords */
const EXIT_ANGLE = 100; /* ball slips out past this tilt */

export default function Level536({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [ballOut, setBallOut] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const dragRef = useRef<{ y0: number; a0: number } | null>(null);
  const ballOutRef = useRef(solved);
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

  function releaseBall() {
    if (ballOutRef.current) return;
    ballOutRef.current = true;
    setBallOut(true);
    sfx.pop();
    if (!solved) onProgress(0.7);
    timers.current.push(
      window.setTimeout(() => {
        sfx.pop();
        win();
      }, 1500)
    );
  }

  function onKnobDown(e: React.PointerEvent) {
    if (solved || celebrate || flipping || ballOut) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { y0: e.clientY, a0: angle };
    setDragging(true);
    sfx.tick();
  }

  function onKnobMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const a = Math.max(0, Math.min(170, dragRef.current.a0 + (e.clientY - dragRef.current.y0) / 2.6));
    const prev = angle;
    setAngle(a);
    if (Math.floor(a / 55) > Math.floor(prev / 55)) sfx.tick();
    if (a >= EXIT_ANGLE) releaseBall();
  }

  function onKnobUp() {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (angle >= 95) {
      setFlipping(true);
      setAngle(180);
      sfx.whoosh();
    } else if (angle > 8) {
      setFlipping(true);
      setAngle(0);
      sfx.whoosh();
      timers.current.push(window.setTimeout(() => setFlipping(false), 620));
    }
  }

  function tapDoor() {
    if (solved || celebrate || flipping || ballOut) return;
    wrong({
      fa: "در بسته است و باز نمی‌شود! راه دیگری پیدا کن.",
      en: "The door is shut and will not open — find another way!",
    });
  }

  const frozen = solved || celebrate;
  const lift = Math.sin((angle * Math.PI) / 180) * 34;
  const hlKnob = hintPulse > 0 && !frozen && !ballOut && !flipping;

  return (
    <Scene bg="#E6F2E6">
      <style>{`
        @keyframes l536-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l536-drop { 0% { transform: translate(-50%, calc(-50% - 96px)); } 52% { transform: translate(-50%, -50%); } 68% { transform: translate(-50%, calc(-50% - 15px)); } 82% { transform: translate(-50%, -50%); } 91% { transform: translate(-50%, calc(-50% - 6px)); } 100% { transform: translate(-50%, -50%); } }
        @keyframes l536-glow { 0%,100% { filter: drop-shadow(0 0 5px #7CB56B); } 50% { filter: drop-shadow(0 0 15px #7CB56B); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#E6F2E6" stroke="#7BAF80" strokeWidth="7" />
          {/* floor */}
          <rect x="30" y={FLOOR_Y} width="840" height="40" rx="12" fill="#CFE6D2" stroke="#7BAF80" strokeWidth="4" />
          <path d="M 140 344 q 14 -10 28 0" fill="none" stroke="#B5CFB8" strokeWidth="3" />
          <path d="M 700 354 q 14 -10 28 0" fill="none" stroke="#B5CFB8" strokeWidth="3" />
        </svg>
      </div>

      {/* the ball */}
      {!ballOut ? (
        /* inside the porthole */
        <div className="pointer-events-none absolute" style={{ left: `${pctX(BOX.x + BOX.w - 46)}%`, top: `${pctY(BOX.y + 56)}%`, transform: "translate(-50%, -50%)", zIndex: 17 }} aria-hidden>
          <div className="rounded-full" style={{ width: 34, height: 34, background: "radial-gradient(circle at 34% 30%, #FFB84D, #E07A2F 70%)", border: "3px solid #B25B1B" }} />
        </div>
      ) : (
        /* dropped and bouncing on the floor, left of the box */
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(BOX.x - 56)}%`,
            top: `${pctY(FLOOR_Y - 4)}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            animation: celebrate ? undefined : "l536-drop .95s cubic-bezier(.45,0,.55,1) both",
          }}
          aria-hidden
        >
          <div className="rounded-full" style={{ width: 40, height: 40, background: "radial-gradient(circle at 34% 30%, #FFB84D, #E07A2F 70%)", border: "3px solid #B25B1B", boxShadow: celebrate ? "0 0 14px #7CB56B" : undefined }} />
        </div>
      )}

      {/* the box (center-pivot rotation with lift arc) */}
      <div
        className="absolute"
        style={{
          left: `${pctX(BOX.x)}%`,
          top: `${pctY(BOX.y)}%`,
          width: `${((BOX.w / 900) * 96).toFixed(2)}%`,
          aspectRatio: `${BOX.w} / ${BOX.h}`,
          transform: `translateY(${-lift}px) rotate(${angle}deg)`,
          transition: dragging ? "none" : "transform .58s cubic-bezier(.34,1.3,.64,1)",
          zIndex: 18,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 190 150" className="block h-full w-full">
          {/* body */}
          <rect x="4" y="6" width="182" height="140" rx="10" fill="#E8B26B" stroke="#A9743C" strokeWidth="5" />
          {/* tape lines */}
          <line x1="4" y1="34" x2="186" y2="34" stroke="#D9A055" strokeWidth="4" />
          <line x1="95" y1="6" x2="95" y2="34" stroke="#D9A055" strokeWidth="4" />
          {/* porthole */}
          <circle cx="150" cy="58" r="22" fill="#5D4037" stroke="#A9743C" strokeWidth="4" />
          {!ballOut && <circle cx="150" cy="58" r="13" fill="#FFB84D" stroke="#B25B1B" strokeWidth="3" />}
          {/* door (closed!) */}
          <rect x="18" y="48" width="70" height="88" rx="8" fill="#D99B4E" stroke="#A9743C" strokeWidth="5" />
          <circle cx="78" cy="94" r="6" fill="#8a5a26" />
          {/* bottom slit */}
          <rect x="26" y="136" width="110" height="7" rx="3.5" fill="#5D4037" />
        </svg>
        {/* door tap catcher */}
        {!frozen && !ballOut && (
          <button type="button" onClick={tapDoor} aria-label={fa ? "در جعبه" : "box door"} className="absolute border-0 bg-transparent p-0" style={{ left: "9.5%", top: "32%", width: "37%", height: "59%", cursor: "pointer" }} />
        )}
        {/* «بسته» tag */}
        <div className="pointer-events-none absolute" style={{ left: "18%", top: "2%" }} aria-hidden>
          <span className="block rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#FFF3CD", border: "2px solid #C9A227", color: "#7a5c00", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "بسته!" : "shut!"}
          </span>
        </div>
      </div>

      {/* drag knob */}
      {!frozen && !ballOut && (
        <div
          className="absolute"
          style={{ left: `${pctX(BOX.x + BOX.w + 58)}%`, top: `${pctY(BOX.y + BOX.h / 2 + 26)}%`, transform: "translate(-50%, -50%)", zIndex: 22, touchAction: "none", cursor: "grab", animation: hlKnob ? "l536-hint 1.1s ease-in-out infinite" : undefined }}
          onPointerDown={onKnobDown}
          onPointerMove={onKnobMove}
          onPointerUp={onKnobUp}
          onPointerCancel={onKnobUp}
          role="slider"
          aria-label={fa ? "دستگیرهٔ چرخش جعبه" : "box rotation handle"}
          aria-valuenow={Math.round(angle)}
        >
          <div className="flex flex-col items-center rounded-full" style={{ width: 64, height: 64, background: "radial-gradient(circle at 34% 30%, #9FE0A8, #35604B 72%)", border: "4px solid #1B5E20", boxShadow: "0 4px 0 #103a13" }}>
            <svg viewBox="0 0 24 24" className="mt-1 w-7" aria-hidden>
              <path d="M 12 4 v 13 M 6 12 l 6 7 6 -7" fill="none" stroke="#FFFDF5" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[9px] font-black" style={{ color: "#D9F2DC" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "بکش" : "drag"}
            </span>
          </div>
        </div>
      )}

      {/* angle meter */}
      {!frozen && !ballOut && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(200)}%`, top: `${pctY(120)}%`, transform: "translate(-50%, -50%)", zIndex: 16, whiteSpace: "nowrap" }} role="status">
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF5", border: "3px solid #1B5E20", color: "#1B5E20" }} dir="ltr">
            {fa ? `${num(Math.round(angle), "fa")}°` : `${Math.round(angle)}°`}
          </span>
        </div>
      )}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "5.5%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #1B5E20", color: "#1B5E20" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "توپ را بدون باز کردن در، از جعبه بیرون بیاور!" : "Get the ball out without opening the door!"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "88%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "جعبه را وارونه کردم؛ توپ از شکاف بیرون افتاد!"
              : "I flipped the box; the ball dropped from the slit!"
            : fa
              ? "دستگیره را بگیر و جعبه را تا آخر بچرخان."
              : "Grab the handle and rotate the box all the way."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "توپ آزاد شد!" : "The ball is free!"}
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
