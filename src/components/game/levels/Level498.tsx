"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 498 — The Safe Path («مسیر امن»). World 52 «دروازهٔ نهایی»:      */
/* a twilight meadow forks into three wavy dashed paths ending at      */
/* three identical stone gates. Two paths hide warning signs that are  */
/* invisible at first; sweeping a draggable magnifier over them pops   */
/* the signs into view permanently. Only the bottom path is sign-free. */
/* Mechanic: Magnifier-Sweep Sign Reveal (medium).                     */
/* SCENE: bg #2A3630; hero (115,240) w8%; gates (810,130)(810,245)     */
/* (810,355) w9%; hidden signs: top (330,165)(560,125), mid (300,242)  */
/* (480,258)(650,238) w6%; magnifier (450,410) w12%; grass tufts and   */
/* four twinkling fireflies on the backdrop.                           */
/* INTERACTION: drag the magnifier (useDragMove) — any hidden sign     */
/* whose center comes within 100px of the lens center is revealed      */
/* (sfx.tick, persistent, transition .35s). Tap gate k: k===2 → the    */
/* hero walks the safe path (1.3s, path turns solid #7BE0AE), sfx.cheer */
/* → winSequence 1400ms later; otherwise the hero bumps forward-and-   */
/* back, the gate shakes and a mistake fires.                          */
/* hintPulse: 1→glow magnifier; 2→glow magnifier + all gates;          */
/* 3→strong glow magnifier + gentle glow bottom gate.                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const GATES = [
  { x: 810, y: 130 },
  { x: 810, y: 245 },
  { x: 810, y: 355 },
];
const PATHS = [
  "M 140 240 Q 300 140 480 130 T 780 130",
  "M 140 240 Q 320 250 500 245 T 780 245",
  "M 140 240 Q 300 340 500 352 T 780 355",
];
const SIGNS: { x: number; y: number }[] = [
  { x: 330, y: 165 },
  { x: 560, y: 125 },
  { x: 300, y: 242 },
  { x: 480, y: 258 },
  { x: 650, y: 238 },
];
const TUFTS: [number, number][] = [
  [80, 398],
  [240, 404],
  [400, 398],
  [560, 404],
  [700, 398],
  [840, 404],
];
const FLIES: [number, number][] = [
  [160, 140],
  [420, 90],
  [640, 170],
  [250, 300],
];

/* cute flat hero: round head, pine body, bobbing idle */
function HeroArt({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      {/* legs */}
      <rect x="28" y="100" width="11" height="17" rx="5" fill="#22453A" />
      <rect x="51" y="100" width="11" height="17" rx="5" fill="#22453A" />
      {/* body */}
      <rect x="20" y="56" width="50" height="50" rx="20" fill="#35604B" stroke="#22453A" strokeWidth="5" />
      {/* arms */}
      <path d={happy ? "M 20 66 Q 4 56 8 42" : "M 20 66 Q 10 74 12 86"} fill="none" stroke="#22453A" strokeWidth="6" strokeLinecap="round" />
      <path d={happy ? "M 70 66 Q 86 56 82 42" : "M 70 66 Q 80 74 78 86"} fill="none" stroke="#22453A" strokeWidth="6" strokeLinecap="round" />
      {/* head */}
      <circle cx="45" cy="34" r="22" fill="#F2C9A0" stroke="#C89B72" strokeWidth="4" />
      {/* hair tuft */}
      <path d="M 36 14 Q 45 6 54 14" fill="none" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
      {/* face */}
      <circle cx="38" cy="32" r="2.8" fill="#3A2B20" />
      <circle cx="52" cy="32" r="2.8" fill="#3A2B20" />
      <path d={happy ? "M 37 40 Q 45 48 53 40" : "M 38 40 Q 45 45 52 40"} fill="none" stroke="#3A2B20" strokeWidth="3" strokeLinecap="round" />
      {/* cheeks */}
      <circle cx="32" cy="38" r="3" fill="#E8A87C" opacity="0.7" />
      <circle cx="58" cy="38" r="3" fill="#E8A87C" opacity="0.7" />
    </svg>
  );
}

/* identical stone gate with pine-green door */
function GateArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* stone arch */}
      <path d="M 10 146 L 10 62 Q 10 10 55 10 Q 100 10 100 62 L 100 146 Z" fill="#6B7A6E" stroke="#4E5B52" strokeWidth="6" />
      {/* stone seams */}
      <path d="M 14 80 L 96 80 M 14 102 L 96 102 M 14 124 L 96 124" stroke="#5C6B60" strokeWidth="3" opacity="0.7" />
      {/* opening */}
      <path d="M 26 146 L 26 76 Q 26 36 55 36 Q 84 36 84 76 L 84 146 Z" fill="#2A3630" />
      {/* pine door */}
      <rect x="30" y="60" width="50" height="86" rx="8" fill="#35604B" stroke="#22453A" strokeWidth="4" />
      <path d="M 55 64 L 55 142" stroke="#22453A" strokeWidth="3" opacity="0.8" />
      <circle cx="50" cy="104" r="3" fill="#C9A227" />
      <circle cx="60" cy="104" r="3" fill="#C9A227" />
    </svg>
  );
}

/* hidden warning sign: yellow triangle + dark exclamation */
function SignArt() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <path d="M 50 12 L 92 82 Q 94 88 87 88 L 13 88 Q 6 88 8 82 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="5" strokeLinejoin="round" />
      {/* worried eyes */}
      <circle cx="38" cy="50" r="3.4" fill="#4E342E" />
      <circle cx="62" cy="50" r="3.4" fill="#4E342E" />
      {/* exclamation */}
      <rect x="46" y="58" width="8" height="16" rx="4" fill="#4E342E" />
      <circle cx="50" cy="79" r="3.4" fill="#4E342E" />
    </svg>
  );
}

/* magnifier: golden lens + rotated wooden handle */
function MagArt() {
  return (
    <svg viewBox="0 0 120 130" className="block h-full w-full" aria-hidden>
      {/* handle */}
      <line x1="80" y1="82" x2="102" y2="112" stroke="#8B5A2B" strokeWidth="16" strokeLinecap="round" />
      <line x1="80" y1="82" x2="102" y2="112" stroke="#A9743C" strokeWidth="8" strokeLinecap="round" />
      {/* lens */}
      <circle cx="50" cy="48" r="36" fill="rgba(255,241,180,.25)" stroke="#C9A227" strokeWidth="6" />
      {/* shine */}
      <path d="M 30 38 Q 36 26 50 24" fill="none" stroke="#FFF3D6" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <circle cx="58" cy="58" r="3" fill="#FFF3D6" opacity="0.8" />
    </svg>
  );
}

export default function Level498({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [revealed, setRevealed] = useState<boolean[]>(() => SIGNS.map(() => solved));
  const [heroWalk, setHeroWalk] = useState(() => solved);
  const [heroBump, setHeroBump] = useState(false);
  const [gateShake, setGateShake] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const magRef = useRef<HTMLDivElement | null>(null);
  const signRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;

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

  /* magnifier drag: the tool always springs back to its base spot */
  const magDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate) return;
    if (!d.everMoved) return;
  });

  /* sweep reveal: while dragging, any hidden sign whose center is within
     100px of the lens center pops in permanently */
  useEffect(() => {
    if (frozen || !magDrag.dragging) return;
    const mag = magRef.current;
    if (!mag) return;
    const r = mag.getBoundingClientRect();
    const mx = r.left + r.width / 2;
    const my = r.top + r.height / 2;
    SIGNS.forEach((_, i) => {
      const el = signRefs.current[i];
      if (!el || revealed[i]) return;
      const s = el.getBoundingClientRect();
      const dist = Math.hypot(s.left + s.width / 2 - mx, s.top + s.height / 2 - my);
      if (dist < 100) {
        setRevealed((prev) => prev.map((v, j) => (j === i ? true : v)));
        sfx.tick();
      }
    });
  }, [magDrag.x, magDrag.y, magDrag.dragging, frozen, revealed]);

  function tapGate(k: number) {
    if (winRef.current || solved || celebrate) return;
    if (k === 2) {
      /* bottom path is the safe one */
      setHeroWalk(true);
      sfx.cheer();
      timers.current.push(window.setTimeout(() => winSequence(), 1400));
      return;
    }
    /* dangerous gate: hero bumps right and back, gate shakes */
    setHeroBump(true);
    setGateShake(k);
    timers.current.push(window.setTimeout(() => setHeroBump(false), 380));
    timers.current.push(window.setTimeout(() => setGateShake(null), 520));
    wrong({ fa: "این مسیر نشانه‌های خطر دارد!", en: "This path has danger signs!" });
  }

  const hlMag = (hintPulse === 1 || hintPulse === 2) && !frozen;
  const hlMagStrong = hintPulse >= 3 && !frozen;
  const hlGates = hintPulse === 2 && !frozen;
  const hlGateBottom = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#2A3630">
      <style>{`
        @keyframes l498-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l498-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l498-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes l498-shake { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-4deg) translateX(-4px); } 75% { transform: rotate(4deg) translateX(4px); } }
        @keyframes l498-twinkle { 0% { opacity: .15; } 100% { opacity: .9; } }
      `}</style>

      {/* scenery: twilight meadow with three forked paths */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2A3630" stroke="#1D2622" strokeWidth="7" />
          {/* floor band */}
          <rect x="6" y="380" width="888" height="74" fill="#232E29" opacity="0.9" />
          <path d="M 6 384 L 894 384" stroke="#3A4A40" strokeWidth="4" opacity="0.8" />
          {/* three wavy dashed paths; the safe one turns solid green on win */}
          <path d={PATHS[0]} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="5" strokeDasharray="10 9" strokeLinecap="round" />
          <path d={PATHS[1]} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="5" strokeDasharray="10 9" strokeLinecap="round" />
          <path
            d={PATHS[2]}
            fill="none"
            stroke={heroWalk ? "#7BE0AE" : "rgba(255,255,255,.35)"}
            strokeWidth="5"
            strokeDasharray={heroWalk ? undefined : "10 9"}
            strokeLinecap="round"
            style={{ transition: "stroke .8s ease" }}
          />
          {/* grass tufts */}
          {TUFTS.map(([tx, ty], ti) => (
            <path
              key={`tf${ti}`}
              d={`M ${tx} ${ty} q 3 -16 6 0 M ${tx + 9} ${ty} q 3 -12 6 0 M ${tx - 9} ${ty} q 3 -12 6 0`}
              stroke="#4E7D64"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              opacity="0.8"
            />
          ))}
          {/* fireflies */}
          {FLIES.map(([fx, fy], fi) => (
            <circle key={`ff${fi}`} cx={fx} cy={fy} r="3" fill="#FFE082" style={{ animation: `l498-twinkle ${1.5 + (fi % 3) * 0.5}s ease-in-out ${(fi % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* hidden warning signs (revealed by the magnifier sweep) */}
      {SIGNS.map((sg, i) => (
        <div
          key={`sign${i}`}
          ref={(el) => {
            signRefs.current[i] = el;
          }}
          role="img"
          aria-label={revealed[i] ? (fa ? "نشانهٔ خطر" : "warning sign") : fa ? "نشانهٔ پنهان" : "hidden sign"}
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(sg.x)}%`,
            top: `${pctY(sg.y)}%`,
            width: "6%",
            minWidth: 44,
            aspectRatio: "100 / 100",
            transform: `translate(-50%, -50%) scale(${revealed[i] ? 1 : 0.4})`,
            opacity: revealed[i] ? 1 : 0,
            zIndex: 12,
            transition: "opacity .35s ease, transform .35s cubic-bezier(.5,1.6,.4,1)",
            filter: "drop-shadow(0 3px 5px rgba(0,0,0,.4))",
          }}
        >
          <SignArt />
        </div>
      ))}

      {/* the three gates */}
      {GATES.map((g, k) => {
        const gentle = k === 2 ? hlGates || hlGateBottom : hlGates;
        return (
          <div
            key={`gate${k}`}
            role="button"
            aria-label={fa ? `دروازهٔ ${num(k + 1)}` : `gate ${k + 1}`}
            onClick={() => tapGate(k)}
            style={{
              position: "absolute",
              left: `${pctX(g.x)}%`,
              top: `${pctY(g.y)}%`,
              width: "9%",
              minWidth: 70,
              aspectRatio: "110 / 150",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              cursor: frozen ? "default" : "pointer",
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,.4))",
              animation: gentle ? `l498-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: gateShake === k ? "l498-shake .45s ease" : undefined }}>
              <GateArt />
            </div>
          </div>
        );
      })}

      {/* cute hero, bobbing in place / walking the safe path on win */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: `${pctX(heroWalk ? 810 : heroBump ? 175 : 115)}%`,
          top: `${pctY(heroWalk ? 355 : 240)}%`,
          width: "8%",
          minWidth: 56,
          aspectRatio: "90 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 18,
          transition: heroWalk ? "left 1.3s ease-in-out, top 1.3s ease-in-out" : "left .35s ease, top .35s ease",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: "l498-bob 2s ease-in-out infinite" }}>
          <HeroArt happy={heroWalk || frozen} />
        </div>
      </div>

      {/* draggable magnifier */}
      <div
        ref={(el) => {
          magRef.current = el;
        }}
        role="button"
        aria-label={fa ? "ذره‌بین جادویی" : "magic magnifier"}
        {...(frozen ? {} : magDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(410)}%`,
          width: "12%",
          minWidth: 88,
          aspectRatio: "120 / 130",
          transform: `translate(calc(-50% + ${magDrag.x}px), calc(-50% + ${magDrag.y}px))`,
          zIndex: magDrag.dragging ? 30 : 22,
          cursor: frozen ? "default" : magDrag.dragging ? "grabbing" : "grab",
          transition: magDrag.dragging ? "none" : "transform .45s cubic-bezier(.5,1.6,.4,1)",
          filter: magDrag.dragging ? "drop-shadow(0 0 14px rgba(255,209,84,.85))" : "drop-shadow(0 4px 6px rgba(0,0,0,.4))",
          animation: hlMagStrong ? "l498-hintstrong 1.1s ease-in-out infinite" : hlMag ? `l498-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <MagArt />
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#BFD8C6]" style={{ textShadow: "0 1px 3px rgba(6,14,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "با ذره‌بین نشانه‌ها را پیدا کردم و از مسیر بی‌خطر گذشتم."
              : "I revealed the signs with the magnifier and crossed the sign-free path."
            : fa
              ? "کدام مسیر در جهان موازی امن است؟"
              : "Which path in the parallel world is safe?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#22453A", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مسیر امن پیدا شد!" : "The safe path found!"}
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
