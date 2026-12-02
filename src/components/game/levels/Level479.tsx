"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Hungry Black Hole («سیاه‌چالهٔ گرسنه»). DOCX:               */
/* «سیاه‌چاله همه‌چیز را می‌بلعد؛ سفینه را نجات بده.» — a worried cute    */
/* spaceship drifts toward a swirling black hole. Two round ENGINE      */
/* buttons sit at the bottom; the ship only escapes when BOTH engines   */
/* are pressed at the same time, charging a power bar for ~1.3s.        */
/* Mechanic: Dual-Engine Simultaneous Hold (special).                   */
/* SCENE: dark cosmos bg (#171226); black hole at (680,225) with a      */
/* rotating spiral (CSS, stops on win) + pulled-in star specks; ship    */
/* at (230,225) drifts toward the hole; power bar at (450,80); engine   */
/* buttons «موتور چپ» (330,400) and «موتور راست» (570,400).             */
/* INTERACTION (pointer events, NOT useDragMove): each button tracks    */
/* pressed via onPointerDown/Up/Leave/Cancel. When BOTH are held (the   */
/* 500ms window OR the sequential fallback: first still held when the   */
/* second goes down) → thrust charging: bar fills over ~1.3s via rAF    */
/* writing width on the fill ref. Either button released early → bar    */
/* drains back. One button held alone ≥900ms → ship spins + throttled   */
/* mistake «فقط می‌چرخد؛ هر دو موتور را هم‌زمان فشار بده!». Bar full →   */
/* flames burst, ship zips away left in an arc, hole shudders, badge    */
/* «نجات یافت!» → win (rAF + spiral stopped).                           */
/* hintPulse: 1→glow the ship; 2→glow BOTH engine buttons;              */
/* 3→glow buttons + power bar.                                          */
/* KEY LAYOUT: hole (680,225) w26%; ship (230,225) w15%; bar (450,80)   */
/* w30%; buttons (330,400)/(570,400) w20%.                              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const CHARGE_MS = 1300;
const SOLO_MS = 900;

type Side = "L" | "R";

function star(cx: number, cy: number, r = 5): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute worried spaceship, nose pointing LEFT, two rear nozzles on the right */
function ShipArt({ flames }: { flames: boolean }) {
  return (
    <svg viewBox="0 0 180 120" className="block h-full w-full" aria-hidden>
      {/* top + bottom fins */}
      <path d="M 62 34 L 74 10 L 86 34 Z" fill="#E8654F" stroke="#C25E5E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 62 86 L 74 110 L 86 86 Z" fill="#E8654F" stroke="#C25E5E" strokeWidth="3" strokeLinejoin="round" />
      {/* rear nozzles */}
      <rect x="134" y="40" width="13" height="13" rx="3.5" fill="#C25E5E" stroke="#8E3B3B" strokeWidth="2.5" />
      <rect x="134" y="68" width="13" height="13" rx="3.5" fill="#C25E5E" stroke="#8E3B3B" strokeWidth="2.5" />
      {/* escape flames burst from both rear engines */}
      {flames && (
        <>
          <path d="M 147 46 Q 166 40 179 46 Q 166 53 147 46 Z" fill="#FFD154" stroke="#E8654F" strokeWidth="2.5" style={{ transformBox: "fill-box", transformOrigin: "left center", animation: "l479-flameburst 1.1s ease-out forwards" }} />
          <path d="M 147 74 Q 166 68 179 74 Q 166 81 147 74 Z" fill="#FFD154" stroke="#E8654F" strokeWidth="2.5" style={{ transformBox: "fill-box", transformOrigin: "left center", animation: "l479-flameburst 1.1s ease-out .08s forwards" }} />
        </>
      )}
      {/* hull */}
      <rect x="32" y="32" width="106" height="56" rx="26" fill="#FFF3E0" stroke="#E8654F" strokeWidth="4.5" />
      {/* nose cone (points left, away from the hole) */}
      <path d="M 36 34 L 10 60 L 36 86 Z" fill="#E8654F" stroke="#C25E5E" strokeWidth="3.5" strokeLinejoin="round" />
      {/* racing stripe */}
      <path d="M 44 44 L 122 44" stroke="#F48FB1" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
      {/* round window with a worried face looking back at the hole */}
      <circle cx="82" cy="61" r="17" fill="#90CAF9" stroke="#E8654F" strokeWidth="4" />
      <circle cx="87" cy="57" r="3.4" fill="#26507B" />
      <circle cx="98" cy="57" r="3.4" fill="#26507B" />
      <path d="M 81 49 L 89 51 M 104 51 L 96 49" stroke="#26507B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 86 68 Q 90 64 93 68 Q 96 72 100 68" fill="none" stroke="#26507B" strokeWidth="2.6" strokeLinecap="round" />
      {/* sweat drop */}
      <path d="M 112 40 Q 116 46 112 49 Q 108 46 112 40 Z" fill="#90CAF9" stroke="#547AA3" strokeWidth="1.6" />
    </svg>
  );
}

/* swirling black hole: dark core + rotating spiral arms + pulled-in specks */
function BlackHoleArt({ live }: { live: boolean }) {
  return (
    <svg viewBox="0 0 220 220" className="block h-full w-full" aria-hidden>
      <circle cx="110" cy="110" r="97" fill="none" stroke="#4A3B6B" strokeWidth="4" strokeDasharray="12 10" opacity="0.55" />
      <circle cx="110" cy="110" r="62" fill="#2A1F4A" opacity="0.9" />
      <g style={live ? { transformBox: "fill-box", transformOrigin: "center", animation: "l479-spiral 16s linear infinite" } : undefined}>
        {[0, 120, 240].map((rot) => (
          <g key={rot} transform={`rotate(${rot} 110 110)`}>
            <path d="M 110 66 C 150 72 164 106 146 140 C 138 155 124 162 112 164" fill="none" stroke="#6B5A9E" strokeWidth="9" strokeLinecap="round" opacity="0.8" />
            <path d="M 110 78 C 138 84 150 108 138 132" fill="none" stroke="#B79ACE" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          </g>
        ))}
      </g>
      {/* star specks being pulled in (only while the level is live) */}
      {live && (
        <>
          <circle cx="190" cy="98" r="3.2" fill="#E5D7F5" style={{ animation: "l479-speck 2.1s linear .0s infinite" }} />
          <circle cx="192" cy="120" r="2.6" fill="#E5D7F5" style={{ animation: "l479-speck 2.1s linear .7s infinite" }} />
          <circle cx="184" cy="76" r="2.4" fill="#E5D7F5" style={{ animation: "l479-speck 2.1s linear 1.4s infinite" }} />
        </>
      )}
      <circle cx="110" cy="110" r="44" fill="#0B0716" stroke="#7E57C2" strokeWidth="5" />
      <circle cx="110" cy="110" r="44" fill="none" stroke="#B79ACE" strokeWidth="2.5" opacity="0.4" />
    </svg>
  );
}

/* tiny rocket icon for engine buttons */
function RocketIcon() {
  return (
    <svg viewBox="0 0 16 16" width={17} height={17} aria-hidden>
      <path d="M 8 1 C 11 5 12.4 8 12.4 10 A 4.4 4.4 0 0 1 3.6 10 C 3.6 8 5 5 8 1 Z" fill="#FFD154" stroke="#E8654F" strokeWidth="1.4" />
      <circle cx="8" cy="8.4" r="1.7" fill="#C25E5E" />
    </svg>
  );
}

export default function Level479({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [pressL, setPressL] = useState(false);
  const [pressR, setPressR] = useState(false);
  const [chargingUI, setChargingUI] = useState(false);
  const [soloSpin, setSoloSpin] = useState(false);
  const [flames, setFlames] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const pressedRef = useRef<{ L: boolean; R: boolean }>({ L: false, R: false });
  const chargingRef = useRef(false);
  const soloTimerRef = useRef<number | null>(null);
  const chargeRafRef = useRef<number | null>(null);
  const chargeRef = useRef(0);
  const lastTickRef = useRef(0);
  const barFillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  function clearSoloTimer() {
    if (soloTimerRef.current !== null) {
      window.clearTimeout(soloTimerRef.current);
      soloTimerRef.current = null;
    }
  }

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
    /* stop charging + all pending timers/animations */
    chargingRef.current = false;
    if (chargeRafRef.current !== null) {
      window.cancelAnimationFrame(chargeRafRef.current);
      chargeRafRef.current = null;
    }
    clearSoloTimer();
    timers.current.forEach((id) => {
      window.clearTimeout(id);
      window.cancelAnimationFrame(id);
    });
    timers.current = [];
    setSoloSpin(false);
    setChargingUI(false);
    setFlames(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function startCharge() {
    if (chargingRef.current || winRef.current || solved || celebrate) return;
    chargingRef.current = true;
    setSoloSpin(false);
    clearSoloTimer();
    setChargingUI(true);
    chargeRef.current = 0;
    const el = barFillRef.current;
    if (el) el.style.transition = "none";
    lastTickRef.current = performance.now();
    const loop = (t: number) => {
      if (!chargingRef.current || winRef.current) return;
      const dt = Math.min(64, t - lastTickRef.current);
      lastTickRef.current = t;
      chargeRef.current = Math.min(1, chargeRef.current + dt / CHARGE_MS);
      const fill = barFillRef.current;
      if (fill) fill.style.width = `${chargeRef.current * 100}%`;
      if (chargeRef.current >= 1) {
        chargingRef.current = false;
        chargeRafRef.current = null;
        winSequence();
        return;
      }
      chargeRafRef.current = window.requestAnimationFrame(loop);
      timers.current.push(chargeRafRef.current);
      if (timers.current.length > 10) timers.current.shift();
    };
    chargeRafRef.current = window.requestAnimationFrame(loop);
    timers.current.push(chargeRafRef.current);
  }

  function resetCharge() {
    if (!chargingRef.current) return;
    chargingRef.current = false;
    if (chargeRafRef.current !== null) {
      window.cancelAnimationFrame(chargeRafRef.current);
      chargeRafRef.current = null;
    }
    chargeRef.current = 0;
    const el = barFillRef.current;
    if (el) {
      el.style.transition = "width .3s ease";
      el.style.width = "0%";
    }
    setChargingUI(false);
  }

  function armSolo(side: Side) {
    clearSoloTimer();
    soloTimerRef.current = window.setTimeout(() => {
      soloTimerRef.current = null;
      const other: Side = side === "L" ? "R" : "L";
      if (pressedRef.current[side] && !pressedRef.current[other] && !chargingRef.current && !winRef.current && !celebrate && !solved) {
        setSoloSpin(true);
        wrong({ fa: "فقط می‌چرخد؛ هر دو موتور را هم‌زمان فشار بده!", en: "It only spins; press both engines at once!" });
      }
    }, SOLO_MS);
    timers.current.push(soloTimerRef.current);
  }

  function press(side: Side) {
    if (solved || celebrate || winRef.current) return;
    const other: Side = side === "L" ? "R" : "L";
    pressedRef.current[side] = true;
    if (side === "L") setPressL(true);
    else setPressR(true);
    sfx.click();
    if (pressedRef.current[other]) {
      /* both down (within the 500ms window or the already-held fallback) */
      startCharge();
    } else {
      armSolo(side);
    }
  }

  function release(side: Side) {
    if (!pressedRef.current[side]) return;
    pressedRef.current[side] = false;
    if (side === "L") setPressL(false);
    else setPressR(false);
    clearSoloTimer();
    if (chargingRef.current) resetCharge();
    setSoloSpin(false);
    const other: Side = side === "L" ? "R" : "L";
    if (pressedRef.current[other]) armSolo(other);
  }

  const frozen = solved || celebrate;
  const live = !frozen;
  const hlShip = hintPulse === 1 && !frozen;
  const hlButtons = (hintPulse === 2 || hintPulse >= 3) && !frozen;
  const hlBar = hintPulse >= 3 && !frozen;

  const btnStyle = (pressed: boolean): React.CSSProperties => ({
    width: "100%",
    height: "100%",
    background: pressed ? "#5A4A85" : "#3A2E66",
    border: "3px solid #B79ACE",
    borderRadius: 999,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "0 10px",
    transform: pressed ? "scale(.96)" : "scale(1)",
    transition: "transform .12s ease, background .12s ease",
    boxShadow: pressed ? "inset 0 3px 6px rgba(0,0,0,.35)" : "0 4px 0 #2A2148",
    cursor: frozen ? "default" : "pointer",
    touchAction: "none",
    userSelect: "none",
    WebkitUserSelect: "none",
  });

  return (
    <Scene bg="#171226">
      <style>{`
        @keyframes l479-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l479-twinkle { 0% { opacity: .3; } 100% { opacity: .95; } }
        @keyframes l479-spiral { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l479-speck { 0% { transform: translate(0,0) scale(1); opacity: .9; } 100% { transform: translate(-64px,6px) scale(.3); opacity: 0; } }
        @keyframes l479-drift { 0% { transform: translate(-50%, -50%); } 100% { transform: translate(calc(-50% + 18px), -50%); } }
        @keyframes l479-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes l479-escape {
          0% { transform: translate(-50%, -50%) rotate(0deg); opacity: 1; }
          25% { transform: translate(calc(-50% + 30px), calc(-50% - 60px)) rotate(-8deg); opacity: 1; }
          100% { transform: translate(calc(-50% - 520px), calc(-50% - 110px)) rotate(-14deg); opacity: .9; }
        }
        @keyframes l479-shudder { 0%,100% { transform: translate(-50%, -50%); } 25% { transform: translate(calc(-50% - 8px), -50%); } 75% { transform: translate(calc(-50% + 8px), -50%); } }
        @keyframes l479-flameburst { 0% { transform: scaleX(.2); opacity: 0; } 25% { transform: scaleX(1); opacity: 1; } 80% { transform: scaleX(1.15) scaleY(1.1); opacity: 1; } 100% { transform: scaleX(.4); opacity: 0; } }
      `}</style>

      {/* cosmic scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#171226" stroke="#4A3B6B" strokeWidth="7" />
          {/* nebula blobs */}
          <ellipse cx="180" cy="100" rx="130" ry="52" fill="#3A2E66" opacity="0.28" />
          <ellipse cx="740" cy="380" rx="120" ry="46" fill="#3A2E66" opacity="0.22" />
          {(
            [
              [110, 200, 4],
              [300, 70, 5],
              [420, 150, 4],
              [520, 60, 4],
              [610, 320, 5],
              [790, 150, 4],
              [850, 260, 5],
              [90, 330, 4],
              [350, 300, 3],
              [760, 60, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`st${si}`} cx={sx} cy={sy} r={sr} fill="#E5D7F5" style={{ animation: `l479-twinkle ${1.4 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.35}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* power bar (top center): outline + charge fill driven by refs */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "نوار قدرت رانش" : "thrust power bar"}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(80)}%`,
          width: "30%",
          minWidth: 190,
          aspectRatio: "270 / 30",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          borderRadius: 999,
          background: "#2A2148",
          border: "3px solid #B79ACE",
          overflow: "hidden",
          animation: hlBar ? `l479-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          boxShadow: chargingUI ? "0 0 14px rgba(255,209,84,.7)" : "none",
        }}
      >
        <div
          ref={(el) => {
            barFillRef.current = el;
          }}
          style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: solved ? "100%" : "0%", background: "linear-gradient(90deg,#FFB74D,#FFD154)", borderRadius: 999 }}
        />
      </div>

      {/* the hungry black hole */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(680)}%`,
          top: `${pctY(225)}%`,
          width: "26%",
          minWidth: 150,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          filter: "drop-shadow(0 0 18px rgba(126,87,194,.4))",
          animation: celebrate && !solved ? "l479-shudder .4s ease-in-out 3" : undefined,
        }}
      >
        <BlackHoleArt live={live} />
      </div>

      {/* the worried spaceship */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "سفینهٔ نگران" : "worried spaceship"}
        style={{
          left: `${pctX(230)}%`,
          top: `${pctY(225)}%`,
          width: "15%",
          minWidth: 104,
          aspectRatio: "180 / 120",
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          opacity: solved ? 0 : 1,
          animation: celebrate ? "l479-escape 1.4s ease-in forwards" : live ? "l479-drift 2.4s ease-in-out infinite alternate" : undefined,
          filter: hlShip ? undefined : "drop-shadow(0 4px 6px rgba(0,0,0,.3))",
          pointerEvents: "none",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: soloSpin ? "l479-spin 1.1s linear infinite" : hlShip ? `l479-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <ShipArt flames={flames} />
        </div>
      </div>

      {/* engine buttons */}
      {(
        [
          { side: "L" as Side, x: 330, labelFa: "موتور چپ", labelEn: "Left engine", pressed: pressL },
          { side: "R" as Side, x: 570, labelFa: "موتور راست", labelEn: "Right engine", pressed: pressR },
        ]
      ).map((b) => (
        <button
          key={b.side}
          type="button"
          aria-label={fa ? b.labelFa : b.labelEn}
          disabled={frozen}
          onPointerDown={() => press(b.side)}
          onPointerUp={() => release(b.side)}
          onPointerLeave={() => release(b.side)}
          onPointerCancel={() => release(b.side)}
          onContextMenu={(e) => e.preventDefault()}
          className="absolute border-0 bg-transparent p-0"
          style={{
            left: `${pctX(b.x)}%`,
            top: `${pctY(400)}%`,
            width: "20%",
            minWidth: 132,
            aspectRatio: "180 / 60",
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            animation: hlButtons ? `l479-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <span style={btnStyle(b.pressed)}>
            <RocketIcon />
            <span className="text-xs font-black text-[#FFE9B8]" dir={fa ? "rtl" : "ltr"} style={{ whiteSpace: "nowrap" }}>
              {fa ? b.labelFa : b.labelEn}
            </span>
          </span>
        </button>
      ))}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "14%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#CBB8E8]" style={{ textShadow: "0 1px 3px rgba(10,5,30,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "موتورهای کناری را هم‌زمان روشن کردم تا سفینه از مسیر کشش خارج شود."
              : "I fired both side engines at once so the ship left the pull path."
            : fa
              ? "سیاه‌چاله همه‌چیز را می‌بلعد؛ سفینه را نجات بده."
              : "The black hole swallows everything; save the spaceship."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "نجات یافت!" : "Rescued!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
