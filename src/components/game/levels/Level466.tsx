"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Hourglass Valve («دریچهٔ ساعت شنی»). META:                */
/* «اینجا یک دقیقه برابر یک ساعت است؛ جریان شن را آرام کن.»             */
/* Tap the neck valve three times to slow the pouring sand. Mechanic:  */
/* Valve-Slow Sand Control (medium).                                   */
/* SCENE: big hourglass center (450,225, h 58%): wooden frame, glass   */
/* bulbs, top sand draining TOO FAST (thick animated stream + falling  */
/* grain loop), bottom pile. Valve wheel AT THE NECK (450,222): small  */
/* round wheel with cross handle + urgent red glow. Header text        */
/* (450,62): «اینجا ۱ دقیقه = ۱ ساعت!» warning color. Speed gauge      */
/* right side (750,225): needle pointing at red zone; labels           */
/* «تند»/"FAST" top, «آرام»/"CALM" bottom (green zone).                */
/* INTERACTION: tap valve wheel → taps+1 (max 3): stream shrinks (CSS  */
/* scaleX/opacity), needle animates toward green, sfx.click,           */
/* onProgress(taps/3). At 3 taps: wheel rotates fully, stream thin     */
/* gentle flow, needle rests green, badge «جریان آرام شد! ⏳», win.    */
/* MISTAKE: tapping hourglass body → toast                             */
/* «دریچهٔ گردن را بزن، نه بدنه را!» + onMistake (rate-limited).        */
/* hintPulse: 1→glow header text; 2→glow valve wheel; 3→valve pulse +  */
/* gauge glow.                                                         */
/* KEY LAYOUT: hourglass (450,225), valve (450,222), gauge (750,225),  */
/* header (450,62).                                                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ACCENT = "#6A1B9A";
const SAND = "#FFD54F";

/* stream thickness / needle angle / pile scale per tap count */
const STREAM_SCALE = [1, 0.62, 0.4, 0.24];
const NEEDLE_DEG = [-55, -18, 19, 56];
const TOP_SAND = [1, 0.8, 0.62, 0.45];
const PILE_SCALE = [0.55, 0.7, 0.85, 1];

export default function Level466({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [taps, setTaps] = useState(() => (solved ? 3 : 0));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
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

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 1100));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function tapValve() {
    if (solved || celebrate || taps >= 3) return;
    const t = taps + 1;
    setTaps(t);
    sfx.click();
    onProgress(t / 3);
    if (t === 3) winSequence();
  }

  function tapBody() {
    if (solved || celebrate || taps >= 3) return;
    wrong({ fa: "دریچهٔ گردن را بزن، نه بدنه را!", en: "Tap the neck valve, not the body!" });
  }

  const frozen = solved || celebrate;
  const calmed = taps >= 3;
  const urgent = !calmed && !frozen;
  const hlHeader = hintPulse === 1 && !frozen;
  const hlValve = hintPulse >= 2 && !frozen;
  const hlGauge = hintPulse >= 3 && !frozen;
  const streamK = STREAM_SCALE[Math.min(taps, 3)];

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l466-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l466-urgent { 0%,100% { filter: drop-shadow(0 0 3px rgba(229,57,53,.45)); } 50% { filter: drop-shadow(0 0 12px #E53935); } }
        @keyframes l466-grain { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: 1; } 85% { opacity: 1; } 100% { transform: translateY(86px); opacity: 0; } }
        @keyframes l466-streampulse { 0%,100% { opacity: .85; } 50% { opacity: 1; } }
        @keyframes l466-wobble { 0%,100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
      `}</style>

      {/* scenery: warm alchemy room */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAF3E3" stroke="#D9C6EA" strokeWidth="7" />
          {/* wall arches */}
          <path d="M 120 300 L 120 150 Q 170 96 220 150 L 220 300 Z" fill="#F1E5D0" />
          <path d="M 660 300 L 660 170 Q 706 122 752 170 L 752 300 Z" fill="#F1E5D0" />
          {/* floor */}
          <rect x="6" y="382" width="888" height="72" rx="14" fill="#EFE2CB" />
          <line x1="30" y1="384" x2="870" y2="384" stroke="#E0CFAF" strokeWidth="5" strokeLinecap="round" />
          {/* little shelf left */}
          <rect x="60" y="210" width="96" height="10" rx="5" fill="#C9A86A" />
          <rect x="74" y="184" width="16" height="26" rx="4" fill="#CE93D8" />
          <rect x="104" y="190" width="20" height="20" rx="10" fill="#90CAF9" />
          {/* scattered sand specks */}
          {([[350, 420], [520, 426], [430, 432], [470, 420]] as [number, number][]).map(([gx, gy], gi) => (
            <circle key={`sp${gi}`} cx={gx} cy={gy} r="3.5" fill="#E0C48C" />
          ))}
          {/* header warning text (hint-1 target) */}
          <g style={{ animation: hlHeader ? `l466-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
            <text x="450" y="70" textAnchor="middle" fontSize="26" fontWeight="900" fill="#C62828">
              {fa ? "اینجا ۱ دقیقه = ۱ ساعت!" : "Here 1 min = 1 hour!"}
            </text>
            <line x1="330" y1="86" x2="570" y2="86" stroke="#EF9A9A" strokeWidth="4" strokeLinecap="round" strokeDasharray="14 10" />
          </g>

          {/* ---- hourglass ---- */}
          {/* wooden frame */}
          <rect x="336" y="106" width="228" height="26" rx="12" fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
          <rect x="336" y="322" width="228" height="30" rx="12" fill="#A1887F" stroke="#6D4C41" strokeWidth="4" />
          <rect x="330" y="126" width="16" height="206" rx="7" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
          <rect x="554" y="126" width="16" height="206" rx="7" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
          {/* glass bulbs */}
          <path d="M 356 130 L 356 168 Q 356 208 438 218 L 462 218 Q 544 208 544 168 L 544 130 Z" fill="#E7F2FA" opacity="0.6" stroke="#A9C1D4" strokeWidth="4" />
          <path d="M 438 240 L 462 240 Q 544 250 544 292 L 544 326 L 356 326 L 356 292 Q 356 250 438 240 Z" fill="#E7F2FA" opacity="0.6" stroke="#A9C1D4" strokeWidth="4" />
          {/* glass shine */}
          <path d="M 388 142 L 388 186" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.55" />
          <path d="M 392 254 L 392 312" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.45" />
          {/* top sand mound (shrinks per tap) */}
          <g style={{ transformOrigin: "450px 218px", transform: `scaleY(${TOP_SAND[Math.min(taps, 3)]})`, transition: "transform .45s ease" }}>
            <path d="M 402 218 L 450 176 L 498 218 Z" fill={SAND} />
            <ellipse cx="450" cy="216" rx="48" ry="5" fill={SAND} />
          </g>
          {/* sand stream (thickness via scaleX) */}
          <g style={{ transformOrigin: "450px 222px", transform: `scaleX(${streamK})`, transition: "transform .45s ease" }}>
            <rect x="443" y="222" width="14" height="98" fill={SAND} style={{ animation: frozen ? undefined : "l466-streampulse .5s ease-in-out infinite" }} />
          </g>
          {/* falling grains (gentle pair once calmed; stop entirely when solved) */}
          {!solved &&
            (calmed
              ? [0, 1].map((i) => (
                  <circle key={`g${i}`} cx={447 + i * 6} cy="230" r="3" fill={SAND} style={{ animation: `l466-grain 2.1s linear ${i * 0.9}s infinite` }} />
                ))
              : [0, 1, 2, 3, 4].map((i) => (
                  <circle key={`g${i}`} cx={445 + ((i * 5) % 11)} cy="230" r="3.5" fill={SAND} style={{ animation: `l466-grain ${0.72 + i * 0.07}s linear ${i * 0.13}s infinite` }} />
                )))}
          {/* bottom pile (grows per tap) */}
          <g style={{ transformOrigin: "450px 324px", transform: `scaleY(${PILE_SCALE[Math.min(taps, 3)]})`, transition: "transform .45s ease" }}>
            <path d="M 398 324 L 450 284 L 502 324 Z" fill={SAND} />
            <ellipse cx="450" cy="322" rx="52" ry="5" fill={SAND} />
          </g>
          {/* cute face on bottom frame */}
          <circle cx="432" cy="337" r="3.5" fill="#4E342E" />
          <circle cx="468" cy="337" r="3.5" fill="#4E342E" />
          <path d="M 440 341 Q 450 348 460 341" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
          {/* neck collar plates */}
          <rect x="428" y="212" width="44" height="8" rx="4" fill="#8D6E63" />
          <rect x="428" y="240" width="44" height="8" rx="4" fill="#8D6E63" />
        </svg>
      </div>

      {/* hourglass body hit zone (mistake path) */}
      <div
        className="absolute"
        aria-label={fa ? "بدنهٔ ساعت شنی" : "hourglass body"}
        onClick={tapBody}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(225)}%`,
          width: "24%",
          minWidth: 170,
          aspectRatio: "220 / 250",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
        }}
      />

      {/* speed gauge */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "نشانگر سرعت" : "speed gauge"}
        style={{
          left: `${pctX(750)}%`,
          top: `${pctY(225)}%`,
          width: "10%",
          minWidth: 84,
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          animation: hlGauge ? `l466-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <div className="flex flex-col items-center">
          <div className="text-[11px] font-black" style={{ color: "#C62828" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "تند" : "FAST"}
          </div>
          <svg viewBox="0 0 60 210" className="w-full" style={{ aspectRatio: "60 / 210" }} aria-hidden>
            <rect x="6" y="8" width="48" height="194" rx="16" fill="#FFFDF5" stroke="#B99BC8" strokeWidth="4" />
            {/* zones: red top → green bottom */}
            <rect x="12" y="20" width="36" height="62" rx="8" fill="#EF9A9A" opacity="0.85" />
            <rect x="12" y="88" width="36" height="44" rx="6" fill="#FFE082" opacity="0.85" />
            <rect x="12" y="138" width="36" height="56" rx="8" fill="#A5D6A7" opacity="0.9" />
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={`tk${i}`} x1="42" y1={30 + i * 36} x2="50" y2={30 + i * 36} stroke="#B99BC8" strokeWidth="3" strokeLinecap="round" />
            ))}
            {/* needle pivots from center toward green */}
            <g style={{ transformOrigin: "30px 105px", transform: `rotate(${NEEDLE_DEG[Math.min(taps, 3)]}deg)`, transition: "transform .55s ease" }}>
              <line x1="30" y1="105" x2="30" y2="38" stroke="#37474F" strokeWidth="6" strokeLinecap="round" />
              <polygon points="24,44 30,28 36,44" fill="#37474F" />
            </g>
            <circle cx="30" cy="105" r="9" fill="#C62828" stroke="#8E1414" strokeWidth="3" />
          </svg>
          <div className="text-[11px] font-black" style={{ color: "#2E7D32" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "آرام" : "CALM"}
          </div>
        </div>
      </div>

      {/* valve wheel at the neck */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "دریچهٔ گردن" : "neck valve"}
        onClick={tapValve}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(222)}%`,
          width: "7.5%",
          minWidth: 56,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          cursor: frozen ? "default" : "pointer",
          animation: urgent ? "l466-urgent 1s ease-in-out infinite" : undefined,
        }}
      >
        <svg viewBox="0 0 64 64" className="block h-full w-full overflow-visible" aria-hidden>
          <circle cx="32" cy="32" r="27" fill="none" stroke="#546E7A" strokeWidth="6" />
          <circle cx="32" cy="32" r="27" fill="none" stroke="#90A4AE" strokeWidth="2.5" />
          <g style={{ transformOrigin: "32px 32px", transform: `rotate(${taps * 120}deg)`, transition: frozen ? undefined : "transform .5s ease" }}>
            <line x1="32" y1="8" x2="32" y2="56" stroke="#546E7A" strokeWidth="5" strokeLinecap="round" />
            <line x1="8" y1="32" x2="56" y2="32" stroke="#546E7A" strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle cx="32" cy="32" r="9" fill={calmed ? "#2E7D32" : "#C62828"} stroke="#8E1414" strokeWidth="3" style={{ transition: "fill .4s ease" }} />
          <circle cx="32" cy="32" r="3" fill="#FFCDD2" />
        </svg>
      </div>

      {/* valve hint pulse ring (separate so the wheel can also glow) */}
      {hlValve && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(222)}%`, width: "10%", minWidth: 72, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 19, border: "4px dashed rgba(255,209,84,.85)", borderRadius: 999, animation: `l466-hint 1.1s ease-in-out ${hintPulse}` }} aria-hidden />
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "12%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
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
              ? "دریچه را باریک کردم؛ شن آرام‌تر شد و ساعت شنی با زمان این دنیا هماهنگ شد."
              : "I narrowed the valve; the sand slowed and the hourglass matched this world's time."
            : fa
              ? "اینجا یک دقیقه برابر یک ساعت است؛ جریان شن را آرام کن."
              : "Here one minute equals an hour; slow the sand down."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: `3px solid ${ACCENT}`, borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "جریان آرام شد! ⏳" : "Flow calmed! ⏳"}
            </span>
          </div>
          {Array.from({ length: 14 }, (_, i) => CONFETTI_COLORS[i % CONFETTI_COLORS.length]).map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 6.3}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.13}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke={ACCENT} strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
