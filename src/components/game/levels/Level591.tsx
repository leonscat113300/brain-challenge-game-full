"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 591 — Two-Handle Pinch-Zoom Reveal. DOCX (591):               */
/* «استاد تصویری را به‌صورت تار نمایش می‌دهد؛ آن را واضح کن.»           */
/* solution: «دو انگشت را روی تصویر باز کن تا بزرگ‌نمایی شود.»         */
/* Mechanic: Two-Handle Pinch-Zoom Reveal (medium).                    */
/* SCENE: a gallery wall. A large ornate gold frame holds the master's */
/* cat portrait — heavily BLURRED. Two golden fingertip handles sit on */
/* the picture's left and right edges. Dragging the two handles APART  */
/* (the desktop/touch equivalent of a two-finger pinch-out) de-blurs   */
/* and enlarges the painting in three stages: blur 7 → 4.5 → 2 → 0 px  */
/* with a growing zoom. Pulling handles inward → toast «انگشت‌ها را    */
/* از هم باز کن!» + handles shake. Fully clear (stage 3) → the cat     */
/* winks, sparkles burst → win. A 3-star zoom meter tracks progress.   */
/* On touch devices both handles support multi-pointer natively via    */
/* pointer events. hintPulse: both handles (l591-hint).                */
/* DIFFERS from L304 proximity-glow drag and L551 photo enlarge pick:  */
/* a two-sided SPREAD gesture drives zoom stages.                      */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#E0A62B", "#FFD154", "#E8A8B8"];

const PX0 = 170;
const PY0 = 92;
const PW = 560;
const PH = 300;

const STAGE_GAP = [0, 42, 54, 66]; // gap % thresholds (of painting width)
const BLUR = [7, 4.5, 2, 0];
const SCALE = [1, 1.09, 1.19, 1.32];

const IN_TOAST = { fa: "انگشت‌ها را از هم باز کن!", en: "Spread your fingers apart!" };

function CatPainting({ clear }: { clear: boolean }) {
  return (
    <svg viewBox="0 0 560 300" width="100%" height="100%" style={{ display: "block" }} aria-hidden>
      {/* room bg inside painting */}
      <rect x="0" y="0" width="560" height="300" fill="#F7E8D0" />
      <rect x="0" y="228" width="560" height="72" fill="#E0C9A8" />
      {/* striped wallpaper */}
      {Array.from({ length: 9 }, (_, k) => (
        <rect key={`wp${k}`} x={20 + k * 60} y="0" width="18" height="228" fill="#F2D9B8" opacity="0.8" />
      ))}
      {/* cushion */}
      <ellipse cx="280" cy="252" rx="150" ry="34" fill="#B0525F" stroke="#7A3026" strokeWidth="5" />
      <ellipse cx="280" cy="238" rx="140" ry="30" fill="#C25E6C" stroke="#7A3026" strokeWidth="4" />
      {/* cat body */}
      <ellipse cx="280" cy="176" rx="92" ry="74" fill="#F2A65A" stroke="#C97B1D" strokeWidth="5" />
      <ellipse cx="280" cy="196" rx="60" ry="46" fill="#FBE3C2" />
      {/* tail */}
      <path d="M368,196 Q420,180 408,128 Q400,100 372,110" fill="none" stroke="#C97B1D" strokeWidth="16" strokeLinecap="round" />
      <path d="M368,196 Q420,180 408,128" fill="none" stroke="#F2A65A" strokeWidth="9" strokeLinecap="round" />
      {/* head */}
      <circle cx="280" cy="106" r="56" fill="#F2A65A" stroke="#C97B1D" strokeWidth="5" />
      <path d="M238,72 L228,34 L262,56 Z" fill="#F2A65A" stroke="#C97B1D" strokeWidth="4" strokeLinejoin="round" />
      <path d="M322,72 L332,34 L298,56 Z" fill="#F2A65A" stroke="#C97B1D" strokeWidth="4" strokeLinejoin="round" />
      <path d="M240,64 L236,46 L254,58 Z" fill="#E8A8B8" />
      <path d="M320,64 L324,46 L306,58 Z" fill="#E8A8B8" />
      {/* stripes */}
      <path d="M250,58 Q256,44 268,40 M290,38 Q296,52 288,62 M310,56 Q304,44 296,42" fill="none" stroke="#C97B1D" strokeWidth="6" strokeLinecap="round" />
      {/* eyes — wink when clear */}
      {clear ? (
        <>
          <circle cx="258" cy="102" r="10" fill="#FFFDF5" stroke="#C97B1D" strokeWidth="3" />
          <circle cx="258" cy="104" r="4.5" fill="#3E2A1E" />
          <path d="M292,102 Q302,94 312,102" fill="none" stroke="#3E2A1E" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="258" cy="102" r="10" fill="#FFFDF5" stroke="#C97B1D" strokeWidth="3" />
          <circle cx="258" cy="104" r="4.5" fill="#3E2A1E" />
          <circle cx="302" cy="102" r="10" fill="#FFFDF5" stroke="#C97B1D" strokeWidth="3" />
          <circle cx="302" cy="104" r="4.5" fill="#3E2A1E" />
        </>
      )}
      <path d="M270,124 L280,132 L290,124" fill="#E57373" stroke="#C97B1D" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M276,132 Q280,136 284,132" fill="none" stroke="#C97B1D" strokeWidth="2.5" strokeLinecap="round" />
      {/* whiskers */}
      <path d="M226,116 L192,110 M228,124 L196,124" stroke="#C97B1D" strokeWidth="3" strokeLinecap="round" />
      <path d="M334,116 L368,110 M332,124 L364,124" stroke="#C97B1D" strokeWidth="3" strokeLinecap="round" />
      {/* crown */}
      <path d="M246,52 L258,28 L274,44 L280,18 L286,44 L302,28 L314,52 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
      <rect x="248" y="50" width="64" height="10" rx="4" fill="#E0A62B" stroke="#C9A227" strokeWidth="2" />
      <circle cx="280" cy="30" r="4" fill="#E57373" />
      {/* paws */}
      <ellipse cx="232" cy="238" rx="26" ry="14" fill="#F2A65A" stroke="#C97B1D" strokeWidth="4" />
      <ellipse cx="328" cy="238" rx="26" ry="14" fill="#F2A65A" stroke="#C97B1D" strokeWidth="4" />
      {/* hearts when clear */}
      {clear && (
        <g>
          <path d="M108,84 c-6,-8 -18,-4 -14,6 c3,7 14,12 14,12 c0,0 11,-5 14,-12 c4,-10 -8,-14 -14,-6" fill="#E57373" opacity="0.9" />
          <path d="M452,70 c-5,-7 -15,-3 -11,5 c2,6 11,10 11,10 c0,0 9,-4 11,-10 c4,-8 -6,-12 -11,-5" fill="#E8A8B8" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}

export default function Level591({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [stage, setStage] = useState(0);
  const [hx1, setHx1] = useState(36); // left handle, % of painting width
  const [hx2, setHx2] = useState(64); // right handle
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [hShake, setHShake] = useState(false);
  const paintRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: number; which: 0 | 1; startX: number; baseX: number; shrank: boolean } | null>(null);
  const stageRef = useRef(0);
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
    setHShake(true);
    timers.current.push(window.setTimeout(() => {
      setToast(null);
      setHShake(false);
    }, 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.chime();
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function setStageUp(s: number) {
    if (s <= stageRef.current) return;
    stageRef.current = s;
    setStage(s);
    if (s === 3) {
      sfx.pop();
      timers.current.push(window.setTimeout(() => win(), 650));
    } else {
      sfx.tick();
      onProgress(s === 1 ? 0.34 : 0.67);
    }
  }

  function onDown(e: React.PointerEvent, which: 0 | 1) {
    if (solved || celebrate || stage >= 3) return;
    const rect = paintRef.current?.getBoundingClientRect();
    if (!rect) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      id: e.pointerId,
      which,
      startX: e.clientX,
      baseX: which === 0 ? hx1 : hx2,
      shrank: false,
    };
    sfx.tick();
  }

  function onMove(e: React.PointerEvent) {
    const d = dragRef.current;
    const rect = paintRef.current?.getBoundingClientRect();
    if (!d || !rect || d.id !== e.pointerId) return;
    const deltaPct = ((e.clientX - d.startX) / rect.width) * 100;
    let nx = Math.min(94, Math.max(6, d.baseX + deltaPct));
    // prevent handles from crossing
    if (d.which === 0) nx = Math.min(nx, hx2 - 12);
    else nx = Math.max(nx, hx1 + 12);
    if (d.which === 0) setHx1(nx);
    else setHx2(nx);
    const gap = Math.abs((d.which === 0 ? nx : hx1) - (d.which === 0 ? hx2 : nx));
    const need = STAGE_GAP[stageRef.current + 1];
    if (gap < need - 9 && !d.shrank) {
      d.shrank = true;
      wrong(IN_TOAST);
    }
    if (gap >= need && stageRef.current < 3) {
      setStageUp(stageRef.current + 1);
    }
  }

  function onUp(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen && stage < 3;
  const gap = Math.abs(hx2 - hx1);
  const meterStage = gap >= STAGE_GAP[3] ? 3 : gap >= STAGE_GAP[2] ? 2 : gap >= STAGE_GAP[1] ? 1 : 0;

  const handleStyle = (which: 0 | 1): React.CSSProperties => ({
    position: "absolute",
    top: "50%",
    left: `${which === 0 ? hx1 : hx2}%`,
    width: 54,
    height: 54,
    transform: "translate(-50%, -50%)",
    zIndex: 30,
    cursor: frozen || stage >= 3 ? "default" : "grab",
    touchAction: "none",
    animation: hl ? "l591-hint 1.1s ease-in-out infinite" : hShake ? "l591-shake .5s ease both" : undefined,
    borderRadius: 999,
    background: "#FFD154",
    border: "4px solid #E0A62B",
    boxShadow: "0 3px 0 rgba(0,0,0,.28)",
  });

  return (
    <Scene bg="#4E3B33">
      <style>{`
        @keyframes l591-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 20px #FFD154; } }
        @keyframes l591-shake { 0%,100% { margin-left: 0; } 25% { margin-left: -8px; } 75% { margin-left: 8px; } }
        @keyframes l591-spark { 0%,100% { opacity: .2; transform: scale(1) rotate(0deg); } 50% { opacity: 1; transform: scale(1.3) rotate(18deg); } }
        @keyframes l591-glow { 0%,100% { opacity: .3; } 50% { opacity: .8; } }
        @keyframes l591-pop { 0% { transform: scale(0); } 70% { transform: scale(1.3); } 100% { transform: scale(1); } }
      `}</style>

      {/* gallery backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#5D493F" stroke="#8E3B46" strokeWidth="7" />
          {/* wainscot */}
          <rect x="20" y="396" width="860" height="44" rx="10" fill="#3E2E26" />
          {/* other little frames on the wall */}
          <rect x="52" y="60" width="70" height="90" rx="8" fill="#8C5A2B" stroke="#E0A62B" strokeWidth="4" />
          <rect x="64" y="76" width="46" height="58" rx="4" fill="#DFF0E2" />
          <rect x="778" y="70" width="70" height="86" rx="8" fill="#8C5A2B" stroke="#E0A62B" strokeWidth="4" />
          <rect x="790" y="84" width="46" height="58" rx="4" fill="#F2C4D0" />
          {/* glow when clear */}
          {stage >= 3 && <rect x={PX0 - 16} y={PY0 - 16} width={PW + 32} height={PH + 32} rx="24" fill="#FFD154" opacity="0.25" style={{ animation: "l591-glow 1.1s ease-in-out infinite" }} />}
        </svg>
      </div>

      {/* painting frame */}
      <div
        className="absolute overflow-hidden rounded-2xl"
        ref={paintRef}
        style={{
          left: `${pctX(PX0)}%`,
          top: `${pctY(PY0)}%`,
          width: `${(PW / 900) * 96}%`,
          height: `${(PH / 460) * 82}%`,
          border: "8px solid #E0A62B",
          boxShadow: "0 6px 0 rgba(0,0,0,.3), inset 0 0 0 6px #8C5A2B",
          background: "#F7E8D0",
          zIndex: 20,
        }}
      >
        {/* blurred, scaled art */}
        <div
          className="h-full w-full transition-all duration-500"
          style={{ filter: `blur(${BLUR[stage]}px)`, transform: `scale(${SCALE[stage]})` }}
        >
          <CatPainting clear={stage >= 3} />
        </div>
        {/* stage label while blurry */}
        {stage < 3 && (
          <div className="pointer-events-none absolute flex justify-center" style={{ left: 0, right: 0, bottom: 6 }}>
            <span className="rounded-full px-2.5 py-0.5 text-[10px] font-black" style={{ background: "rgba(255,253,245,.9)", border: "2px solid #C9A227", color: "#6d5200" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(stage, "fa")}/۳ واضح شده` : `${stage}/3 sharp`}
            </span>
          </div>
        )}
      </div>

      {/* nameplate */}
      <div className="absolute flex justify-center" style={{ left: 0, right: 0, top: `${pctY(404)}%`, zIndex: 22 }}>
        <span className="rounded-md px-3 py-1 text-[11px] font-black" style={{ background: "#E0A62B", border: "2px solid #8C5A2B", color: "#3A2A12", boxShadow: "0 2px 0 rgba(0,0,0,.25)" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "«گربهٔ استاد» — اثر ناشناخته" : "“The Master's Cat” — unknown artist"}
        </span>
      </div>

      {/* two fingertip handles */}
      <div style={handleStyle(0)} onPointerDown={(e) => onDown(e, 0)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="slider" aria-label={fa ? "دستهٔ چپ" : "left handle"} aria-valuenow={Math.round(hx1)}>
        <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden>
          <circle cx="20" cy="20" r="13" fill="none" stroke="#C9A227" strokeWidth="3" />
          <path d="M20,9 a11,11 0 0 1 11,11 M20,14 a6,6 0 0 1 6,6 M20,20 a3,3 0 0 1 3,3" fill="none" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="27" r="2.4" fill="#FFFDF5" />
        </svg>
      </div>
      <div style={handleStyle(1)} onPointerDown={(e) => onDown(e, 1)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="slider" aria-label={fa ? "دستهٔ راست" : "right handle"} aria-valuenow={Math.round(hx2)}>
        <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden>
          <circle cx="20" cy="20" r="13" fill="none" stroke="#C9A227" strokeWidth="3" />
          <path d="M20,31 a11,11 0 0 1 -11,-11 M20,26 a6,6 0 0 1 -6,-6 M20,20 a3,3 0 0 1 -3,-3" fill="none" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="13" r="2.4" fill="#FFFDF5" />
        </svg>
      </div>

      {/* zoom meter */}
      <div className="absolute flex items-center justify-center gap-1.5" style={{ left: 0, right: 0, top: `${pctY(430)}%`, zIndex: 22 }} aria-hidden>
        {[0, 1, 2].map((k) => (
          <svg key={`mt${k}`} viewBox="0 0 24 24" width="22" height="22" style={{ opacity: meterStage > k ? 1 : 0.3 }}>
            <path d="M12,2 L14.9,9.2 L22.5,9.6 L16.6,14.4 L18.6,21.6 L12,17.4 L5.4,21.6 L7.4,14.4 L1.5,9.6 L9.1,9.2 Z" fill={meterStage > k ? "#FFD154" : "#B8A88C"} stroke="#C9A227" strokeWidth="1.6" />
          </svg>
        ))}
        <span className="text-[10px] font-black" style={{ color: "#F3DFBC" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "بزرگ‌نمایی" : "zoom"}
        </span>
      </div>

      {/* sparkle burst when clear */}
      {stage >= 3 &&
        [0, 1, 2, 3, 4].map((k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute" style={{ left: `${22 + k * 13}%`, top: k % 2 ? "10%" : "16%", width: "2.8%", zIndex: 32, animation: `l591-spark 1s ${k * 0.12}s ease-in-out infinite` }} aria-hidden>
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* clear pop chip */}
      {stage >= 3 && !celebrate && (
        <div className="pointer-events-none absolute z-40" style={{ left: 0, right: 0, top: "5%", margin: "0 auto", width: "fit-content", animation: "l591-pop .5s ease both" }} aria-hidden>
          <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "تصویر کاملاً واضح شد!" : "The picture is perfectly clear!"}
          </span>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "گربهٔ استاد با تاج طلایی‌اش شکلک زد!"
              : "The master's cat winked from behind its golden crown!"
            : fa
              ? "دو دستگیرهٔ طلایی را مثل دو انگشت از هم باز کن تا تصویر تار واضح و بزرگ شود."
              : "Spread the two golden handles apart like two fingers to sharpen and enlarge the blurry painting."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راز تابلوی تار آشکار شد!" : "The blurry painting's secret is revealed!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
