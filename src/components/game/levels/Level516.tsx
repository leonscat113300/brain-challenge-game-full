"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 516 — The Tickle Machine («قلقلک‌دستگاه»). World 54 workshop: */
/* a cute character sits on a spring chair inside a wooden machine     */
/* frame (center ~450,240); tickle feathers rest near its feet and a   */
/* giggle-meter gauge (130,110) tracks 0..100%. A big red shake-handle */
/* (450,356) and the machine's base plinth are grabbable. MECHANIC:    */
/* POINTER-DRAG OSCILLATION with velocity-based energy (dedup: NO      */
/* useShake / devicemotion like L8/78/218, no magnifier). Each fast    */
/* direction reversal adds energy; the meter fills; the face stages    */
/* neutral → giggle → laughing at 40% / 75%. Energy slowly decays via  */
/* an interval (cleared on unmount AND on win). TRAP: tapping the      */
/* character → mistake + «بدون لمس! فقط دستگاه را تکان بده.». Meter    */
/* ≥100 → feathers spin, «ها ها ها!» bubbles, confetti → win flow.     */
/* Works on desktop + mobile via pointer events only.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#B26A00", "#7CB56B"];

function CharacterArt({ stage, laughing }: { stage: number; laughing: boolean }) {
  const st = laughing ? 2 : stage;
  return (
    <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
      {/* body blob */}
      <path d="M 30 96 Q 18 96 18 74 Q 18 34 50 34 Q 82 34 82 74 Q 82 96 70 96 Z" fill="#8FBCE6" stroke="#4A7196" strokeWidth="4" />
      {/* feet */}
      <rect x="36" y="92" width="10" height="12" rx="4" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <rect x="54" y="92" width="10" height="12" rx="4" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      {/* arms: down when calm, up when laughing */}
      {st === 2 ? (
        <>
          <rect x="8" y="42" width="10" height="24" rx="5" fill="#8FBCE6" stroke="#4A7196" strokeWidth="3" transform="rotate(-32 13 54)" />
          <rect x="82" y="42" width="10" height="24" rx="5" fill="#8FBCE6" stroke="#4A7196" strokeWidth="3" transform="rotate(32 87 54)" />
        </>
      ) : (
        <>
          <circle cx="20" cy="76" r="7" fill="#8FBCE6" stroke="#4A7196" strokeWidth="3" />
          <circle cx="80" cy="76" r="7" fill="#8FBCE6" stroke="#4A7196" strokeWidth="3" />
        </>
      )}
      {/* eyes */}
      {st === 2 ? (
        <>
          <path d="M 35 55 Q 40 49 45 55" fill="none" stroke="#33465A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 55 55 Q 60 49 65 55" fill="none" stroke="#33465A" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="40" cy="56" r="4" fill="#33465A" />
          <circle cx="60" cy="56" r="4" fill="#33465A" />
        </>
      )}
      {/* mouth per stage */}
      {st === 0 && <path d="M 44 70 L 56 70" stroke="#33465A" strokeWidth="3.5" strokeLinecap="round" />}
      {st === 1 && <path d="M 42 66 Q 50 76 58 66" fill="none" stroke="#33465A" strokeWidth="3.5" strokeLinecap="round" />}
      {st === 2 && (
        <g>
          <path d="M 39 63 Q 50 85 61 63 Z" fill="#7A3B2E" stroke="#33465A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 45 68 Q 50 74 55 68" fill="#F48FB1" />
        </g>
      )}
      {st > 0 && (
        <>
          <circle cx="30" cy="64" r="4" fill="#F6A6B8" opacity=".8" />
          <circle cx="70" cy="64" r="4" fill="#F6A6B8" opacity=".8" />
        </>
      )}
    </svg>
  );
}

function FeathersArt() {
  return (
    <svg viewBox="0 0 60 90" className="block h-full w-full" aria-hidden>
      <path d="M 22 84 Q 8 50 24 12 Q 34 40 30 84 Z" fill="#F6C453" stroke="#C89B2E" strokeWidth="3" />
      <line x1="24" y1="20" x2="27" y2="80" stroke="#C89B2E" strokeWidth="2" />
      <path d="M 40 86 Q 30 56 44 22 Q 54 50 48 86 Z" fill="#F3E1B8" stroke="#C89B2E" strokeWidth="3" />
      <line x1="42" y1="30" x2="44" y2="82" stroke="#C89B2E" strokeWidth="2" />
    </svg>
  );
}

export default function Level516({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [energy, setEnergy] = useState(() => (solved ? 100 : 0));
  const [handleX, setHandleX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeOn, setShakeOn] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const lastMoveRef = useRef(0);
  const lastTickRef = useRef(0);
  const energyRef = useRef(solved ? 100 : 0);
  const wig = useRef({ startX: 0, lastX: 0, lastT: 0, dir: 0, active: false });
  const timers = useRef<number[]>([]);
  const intervals = useRef<number[]>([]);
  const frozen = solved || celebrate;
  const stage = energy >= 75 ? 2 : energy >= 40 ? 1 : 0;
  const hlHandle = hintPulse > 0 && !frozen;

  function clearAll() {
    timers.current.forEach((id) => window.clearTimeout(id));
    intervals.current.forEach((id) => window.clearInterval(id));
    timers.current = [];
    intervals.current = [];
  }

  useEffect(() => {
    return () => clearAll();
  }, []);

  /* slow decay of giggle energy while the player pauses */
  useEffect(() => {
    if (frozen) return;
    const id = window.setInterval(() => {
      if (Date.now() - lastMoveRef.current < 420) return;
      if (energyRef.current <= 0) return;
      energyRef.current = Math.max(0, energyRef.current - 2);
      setEnergy(energyRef.current);
    }, 200);
    intervals.current.push(id);
    timers.current.push(id);
    return () => {
      window.clearInterval(id);
    };
  }, [frozen]);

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
    clearAll();
    energyRef.current = 100;
    setEnergy(100);
    setHandleX(0);
    setDragging(false);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.laugh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 650));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1800));
  }

  function addEnergy(amount: number) {
    if (winRef.current || solved) return;
    const prev = energyRef.current;
    const nv = Math.min(100, prev + amount);
    energyRef.current = nv;
    setEnergy(nv);
    if (prev < 40 && nv >= 40) sfx.laugh();
    else if (prev < 75 && nv >= 75) sfx.laugh();
    if (nv >= 100) win();
  }

  function shakeDown(e: React.PointerEvent) {
    if (frozen) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    wig.current = { startX: e.clientX, lastX: e.clientX, lastT: performance.now(), dir: 0, active: true };
    lastMoveRef.current = Date.now();
    setDragging(true);
  }

  function shakeMove(e: React.PointerEvent) {
    const w = wig.current;
    if (!w.active || frozen) return;
    const nowT = performance.now();
    const mvx = e.clientX - w.lastX;
    const dt = Math.max(1, nowT - w.lastT);
    const speed = Math.abs(mvx) / dt;
    const dir = Math.sign(mvx);
    /* fast direction reversal → energy */
    if (dir !== 0 && w.dir !== 0 && dir !== w.dir && speed > 0.22) {
      addEnergy(5 + Math.min(7, speed * 9));
      const now = Date.now();
      if (now - lastTickRef.current > 90) {
        lastTickRef.current = now;
        sfx.tick();
      }
    }
    if (dir !== 0) w.dir = dir;
    w.lastX = e.clientX;
    w.lastT = nowT;
    lastMoveRef.current = Date.now();
    setHandleX(Math.max(-64, Math.min(64, e.clientX - w.startX)));
  }

  function shakeUp() {
    if (!wig.current.active) return;
    wig.current.active = false;
    setDragging(false);
    setHandleX(0);
  }

  const shakeBind = {
    onPointerDown: shakeDown,
    onPointerMove: shakeMove,
    onPointerUp: shakeUp,
    onPointerCancel: shakeUp,
  };

  function tapChar() {
    if (frozen) return;
    wrong({ fa: "بدون لمس! فقط دستگاه را تکان بده.", en: "No touching! Shake the machine instead." });
  }

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l516-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l516-spin { 0% { transform: rotate(-14deg); } 50% { transform: rotate(14deg); } 100% { transform: rotate(-14deg); } }
        @keyframes l516-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>

      <div className="absolute inset-0" style={{ animation: shakeOn ? "l516-shake .45s ease" : undefined }}>
        {/* workshop floor + wall strips */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#8C5A2B" strokeWidth="7" />
            <rect x="6" y="404" width="888" height="50" fill="#E7D3B0" />
            <line x1="6" y1="404" x2="894" y2="404" stroke="#C9A96B" strokeWidth="4" />
            <rect x="60" y="30" width="180" height="10" rx="5" fill="#E3CFA4" />
            <rect x="60" y="52" width="120" height="10" rx="5" fill="#E3CFA4" />
            <rect x="660" y="30" width="180" height="10" rx="5" fill="#E3CFA4" />
            <rect x="720" y="52" width="120" height="10" rx="5" fill="#E3CFA4" />
          </svg>
        </div>

        {/* giggle-meter gauge */}
        <div className="absolute" style={{ left: `${pctX(130)}%`, top: `${pctY(110)}%`, width: "25%", minWidth: 195, aspectRatio: "200 / 130", transform: "translate(-50%, -50%)", zIndex: 18, filter: "drop-shadow(0 4px 6px rgba(80,50,15,.25))" }}>
          <svg viewBox="0 0 200 130" className="block h-full w-full" aria-hidden>
            <rect x="4" y="4" width="192" height="122" rx="18" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="5" />
            <path d="M 38 104 A 62 62 0 0 1 162 104" fill="none" stroke="#E3CFA4" strokeWidth="14" strokeLinecap="round" />
            <path d="M 38 104 A 62 62 0 0 1 162 104" fill="none" stroke="#E5493D" strokeWidth="14" strokeLinecap="round" pathLength={100} strokeDasharray={`${energy} 100`} />
            <line x1="100" y1="104" x2="100" y2="52" stroke="#5D3A21" strokeWidth="5" strokeLinecap="round" transform={`rotate(${energy * 1.8 - 90} 100 104)`} />
            <circle cx="100" cy="104" r="7" fill="#8C5A2B" />
            <text x="100" y="88" textAnchor="middle" fill="#5D3A21" fontSize="20" fontWeight={900}>
              {fa ? `${num(Math.round(energy), lang)}٪` : `${Math.round(energy)}%`}
            </text>
            <text x="100" y="121" textAnchor="middle" fill="#8C5A2B" fontSize="12" fontWeight={800}>
              {fa ? "خنده‌سنج" : "giggle meter"}
            </text>
          </svg>
        </div>

        {/* the tickle machine (wobbles with the handle) */}
        <div
          className="absolute"
          style={{
            left: `${pctX(450)}%`,
            top: `${pctY(222)}%`,
            width: "36%",
            minWidth: 310,
            aspectRatio: "330 / 290",
            transform: `translate(-50%, -50%) translateX(${handleX * 0.28}px) rotate(${(handleX * 0.025).toFixed(3)}deg)`,
            zIndex: 20,
            transition: dragging ? "none" : "transform .3s ease",
            filter: "drop-shadow(0 6px 10px rgba(80,50,15,.25))",
          }}
        >
          <svg viewBox="0 0 330 290" className="block h-full w-full" aria-hidden>
            <rect x="4" y="4" width="322" height="282" rx="24" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="7" />
            <rect x="40" y="56" width="250" height="180" rx="18" fill="#FDF3DC" stroke="#8C5A2B" strokeWidth="5" />
            <circle cx="22" cy="24" r="5" fill="#8C5A2B" />
            <circle cx="308" cy="24" r="5" fill="#8C5A2B" />
            <circle cx="22" cy="266" r="5" fill="#8C5A2B" />
            <circle cx="308" cy="266" r="5" fill="#8C5A2B" />
            <rect x="90" y="14" width="150" height="30" rx="9" fill="#8C5A2B" />
            <text x="165" y="35" textAnchor="middle" fill="#F7E7C5" fontSize="15" fontWeight={900}>
              {fa ? "قلقلک‌دستگاه" : "Tickle Machine"}
            </text>
            {/* spring chair */}
            <rect x="112" y="150" width="12" height="52" rx="5" fill="#B26A00" />
            <rect x="112" y="196" width="106" height="16" rx="7" fill="#B26A00" stroke="#8C5A2B" strokeWidth="3" />
            <path d="M 165 212 L 148 220 L 182 228 L 148 236 L 182 244 L 165 252" fill="none" stroke="#8C5A2B" strokeWidth="4" strokeLinecap="round" />
            <rect x="128" y="252" width="74" height="12" rx="6" fill="#8C5A2B" />
          </svg>
          {/* grabbable base plinth */}
          <div
            role="button"
            aria-label={fa ? "پایهٔ دستگاه" : "machine base"}
            {...shakeBind}
            className="absolute"
            style={{ touchAction: "none", left: "9%", right: "9%", bottom: "1%", height: "16%", zIndex: 6, cursor: frozen ? "default" : dragging ? "grabbing" : "grab" }}
          />
          {/* tickle feathers near the feet */}
          <div className="pointer-events-none absolute" style={{ left: "66%", top: "58%", width: "13%", aspectRatio: "60 / 90", zIndex: 5, transformOrigin: "50% 90%", animation: celebrate ? "l516-spin .5s ease-in-out infinite" : undefined }}>
            <FeathersArt />
          </div>
          {/* the character — tapping it is the trap */}
          <button
            type="button"
            aria-label={fa ? "شخصیت" : "character"}
            onClick={tapChar}
            disabled={frozen}
            className="absolute block border-0 bg-transparent p-0"
            style={{ left: "50%", top: "56%", width: "27%", aspectRatio: "100 / 110", transform: "translate(-50%, -50%)", zIndex: 8, cursor: frozen ? "default" : "pointer" }}
          >
            <CharacterArt stage={stage} laughing={celebrate} />
          </button>
        </div>

        {/* big red shake-handle */}
        <div
          role="button"
          aria-label={fa ? "دستهٔ تکان‌دهنده" : "shake handle"}
          {...shakeBind}
          className="absolute"
          style={{
            touchAction: "none",
            left: `${pctX(450)}%`,
            top: `${pctY(356)}%`,
            width: "16%",
            minWidth: 120,
            aspectRatio: "150 / 74",
            transform: `translate(calc(-50% + ${handleX}px), -50%)`,
            zIndex: 26,
            cursor: frozen ? "default" : dragging ? "grabbing" : "grab",
            transition: dragging ? "none" : "transform .3s ease",
            animation: hlHandle ? "l516-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 4px 6px rgba(80,30,20,.3))",
          }}
        >
          <svg viewBox="0 0 150 74" className="block h-full w-full" aria-hidden>
            <rect x="66" y="0" width="18" height="26" rx="7" fill="#8C5A2B" />
            <circle cx="75" cy="45" r="26" fill="#E5493D" stroke="#A33328" strokeWidth="5" />
            <path d="M 60 36 Q 66 28 76 27" fill="none" stroke="#F28C7E" strokeWidth="4" strokeLinecap="round" />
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
        <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
          <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
            {frozen
              ? fa
                ? "دسته را تند تند چپ و راست کشیدم؛ خنده‌سنج پر شد و شخصیت بدون لمس خندید!"
                : "I wiggled the handle fast; the meter filled and the character laughed — no touching!"
              : fa
                ? "بدون لمسِ شخصیت، کاری کن شخصیت بخندد."
                : "Without touching the character, make it laugh."}
          </p>
        </div>

        {/* celebration: laugh bubbles + confetti */}
        {celebrate && (
          <>
            {[
              { x: 320, y: 130, d: 0 },
              { x: 560, y: 108, d: 0.18 },
              { x: 628, y: 192, d: 0.36 },
            ].map((b, i) => (
              <div key={`bb${i}`} className="pointer-events-none absolute" style={{ left: `${pctX(b.x)}%`, top: `${pctY(b.y)}%`, transform: "translate(-50%, -50%)", zIndex: 44, animation: `pop-in .35s ease ${b.d}s both` }} role="status">
                <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF6", border: "3px solid #E5493D", color: "#A33328", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
                  {fa ? "ها ها ها!" : "HA HA HA!"}
                </span>
              </div>
            ))}
            <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #B98A1F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
                {fa ? "قلقلک موفق بود!" : "Tickled without touching!"}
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
