"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Shadow Twins («دوقلوهای سایه‌دار»). DOCX:                */
/* «دو نسخه از یک شخصیت وجود دارد؛ کدام واقعی است؟» / "Two copies of   */
/* one character exist; which one is real?"                            */
/* Mechanic: Lamp-Drag Shadow Physics Check (medium). Soft red-pink    */
/* space room on #FBE7E7, world color #C62828.                         */
/* SCENE: two IDENTICAL cute characters side by side (330,260) and     */
/* (570,260) w 14%. A wall lamp on the LEFT wall (140,150) that is     */
/* DRAGGABLE vertically (y 90..210) via useDragMove; a warm light      */
/* cone follows the lamp. Each clone casts an elongated ellipse shadow */
/* on the floor pointing AWAY from the lamp horizontally.              */
/* CORE MECHANIC: the RIGHT clone's shadow lengthens/tilts in real     */
/* time from the lampY state (higher lamp → longer shadow), while the  */
/* LEFT clone's shadow stays FROZEN at fixed values — that is the tell.*/ /* INTERACTION: tap the RIGHT clone → its shadow flashes green, badge  */
/* «او واقعی بود! ✨» + confetti → onSolved. Tap the LEFT clone →      */
/* mistake «سایهٔ او به چراغ واکنش نشان نداد!» + a sad shake. Tapping  */
/* the lamp itself does nothing special.                               */
/* MISTAKE PATHS: tapping the frozen-shadow (left) clone.              */
/* hintPulse: the lamp until it has been dragged at least once, then   */
/* both clones.                                                        */
/* KEY LAYOUT: lamp (140,lampY) w 13%; clones (330,260)/(570,260)      */
/* w 14%; shadows are SVG ellipses inside the full-field SVG,          */
/* recomputed from the lampY state.                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const LAMP_X = 140;
const LAMP_Y0 = 150;
const LAMP_MIN = 90;
const LAMP_MAX = 210;
const FLOOR_Y = 366;
const LEFT_X = 330;
const RIGHT_X = 570;

function TwinChar() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <circle cx="55" cy="44" r="28" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 28 38 Q 34 12 58 16 Q 78 20 80 36 Q 66 26 52 28 Q 38 30 28 38 Z" fill="#6D4C41" />
      <circle cx="46" cy="46" r="3" fill="#4E342E" />
      <circle cx="64" cy="46" r="3" fill="#4E342E" />
      <path d="M 47 58 Q 55 51 63 58" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      <rect x="34" y="74" width="42" height="52" rx="14" fill="#C04872" stroke="#A33B5E" strokeWidth="3" />
      <circle cx="26" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="84" cy="96" r="7" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <rect x="40" y="126" width="12" height="16" rx="5" fill="#5D4037" />
      <rect x="58" y="126" width="12" height="16" rx="5" fill="#5D4037" />
    </svg>
  );
}

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

export default function Level453({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [realFound, setRealFound] = useState(() => solved);
  const [moved, setMoved] = useState(false);
  const [sadSeq, setSadSeq] = useState(0);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lampRef = useRef<HTMLDivElement | null>(null);
  const movedRef = useRef(false);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function win() {
    setRealFound(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1000));
    timers.current.push(window.setTimeout(() => onSolved(), 1800));
  }

  function pick(which: "left" | "right") {
    if (solved || celebrate) return;
    if (which === "right") {
      win();
      return;
    }
    setSadSeq((s) => s + 1);
    wrong({ fa: "سایهٔ او به چراغ واکنش نشان نداد!", en: "His shadow didn't react to the lamp!" });
  }

  /* drag the wall lamp vertically; lampY is derived live from drag.y */
  const drag = useDragMove((d, api) => {
    const y = Math.min(LAMP_MAX, Math.max(LAMP_MIN, LAMP_Y0 + d.y));
    api.setPos(0, y - LAMP_Y0); /* absorb horizontal drift + clamp overshoot */
    if (d.everMoved && !movedRef.current) {
      movedRef.current = true;
      setMoved(true);
      onProgress(0.5);
    }
  });

  const frozen = solved || celebrate;
  const lampY = Math.min(LAMP_MAX, Math.max(LAMP_MIN, LAMP_Y0 + drag.y));
  const lampH = LAMP_MAX - lampY; /* 0..120 — larger when the lamp is higher */
  const rShadowRx = 34 + lampH * 0.5; /* right shadow lengthens live */
  const rShadowCx = RIGHT_X + rShadowRx * 0.85;
  const rShadowTilt = -(lampH / 120) * 10; /* angle changes with lamp height */
  const hlLamp = hintPulse > 0 && !frozen && !moved;
  const hlClones = hintPulse > 0 && !frozen && moved;

  return (
    <Scene bg="#FBE7E7">
      <style>{`
        @keyframes l453-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l453-shake { 0%,100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-7px) rotate(-5deg); } 45% { transform: translateX(6px) rotate(4deg); } 70% { transform: translateX(-4px) rotate(-3deg); } }
        @keyframes l453-glow { 0%,100% { filter: drop-shadow(0 0 4px #7CB56B); } 50% { filter: drop-shadow(0 0 14px #7CB56B); } }
        @keyframes l453-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
      `}</style>

      {/* soft red-pink space room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FBE7E7" stroke="#EBA9A9" strokeWidth="7" />
          {/* left wall band the lamp hangs on */}
          <rect x="20" y="20" width="104" height="340" rx="18" fill="#F6D9D9" stroke="#E7B9B9" strokeWidth="5" />
          {/* floor */}
          <rect x="20" y="352" width="860" height="102" rx="18" fill="#F7DEDE" />
          <line x1="36" y1="356" x2="864" y2="356" stroke="#E7B9B9" strokeWidth="5" strokeLinecap="round" />
          {/* cute flat stars */}
          {[
            [210, 84],
            [420, 64],
            [560, 110],
            [700, 70],
            [830, 128],
            [300, 140],
            [640, 150],
          ].map(([sx, sy], k) => (
            <path key={`st${k}`} d={star(sx, sy, k % 2 ? 5 : 7)} fill="#F2A6A6" style={k % 2 ? { animation: `l453-twinkle 1.3s ease-in-out ${k * 0.3}s infinite alternate` } : undefined} />
          ))}
          {/* little ringed planet decoration */}
          <circle cx="800" cy="240" r="22" fill="#F4B3B3" stroke="#E08E8E" strokeWidth="4" />
          <ellipse cx="800" cy="240" rx="34" ry="9" fill="none" stroke="#E08E8E" strokeWidth="3.5" transform="rotate(-18 800 240)" />
          <circle cx="660" cy="205" r="12" fill="#F8C8C8" stroke="#E7A3A3" strokeWidth="3.5" />
          {/* warm light cone that follows the lamp live */}
          <polygon
            points={`${LAMP_X - 12},${lampY + 26} ${LAMP_X + 14},${lampY + 26} ${LAMP_X + 230},${FLOOR_Y + 10} ${LAMP_X - 55},${FLOOR_Y + 10}`}
            fill="#FFE082"
            opacity="0.3"
          />
          {/* LEFT clone shadow — FROZEN at fixed values (the fake) */}
          <ellipse cx={LEFT_X + 40} cy={FLOOR_Y + 6} rx="48" ry="11" fill="#C62828" opacity={0.2} />
          {/* RIGHT clone shadow — recomputed from lampY (the real one) */}
          <ellipse
            cx={rShadowCx}
            cy={FLOOR_Y + 6}
            rx={rShadowRx}
            ry="11"
            fill={realFound ? "#7CB56B" : "#C62828"}
            opacity={realFound ? 0.5 : 0.2}
            transform={`rotate(${rShadowTilt} ${rShadowCx} ${FLOOR_Y + 6})`}
            style={realFound ? { animation: "l453-glow 1.1s ease-in-out infinite" } : undefined}
          />
        </svg>
      </div>

      {/* the two identical clones (tap to judge) */}
      {(
        [
          ["left", LEFT_X],
          ["right", RIGHT_X],
        ] as ["left" | "right", number][]
      ).map(([side, cx]) => (
        <button
          key={side}
          type="button"
          aria-label={fa ? (side === "left" ? "نسخهٔ چپ شخصیت" : "نسخهٔ راست شخصیت") : side === "left" ? "left copy of the character" : "right copy of the character"}
          onClick={() => pick(side)}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(cx)}%`,
            top: `${pctY(260)}%`,
            width: "14%",
            minWidth: 96,
            aspectRatio: "110 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 14,
            cursor: frozen ? "default" : "pointer",
            animation: hlClones ? `l453-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <div key={side === "left" ? sadSeq : 0} style={{ width: "100%", height: "100%", animation: side === "left" && sadSeq > 0 ? "l453-shake .55s ease" : undefined }}>
            <TwinChar />
          </div>
        </button>
      ))}

      {/* the draggable wall lamp */}
      <div
        ref={(el) => {
          lampRef.current = el;
        }}
        className="absolute"
        aria-label={fa ? "چراغ دیواری" : "wall lamp"}
        role="img"
        {...(frozen ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(LAMP_X)}%`,
          top: `${pctY(lampY)}%`,
          width: "13%",
          minWidth: 92,
          aspectRatio: "120 / 130",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
          animation: hlLamp ? `l453-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 120 130" className="block h-full w-full" aria-hidden>
          {/* wall mount arm */}
          <rect x="0" y="52" width="34" height="12" rx="6" fill="#8D6E63" stroke="#5D4037" strokeWidth="3" />
          <circle cx="7" cy="58" r="9" fill="#A1887F" stroke="#5D4037" strokeWidth="3" />
          {/* lampshade */}
          <path d="M 38 44 L 106 44 L 92 88 L 52 88 Z" fill="#F3A6A6" stroke="#C62828" strokeWidth="4" strokeLinejoin="round" />
          {/* glowing bulb */}
          <circle cx="72" cy="94" r="17" fill="#FFE082" opacity="0.45" />
          <circle cx="72" cy="92" r="12" fill="#FFF3C4" stroke="#E0B45C" strokeWidth="3" />
        </svg>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "27%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "چراغ را جابه‌جا کردم؛ سایهٔ نسخهٔ راست با نور حرکت می‌کرد، پس او نسخهٔ واقعی بود."
              : "I moved the lamp; the right copy's shadow moved with the light, so he was the real one."
            : fa
              ? "دو نسخه از یک شخصیت وجود دارد؛ کدام واقعی است؟"
              : "Two copies of one character exist; which one is real?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "او واقعی بود! ✨" : "He was the real one! ✨"}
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
