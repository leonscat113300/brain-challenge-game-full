"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 521 — The Squaring Machine («دستگاه به‌توان‌دو»). DOCX:        */
/* «یک عدد را بدون استفاده از ماشین‌حساب به توان دو برسان.» — square   */
/* the 6: set BOTH wheels to 6, pull the crank, stamp 6x6 = 36.       */
/* Mechanic: Matched-Wheel Crank Squaring (special).                  */
/* SCENE: vintage brass machine (300-760, y 120-380); number card «۶» */
/* in the input tray (300,210) caption «۶ را به توان دو برسان!»; two  */
/* big wheels A (400,280) and B (540,280) with 44px up/down arrows    */
/* (values ۰..۹); small product display between wheels; crank lever   */
/* right side (700,280) draggable down; stamp window shows a 6x6 tile */
/* grid flipping in; ink-stamp badge «۳۶» (640,150).                  */
/* INTERACTION: both wheels must equal 6 to arm the crank (glow +     */
/* onProgress(.5)). Pull the crank → 36 tiles flip in (30ms stagger)  */
/* then the «۳۶» stamp appears; tap the stamp → win.                  */
/* MISTAKE PATHS: unarmed pull → «هر دو چرخ باید روی ۶ باشند!»; equal */
/* but wrong (۵×۵) → «کارگاه می‌خواهد ۶ به توان دو!».                  */
/* hintPulse: the wheels until armed, then the crank, then the stamp. */
/* DIFFERS from L501 (×2 tap button), L404/439 keypads and L508 range */
/* bar: matched-pair wheels + crank machine — new mechanism.          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];
const TARGET = 6;
const TILE = 34;
const TILE_GAP = 4;

function Wheel({ label, value, onUp, onDown, armed, frozen }: { label: string; value: number; onUp: () => void; onDown: () => void; armed: boolean; frozen: boolean }) {
  return (
    <div className="absolute flex flex-col items-center" style={{ width: "13%", minWidth: 104 }} aria-label={label}>
      <button
        type="button"
        onClick={onUp}
        disabled={frozen}
        aria-label={`${label} up`}
        className="flex items-center justify-center rounded-full border-0"
        style={{ width: 40, height: 40, background: "#FFD154", border: "3px solid #C9A227", color: "#4E342E", fontSize: 18, fontWeight: 900, cursor: frozen ? "default" : "pointer" }}
      >
        ▲
      </button>
      <div
        className="relative flex items-center justify-center rounded-full"
        style={{
          width: "100%",
          aspectRatio: "1 / 1",
          marginTop: 6,
          background: armed ? "#FFE08A" : "#E3CDA4",
          border: `5px solid ${armed ? "#C9A227" : "#B98A55"}`,
          boxShadow: "inset 0 0 0 6px #FFFDF5, 0 4px 9px rgba(0,0,0,.18)",
          transition: "background .3s ease, border-color .3s ease",
        }}
        aria-hidden
      >
        <span className="font-black" style={{ fontSize: 40, color: "#5D4037" }} dir="ltr">
          {num(value, "fa")}
        </span>
        {/* spokes */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
          {[0, 45, 90, 135].map((a) => (
            <line key={a} x1="50" y1="8" x2="50" y2="92" stroke="#B98A55" strokeWidth="2.5" opacity="0.4" transform={`rotate(${a} 50 50)`} />
          ))}
        </svg>
      </div>
      <button
        type="button"
        onClick={onDown}
        disabled={frozen}
        aria-label={`${label} down`}
        className="mt-1.5 flex items-center justify-center rounded-full border-0"
        style={{ width: 40, height: 40, background: "#FFD154", border: "3px solid #C9A227", color: "#4E342E", fontSize: 18, fontWeight: 900, cursor: frozen ? "default" : "pointer" }}
      >
        ▼
      </button>
    </div>
  );
}

export default function Level521({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [wa, setWa] = useState(() => (solved ? TARGET : 0));
  const [wb, setWb] = useState(() => (solved ? TARGET : 0));
  const [tiles, setTiles] = useState(() => (solved ? TARGET * TARGET : 0));
  const [stamped, setStamped] = useState(() => solved);
  const [stamping, setStamping] = useState(false);
  const [crankShake, setCrankShake] = useState(0);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const tileTimer = useRef<number | null>(null);
  const progressRef = useRef(solved);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (tileTimer.current !== null) clearInterval(tileTimer.current);
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setCrankShake(Date.now());
    timers.current.push(window.setTimeout(() => setToast(null), 2100));
    onMistake(msg);
  }

  const armed = wa === TARGET && wb === TARGET;

  useEffect(() => {
    if (armed && !progressRef.current && !solved) {
      progressRef.current = true;
      onProgress(0.5);
      sfx.pop();
    }
  }, [armed]);

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* crank pull → stamp the 6x6 grid, then the ۳۶ badge */
  function pullCrank(pulled: boolean) {
    if (solved || celebrate || stamped || stamping || !pulled) return;
    if (!armed) {
      if (wa === wb) {
        wrong({ fa: "کارگاه می‌خواهد ۶ به توان دو!", en: "The workshop wants 6 squared!" });
      } else {
        wrong({ fa: "هر دو چرخ باید روی ۶ باشند!", en: "Both wheels must be on 6!" });
      }
      return;
    }
    setStamping(true);
    sfx.tick();
    if (tileTimer.current !== null) clearInterval(tileTimer.current);
    let shown = 0;
    tileTimer.current = window.setInterval(() => {
      shown += 1;
      setTiles(shown);
      if (shown % 6 === 0) sfx.tick();
      if (shown >= TARGET * TARGET) {
        if (tileTimer.current !== null) clearInterval(tileTimer.current);
        tileTimer.current = null;
        setStamped(true);
        setStamping(false);
        sfx.pop();
      }
    }, 30);
  }

  /* crank drag: lever follows the pointer, fires on release */
  const drag = useDragMove((d, api) => {
    const pulled = d.y > 26;
    pullCrank(pulled);
    api.reset();
  });

  const frozen = solved || celebrate;
  const done = stamped && !celebrate;
  const hlWheels = hintPulse > 0 && !frozen && !armed;
  const hlCrank = hintPulse > 0 && !frozen && armed && !stamped && !drag.dragging;
  const hlStamp = hintPulse > 0 && !frozen && stamped;
  const crankShakeAnim = crankShake ? `l521-shake .45s ease-in-out 2` : undefined;

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l521-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l521-shake { 0%,100% { transform: translate(calc(-50% + 0px), calc(-50% + 0px)) rotate(0deg); } 30% { transform: translate(calc(-50% + -5px), calc(-50% + 0px)) rotate(-3deg); } 70% { transform: translate(calc(-50% + 5px), calc(-50% + 0px)) rotate(3deg); } }
        @keyframes l521-stamp-pop { 0% { transform: translate(-50%, -50%) scale(2.1); opacity: 0; } 60% { transform: translate(-50%, -50%) scale(.92); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
        @keyframes l521-tile-flip { 0% { transform: scaleY(0); opacity: 0; } 100% { transform: scaleY(1); opacity: 1; } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#C9B187" strokeWidth="7" />
          {/* machine body */}
          <rect x="316" y="112" width="428" height="276" rx="26" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="6" />
          <rect x="332" y="128" width="396" height="244" rx="18" fill="#E8B471" stroke="#B98A55" strokeWidth="3" />
          {/* rivets */}
          {[336, 388, 440, 492, 544, 596, 648, 700].map((x) => (
            <circle key={`rv${x}`} cx={x} cy={124} r="3.5" fill="#8C5A2B" />
          ))}
          {/* chimney pipe */}
          <rect x="560" y="76" width="26" height="40" rx="8" fill="#8C5A2B" stroke="#6D431C" strokeWidth="3" />
          {/* floor */}
          <rect x="40" y="408" width="820" height="14" rx="7" fill="#B98A55" stroke="#8C5A2B" strokeWidth="3" />
        </svg>
      </div>

      {/* number card in the input tray */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(300)}%`, top: `${pctY(210)}%`, transform: "translate(-50%, -50%)", zIndex: 18 }}>
        <div className="relative" style={{ width: 92, aspectRatio: "1 / 1.15", background: "#FFF8E1", border: "4px solid #8C5A2B", borderRadius: 14, boxShadow: "0 6px 12px rgba(0,0,0,.18)", transform: "rotate(-4deg)" }}>
          <span className="absolute inset-0 flex items-center justify-center font-black" style={{ fontSize: 44, color: "#5D4037" }} dir="ltr">
            {num(TARGET, "fa")}
          </span>
          <span className="absolute" style={{ left: "50%", bottom: "-40%", transform: "translateX(-50%)", background: "#FFFDF5", border: "2.5px solid #8D6E63", borderRadius: 999, padding: "1px 9px", whiteSpace: "nowrap" }} aria-hidden>
            <span className="text-[11px] font-black text-[#5D4037]" dir={fa ? "rtl" : "ltr"}>
              {fa ? "۶ را به توان دو برسان!" : "Square the 6!"}
            </span>
          </span>
        </div>
      </div>

      {/* wheels */}
      <div className="absolute" style={{ left: `${pctX(400)}%`, top: `${pctY(268)}%`, transform: "translate(-50%, -50%)", zIndex: 20, animation: hlWheels ? `l521-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <Wheel label={fa ? "چرخ اول" : "wheel A"} value={wa} frozen={frozen} armed={armed} onUp={() => { if (!stamping) { setWa((v) => (v + 1) % 10); sfx.tick(); } }} onDown={() => { if (!stamping) { setWa((v) => (v + 9) % 10); sfx.tick(); } }} />
      </div>
      <div className="absolute" style={{ left: `${pctX(540)}%`, top: `${pctY(268)}%`, transform: "translate(-50%, -50%)", zIndex: 20, animation: hlWheels ? `l521-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <Wheel label={fa ? "چرخ دوم" : "wheel B"} value={wb} frozen={frozen} armed={armed} onUp={() => { if (!stamping) { setWb((v) => (v + 1) % 10); sfx.tick(); } }} onDown={() => { if (!stamping) { setWb((v) => (v + 9) % 10); sfx.tick(); } }} />
      </div>

      {/* product display */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(470)}%`, top: `${pctY(170)}%`, transform: "translate(-50%, -50%)", zIndex: 20 }} aria-hidden>
        <div className="rounded-xl px-3 py-1" style={{ background: "#3E2F23", border: "3px solid #8C5A2B", minWidth: 96 }}>
          <span className="block text-center text-sm font-black" style={{ color: "#FFD154" }} dir="ltr">
            {wa > 0 && wb > 0 ? `${num(wa, "fa")} × ${num(wb, "fa")}` : "— × —"}
          </span>
        </div>
      </div>

      {/* stamp window: 6x6 tile grid */}
      <div className="absolute" style={{ left: `${pctX(470)}%`, top: `${pctY(345)}%`, transform: "translate(-50%, -50%)", zIndex: 19 }} aria-hidden>
        <div className="rounded-xl" style={{ background: "#FFFDF5", border: "3px solid #8C5A2B", padding: 6, width: TARGET * (TILE + TILE_GAP) + 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${TARGET}, ${TILE}px)`, gap: TILE_GAP }}>
            {Array.from({ length: TARGET * TARGET }).map((_, i) => (
              <div
                key={i}
                style={{
                  width: TILE,
                  height: TILE,
                  borderRadius: 7,
                  background: i < tiles ? "#C98A2E" : "#F0E4CB",
                  border: "2px solid #B98A55",
                  animation: i === tiles - 1 && stamping ? "l521-tile-flip .18s ease both" : undefined,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* crank lever */}
      <div
        role="slider"
        aria-label={fa ? "اهرم دستگاه" : "machine crank"}
        aria-valuenow={armed ? 1 : 0}
        {...(frozen || stamped || stamping ? {} : drag.bind)}
        className="absolute"
        style={{
          touchAction: "none",
          left: `${pctX(700)}%`,
          top: `${pctY(280)}%`,
          width: "10%",
          minWidth: 74,
          aspectRatio: "1 / 1.5",
          transform: `translate(calc(-50% + 0px), calc(-50% + ${Math.min(drag.y, 56)}px))`,
          zIndex: 26,
          cursor: frozen || stamped || stamping ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "transform .3s ease",
          animation: crankShake ? crankShakeAnim : hlCrank ? `l521-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <svg viewBox="0 0 80 120" className="block h-full w-full" aria-hidden>
          {/* mount */}
          <rect x="26" y="4" width="28" height="30" rx="8" fill="#8C5A2B" stroke="#6D431C" strokeWidth="3" />
          {/* arm */}
          <rect x="34" y="26" width="12" height="66" rx="6" fill={armed ? "#FFD154" : "#B98A55"} stroke="#8C5A2B" strokeWidth="3" style={{ transition: "fill .3s ease" }} />
          {/* knob */}
          <circle cx="40" cy="100" r="17" fill={armed ? "#FFE08A" : "#D9CBB0"} stroke={armed ? "#C9A227" : "#B98A55"} strokeWidth="4" style={{ transition: "fill .3s ease, stroke .3s ease" }} />
          {armed && <circle cx="40" cy="100" r="23" fill="none" stroke="#FFD154" strokeWidth="3" opacity="0.7" />}
        </svg>
      </div>

      {/* the ۳۶ ink stamp */}
      {stamped && (
        <button
          type="button"
          onClick={() => {
            if (frozen) return;
            win();
          }}
          disabled={frozen}
          aria-label={fa ? "مهر ۳۶" : "the 36 stamp"}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(655)}%`,
            top: `${pctY(165)}%`,
            width: "13%",
            minWidth: 96,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 28,
            cursor: frozen ? "default" : "pointer",
            animation: hlStamp ? `l521-hint 1.1s ease-in-out ${hintPulse}` : "l521-stamp-pop .45s ease both",
          }}
        >
          <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
            <circle cx="50" cy="50" r="44" fill="#B23A48" stroke="#8E2733" strokeWidth="5" opacity="0.94" />
            <circle cx="50" cy="50" r="33" fill="none" stroke="#FFF8E1" strokeWidth="2.6" strokeDasharray="6 5" />
            <text x="50" y="62" textAnchor="middle" fontSize="34" fontWeight={900} fill="#FFF8E1">
              {num(TARGET * TARGET, "fa")}
            </text>
          </svg>
        </button>
      )}

      {/* question banner */}
      <div className="pointer-events-none absolute" style={{ left: "50%", top: "8.5%", transform: "translateX(-50%)", zIndex: 18, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #C9A227", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "بدون ماشین‌حساب: ۶ را به توان دو برسان." : "No calculator: square the 6."}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "95%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "هر دو چرخ را روی ۶ گذاشتم و ۳۶ مهر شد؛ ۶ به توان دو برابر ۳۶ است."
              : "I set both wheels to 6 and stamped 36; six squared is 36."
            : fa
              ? "هر دو چرخ را روی ۶ بگذار، اهرم را بکش و مهر ۳۶ را بزن."
              : "Set both wheels to 6, pull the crank, then tap the 36 stamp."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(6, lang)} به توان دو = ${num(36, lang)}!` : "6 squared = 36!"}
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
