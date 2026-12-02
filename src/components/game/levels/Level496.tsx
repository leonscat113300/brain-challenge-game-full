"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 496 — The Era Levers («اهرم‌های زمان»). World 52:               */
/* «دروازهٔ نهایی» — a pine-green time lab with a big bronze console.   */
/* Its screen shows the era dial (PAST → PRESENT → FUTURE → Ready) and  */
/* three levers stand in front, each crowned with an icon plate:        */
/* rocket (FUTURE, left), pyramid (PAST, middle), house (PRESENT,       */
/* right). Pull them in true chronological order — past, present,       */
/* future — to wind up the machine: the screen advances, the body       */
/* glows and a little portal pops open above it → win.                  */
/* Mechanic: Era-Order Lever Activation (medium).                       */
/* SCENE: bg #2A322C; console (450,225) w34% with screen + dial; lever  */
/* assemblies at (325,320) (450,320) (575,320) w10% (stick rotates      */
/* 130° down when pulled, knob glows green); gear doodles; floor band;    */
/* hanging lamp (830,90).                                               */
/* INTERACTION: correct tap order = past(450) → present(575) →          */
/* future(325). Correct → pulled, sfx.click, screen label advances,     */
/* onProgress(step/3 capped .95). Wrong lever → shake + mistake         */
/* «ترتیب زمان به هم می‌ریزد!»; already pulled → its own mistake.       */
/* After the 3rd: machine glow, portal (450,95) fades in + sparkles,    */
/* winSequence after 700ms.                                             */
/* hintPulse: 1→glow all levers; 2→strong glow past lever; 3→strong     */
/* glow ONLY the next-needed lever (dynamic).                           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const MACHINE = { x: 450, y: 225 };
const PORTAL = { x: 450, y: 95 };
const SCREEN = { x: 450, y: 163 };
/* lever index 0 = rocket (FUTURE), 1 = pyramid (PAST), 2 = house (PRESENT) */
const LEVERS = [
  { x: 325, icon: "rocket" as const },
  { x: 450, icon: "pyramid" as const },
  { x: 575, icon: "house" as const },
];
/* correct chronological activation order: past → present → future */
const ORDER = [1, 2, 0];

/* lever assembly: base plate + rotating stick + knob + icon plate */
function LeverArt({ icon, pulled }: { icon: "rocket" | "pyramid" | "house"; pulled: boolean }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* base plate */}
      <rect x="20" y="120" width="70" height="24" rx="9" fill="#5C4636" stroke="#3E2F26" strokeWidth="4" />
      <circle cx="55" cy="122" r="8" fill="#3E2F26" />
      {/* stick + knob + icon plate rotate around the pivot */}
      <g style={{ transformBox: "view-box", transformOrigin: "55px 122px", transition: "transform .3s ease", transform: pulled ? "rotate(130deg)" : "rotate(0deg)" }}>
        <rect x="49" y="60" width="12" height="64" rx="6" fill="#8A9490" stroke="#55605A" strokeWidth="3" />
        {pulled && <circle cx="55" cy="56" r="17" fill="#66BB6A" opacity="0.3" />}
        <circle cx="55" cy="56" r="12" fill={pulled ? "#66BB6A" : "#C25E5E"} stroke={pulled ? "#4E9E56" : "#9E4A4A"} strokeWidth="3" style={{ transition: "fill .3s ease" }} />
        {/* icon plate */}
        <circle cx="55" cy="30" r="18" fill="#F3EFD9" stroke="#6B5A3C" strokeWidth="3" />
        {icon === "rocket" && (
          <g>
            <path d="M 55 18 Q 62 25 60 36 L 50 36 Q 48 25 55 18 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="2" />
            <circle cx="55" cy="27" r="2.4" fill="#90CAF9" stroke="#FFFDF4" strokeWidth="1" />
            <path d="M 50 31 L 45 37 L 50 37 Z" fill="#C25E5E" />
            <path d="M 60 31 L 65 37 L 60 37 Z" fill="#C25E5E" />
            <path d="M 52 38 L 55 43 L 58 38 Z" fill="#FFD154" />
          </g>
        )}
        {icon === "pyramid" && (
          <g>
            <path d="M 55 18 L 68 40 L 42 40 Z" fill="#E0B36A" stroke="#B98A44" strokeWidth="2" strokeLinejoin="round" />
            <line x1="50" y1="33" x2="60" y2="33" stroke="#B98A44" strokeWidth="1.5" />
            <line x1="53" y1="26" x2="57" y2="26" stroke="#B98A44" strokeWidth="1.5" />
          </g>
        )}
        {icon === "house" && (
          <g>
            <rect x="46" y="27" width="18" height="13" fill="#E8D9B0" stroke="#8B6B4A" strokeWidth="2" />
            <path d="M 43 27 L 55 17 L 67 27 Z" fill="#C25E5E" stroke="#9E4A4A" strokeWidth="2" strokeLinejoin="round" />
            <rect x="52" y="32" width="6" height="8" fill="#8B6B4A" />
          </g>
        )}
      </g>
    </svg>
  );
}

/* bronze time-machine console: body, screen, dial, vents */
function MachineArt() {
  return (
    <svg viewBox="0 0 340 260" className="block h-full w-full" aria-hidden>
      <rect x="8" y="10" width="324" height="240" rx="26" fill="#4A3B2E" stroke="#2E241C" strokeWidth="6" />
      <rect x="24" y="24" width="292" height="212" rx="18" fill="#55432F" opacity="0.6" />
      {/* screen */}
      <rect x="95" y="30" width="150" height="62" rx="12" fill="#1E2A24" stroke="#6B5A3C" strokeWidth="5" />
      <line x1="108" y1="52" x2="232" y2="52" stroke="#6B5A3C" strokeWidth="2" opacity="0.25" />
      <line x1="108" y1="66" x2="232" y2="66" stroke="#6B5A3C" strokeWidth="2" opacity="0.25" />
      <line x1="108" y1="80" x2="232" y2="80" stroke="#6B5A3C" strokeWidth="2" opacity="0.2" />
      {/* dial */}
      <circle cx="70" cy="150" r="26" fill="#1E2A24" stroke="#6B5A3C" strokeWidth="5" />
      <line x1="70" y1="150" x2="70" y2="132" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" />
      <line x1="70" y1="150" x2="84" y2="158" stroke="#C25E5E" strokeWidth="4" strokeLinecap="round" />
      <circle cx="70" cy="150" r="3.5" fill="#FFD154" />
      {/* vents */}
      <rect x="230" y="130" width="70" height="10" rx="5" fill="#3E2F26" />
      <rect x="230" y="148" width="70" height="10" rx="5" fill="#3E2F26" />
      <rect x="230" y="166" width="70" height="10" rx="5" fill="#3E2F26" />
      {/* rivets + feet */}
      <circle cx="34" cy="40" r="4" fill="#2E241C" />
      <circle cx="306" cy="40" r="4" fill="#2E241C" />
      <rect x="40" y="248" width="40" height="12" rx="6" fill="#2E241C" />
      <rect x="260" y="248" width="40" height="12" rx="6" fill="#2E241C" />
    </svg>
  );
}

/* hanging lab lamp */
function LampArt() {
  return (
    <svg viewBox="0 0 80 200" className="block h-full w-full" aria-hidden>
      <line x1="40" y1="0" x2="40" y2="118" stroke="#3E2F26" strokeWidth="5" />
      <path d="M 20 148 L 60 148 L 50 114 L 30 114 Z" fill="#4A3B2E" stroke="#2E241C" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="40" cy="160" r="18" fill="#FFD154" opacity="0.25" />
      <circle cx="40" cy="158" r="11" fill="#FFD154" stroke="#E0A63C" strokeWidth="3" />
    </svg>
  );
}

export default function Level496({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [step, setStep] = useState(() => (solved ? 3 : 0));
  const [pulled, setPulled] = useState<boolean[]>(() => [solved, solved, solved]);
  const [shakeIdx, setShakeIdx] = useState(-1);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* pull levers in chronological order: past → present → future */
  function tapLever(i: number) {
    if (winRef.current || solved || celebrate) return;
    if (pulled[i]) {
      wrong({ fa: "این اهرم قبلاً فعال شده است!", en: "This lever is already active!" });
      return;
    }
    if (i === ORDER[step]) {
      const np = [...pulled];
      np[i] = true;
      setPulled(np);
      const ns = step + 1;
      setStep(ns);
      sfx.click();
      onProgress(Math.min(ns / 3, 0.95));
      if (ns === 3) {
        timers.current.push(window.setTimeout(() => winSequence(), 700));
      }
    } else {
      setShakeIdx(i);
      timers.current.push(window.setTimeout(() => setShakeIdx(-1), 450));
      wrong({ fa: "ترتیب زمان به هم می‌ریزد!", en: "That scrambles the order of time!" });
    }
  }

  const frozen = solved || celebrate;
  const machineReady = step >= 3;
  const hlAll = hintPulse === 1 && !frozen;
  const strongPast = hintPulse === 2 && !frozen;
  const nextIdx = step < 3 ? ORDER[step] : -1;

  const screenLabel = fa
    ? step === 0
      ? "گذشته"
      : step === 1
        ? "حال"
        : step === 2
          ? "آینده"
          : "آمادهٔ سفر!"
    : step === 0
      ? "PAST"
      : step === 1
        ? "PRESENT"
        : step === 2
          ? "FUTURE"
          : "Ready!";

  return (
    <Scene bg="#2A322C">
      <style>{`
        @keyframes l496-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l496-strong { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l496-win { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 18px #FFD154); } }
        @keyframes l496-shake { 0%,100% { transform: translate(-50%, -50%) translateX(0); } 25% { transform: translate(-50%, -50%) translateX(-6px); } 50% { transform: translate(-50%, -50%) translateX(6px); } 75% { transform: translate(-50%, -50%) translateX(-6px); } }
        @keyframes l496-portal { 0% { opacity: 0; transform: translate(-50%, -50%) scale(.3); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
        @keyframes l496-twinkle { 0% { opacity: .2; } 100% { opacity: .9; } }
      `}</style>

      {/* scenery: pine lab */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2A322C" stroke="#3E4A44" strokeWidth="7" />
          {/* floor band */}
          <rect x="6" y="368" width="888" height="86" fill="#323C34" opacity="0.9" />
          <path d="M 6 372 L 894 372" stroke="#3E4A44" strokeWidth="4" opacity="0.8" />
          {/* gear decorations */}
          <circle cx="170" cy="120" r="28" fill="none" stroke="#4E5A50" strokeWidth="6" strokeDasharray="9 8" opacity="0.6" />
          <circle cx="170" cy="120" r="10" fill="none" stroke="#4E5A50" strokeWidth="5" opacity="0.6" />
          <circle cx="740" cy="310" r="22" fill="none" stroke="#4E5A50" strokeWidth="5" strokeDasharray="8 7" opacity="0.55" />
          <circle cx="740" cy="310" r="8" fill="none" stroke="#4E5A50" strokeWidth="4" opacity="0.55" />
        </svg>
      </div>

      {/* hanging lamp */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(830)}%`, top: `${pctY(90)}%`, width: "7%", minWidth: 54, aspectRatio: "80 / 200", transform: "translate(-50%, -50%)", zIndex: 8, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }}>
        <LampArt />
      </div>

      {/* time machine console */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(MACHINE.x)}%`,
          top: `${pctY(MACHINE.y)}%`,
          width: "34%",
          minWidth: 240,
          aspectRatio: "340 / 260",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          cursor: "default",
          filter: "drop-shadow(0 5px 7px rgba(0,0,0,.35))",
          animation: machineReady ? "l496-win 1.6s ease-in-out infinite" : undefined,
        }}
      >
        <MachineArt />
      </div>

      {/* era label screen overlay */}
      <div aria-hidden style={{ position: "absolute", left: `${pctX(SCREEN.x)}%`, top: `${pctY(SCREEN.y)}%`, width: "16%", minWidth: 120, transform: "translate(-50%, -50%)", zIndex: 13, textAlign: "center" }}>
        <span className="text-sm font-black" style={{ color: "#FFD154", textShadow: "0 0 8px rgba(255,209,84,.45)" }} dir={fa ? "rtl" : "ltr"}>
          {screenLabel}
        </span>
      </div>

      {/* mini portal pops open above the machine when ready */}
      {machineReady && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: `${pctX(PORTAL.x)}%`,
            top: `${pctY(PORTAL.y)}%`,
            width: "9%",
            minWidth: 64,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 16,
            animation: "l496-portal .6s ease both",
            filter: "drop-shadow(0 0 10px rgba(123,224,174,.6))",
          }}
        >
          <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
            <circle cx="50" cy="50" r="42" fill="#1E2A24" stroke="#7BE0AE" strokeWidth="6" />
            <circle cx="50" cy="50" r="28" fill="#7BE0AE" opacity="0.85" />
            <path d="M 30 42 Q 50 30 70 44" fill="none" stroke="#FFFDF4" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
            <path d="M 34 62 Q 52 72 68 58" fill="none" stroke="#FFFDF4" strokeWidth="3.5" strokeLinecap="round" opacity="0.4" />
            <circle cx="10" cy="22" r="3" fill="#FFD154" style={{ animation: "l496-twinkle 1.4s ease-in-out infinite alternate" }} />
            <circle cx="90" cy="18" r="2.5" fill="#FFD154" style={{ animation: "l496-twinkle 1.7s ease-in-out .3s infinite alternate" }} />
            <circle cx="86" cy="84" r="2.5" fill="#FFD154" style={{ animation: "l496-twinkle 1.5s ease-in-out .6s infinite alternate" }} />
          </svg>
        </div>
      )}

      {/* three era levers */}
      {LEVERS.map((lv, i) => {
        const isPulled = pulled[i];
        const strongNext = hintPulse >= 3 && !frozen && nextIdx === i;
        return (
          <div
            key={`lv${i}`}
            role="button"
            aria-label={fa ? (lv.icon === "rocket" ? "اهرم آینده" : lv.icon === "pyramid" ? "اهرم گذشته" : "اهرم حال") : lv.icon === "rocket" ? "future lever" : lv.icon === "pyramid" ? "past lever" : "present lever"}
            onClick={() => tapLever(i)}
            style={{
              position: "absolute",
              left: `${pctX(lv.x)}%`,
              top: `${pctY(320)}%`,
              width: "10%",
              minWidth: 76,
              aspectRatio: "110 / 150",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              cursor: frozen ? "default" : "pointer",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))",
              animation: shakeIdx === i ? "l496-shake .4s ease" : strongNext || (strongPast && i === 1) ? "l496-strong 1.1s ease-in-out infinite" : hlAll ? `l496-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <LeverArt icon={lv.icon} pulled={isPulled} />
          </div>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9D3C0]" style={{ textShadow: "0 1px 3px rgba(10,14,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "اهرم‌ها را به ترتیب گذشته، حال و آینده کشیدم و ماشین زنده شد."
              : "I pulled the levers past, present, future — and the machine came alive."
            : fa
              ? "ماشین زمان سه اهرم دارد؛ ترتیب درست چیست؟"
              : "The time machine has three levers; what is the right order?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#2A322C", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ماشین زمان فعال شد!" : "The time machine is alive!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#35604B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
