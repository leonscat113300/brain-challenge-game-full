"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 477 — The Runaway Train («قطار بی‌ترمز») — World 50.           */
/* DOCX question: «قطار فضایی نمی‌تواند متوقف شود.» /                    */
/* "The space train cannot stop."                                       */
/* DOCX solution: «مسیر ریل را به سمت سکوی توقف منحرف کن.» /             */
/* "Redirect the rail toward the stop platform."                        */
/* Mechanic: Rail-Switch Reroute (hard).                                */
/* SCENE: dashed rounded-rect rail LOOP spanning x 150..650 /           */
/* y 120..360; a cute space train (engine + 2 wagons with faces) runs   */
/* the loop continuously via ONE rAF loop (angle/distance param in a    */
/* ref, positions computed from SVGPathElement.getPointAtLength). A     */
/* BRANCH rail leaves the loop's top-right junction (650,180) and       */
/* curves to a STOP PLATFORM at (770,130) with the sign                 */
/* «سکوی توقف» / "Stop platform". Two switch levers at (300,240) and    */
/* (520,150) point either along the loop or toward the platform;        */
/* clicking toggles (sfx.click + handle rotates via CSS transition).    */
/* INTERACTION: while BOTH switches point at the platform branch, the   */
/* next pass of the junction diverts the train onto the branch; it      */
/* rolls in, brakes (spark particles), stops → badge «ایستگاه!» /       */
/* "Station reached!" → win. Either switch back on the loop → keeps     */
/* looping (no penalty). Tapping the train → throttled mistake toast    */
/* «ترمزی در کار نیست؛ سوییچ‌ها را بچرخان!».                             */
/* rAF lifecycle: stops scheduling when the train arrives (win), and    */
/* cancelAnimationFrame runs in the useEffect cleanup (unmount).        */
/* hintPulse: 1→glow both switches · 2→glow branch rail + platform ·    */
/* 3→glow switches + platform.                                          */
/* KEY LAYOUT: loop 150..650 × 120..360 · junction (650,180) ·          */
/* branch → (756,114) · platform (770,130) · levers (300,240)/(520,150).*/
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const JX = 650;
const JY = 180;
const LOOP_D = "M 210 120 L 590 120 A 60 60 0 0 1 650 180 L 650 300 A 60 60 0 0 1 590 360 L 210 360 A 60 60 0 0 1 150 300 L 150 180 A 60 60 0 0 1 210 120 Z";
const BRANCH_D = "M 650 180 C 700 150 726 118 756 114";
const SPEED = 0.165; /* viewBox units per ms along the loop */
const V_MIN = 0.045; /* creeping speed after braking */
const WAGON_OFF = [0, 34, 68];

type TrainPos = { x: number; y: number; a: number };

/* cute engine facing right */
function EngineArt() {
  return (
    <svg viewBox="0 0 90 56" className="block h-full w-full" aria-hidden>
      <rect x="4" y="14" width="58" height="30" rx="14" fill="#F48FB1" stroke="#C25E7E" strokeWidth="4" />
      <rect x="12" y="6" width="10" height="10" rx="3" fill="#E8654F" stroke="#B54A38" strokeWidth="2.5" />
      <path d="M 62 16 L 62 44 L 82 44 Q 88 44 88 36 L 88 26 Q 88 16 78 16 Z" fill="#FFFDF5" stroke="#C25E7E" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="74" cy="30" r="8" fill="#CDEEEA" stroke="#4DB6AC" strokeWidth="2.5" />
      <circle cx="71.5" cy="29" r="1.8" fill="#1F5E58" />
      <circle cx="76.5" cy="29" r="1.8" fill="#1F5E58" />
      <path d="M 71 33 Q 74 35.5 77 33" fill="none" stroke="#1F5E58" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="22" cy="46" r="8" fill="#5B4B7A" stroke="#3A2B5F" strokeWidth="2.5" />
      <circle cx="52" cy="46" r="8" fill="#5B4B7A" stroke="#3A2B5F" strokeWidth="2.5" />
      <circle cx="22" cy="46" r="2.5" fill="#C9B8E8" />
      <circle cx="52" cy="46" r="2.5" fill="#C9B8E8" />
    </svg>
  );
}

/* wagon with a happy face */
function WagonArt({ body, edge }: { body: string; edge: string }) {
  return (
    <svg viewBox="0 0 80 52" className="block h-full w-full" aria-hidden>
      <rect x="6" y="10" width="68" height="30" rx="12" fill={body} stroke={edge} strokeWidth="4" />
      <circle cx="40" cy="25" r="9" fill="#FFFDF5" stroke={edge} strokeWidth="2.5" />
      <circle cx="37" cy="23" r="2" fill="#3A2B5F" />
      <circle cx="43" cy="23" r="2" fill="#3A2B5F" />
      <path d="M 37 28 Q 40 30.5 43 28" fill="none" stroke="#3A2B5F" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22" cy="42" r="7" fill="#5B4B7A" stroke="#3A2B5F" strokeWidth="2.5" />
      <circle cx="58" cy="42" r="7" fill="#5B4B7A" stroke="#3A2B5F" strokeWidth="2.5" />
      <circle cx="22" cy="42" r="2" fill="#C9B8E8" />
      <circle cx="58" cy="42" r="2" fill="#C9B8E8" />
    </svg>
  );
}

/* switch lever: colored handle points toward the platform (on) or the loop (off) */
function SwitchArt({ on }: { on: boolean }) {
  const col = on ? "#7CB56B" : "#E8654F";
  const dark = on ? "#4E7E43" : "#B54A38";
  return (
    <svg viewBox="0 0 90 80" className="block h-full w-full" aria-hidden>
      <rect x="24" y="52" width="42" height="18" rx="8" fill="#8E76B8" stroke="#6B5896" strokeWidth="3" />
      <circle cx="45" cy="52" r="7" fill="#5B4B7A" />
      <g style={{ transformBox: "view-box", transformOrigin: "45px 52px", transform: `rotate(${on ? -34 : 34}deg)`, transition: "transform .28s cubic-bezier(.4,1.6,.6,1)" }}>
        <line x1="45" y1="52" x2="45" y2="20" stroke={col} strokeWidth="7" strokeLinecap="round" />
        <circle cx="45" cy="17" r="8" fill={col} stroke={dark} strokeWidth="3" />
      </g>
      <circle cx="45" cy="52" r="3" fill="#3A2B5F" />
    </svg>
  );
}

export default function Level477({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [sw, setSw] = useState<[boolean, boolean]>(() => [solved, solved]);
  const [train, setTrain] = useState<TrainPos[]>(() =>
    solved
      ? [
          { x: 756, y: 114, a: 352 },
          { x: 722, y: 130, a: 340 },
          { x: 690, y: 150, a: 322 },
        ]
      : [
          { x: 210, y: 120, a: 0 },
          { x: 176, y: 120, a: 0 },
          { x: 142, y: 120, a: 0 },
        ],
  );
  const [sparks, setSparks] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const loopPathRef = useRef<SVGPathElement | null>(null);
  const branchPathRef = useRef<SVGPathElement | null>(null);
  const swRef = useRef<[boolean, boolean]>([solved, solved]);
  const modeRef = useRef<"loop" | "branch">("loop");
  const sRef = useRef(0);
  const bsRef = useRef(0);
  const vRef = useRef(SPEED);
  const sJRef = useRef(0);
  const stoppedRef = useRef(solved);
  const solvedRef = useRef(solved);
  const lastWrongRef = useRef(0);
  const winRef = useRef(false);
  const rafRef = useRef(0);
  const timers = useRef<number[]>([]);
  const propsRef = useRef({ onSolved, onProgress });

  useEffect(() => {
    propsRef.current = { onSolved, onProgress };
  });

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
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

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCelebrate(true);
    propsRef.current.onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1200));
    timers.current.push(window.setTimeout(() => propsRef.current.onSolved(), 1700));
  }

  function toggleSwitch(i: number) {
    if (solved || winRef.current || celebrate) return;
    const n = [...sw] as [boolean, boolean];
    n[i] = !n[i];
    swRef.current = n;
    setSw(n);
    const nBoth = (n[0] ? 1 : 0) + (n[1] ? 1 : 0);
    propsRef.current.onProgress(nBoth / 4);
    sfx.click();
  }

  /* tapping the runaway train = it cannot stop (throttled mistake) */
  function tapTrain() {
    if (solved || winRef.current || celebrate) return;
    wrong({ fa: "ترمزی در کار نیست؛ سوییچ‌ها را بچرخان!", en: "No brakes here; flip the switches!" });
  }

  /* ONE rAF loop drives the train along loop + branch. It stops
     scheduling when the train arrives (win) and is canceled on unmount. */
  useEffect(() => {
    const loop = loopPathRef.current;
    const branch = branchPathRef.current;
    if (!loop || !branch) return;
    const L = loop.getTotalLength();
    const BL = branch.getTotalLength();

    /* locate the junction's length-coordinate on the loop once */
    let sJ = 0;
    let best = Infinity;
    for (let s = 0; s < L; s += 3) {
      const p = loop.getPointAtLength(s);
      const d = Math.hypot(p.x - JX, p.y - JY);
      if (d < best) {
        best = d;
        sJ = s;
      }
    }
    sJRef.current = sJ;

    const angleOf = (p: DOMPoint, q: DOMPoint) => (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;

    /* engine + wagons: offset units trail behind along branch, else loop */
    const posAt = (s: number, bs: number, off: number): TrainPos => {
      const t = bs - off;
      if (t >= 0) {
        const p = branch.getPointAtLength(Math.min(t, BL));
        const q = branch.getPointAtLength(Math.min(t + 3, BL));
        return { x: p.x, y: p.y, a: angleOf(p, q) };
      }
      const ls = bs < 0 ? (((s - off) % L) + L) % L : (((sJRef.current + t) % L) + L) % L;
      const p = loop.getPointAtLength(ls);
      const q = loop.getPointAtLength((ls + 3) % L);
      return { x: p.x, y: p.y, a: angleOf(p, q) };
    };

    const renderLoop = () =>
      setTrain([posAt(sRef.current, -1, WAGON_OFF[0]), posAt(sRef.current, -1, WAGON_OFF[1]), posAt(sRef.current, -1, WAGON_OFF[2])]);
    const renderBranch = () =>
      setTrain([posAt(0, bsRef.current, WAGON_OFF[0]), posAt(0, bsRef.current, WAGON_OFF[1]), posAt(0, bsRef.current, WAGON_OFF[2])]);

    if (solvedRef.current) {
      stoppedRef.current = true;
      bsRef.current = BL;
      renderBranch();
      return;
    }
    renderLoop();

    function arrive() {
      stoppedRef.current = true;
      setSparks(true);
      sfx.shake();
      sfx.pop();
      timers.current.push(window.setTimeout(() => winSequence(), 550));
    }

    let raf = 0;
    let last = window.performance.now();
    const tick = (ts: number) => {
      if (stoppedRef.current || winRef.current) return; /* halts on win */
      const dt = Math.min(48, ts - last);
      last = ts;
      if (modeRef.current === "loop") {
        sRef.current = (sRef.current + SPEED * dt) % L;
        const p = loop.getPointAtLength(sRef.current);
        /* divert at the junction only while both switches point platform */
        if (swRef.current[0] && swRef.current[1] && Math.hypot(p.x - JX, p.y - JY) < 15) {
          modeRef.current = "branch";
          bsRef.current = 0;
          vRef.current = SPEED;
          sfx.whoosh();
        }
        renderLoop();
      } else {
        /* ease onto the platform with a long brake */
        vRef.current = V_MIN + (vRef.current - V_MIN) * Math.pow(0.5, dt / 330);
        bsRef.current += vRef.current * dt;
        if (bsRef.current >= BL) {
          bsRef.current = BL;
          renderBranch();
          arrive();
          return; /* stop the rAF loop entirely */
        }
        renderBranch();
      }
      raf = window.requestAnimationFrame(tick);
      rafRef.current = raf;
    };
    raf = window.requestAnimationFrame(tick);
    rafRef.current = raf;
    return () => window.cancelAnimationFrame(rafRef.current);
  }, []);

  const frozen = solved || celebrate;
  const bothOn = sw[0] && sw[1];
  const hlSw = !frozen && (hintPulse === 1 || hintPulse === 3);
  const hlPlat = !frozen && (hintPulse === 2 || hintPulse === 3);
  const hlBranch = !frozen && hintPulse === 2;

  return (
    <Scene bg="#221D42">
      <style>{`
        @keyframes l477-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); transform: scale(1); } 50% { filter: drop-shadow(0 0 10px #FFD154); transform: scale(1.05); } }
        @keyframes l477-hintf { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 10px #FFD154); } }
        @keyframes l477-march { to { stroke-dashoffset: -22; } }
        @keyframes l477-pulse { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
        @keyframes l477-spark { from { transform: translate(0,0); opacity: 1; } to { transform: translate(26px,0); opacity: 0; } }
        @keyframes l477-twinkle { from { opacity: .3; } to { opacity: .9; } }
      `}</style>

      {/* scenery: cosmos + rails */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2C2652" stroke="#7E6BB0" strokeWidth="7" />
          {(
            [
              [110, 70, 5],
              [300, 55, 4],
              [430, 80, 3],
              [580, 60, 4],
              [830, 250, 4],
              [70, 320, 4],
              [250, 415, 4],
              [520, 420, 3],
              [860, 90, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#C9B8E8" style={{ animation: `l477-twinkle ${1.3 + (si % 3) * 0.4}s ease-in-out ${(si % 4) * 0.3}s infinite alternate` }} />
          ))}
          {/* ringed planet */}
          <g transform="translate(100 190)">
            <circle r="15" fill="#CE93D8" stroke="#A66BC0" strokeWidth="3.5" />
            <ellipse rx="25" ry="7" fill="none" stroke="#A66BC0" strokeWidth="3" transform="rotate(-16)" />
          </g>
          {/* loop track */}
          <path
            ref={(el) => {
              loopPathRef.current = el; /* path geometry source for the train */
            }}
            d={LOOP_D}
            fill="none"
            stroke="#9C8BC8"
            strokeWidth="7"
            strokeDasharray="14 11"
            strokeLinecap="round"
          />
          {/* branch rail to the platform */}
          <path
            ref={(el) => {
              branchPathRef.current = el; /* path geometry source for the diversion */
            }}
            d={BRANCH_D}
            fill="none"
            stroke="#B7A6D6"
            strokeWidth="6.5"
            strokeDasharray="12 10"
            strokeLinecap="round"
            style={{ animation: hlBranch ? `l477-hintf 1.1s ease-in-out ${hintPulse}` : bothOn && !celebrate ? "l477-march .55s linear infinite" : undefined }}
          />
          {/* junction marker */}
          <circle cx={JX} cy={JY} r="8" fill={bothOn ? "#7CB56B" : "#8E76B8"} stroke="#3A2B5F" strokeWidth="2.5" style={{ animation: bothOn && !celebrate ? "l477-pulse 1s ease-in-out infinite" : undefined }} />
        </svg>
      </div>

      {/* stop platform with bilingual sign */}
      <div
        className="absolute"
        aria-label={fa ? "سکوی توقف" : "stop platform"}
        style={{
          left: `${pctX(770)}%`,
          top: `${pctY(130)}%`,
          width: "13%",
          minWidth: 104,
          aspectRatio: "150 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
        }}
      >
        <div style={{ width: "100%", height: "100%", position: "relative", animation: hlPlat ? `l477-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <svg viewBox="0 0 150 120" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="71" y="16" width="8" height="52" fill="#A9703F" />
            <rect x="30" y="66" width="112" height="20" rx="9" fill="#D9A05B" stroke="#A9703F" strokeWidth="4" />
            <line x1="40" y1="71" x2="132" y2="71" stroke="#F0C08C" strokeWidth="3" strokeLinecap="round" />
            <rect x="44" y="86" width="14" height="22" rx="5" fill="#A9703F" />
            <rect x="114" y="86" width="14" height="22" rx="5" fill="#A9703F" />
          </svg>
          <div className="absolute" style={{ left: "50%", top: "-4%", transform: "translateX(-50%)", background: "#FFD154", border: "3px solid #C98A3E", borderRadius: 10, padding: "1px 8px", whiteSpace: "nowrap", boxShadow: "0 2px 4px rgba(0,0,0,.3)" }}>
            <span className="font-black text-[#5B4234]" style={{ fontSize: "clamp(9px, 1.5vw, 13px)" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "سکوی توقف" : "Stop platform"}
            </span>
          </div>
        </div>
      </div>

      {/* the runaway space train: engine + two wagons */}
      {train.map((t, i) => (
        <div
          key={`tr${i}`}
          className="absolute"
          role={i === 0 ? "button" : undefined}
          aria-label={i === 0 ? (fa ? "قطار فضایی" : "space train") : undefined}
          onClick={i === 0 ? tapTrain : undefined}
          style={{
            left: `${pctX(t.x)}%`,
            top: `${pctY(t.y)}%`,
            width: i === 0 ? "12%" : "10.5%",
            minWidth: i === 0 ? 78 : 68,
            aspectRatio: i === 0 ? "90 / 56" : "80 / 52",
            transform: `translate(-50%, -50%) rotate(${t.a}deg)`,
            zIndex: 28,
            cursor: i === 0 && !frozen ? "pointer" : "default",
          }}
        >
          {i === 0 ? <EngineArt /> : <WagonArt body={i === 1 ? "#FFD154" : "#7CB56B"} edge={i === 1 ? "#E8A832" : "#4E7E43"} />}
        </div>
      ))}

      {/* brake sparks at the platform */}
      {sparks && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(756)}%`, top: `${pctY(114)}%`, width: 0, height: 0, zIndex: 34 }}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <div key={`sk${k}`} className="absolute" style={{ width: 0, height: 0, transform: `rotate(${k * 60}deg)` }}>
              <div
                className="absolute"
                style={{
                  width: 9,
                  height: 9,
                  left: -4.5,
                  top: -4.5,
                  borderRadius: "50%",
                  background: k % 2 ? "#FFD154" : "#FFF59D",
                  animation: `l477-spark .7s ease-out ${(k * 0.05).toFixed(2)}s forwards`,
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* the two switch levers */}
      {[0, 1].map((i) => (
        <div
          key={`swv${i}`}
          className="absolute"
          role={frozen ? undefined : "button"}
          aria-label={fa ? `اهرم سوییچ ${i + 1}` : `switch lever ${i + 1}`}
          onClick={() => toggleSwitch(i)}
          style={{
            left: `${pctX(i === 0 ? 300 : 520)}%`,
            top: `${pctY(i === 0 ? 240 : 150)}%`,
            width: "9%",
            minWidth: 64,
            aspectRatio: "90 / 80",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
          }}
        >
          <div style={{ width: "100%", height: "100%", animation: hlSw ? `l477-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <SwitchArt on={sw[i]} />
          </div>
        </div>
      ))}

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
        <p className="text-center text-xs font-black text-[#EFE4FA]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سوییچ‌ها را چرخاندم تا مسیر ریل به سکوی توقف برود؛ قطار ایستاد."
              : "I flipped the switches so the rail bends toward the stop platform; the train halted."
            : fa
              ? "قطار فضایی نمی‌تواند متوقف شود."
              : "The space train cannot stop."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C98A3E", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ایستگاه!" : "Station reached!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#C98A3E" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
