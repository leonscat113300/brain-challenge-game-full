"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Shadow Ahead («سایهٔ جلوتر»). DOCX:                       */
/* «سایهٔ شخصیت از خودش جلوتر حرکت می‌کند؛ چرا؟» — the character's        */
/* shadow has detached and keeps running ahead of him. Drag the street  */
/* lamp from the front station to the behind station on the overhead    */
/* track so the shadow returns and sticks to his feet.                  */
/* Mechanic: Backlight Station Drag (easy).                             */
/* SCENE: sunny street, ground line y 360; cute character walking right */
/* at (450,285, w 12%); wrong state: detached dark translucent shadow   */
/* blob running ahead at (560,350) (run-bounce CSS) with a dashed arrow */
/* labeled «سایهٔ فراری» / "runaway shadow". Lamp track: rail y 120      */
/* from x 240..660; lamp at front station (600,120); behind station is  */
/* a dashed circle marker at (300,120).                                 */
/* INTERACTION: drag the lamp (useDragMove; on release it snaps back to  */
/* y 120). Dropped near behind station (overElement 34) → lamp snaps to */
/* (300,120), turns toward the character, shadow slides from (560,350)  */
/* to (365,350) and attaches as a proper walking shadow, character      */
/* smiles and steps, badge «سایه به جایش برگشت! 🚶» → win.               */
/* Dropped near front station → toast «سایه باز هم جلوتر می‌دود! پشت     */
/* سرش بگذار.» + mistake (rate-limited), lamp stays. Elsewhere on track */
/* → lamp just stays (silent).                                          */
/* onProgress: 0.4 on first drag start, 1 in win.                       */
/* MISTAKE PATHS: front-station drop (rate-limited).                    */
/* hintPulse: 1→glow shadow blob; 2→glow lamp; 3→glow behind station.   */
/* KEY LAYOUT: track y120 x240..660, lamp (600,120), front station      */
/* (600,120), behind station (300,120), character (450,285), wrong      */
/* shadow (560,350), fixed shadow (365,350).                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

/* cute kid walking right (side view) */
function WalkerArt({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* back arm */}
      <path d="M 44 70 L 34 92" stroke="#3E7EA6" strokeWidth="9" strokeLinecap="round" fill="none" />
      {/* back leg */}
      <path d="M 52 102 L 40 132" stroke="#3A2B5F" strokeWidth="10" strokeLinecap="round" fill="none" />
      <rect x="30" y="128" width="18" height="10" rx="5" fill="#6A1B9A" />
      {/* body */}
      <rect x="40" y="58" width="32" height="50" rx="14" fill="#5FA8D3" stroke="#3E7EA6" strokeWidth="4" />
      {/* front arm */}
      <path d="M 66 70 L 80 90" stroke="#4C96BE" strokeWidth="9" strokeLinecap="round" fill="none" />
      {/* front leg */}
      <path d="M 58 102 L 72 130" stroke="#4A3866" strokeWidth="10" strokeLinecap="round" fill="none" />
      <rect x="64" y="126" width="18" height="10" rx="5" fill="#7E3BB8" />
      {/* head + cap */}
      <circle cx="56" cy="36" r="21" fill="#FFD9B3" stroke="#C99A6B" strokeWidth="4" />
      <path d="M 35 30 Q 56 8 77 30 L 77 34 L 35 34 Z" fill="#6A1B9A" stroke="#4E1268" strokeWidth="3" strokeLinejoin="round" />
      <rect x="70" y="28" width="16" height="7" rx="3.5" fill="#7E3BB8" />
      {/* face */}
      {happy ? (
        <>
          <path d="M 58 36 Q 62 32 66 36" fill="none" stroke="#4A3866" strokeWidth="3" strokeLinecap="round" />
          <path d="M 56 46 Q 63 52 70 44" fill="none" stroke="#4A3866" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="62" cy="37" r="3.5" fill="#4A3866" />
          <path d="M 58 47 Q 63 51 68 47" fill="none" stroke="#4A3866" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      <circle cx="52" cy="44" r="3" fill="#E86A8A" opacity="0.5" />
    </svg>
  );
}

/* detached runaway shadow blob vs proper walking shadow */
function ShadowArt({ attached }: { attached: boolean }) {
  return attached ? (
    <svg viewBox="0 0 150 55" className="block h-full w-full" aria-hidden>
      <ellipse cx="75" cy="40" rx="60" ry="11" fill="#3A2B5F" opacity="0.45" />
    </svg>
  ) : (
    <svg viewBox="0 0 150 55" className="block h-full w-full" aria-hidden>
      <path d="M 34 46 Q 16 42 24 30 Q 20 16 40 18 Q 50 6 68 12 Q 92 4 102 18 Q 124 16 120 32 Q 130 42 110 46 Z" fill="#3A2B5F" opacity="0.55" />
    </svg>
  );
}

/* cute street lamp, light cone shining right (ahead) */
function LampArt() {
  return (
    <svg viewBox="0 0 120 190" className="block h-full w-full" aria-hidden>
      {/* light cone toward the right */}
      <path d="M 86 44 L 120 32 L 120 76 Z" fill="#FFE082" opacity="0.45" />
      {/* base + pole */}
      <rect x="32" y="170" width="60" height="14" rx="7" fill="#4A3866" stroke="#3A2B5F" strokeWidth="3" />
      <rect x="55" y="72" width="10" height="102" fill="#6A5386" />
      {/* lantern head with cute face */}
      <rect x="36" y="28" width="50" height="48" rx="14" fill="#FFD154" stroke="#8A6242" strokeWidth="4" />
      <circle cx="52" cy="48" r="4" fill="#8A5A18" />
      <circle cx="70" cy="48" r="4" fill="#8A5A18" />
      <path d="M 54 58 Q 61 64 68 58" fill="none" stroke="#8A5A18" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M 61 28 L 61 14" stroke="#8A6242" strokeWidth="5" strokeLinecap="round" />
      <circle cx="61" cy="12" r="5" fill="#FFD154" stroke="#8A6242" strokeWidth="3" />
    </svg>
  );
}

/* station markers: front = small triangle, behind = dashed circle */
function FrontStationArt() {
  return (
    <svg viewBox="0 0 90 60" className="block h-full w-full" aria-hidden>
      <path d="M 45 8 L 63 40 L 27 40 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="3.5" strokeLinejoin="round" />
      <line x1="45" y1="40" x2="45" y2="52" stroke="#C25E5E" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function BehindStationArt() {
  return (
    <svg viewBox="0 0 90 60" className="block h-full w-full" aria-hidden>
      <circle cx="45" cy="30" r="18" fill="none" stroke="#7CB56B" strokeWidth="4" strokeDasharray="7 5" />
      <circle cx="45" cy="30" r="6" fill="#7CB56B" />
    </svg>
  );
}

export default function Level470({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [lampPos, setLampPos] = useState<[number, number]>(() => (solved ? [300, 120] : [600, 120]));
  const [fixed, setFixed] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lampRef = useRef<HTMLDivElement | null>(null);
  const frontRef = useRef<HTMLDivElement | null>(null);
  const behindRef = useRef<HTMLDivElement | null>(null);
  const dragStartedRef = useRef(false);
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
    timers.current.push(window.setTimeout(() => sfx.whoosh(), 300));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1200));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1700));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function endLamp(d: { everMoved: boolean }, api: { reset: () => void }) {
    if (solved || celebrate || fixed) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      api.reset();
      return;
    }
    const el = lampRef.current;
    if (el && overElement(el, behindRef.current, 34)) {
      sfx.click();
      setLampPos([300, 120]);
      setFixed(true);
      api.reset();
      winSequence();
      return;
    }
    if (el && overElement(el, frontRef.current, 34)) {
      api.reset(); /* lamp stays at the front station */
      wrong({ fa: "سایه باز هم جلوتر می‌دود! پشت سرش بگذار.", en: "The shadow runs ahead again! Put it behind." });
      return;
    }
    api.reset(); /* elsewhere on track → silent stay */
  }

  const lampDrag = useDragMove((d, api) => endLamp(d, api));
  /* first drag start reports 0.4 progress */
  const lampBind = {
    ...lampDrag.bind,
    onPointerDown: (e: React.PointerEvent) => {
      lampDrag.bind.onPointerDown(e);
      if (!dragStartedRef.current && !solved && !celebrate && !fixed) {
        dragStartedRef.current = true;
        onProgress(0.4);
      }
    },
  };

  const frozen = solved || celebrate;
  const hlShadow = hintPulse === 1 && !frozen && !fixed;
  const hlLamp = hintPulse === 2 && !frozen && !fixed;
  const hlBehind = hintPulse >= 3 && !frozen && !fixed;

  return (
    <Scene bg="#FFF6DF">
      <style>{`
        @keyframes l470-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l470-glow { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,224,130,.6)); } 50% { filter: drop-shadow(0 0 15px #FFD154); } }
        @keyframes l470-run {
          0%,100% { transform: translate(-50%, -50%) scaleX(1) rotate(0deg); }
          25% { transform: translate(-42%, -56%) scaleX(1.08) rotate(-3deg); }
          50% { transform: translate(-50%, -50%) scaleX(.94) rotate(0deg); }
          75% { transform: translate(-58%, -54%) scaleX(1.05) rotate(3deg); }
        }
        @keyframes l470-walk { 0%,100% { transform: translate(-50%, -50%); } 50% { transform: translate(-50%, -53%); } }
        @keyframes l470-step { 0%,100% { transform: translate(-50%, -50%); } 30%,70% { transform: translate(-50%, -60%); } }
        @keyframes l470-drift { 0%,100% { transform: translateX(0); } 50% { transform: translateX(14px); } }
      `}</style>

      {/* scenery: sunny street, rail track, arrow to runaway shadow */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FFF9E8" stroke="#B58BD6" strokeWidth="7" />
          {/* sun + clouds */}
          <circle cx="96" cy="78" r="26" fill="#FFD154" stroke="#E8A832" strokeWidth="4" />
          {[0, 60, 120, 180, 240, 300].map((a) => {
            const rad = (a * Math.PI) / 180;
            return <line key={`ry${a}`} x1={96 + Math.cos(rad) * 32} y1={78 + Math.sin(rad) * 32} x2={96 + Math.cos(rad) * 42} y2={78 + Math.sin(rad) * 42} stroke="#E8A832" strokeWidth="5" strokeLinecap="round" />;
          })}
          <ellipse cx="300" cy="70" rx="44" ry="16" fill="#FFFDF5" stroke="#EADFC8" strokeWidth="3" style={{ animation: "l470-drift 6s ease-in-out infinite" }} />
          <ellipse cx="770" cy="60" rx="38" ry="14" fill="#FFFDF5" stroke="#EADFC8" strokeWidth="3" style={{ animation: "l470-drift 7s ease-in-out 1s infinite" }} />
          {/* lamp track rail y120 x240..660 */}
          <line x1="240" y1="120" x2="660" y2="120" stroke="#8E76B8" strokeWidth="7" strokeLinecap="round" />
          <circle cx="240" cy="120" r="7" fill="#6A1B9A" />
          <circle cx="660" cy="120" r="7" fill="#6A1B9A" />
          {/* dashed arrow character → runaway shadow */}
          <g style={{ opacity: fixed ? 0 : 1, transition: "opacity .5s ease" }}>
            <path d="M 470 308 Q 505 322 542 340" fill="none" stroke="#6A1B9A" strokeWidth="4" strokeDasharray="9 7" strokeLinecap="round" />
            <path d="M 530 336 L 546 343 L 536 328" fill="none" stroke="#6A1B9A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* sidewalk + road (ground line y 360) */}
          <rect x="30" y="356" width="840" height="10" rx="5" fill="#EFE6F7" />
          <rect x="30" y="366" width="840" height="74" rx="14" fill="#DCD5EA" />
          <line x1="60" y1="404" x2="840" y2="404" stroke="#FFFDF5" strokeWidth="6" strokeDasharray="34 26" strokeLinecap="round" />
        </svg>
      </div>

      {/* front station marker (lamp starts here) */}
      <div
        className="absolute"
        ref={(el) => {
          frontRef.current = el;
        }}
        aria-label={fa ? "ایستگاه جلوی شخصیت" : "front station"}
        style={{ left: `${pctX(600)}%`, top: `${pctY(120)}%`, width: "8%", minWidth: 58, aspectRatio: "90 / 60", transform: "translate(-50%, -50%)", zIndex: 8 }}
      >
        <FrontStationArt />
      </div>

      {/* behind station marker (the goal) */}
      <div
        className="absolute"
        ref={(el) => {
          behindRef.current = el;
        }}
        aria-label={fa ? "ایستگاه پشت سر شخصیت" : "behind station"}
        style={{
          left: `${pctX(300)}%`,
          top: `${pctY(120)}%`,
          width: "8%",
          minWidth: 58,
          aspectRatio: "90 / 60",
          transform: "translate(-50%, -50%)",
          zIndex: 9,
          animation: hlBehind ? `l470-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <BehindStationArt />
      </div>

      {/* the shadow: runaway blob → attached walking shadow */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(fixed ? 365 : 560)}%`,
          top: `${pctY(350)}%`,
          width: "12%",
          minWidth: 88,
          aspectRatio: "150 / 55",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          transition: "left .8s ease-in-out, top .8s ease-in-out",
          animation: !fixed && !frozen ? "l470-run .8s ease-in-out infinite" : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", opacity: hlShadow ? undefined : 1, animation: hlShadow ? `l470-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <ShadowArt attached={fixed} />
        </div>
      </div>

      {/* runaway-shadow label */}
      <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(505)}%`, top: `${pctY(288)}%`, transform: "translate(-50%, -50%)", zIndex: 16, opacity: fixed ? 0 : 1, transition: "opacity .5s ease" }}>
        <span className="w-fit px-2 py-0.5 text-[10px] font-black" style={{ display: "inline-block", background: "#FFFDF5", border: "2px solid #6A1B9A", borderRadius: 999, color: "#6A1B9A", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "سایهٔ فراری" : "runaway shadow"}
        </span>
      </div>

      {/* cute character walking right */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(285)}%`,
          width: "12%",
          minWidth: 88,
          aspectRatio: "110 / 150",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          animation: celebrate && !solved ? "l470-step .7s ease-in-out 2" : !frozen && !fixed ? "l470-walk 1s ease-in-out infinite" : undefined,
        }}
      >
        <WalkerArt happy={fixed} />
      </div>

      {/* draggable street lamp */}
      <div
        className="absolute"
        ref={(el) => {
          lampRef.current = el;
        }}
        role="img"
        aria-label={fa ? "چراغ خیابانی" : "street lamp"}
        {...(frozen || fixed ? {} : lampBind)}
        style={{
          touchAction: "none",
          left: `${pctX(lampPos[0])}%`,
          top: `${pctY(lampPos[1])}%`,
          width: "12%",
          minWidth: 84,
          aspectRatio: "120 / 190",
          transform: `translate(calc(-50% + ${lampDrag.x}px), calc(-50% + ${lampDrag.y}px))`,
          zIndex: lampDrag.dragging ? 30 : 24,
          cursor: frozen || fixed ? "default" : lampDrag.dragging ? "grabbing" : "grab",
          transition: lampDrag.dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease",
          animation: fixed ? "l470-glow 1.4s ease-in-out infinite" : hlLamp && !lampDrag.dragging ? `l470-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: lampDrag.dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
        }}
      >
        <LampArt />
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
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "چراغ را پشت شخصیت گذاشتم؛ سایه برگشت، به پاهایش نشست و قدم‌ها دوباره هماهنگ شد."
              : "I placed the lamp behind the character; the shadow returned to his feet and his steps synced again."
            : fa
              ? "سایهٔ شخصیت از خودش جلوتر حرکت می‌کند؛ چرا؟"
              : "The character's shadow moves ahead of him; why?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سایه به جایش برگشت! 🚶" : "The shadow's back! 🚶"}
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
