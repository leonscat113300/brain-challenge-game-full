"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 500 — The Final Gate («دروازهٔ نهایی»). World 52 finale: an    */
/* ancient stone gate guards the end of time. Four emblems — past      */
/* (pyramid), present (clock), future (star), eternity (infinity) —    */
/* wait shuffled in a stone tray. Tap-select an emblem (it rises and   */
/* glows), then tap a slot on the gate face: a match flies into the    */
/* slot (.5s spring, scale .9) and turns gold; a mismatch shakes back  */
/* with a mistake. When all four are placed the double doors slide     */
/* open (±90px, .8s), a soft light burst radiates from the gate,       */
/* sfx.cheer → winSequence 900ms later.                                */
/* Mechanic: Tap-Assign Four-Era Emblems (special).                    */
/* SCENE: bg #2E3A32; gate (450,225) w36% with double doors; slots     */
/* (350,150)(550,150)(350,300)(550,300) w11% with faint hint icons;    */
/* tray (150/280/410/540, 400) w10% shuffled [star, pyramid, infinity, */
/* clock]; moss dots, hanging vines and two torches decorate.          */
/* hintPulse: 1→glow all tray emblems; 2→glow emblems + all slots;     */
/* 3→strong glow all four slots.                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

type EmblemKey = "pyramid" | "clock" | "star" | "infinity";
const SLOTS: Record<EmblemKey, { x: number; y: number }> = {
  pyramid: { x: 350, y: 150 },
  clock: { x: 550, y: 150 },
  star: { x: 350, y: 300 },
  infinity: { x: 550, y: 300 },
};
const TRAY: Record<EmblemKey, { x: number; y: number }> = {
  star: { x: 150, y: 400 },
  pyramid: { x: 280, y: 400 },
  infinity: { x: 410, y: 400 },
  clock: { x: 540, y: 400 },
};
const EMB_LABEL: Record<EmblemKey, { fa: string; en: string }> = {
  pyramid: { fa: "نشان گذشته", en: "past emblem" },
  clock: { fa: "نشان حال", en: "present emblem" },
  star: { fa: "نشان آینده", en: "future emblem" },
  infinity: { fa: "نشان جاودانگی", en: "eternity emblem" },
};
const SLOT_LABEL: Record<EmblemKey, { fa: string; en: string }> = {
  pyramid: { fa: "جایگاه گذشته", en: "past slot" },
  clock: { fa: "جایگاه حال", en: "present slot" },
  star: { fa: "جایگاه آینده", en: "future slot" },
  infinity: { fa: "جایگاه جاودانگی", en: "eternity slot" },
};

/* ancient gate: stone arch + sliding double doors with a rune seam */
function GateArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 380 300" className="block h-full w-full" aria-hidden>
      {/* dark passage behind the doors */}
      <path d="M 66 292 L 66 132 Q 66 62 190 62 Q 314 62 314 132 L 314 292 Z" fill="#1F2820" />
      {/* left door (slides left when open) */}
      <g style={{ transform: open ? "translateX(-90px)" : "translateX(0px)", transition: "transform .8s ease" }}>
        <rect x="66" y="86" width="124" height="206" rx="10" fill="#3D4C3B" stroke="#2C3A2C" strokeWidth="5" />
        <path d="M 98 92 L 98 286 M 130 92 L 130 286" stroke="#2C3A2C" strokeWidth="3" opacity="0.7" />
        <circle cx="178" cy="188" r="6" fill="#7A8A72" />
      </g>
      {/* right door (slides right when open) */}
      <g style={{ transform: open ? "translateX(90px)" : "translateX(0px)", transition: "transform .8s ease" }}>
        <rect x="190" y="86" width="124" height="206" rx="10" fill="#3D4C3B" stroke="#2C3A2C" strokeWidth="5" />
        <path d="M 250 92 L 250 286 M 282 92 L 282 286" stroke="#2C3A2C" strokeWidth="3" opacity="0.7" />
        <circle cx="202" cy="188" r="6" fill="#7A8A72" />
      </g>
      {/* rune line down the closed seam */}
      {!open && <path d="M 190 92 L 190 286" stroke="#7A8A72" strokeWidth="3" strokeDasharray="8 7" opacity="0.9" />}
      {/* stone arch frame drawn above the doors so they slide behind it */}
      <path d="M 34 292 L 34 118 Q 34 26 190 26 Q 346 26 346 118 L 346 292 Z" fill="#55624F" stroke="#33402F" strokeWidth="7" />
      <path d="M 40 100 L 340 100 M 40 138 L 70 138 M 310 138 L 340 138 M 40 176 L 70 176 M 310 176 L 340 176" stroke="#46523E" strokeWidth="3.5" opacity="0.8" />
      {/* keystone sun rune */}
      <circle cx="190" cy="52" r="16" fill="#6B7A62" stroke="#33402F" strokeWidth="4" />
      <path d="M 182 52 Q 190 42 198 52 Q 190 62 182 52 Z" fill="#FFD154" opacity="0.85" />
    </svg>
  );
}

/* faint slot hint icons (monochrome) */
function SlotIcon({ kind }: { kind: EmblemKey }) {
  const c = "#CFD8CC";
  if (kind === "pyramid")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <path d="M 50 30 L 80 80 L 20 80 Z" fill="none" stroke={c} strokeWidth="5" strokeLinejoin="round" />
      </svg>
    );
  if (kind === "clock")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <circle cx="50" cy="55" r="24" fill="none" stroke={c} strokeWidth="5" />
        <path d="M 50 55 L 50 40 M 50 55 L 60 61" stroke={c} strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  if (kind === "star")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <path d="M 50 26 L 59 48 L 83 51 L 65 66 L 70 89 L 50 76 L 30 89 L 35 66 L 17 51 L 41 48 Z" fill="none" stroke={c} strokeWidth="5" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
      <path d="M 50 55 C 41 39 19 41 19 55 C 19 69 41 71 50 55 C 59 39 81 41 81 55 C 81 69 59 71 50 55 Z" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* clear colored emblem icons */
function EmblemIcon({ kind }: { kind: EmblemKey }) {
  if (kind === "pyramid")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <path d="M 50 26 L 84 82 L 16 82 Z" fill="#E0B15E" stroke="#A87F3C" strokeWidth="4" strokeLinejoin="round" />
        <path d="M 50 26 L 50 82 M 50 55 L 67 82" stroke="#A87F3C" strokeWidth="3" opacity="0.8" />
      </svg>
    );
  if (kind === "clock")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <circle cx="50" cy="56" r="27" fill="none" stroke="#C9A227" strokeWidth="6" />
        <line x1="50" y1="56" x2="50" y2="38" stroke="#C9A227" strokeWidth="5" strokeLinecap="round" />
        <line x1="50" y1="56" x2="63" y2="63" stroke="#C9A227" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="50" cy="56" r="3.4" fill="#C9A227" />
      </svg>
    );
  if (kind === "star")
    return (
      <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
        <path d="M 50 24 L 60 48 L 86 51 L 66 67 L 72 92 L 50 78 L 28 92 L 34 67 L 14 51 L 40 48 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3.5" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
      <path d="M 50 56 C 40 38 16 40 16 56 C 16 72 40 74 50 56 C 60 38 84 40 84 56 C 84 72 60 74 50 56 Z" fill="none" stroke="#7BE0AE" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

const MOSS: [number, number, number][] = [
  [70, 420, 7],
  [150, 436, 5],
  [300, 442, 6],
  [600, 440, 5],
  [760, 430, 7],
  [840, 418, 5],
  [40, 300, 5],
  [860, 300, 6],
];

export default function Level500({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [selected, setSelected] = useState<EmblemKey | null>(null);
  const [placed, setPlaced] = useState<Record<EmblemKey, boolean>>(() => ({
    pyramid: solved,
    clock: solved,
    star: solved,
    infinity: solved,
  }));
  const [doorsOpen, setDoorsOpen] = useState(() => solved);
  const [shaking, setShaking] = useState<EmblemKey | null>(null);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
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

  const countPlaced = (p: Record<EmblemKey, boolean>) => (p.pyramid ? 1 : 0) + (p.clock ? 1 : 0) + (p.star ? 1 : 0) + (p.infinity ? 1 : 0);

  /* tap-select an emblem from the tray */
  function tapEmblem(key: EmblemKey) {
    if (winRef.current || solved || celebrate) return;
    if (placed[key]) return;
    setSelected(key);
    sfx.click();
  }

  /* tap-assign the selected emblem to a slot */
  function tapSlot(key: EmblemKey) {
    if (winRef.current || solved || celebrate) return;
    if (placed[key]) {
      wrong({ fa: "این جایگاه پر شده است!", en: "This slot is already filled!" });
      return;
    }
    if (!selected) {
      wrong({ fa: "اول یک نشان را انتخاب کن!", en: "Pick an emblem first!" });
      return;
    }
    if (selected !== key) {
      setShaking(selected);
      timers.current.push(window.setTimeout(() => setShaking(null), 480));
      wrong({ fa: "این نشان جای آنجا نیست!", en: "This emblem does not belong there!" });
      return;
    }
    const pc = countPlaced(placed) + 1;
    setPlaced((p) => ({ ...p, [key]: true }));
    setSelected(null);
    sfx.chime();
    onProgress(Math.min(pc / 4, 0.95));
    if (pc === 4) {
      setDoorsOpen(true);
      sfx.cheer();
      timers.current.push(window.setTimeout(() => winSequence(), 900));
    }
  }

  const hlEmblems = (hintPulse === 1 || hintPulse === 2) && !frozen;
  const hlSlots = hintPulse === 2 && !frozen;
  const hlSlotsStrong = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#2E3A32">
      <style>{`
        @keyframes l500-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l500-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l500-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px) rotate(-3deg); } 75% { transform: translateX(6px) rotate(3deg); } }
        @keyframes l500-burst { 0% { opacity: .35; } 100% { opacity: .85; } }
      `}</style>

      {/* scenery: ancient stone hall with moss, vines and torches */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#2E3A32" stroke="#1F2A22" strokeWidth="7" />
          {/* moss dots */}
          {MOSS.map(([mx, my, mr], mi) => (
            <circle key={`ms${mi}`} cx={mx} cy={my} r={mr} fill="#4E7D64" opacity="0.5" />
          ))}
          {/* hanging vines */}
          <path d="M 120 8 Q 128 60 116 110" stroke="#4E7D64" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="116" cy="112" r="6" fill="#4E7D64" />
          <path d="M 780 8 Q 772 55 786 100" stroke="#4E7D64" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="786" cy="102" r="6" fill="#4E7D64" />
          <path d="M 262 8 Q 268 34 260 58" stroke="#4E7D64" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M 640 8 Q 634 30 642 52" stroke="#4E7D64" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
          {/* torches */}
          <rect x="104" y="180" width="12" height="70" rx="6" fill="#6B4A2F" />
          <ellipse cx="110" cy="168" rx="12" ry="16" fill="#FFB74D" />
          <ellipse cx="110" cy="164" rx="6" ry="9" fill="#FFE082" />
          <rect x="784" y="180" width="12" height="70" rx="6" fill="#6B4A2F" />
          <ellipse cx="790" cy="168" rx="12" ry="16" fill="#FFB74D" />
          <ellipse cx="790" cy="164" rx="6" ry="9" fill="#FFE082" />
          {/* tray ledge */}
          <path d="M 90 442 L 620 442" stroke="#55624F" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
        </svg>
      </div>

      {/* the ancient gate with sliding double doors */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(225)}%`,
          width: "36%",
          minWidth: 260,
          aspectRatio: "380 / 300",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,.45))",
        }}
      >
        <GateArt open={doorsOpen} />
      </div>

      {/* light burst radiating from the opened gate */}
      {doorsOpen && (
        <div
          className="pointer-events-none absolute"
          aria-hidden
          style={{
            left: `${pctX(450)}%`,
            top: `${pctY(225)}%`,
            width: "44%",
            minWidth: 320,
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            zIndex: 15,
          }}
        >
          <svg viewBox="0 0 400 400" className="block h-full w-full">
            <circle cx="200" cy="200" r="120" fill="rgba(255,236,170,.5)" style={{ animation: "l500-burst 1.6s ease-in-out infinite alternate" }} />
            {[0, 60, 120, 180, 240, 300].map((a) => {
              const rad = (a * Math.PI) / 180;
              const x1 = 200 + Math.cos(rad) * 95;
              const y1 = 200 + Math.sin(rad) * 95;
              const x2 = 200 + Math.cos(rad) * 150;
              const y2 = 200 + Math.sin(rad) * 150;
              return <line key={`ray${a}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFE9A8" strokeWidth="8" strokeLinecap="round" style={{ animation: "l500-burst 1.6s ease-in-out infinite alternate" }} />;
            })}
          </svg>
        </div>
      )}

      {/* four era slots on the gate face */}
      {(Object.keys(SLOTS) as EmblemKey[]).map((key) => {
        const filled = placed[key];
        return (
          <div
            key={`slot${key}`}
            role="button"
            aria-label={fa ? SLOT_LABEL[key].fa : SLOT_LABEL[key].en}
            onClick={() => tapSlot(key)}
            style={{
              position: "absolute",
              left: `${pctX(SLOTS[key].x)}%`,
              top: `${pctY(SLOTS[key].y)}%`,
              width: "11%",
              minWidth: 80,
              aspectRatio: "110 / 110",
              transform: "translate(-50%, -50%)",
              zIndex: 16,
              borderRadius: 20,
              border: filled ? "3px solid #FFD154" : "3px solid #7A8A72",
              background: "rgba(0,0,0,.25)",
              boxShadow: filled ? "0 0 14px rgba(255,209,84,.65)" : "none",
              cursor: frozen ? "default" : "pointer",
              transition: "border-color .4s ease, box-shadow .4s ease",
              animation: !filled && hlSlotsStrong ? "l500-hintstrong 1.1s ease-in-out infinite" : !filled && hlSlots ? `l500-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <div className="absolute inset-0" style={{ opacity: 0.3 }}>
              <SlotIcon kind={key} />
            </div>
          </div>
        );
      })}

      {/* the four emblems: shuffled in the tray, flying into slots on match */}
      {(Object.keys(TRAY) as EmblemKey[]).map((key) => {
        const isPlaced = placed[key];
        const pos = isPlaced ? SLOTS[key] : TRAY[key];
        const isSel = selected === key;
        return (
          <div
            key={`emb${key}`}
            role="button"
            aria-label={fa ? EMB_LABEL[key].fa : EMB_LABEL[key].en}
            onClick={() => tapEmblem(key)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "10%",
              minWidth: 70,
              aspectRatio: "100 / 110",
              transform: `translate(-50%, -50%)${isSel && !isPlaced && shaking !== key ? " translateY(-8px)" : ""}${isPlaced ? " scale(.9)" : ""}`,
              zIndex: isPlaced ? 18 : 20,
              borderRadius: 16,
              background: "#3D4C3B",
              border: "3px solid #7A8A72",
              cursor: frozen || isPlaced ? "default" : "pointer",
              pointerEvents: isPlaced ? "none" : "auto",
              transition: "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1), transform .3s ease",
              filter: isSel && !isPlaced ? "drop-shadow(0 0 12px rgba(255,209,84,.85))" : "drop-shadow(0 4px 6px rgba(0,0,0,.4))",
              animation: !isPlaced && hlEmblems ? `l500-hint 1.1s ease-in-out ${hintPulse}` : undefined,
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: shaking === key ? "l500-shake .45s ease" : undefined }}>
              <EmblemIcon kind={key} />
            </div>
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
        <p className="text-center text-xs font-black text-[#C8D6C0]" style={{ textShadow: "0 1px 3px rgba(8,16,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "چهار نشان زمان را سر جایشان گذاشتم و دروازهٔ نهایی با شکوه باز شد."
              : "I set the four emblems of time in place and the final gate swung open."
            : fa
              ? "دروازهٔ نهایی زمان را باز کن!"
              : "Open the final gate of time!"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#22453A", border: "3px solid #35604B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازهٔ نهایی باز شد!" : "The final gate opened!"}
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
