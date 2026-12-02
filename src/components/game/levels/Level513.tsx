"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 513 — The Missing Number («عدد گمشده»). World 54 «کارگاه      */
/* اعداد». Warm amber workshop (cream #FAEDD8, wood #8C5A2B, copper    */
/* #B26A00 / #C77B3B). A wooden conveyor belt carries five pods with   */
/* the doubling chain 3,6,12,24,? — the fifth pod is EMPTY and holds   */
/* two square digit slots (tens / ones). Gear ×2 stamps hang between   */
/* the pods and the copper doubling machine stands at the right.       */
/* Below, a tray holds five draggable wooden digit tiles (2,4,6,3,8).  */
/* MECHANIC: DRAG-DIGIT-TILES (dedup: no keypad typing like L404/439,  */
/* no ×2 tap button like L501). Drop tens←4 and ones←8 (fill order     */
/* free); a wrong digit springs back + mistake. First correct →        */
/* progress .5 + pop. Both placed → the pods flash 3→6→12→24→48 in     */
/* order (~300ms each), steam puffs rise, a «۴۸!» badge pops,          */
/* confetti → win flow.                                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#B26A00", "#7CB56B"];

const POD_SEQ = [3, 6, 12, 24, 48];
const POD_X = [140, 260, 380, 500, 620];
const POD_Y = 224;
const TILES = [
  { v: 2, x: 180 },
  { v: 4, x: 280 },
  { v: 6, x: 380 },
  { v: 3, x: 480 },
  { v: 8, x: 580 },
];

type DropApi = { reset: () => void };

function DigitTile({
  v,
  x,
  lang,
  disabled,
  pulse,
  slotRefs,
  onDrop,
}: {
  v: number;
  x: number;
  lang: "fa" | "en";
  disabled: boolean;
  pulse: boolean;
  slotRefs: { current: (HTMLDivElement | null)[] };
  onDrop: (v: number, slot: number, api: DropApi) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fa = lang === "fa";
  const drag = useDragMove((d, api) => {
    if (!d.everMoved) return;
    if (disabled) {
      api.reset();
      return;
    }
    let hit = -1;
    for (let i = 0; i < slotRefs.current.length; i++) {
      if (overElement(ref, slotRefs.current[i], 18)) {
        hit = i;
        break;
      }
    }
    if (hit < 0) {
      api.reset();
      return;
    }
    onDrop(v, hit, api);
  });
  return (
    <div
      ref={ref}
      role="button"
      aria-label={fa ? `کاشی عدد ${num(v, lang)}` : `number tile ${v}`}
      {...(disabled ? {} : drag.bind)}
      style={{
        touchAction: "none",
        left: `${pctX(x)}%`,
        top: `${pctY(392)}%`,
        width: "6.6%",
        minWidth: 56,
        aspectRatio: "1 / 1",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 30,
        cursor: disabled ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .35s ease",
        animation: pulse ? "l513-hint 1.1s ease-in-out infinite" : undefined,
        filter: "drop-shadow(0 4px 5px rgba(90,55,20,.28))",
      }}
    >
      <svg viewBox="0 0 56 56" className="block h-full w-full" aria-hidden>
        <rect x="3" y="3" width="50" height="50" rx="12" fill="#D9A05B" stroke="#8C5A2B" strokeWidth="4" />
        <rect x="10" y="10" width="36" height="36" rx="8" fill="#F7E7C5" stroke="#B26A00" strokeWidth="2.5" />
        <text x="28" y="37" textAnchor="middle" fill="#5D3A21" fontSize="23" fontWeight={900}>
          {num(v, lang)}
        </text>
      </svg>
    </div>
  );
}

export default function Level513({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [placed, setPlaced] = useState(() => (solved ? { tens: true, ones: true } : { tens: false, ones: false }));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flash, setFlash] = useState(() => (solved ? 4 : -1));
  const [shakeOn, setShakeOn] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const placedRef = useRef({ tens: solved, ones: solved });
  const timers = useRef<number[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;
  const done = placed.tens && placed.ones;
  const hlPod = hintPulse > 0 && !frozen && !done;

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setShakeOn(true);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    timers.current.push(window.setTimeout(() => setShakeOn(false), 500));
    onMistake(msg);
  }

  function win() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    onProgress(1);
    sfx.unlock();
    setCelebrate(true);
    for (let i = 0; i < 5; i++) {
      timers.current.push(window.setTimeout(() => setFlash(i), 100 + i * 280));
    }
    timers.current.push(window.setTimeout(() => sfx.chime(), 1550));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1800));
    timers.current.push(window.setTimeout(() => onSolved(), 2150));
  }

  function handleDrop(v: number, slot: number, api: DropApi) {
    if (frozen) {
      api.reset();
      return;
    }
    const need = slot === 0 ? 4 : 8;
    if (v !== need) {
      api.reset();
      wrong({ fa: "این کاشی این‌جا نمی‌شود!", en: "That tile doesn't fit here!" });
      return;
    }
    const next = slot === 0 ? { tens: true, ones: placedRef.current.ones } : { tens: placedRef.current.tens, ones: true };
    placedRef.current = next;
    setPlaced(next);
    api.reset();
    sfx.pop();
    sfx.sparkle();
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.5);
    }
    if (next.tens && next.ones) win();
  }

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l513-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l513-flash { 0%,100% { transform: translate(-50%, -50%) scale(1); filter: none; } 50% { transform: translate(-50%, -50%) scale(1.13); filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l513-steam { 0% { opacity: 0; transform: translateY(8px) scale(.6); } 35% { opacity: .95; } 100% { opacity: 0; transform: translateY(-30px) scale(1.25); } }
        @keyframes l513-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>

      <div className="absolute inset-0" style={{ animation: shakeOn ? "l513-shake .45s ease" : undefined }}>
        {/* workshop scenery: machine, belt, gears, tray */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#8C5A2B" strokeWidth="7" />
            {/* copper doubling machine housing (right) */}
            <rect x="640" y="56" width="224" height="246" rx="22" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="6" />
            <rect x="660" y="76" width="184" height="128" rx="16" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="4" />
            <circle cx="752" cy="140" r="46" fill="#F3D9A4" stroke="#B26A00" strokeWidth="4" />
            <circle cx="752" cy="140" r="26" fill="#B26A00" stroke="#8C5A2B" strokeWidth="7" strokeDasharray="5 4" />
            <circle cx="752" cy="140" r="10" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="3" />
            <rect x="700" y="220" width="104" height="36" rx="10" fill="#8C5A2B" />
            <text x="752" y="245" textAnchor="middle" fill="#F7E7C5" fontSize="18" fontWeight={900}>
              {fa ? "×۲" : "×2"}
            </text>
            <rect x="686" y="26" width="20" height="34" rx="6" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3.5" />
            <rect x="796" y="26" width="20" height="34" rx="6" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3.5" />
            {/* conveyor belt */}
            <rect x="56" y="252" width="610" height="36" rx="18" fill="#8C5A2B" />
            <rect x="72" y="259" width="578" height="10" rx="5" fill="#A9713B" />
            {[104, 146, 188, 230, 272, 314, 356, 398, 440, 482, 524, 566, 608].map((bx) => (
              <line key={bx} x1={bx} y1="254" x2={bx} y2="286" stroke="#6E4423" strokeWidth="3.5" />
            ))}
            <rect x="88" y="288" width="16" height="118" rx="6" fill="#6E4423" />
            <rect x="606" y="288" width="16" height="118" rx="6" fill="#6E4423" />
            {/* gear ×2 stamps between the pods */}
            {[200, 320, 440, 560].map((gx) => (
              <g key={gx}>
                <circle cx={gx} cy="150" r="13" fill="#B26A00" stroke="#8C5A2B" strokeWidth="5" strokeDasharray="4 3.5" />
                <circle cx={gx} cy="150" r="5" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="2.5" />
                <text x={gx + 24} y="157" textAnchor="middle" fill="#8C5A2B" fontSize="16" fontWeight={800}>
                  {fa ? "×۲" : "×2"}
                </text>
              </g>
            ))}
            {/* tile tray */}
            <rect x="118" y="354" width="524" height="80" rx="16" fill="#B26A00" stroke="#8C5A2B" strokeWidth="5" />
            <rect x="130" y="364" width="500" height="60" rx="10" fill="#F3D9A4" stroke="#8C5A2B" strokeWidth="3" strokeDasharray="9 6" />
            <text x="380" y="347" textAnchor="middle" fill="#8C5A2B" fontSize="14" fontWeight={800}>
              {fa ? "کاشی‌های عدد" : "number tiles"}
            </text>
          </svg>
        </div>

        {/* the five pods on the belt */}
        {POD_SEQ.map((n, i) => {
          const empty = i === 4;
          return (
            <div
              key={`pod${i}`}
              className="absolute"
              style={{
                left: `${pctX(POD_X[i])}%`,
                top: `${pctY(POD_Y)}%`,
                width: "12.5%",
                minWidth: 98,
                aspectRatio: "110 / 92",
                transform: "translate(-50%, -50%)",
                zIndex: 12,
                animation: celebrate && flash >= i ? "l513-flash .34s ease both" : undefined,
              }}
            >
              <svg viewBox="0 0 110 92" className="block h-full w-full" aria-hidden>
                <rect x="3" y="3" width="104" height="86" rx="14" fill="#D9A05B" stroke="#8C5A2B" strokeWidth="5" />
                <rect x="12" y="12" width="86" height="68" rx="8" fill="#F7E7C5" stroke="#B26A00" strokeWidth="3" />
                {!empty && (
                  <text x="55" y="58" textAnchor="middle" fill="#5D3A21" fontSize="30" fontWeight={900}>
                    {num(n, lang)}
                  </text>
                )}
              </svg>
              {empty && (
                <>
                  <div
                    ref={(el) => {
                      slotRefs.current[0] = el;
                    }}
                    className="absolute flex items-center justify-center"
                    style={{
                      left: "16%",
                      top: "30%",
                      width: "33%",
                      aspectRatio: "1 / 1",
                      borderRadius: 10,
                      border: `3px dashed ${placed.tens ? "#7CB56B" : "#B26A00"}`,
                      background: placed.tens ? "#E9F5EC" : "rgba(255,253,245,.8)",
                      animation: hlPod ? "l513-hint 1.1s ease-in-out infinite" : undefined,
                    }}
                  >
                    {placed.tens && (
                      <span className="font-black text-[#2E7D32]" style={{ fontSize: "clamp(14px, 2.1vw, 24px)" }}>
                        {num(4, lang)}
                      </span>
                    )}
                  </div>
                  <div
                    ref={(el) => {
                      slotRefs.current[1] = el;
                    }}
                    className="absolute flex items-center justify-center"
                    style={{
                      left: "52%",
                      top: "30%",
                      width: "33%",
                      aspectRatio: "1 / 1",
                      borderRadius: 10,
                      border: `3px dashed ${placed.ones ? "#7CB56B" : "#B26A00"}`,
                      background: placed.ones ? "#E9F5EC" : "rgba(255,253,245,.8)",
                      animation: hlPod ? "l513-hint 1.1s ease-in-out infinite" : undefined,
                    }}
                  >
                    {placed.ones && (
                      <span className="font-black text-[#2E7D32]" style={{ fontSize: "clamp(14px, 2.1vw, 24px)" }}>
                        {num(8, lang)}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* draggable digit tiles */}
        {TILES.map((t) => {
          const isPlaced = (t.v === 4 && placed.tens) || (t.v === 8 && placed.ones);
          if (isPlaced) return null;
          return (
            <DigitTile
              key={`t${t.v}`}
              v={t.v}
              x={t.x}
              lang={lang}
              disabled={frozen}
              pulse={hintPulse > 0 && !frozen && (t.v === 4 || t.v === 8)}
              slotRefs={slotRefs}
              onDrop={handleDrop}
            />
          );
        })}

        {/* steam puffs on win */}
        {celebrate &&
          [0, 1, 2].map((k) => (
            <svg
              key={`st${k}`}
              viewBox="0 0 24 24"
              className="pointer-events-none absolute w-[3.4%]"
              style={{ left: `${pctX(696 + k * 55)}%`, top: `${pctY(36)}%`, zIndex: 14, animation: `l513-steam 1.6s ease-out ${(k * 0.4).toFixed(2)}s infinite` }}
              aria-hidden
            >
              <circle cx="12" cy="12" r="9" fill="#FFFDF5" opacity=".9" />
            </svg>
          ))}

        {/* «۴۸!» badge */}
        {celebrate && flash >= 4 && (
          <div className="pointer-events-none absolute" style={{ left: `${pctX(620)}%`, top: `${pctY(140)}%`, transform: "translate(-50%, -50%)", zIndex: 42, animation: "pop-in .35s ease both" }} role="status">
            <span className="block rounded-full px-4 py-1 text-lg font-black" style={{ background: "#FFD154", border: "3px solid #B98A1F", color: "#5D3A21", whiteSpace: "nowrap" }} dir="ltr">
              {`${num(48, lang)}!`}
            </span>
          </div>
        )}

        {/* toast bubble */}
        {toast && (
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
              {fa ? toast.fa : toast.en}
            </span>
          </div>
        )}

        {/* caption */}
        <div className="absolute" style={{ left: "20%", top: "92%", width: "60%" }} aria-hidden>
          <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
            {frozen
              ? fa
                ? `آفرین! هر عدد دو برابرِ عدد قبلی است؛ جواب ${num(48, lang)} شد.`
                : "Great! Each number doubles the one before; the answer is 48."
              : fa
                ? `عدد گمشده را پیدا کن: ${num(3, lang)}، ${num(6, lang)}، ${num(12, lang)}، ${num(24, lang)}، ؟`
                : "Find the missing number: 3, 6, 12, 24, ?"}
          </p>
        </div>

        {/* celebration */}
        {celebrate && flash >= 4 && (
          <>
            <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #B98A1F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
                {fa ? `جواب ${num(48, lang)} پیدا شد!` : "Found 48!"}
              </span>
            </div>
            {Array.from({ length: 12 }).map((_, i) => (
              <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
                <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#B98A1F" strokeWidth="1.2" />
              </svg>
            ))}
          </>
        )}
      </div>
    </Scene>
  );
}
