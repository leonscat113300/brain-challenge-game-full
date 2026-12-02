"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 515 — The Sheep Trap («تلهٔ گوسفندها»). World 54 meadow: a    */
/* fenced pen (80-430, y150-330) holding 17 tiny sheep, a wooden sign  */
/* (560-850, y80-200) that reads «همه به‌جز ۹ فرار می‌کنند!», and the   */
/* shepherd's ROTARY DIAL (center ~690,330): a wooden wheel with       */
/* numbers ۰..۲۰ on a 270° arc — drag the knob (pointer angle → value  */
/* snap) and watch the big center display. A lever «بشمار!» stands at  */
/* (~838,382); a whistle hangs on the fence (250,210) → sfx + jiggle,  */
/* but NO sheep ever leave early (the trap must hold). MECHANIC:       */
/* pointer-angle rotary dial + lever (fresh — no keypad, no range bar).*/
/* Lever with 9 → gate opens, 9 sheep hop out in a line, badge ۹,      */
/* confetti → win. Value 8 → sheep head-shake (the classic 17−9 trap), */
/* 2nd time the special toast. Other values → mistake + «دوباره بشمار!»*/
/* progress .5 fires the first time the dial is moved.                 */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#B26A00", "#7CB56B"];

const SHEEP_XY: [number, number][] = [
  [124, 196], [170, 182], [214, 198], [258, 184], [302, 200], [346, 186], [388, 200],
  [136, 240], [182, 230], [228, 244], [274, 232], [320, 246], [364, 236],
  [154, 282], [202, 290], [250, 280], [298, 290],
];
const OUT_XY: [number, number][] = Array.from({ length: 9 }, (_, i) => [118 + i * 44, 402 + (i % 3) * 13] as [number, number]);

function SheepArt() {
  return (
    <svg viewBox="0 0 60 44" className="block h-full w-full" aria-hidden>
      <ellipse cx="28" cy="24" rx="17" ry="12" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="3" />
      <circle cx="16" cy="18" r="7" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="2.5" />
      <circle cx="24" cy="14" r="7" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="2.5" />
      <circle cx="34" cy="14" r="7" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="2.5" />
      <circle cx="44" cy="20" r="8" fill="#5D4037" stroke="#3E2723" strokeWidth="2.5" />
      <circle cx="47" cy="18" r="1.6" fill="#FFFDF6" />
      <rect x="20" y="33" width="4" height="8" rx="2" fill="#5D4037" />
      <rect x="32" y="33" width="4" height="8" rx="2" fill="#5D4037" />
    </svg>
  );
}

function DialArt({ value, lang }: { value: number; lang: "fa" | "en" }) {
  const ticks: React.ReactNode[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = ((135 + (i / 20) * 270) * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const major = i % 5 === 0;
    ticks.push(
      <line
        key={`tk${i}`}
        x1={110 + 88 * cos}
        y1={110 + 88 * sin}
        x2={110 + (major ? 78 : 82) * cos}
        y2={110 + (major ? 78 : 82) * sin}
        stroke="#8C5A2B"
        strokeWidth={major ? 4 : 2.5}
        strokeLinecap="round"
      />
    );
    ticks.push(
      <text key={`tx${i}`} x={110 + 70 * cos} y={110 + 70 * sin + 4} textAnchor="middle" fill={major ? "#5D3A21" : "#8C5A2B"} fontSize={major ? 12 : 10} fontWeight={800}>
        {num(i, lang)}
      </text>
    );
  }
  return (
    <svg viewBox="0 0 220 220" className="block h-full w-full" aria-hidden>
      <circle cx="110" cy="110" r="102" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="8" />
      <circle cx="110" cy="110" r="86" fill="#F7E7C5" stroke="#B26A00" strokeWidth="4" />
      {ticks}
      <g transform={`rotate(${value * 13.5 - 135} 110 110)`}>
        <line x1="110" y1="76" x2="110" y2="52" stroke="#C0483B" strokeWidth="9" strokeLinecap="round" />
        <circle cx="110" cy="52" r="10" fill="#C0483B" stroke="#A33328" strokeWidth="3.5" />
      </g>
      <circle cx="110" cy="110" r="34" fill="#FFFDF5" stroke="#8C5A2B" strokeWidth="5" />
      <text x="110" y="121" textAnchor="middle" fill="#5D3A21" fontSize="30" fontWeight={900}>
        {num(value, lang)}
      </text>
    </svg>
  );
}

export default function Level515({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [dial, setDial] = useState(() => (solved ? 9 : 0));
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [released, setReleased] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [jiggle, setJiggle] = useState(false);
  const [shake8, setShake8] = useState(false);
  const [shakeOn, setShakeOn] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const dialDragRef = useRef(false);
  const dialValRef = useRef(solved ? 9 : 0);
  const count8Ref = useRef(0);
  const timers = useRef<number[]>([]);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const frozen = solved || celebrate;

  const AGAIN = { fa: "دوباره بشمار!", en: "Count again!" };
  const SPECIAL = {
    fa: `${num(17, lang)} منهای ${num(9, lang)} نکن! «همه به‌جز ${num(9, lang)}» یعنی خودِ ${num(9, lang)}!`,
    en: "Don't compute 17−9! \u201cAll but 9\u201d means 9 remain!",
  };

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
    setGateOpen(true);
    setReleased(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.cheer();
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function applyDial(v: number) {
    if (v === dialValRef.current) return;
    dialValRef.current = v;
    setDial(v);
    sfx.tick();
    if (!progressRef.current) {
      progressRef.current = true;
      onProgress(0.5);
    }
  }

  function dialAngleValue(e: React.PointerEvent): number {
    const el = dialRef.current;
    if (!el) return dialValRef.current;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const t = (ang - 135 + 720) % 360;
    if (t <= 270) return Math.round((t / 270) * 20);
    return t > 315 ? 0 : 20;
  }

  function dialDown(e: React.PointerEvent) {
    if (frozen) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dialDragRef.current = true;
    applyDial(dialAngleValue(e));
  }

  function dialMove(e: React.PointerEvent) {
    if (!dialDragRef.current || frozen) return;
    applyDial(dialAngleValue(e));
  }

  function dialUp() {
    dialDragRef.current = false;
  }

  function pullLever() {
    if (frozen) return;
    sfx.click();
    if (dial === 9) {
      win();
      return;
    }
    if (dial === 8) {
      count8Ref.current += 1;
      setShake8(true);
      timers.current.push(window.setTimeout(() => setShake8(false), 1300));
      wrong(count8Ref.current >= 2 ? SPECIAL : AGAIN);
      return;
    }
    wrong(AGAIN);
  }

  function blowWhistle() {
    if (frozen) return;
    sfx.whoosh();
    setJiggle(true);
    timers.current.push(window.setTimeout(() => setJiggle(false), 1100));
  }

  const hlSign = hintPulse === 1 && !frozen;
  const hlDial = hintPulse >= 2 && !frozen;
  const hlLever = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#FAEDD8">
      <style>{`
        @keyframes l515-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l515-jiggle { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-8deg) translateY(-2px); } 75% { transform: rotate(8deg) translateY(-2px); } }
        @keyframes l515-no { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-9deg); } 75% { transform: rotate(9deg); } }
        @keyframes l515-hop { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-14px); } }
        @keyframes l515-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>

      <div className="absolute inset-0" style={{ animation: shakeOn ? "l515-shake .45s ease" : undefined }}>
        {/* meadow + pen + sign scenery */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAEDD8" stroke="#8C5A2B" strokeWidth="7" />
            <circle cx="110" cy="72" r="24" fill="#FFD154" stroke="#E5A231" strokeWidth="4" />
            <ellipse cx="620" cy="330" rx="150" ry="24" fill="#D7EBB4" />
            <ellipse cx="180" cy="390" rx="130" ry="22" fill="#D7EBB4" />
            <rect x="6" y="340" width="888" height="114" fill="#C8E6A0" />
            <line x1="6" y1="340" x2="894" y2="340" stroke="#A5C97E" strokeWidth="4" />
            {[70, 470, 490, 86, 500, 96, 480].map((fx, k) => (
              <g key={`fl${k}`}>
                <circle cx={fx + (k % 3) * 5} cy={356 + (k % 4) * 22} r="4" fill={k % 2 ? "#F48FB1" : "#FFFDF6"} stroke="#C25E8A" strokeWidth="1.5" />
              </g>
            ))}
            {/* pen grass */}
            <rect x="88" y="160" width="334" height="164" rx="14" fill="#D7EBB4" />
            {/* fence rails (front rail split by the gate) */}
            <rect x="80" y="172" width="350" height="12" rx="6" fill="#B26A00" stroke="#8C5A2B" strokeWidth="3" />
            <rect x="80" y="240" width="350" height="12" rx="6" fill="#B26A00" stroke="#8C5A2B" strokeWidth="3" />
            <rect x="80" y="300" width="136" height="12" rx="6" fill="#B26A00" stroke="#8C5A2B" strokeWidth="3" />
            <rect x="284" y="300" width="146" height="12" rx="6" fill="#B26A00" stroke="#8C5A2B" strokeWidth="3" />
            {[86, 150, 214, 286, 350, 414].map((px) => (
              <rect key={px} x={px - 6} y="152" width="12" height="182" rx="5" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3" />
            ))}
            {/* front gate doors (swing open on win) */}
            <rect x="216" y="296" width="34" height="38" rx="4" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "left center", transform: gateOpen ? "scaleX(.15)" : "scaleX(1)", transition: "transform .6s ease-in-out" }} />
            <rect x="250" y="296" width="34" height="38" rx="4" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3" style={{ transformBox: "fill-box", transformOrigin: "right center", transform: gateOpen ? "scaleX(.15)" : "scaleX(1)", transition: "transform .6s ease-in-out" }} />
          </svg>
        </div>

        {/* wooden sign with the trap question */}
        <div className="absolute" style={{ left: `${pctX(705)}%`, top: `${pctY(140)}%`, width: "33%", minWidth: 280, aspectRatio: "300 / 152", transform: "translate(-50%, -50%)", zIndex: 12, animation: hlSign ? "l515-hint 1.1s ease-in-out infinite" : undefined, filter: "drop-shadow(0 4px 6px rgba(80,50,15,.2))" }}>
          <svg viewBox="0 0 300 152" className="block h-full w-full" aria-hidden>
            <rect x="140" y="104" width="20" height="44" rx="6" fill="#8C5A2B" />
            <rect x="8" y="8" width="284" height="100" rx="14" fill="#B26A00" stroke="#8C5A2B" strokeWidth="5" />
            <rect x="18" y="18" width="264" height="80" rx="10" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="3" />
            <text x="150" y="48" textAnchor="middle" fill="#5D3A21" fontSize="17" fontWeight={900}>
              {fa ? `همه به‌جز ${num(9, lang)} فرار می‌کنند!` : "All but 9 run away!"}
            </text>
            <text x="150" y="80" textAnchor="middle" fill="#8C5A2B" fontSize="14" fontWeight={800}>
              {fa ? "چند گوسفند ماند؟" : "How many remain?"}
            </text>
          </svg>
        </div>

        {/* the 17 sheep (9 hop out through the front gate on win) */}
        {SHEEP_XY.map(([sx, sy], i) => {
          const out = released && i < 9;
          const [px, py] = out ? OUT_XY[i] : [sx, sy];
          return (
            <div
              key={`sh${i}`}
              className="absolute"
              style={{
                left: `${pctX(px)}%`,
                top: `${pctY(py)}%`,
                width: "5.4%",
                minWidth: 42,
                aspectRatio: "60 / 44",
                transform: "translate(-50%, -50%)",
                zIndex: out ? 16 : 14,
                transition: "left .8s ease, top .8s ease",
                transitionDelay: out ? `${(i * 0.12).toFixed(2)}s` : "0s",
              }}
            >
              <div className="h-full w-full" style={{ animation: jiggle ? `l515-jiggle .55s ease ${(i * 0.03).toFixed(2)}s 2` : shake8 ? `l515-no .4s ease ${(i * 0.02).toFixed(2)}s 3` : out ? `l515-hop .5s ease ${(i * 0.12).toFixed(2)}s 2` : undefined }}>
                <SheepArt />
              </div>
            </div>
          );
        })}

        {/* whistle on the fence (fun only — no sheep leave) */}
        <button
          type="button"
          aria-label={fa ? "سوت چوپان" : "shepherd whistle"}
          onClick={blowWhistle}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(250)}%`, top: `${pctY(210)}%`, width: "11%", minWidth: 80, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 18, cursor: frozen ? "default" : "pointer" }}
        >
          <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
            <circle cx="40" cy="40" r="34" fill="#C77B3B" stroke="#8C5A2B" strokeWidth="5" />
            <rect x="20" y="34" width="24" height="12" rx="5" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="3" />
            <rect x="40" y="28" width="20" height="24" rx="8" fill="#F7E7C5" stroke="#8C5A2B" strokeWidth="3" />
            <circle cx="50" cy="40" r="4" fill="#8C5A2B" />
          </svg>
        </button>

        {/* shepherd's rotary dial (drag the knob around the 270° arc) */}
        <div
          ref={dialRef}
          role="slider"
          aria-label={fa ? "دیال شمارش گوسفندها" : "sheep count dial"}
          aria-valuemin={0}
          aria-valuemax={20}
          aria-valuenow={dial}
          onPointerDown={dialDown}
          onPointerMove={dialMove}
          onPointerUp={dialUp}
          onPointerCancel={dialUp}
          className="absolute"
          style={{
            touchAction: "none",
            left: `${pctX(688)}%`,
            top: `${pctY(330)}%`,
            width: "27%",
            minWidth: 220,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 20,
            cursor: frozen ? "default" : "grab",
            animation: hlDial ? "l515-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 6px 10px rgba(80,50,15,.3))",
          }}
        >
          <DialArt value={dial} lang={lang} />
        </div>

        {/* count lever */}
        <button
          type="button"
          aria-label={fa ? "اهرم بشمار" : "count lever"}
          onClick={pullLever}
          disabled={frozen}
          className="absolute block border-0 bg-transparent p-0"
          style={{ left: `${pctX(838)}%`, top: `${pctY(382)}%`, width: "11%", minWidth: 92, aspectRatio: "90 / 76", transform: "translate(-50%, -50%)", zIndex: 26, cursor: frozen ? "default" : "pointer", animation: hlLever ? "l515-hint 1.1s ease-in-out infinite" : undefined }}
        >
          <svg viewBox="0 0 90 76" className="block h-full w-full" aria-hidden>
            <rect x="14" y="44" width="62" height="18" rx="9" fill="#8C5A2B" />
            <text x="45" y="57" textAnchor="middle" fill="#F7E7C5" fontSize="13" fontWeight={900}>
              {fa ? "بشمار!" : "Count!"}
            </text>
            <rect x="42" y="14" width="10" height="34" rx="5" fill="#A9713B" stroke="#8C5A2B" strokeWidth="3" transform="rotate(12 47 48)" />
            <circle cx="64" cy="14" r="13" fill="#E5493D" stroke="#A33328" strokeWidth="4" />
          </svg>
        </button>

        {/* toast bubble */}
        {toast && (
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
              {fa ? toast.fa : toast.en}
            </span>
          </div>
        )}

        {/* caption */}
        <div className="absolute" style={{ left: "18%", top: "92%", width: "56%" }} aria-hidden>
          <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
            {frozen
              ? fa
                ? `«همه به‌جز ${num(9, lang)}» یعنی خودِ ${num(9, lang)} گوسفند ماند!`
                : "\u201cAll but 9\u201d means exactly 9 sheep remain!"
              : fa
                ? `یک کشاورز ${num(17, lang)} گوسفند دارد؛ همه به‌جز ${num(9, lang)} گوسفند فرار می‌کنند. چند گوسفند باقی مانده؟`
                : "A farmer has 17 sheep; all but 9 run away. How many remain?"}
          </p>
        </div>

        {/* celebration */}
        {celebrate && (
          <>
            <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #B98A1F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
                {fa ? `${num(9, lang)} گوسفند ماند!` : "9 sheep remain!"}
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
