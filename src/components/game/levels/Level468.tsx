"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Three-Color Gate («دروازهٔ سه‌رنگ»). DOCX:               */
/* «دروازهٔ فضایی فقط با سه رنگ فعال می‌شود.» — drag the three cute      */
/* gem crystals from the wooden tray into the color-matched sockets on  */
/* the gate's base band; when red, blue and yellow all snap in, the     */
/* gate core ignites and the tri-color portal swings open with          */
/* sparkles. Mechanic: Crystal-Color Gate Drag (medium).                */
/* SCENE: space gate centered (450,185, w 30%) — tall cute stone arch   */
/* with a sleepy face; three dashed sockets on its base band: socket-0  */
/* RED (370,330), socket-1 BLUE (450,330), socket-2 YELLOW (530,330).   */
/* Wooden crystal tray bottom (450,422, w 60%); crystals shuffled:      */
/* blue (300,418), yellow (450,418), red (600,418).                     */
/* INTERACTION: drag a crystal (useDragMove); on release                 */
/* overElement(crystal, socket, 16) AND color match → snap in,          */
/* sfx.click, socket fills solid, onProgress(placed/3). Wrong-color     */
/* socket → bounce back + toast «رنگش نمی‌خواند!» + mistake              */
/* (rate-limited). Elsewhere → silent snap back. All 3 placed → gate    */
/* core ignites: arch glows tri-color rings, portal opens, badge        */
/* «دروازهٔ سه‌رنگ باز شد! 💎» → win sequence.                             */
/* MISTAKE PATHS: wrong-color socket drop (rate-limited).               */
/* hintPulse: 1→glow gate arch; 2→glow crystals; 3→glow empty sockets.  */
/* KEY LAYOUT: gate (450,185), sockets (370/450/530, 330), crystals     */
/* (300/450/600, 418).                                                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const RED = "#E53935";
const BLUE = "#1E88E5";
const YELLOW = "#F0B429";

function star(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

/* cute flat arch gate with sleepy face + tri-color portal */
function GateArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 270 350" className="block h-full w-full" aria-hidden>
      {/* portal interior */}
      <path
        d="M 55 345 L 55 150 Q 55 70 135 70 Q 215 70 215 150 L 215 345 Z"
        fill={open ? "#B79BE0" : "#3A2B5F"}
        stroke="#8468A8"
        strokeWidth="4"
        style={{ transition: "fill .8s ease" }}
      />
      {/* igniting tri-color rings + sparkles */}
      {open && (
        <>
          <circle cx="135" cy="205" r="26" fill="none" stroke={RED} strokeWidth="5" style={{ animation: "l468-ring 1.2s ease-in-out infinite" }} />
          <circle cx="135" cy="205" r="46" fill="none" stroke={BLUE} strokeWidth="5" style={{ animation: "l468-ring 1.2s ease-in-out .18s infinite" }} />
          <circle cx="135" cy="205" r="64" fill="none" stroke={YELLOW} strokeWidth="5" style={{ animation: "l468-ring 1.2s ease-in-out .36s infinite" }} />
          {([[92, 132], [178, 140], [135, 168], [102, 262], [170, 258]] as [number, number][]).map(([sx, sy], si) => (
            <path key={`pk${si}`} d={star(sx, sy, 6)} fill="#FFF3B0" style={{ animation: `l468-twinkle ${1 + si * 0.12}s ease-in-out ${si * 0.15}s infinite alternate` }} />
          ))}
        </>
      )}
      {/* gate core */}
      <circle cx="135" cy="205" r="11" fill={open ? "#FFF3B0" : "#55447E"} stroke="#8468A8" strokeWidth="3" style={{ transition: "fill .6s ease" }} />
      {/* stone arch band */}
      <path
        d="M 20 347 L 20 128 Q 20 25 135 25 Q 250 25 250 128 L 250 347 L 216 347 L 216 148 Q 216 66 135 66 Q 54 66 54 148 L 54 347 Z"
        fill="#AFA0CC"
        stroke="#8468A8"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* cute face on the arch */}
      <circle cx="108" cy="42" r="5" fill="#4A3866" />
      <circle cx="162" cy="42" r="5" fill="#4A3866" />
      <circle cx="96" cy="50" r="3.5" fill="#C99BC8" opacity="0.8" />
      <circle cx="174" cy="50" r="3.5" fill="#C99BC8" opacity="0.8" />
      <path d="M 122 50 Q 135 60 148 50" fill="none" stroke="#4A3866" strokeWidth="4" strokeLinecap="round" opacity={open ? 0 : 1} />
      <path d="M 118 48 Q 135 66 152 48" fill="none" stroke="#4A3866" strokeWidth="4" strokeLinecap="round" opacity={open ? 1 : 0} />
      {/* base band holding the sockets */}
      <rect x="18" y="290" width="234" height="56" rx="14" fill="#CDBFE2" stroke="#8468A8" strokeWidth="5" />
      <circle cx="36" cy="318" r="4" fill="#B7A6D6" />
      <circle cx="234" cy="318" r="4" fill="#B7A6D6" />
    </svg>
  );
}

/* cute gem crystal (diamond with a face) */
function CrystalArt({ color, dark }: { color: string; dark: string }) {
  return (
    <svg viewBox="0 0 110 70" className="block h-full w-full" aria-hidden>
      <path d="M 55 5 L 100 35 L 55 65 L 10 35 Z" fill={color} stroke={dark} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M 55 5 L 55 65 M 10 35 L 100 35" stroke={dark} strokeWidth="2.5" opacity="0.35" />
      <path d="M 28 26 L 38 13" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <circle cx="45" cy="33" r="4" fill="#3A2B5F" />
      <circle cx="65" cy="33" r="4" fill="#3A2B5F" />
      <path d="M 48 43 Q 55 48 62 43" fill="none" stroke="#3A2B5F" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/* dashed socket that fills solid when its crystal lands */
function SocketArt({ color, filled }: { color: string; filled: boolean }) {
  return (
    <svg viewBox="0 0 110 40" className="block h-full w-full" aria-hidden>
      <rect x="5" y="5" width="100" height="30" rx="12" fill={color} opacity={filled ? 0.92 : 0.12} style={{ transition: "opacity .4s ease" }} />
      <rect x="5" y="5" width="100" height="30" rx="12" fill="none" stroke={color} strokeWidth="3.5" strokeDasharray={filled ? undefined : "8 6"} opacity={filled ? 0.45 : 0.9} />
      {filled ? (
        <path d={star(55, 20, 7)} fill="#FFFDF5" opacity="0.9" />
      ) : (
        <path d="M 48 20 L 62 20 M 57 15 L 62 20 L 57 25" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      )}
    </svg>
  );
}

/* crystal 0 = blue, 1 = yellow, 2 = red (shuffled tray order) */
const CRYSTAL_META: { color: string; dark: string; labelFa: string; labelEn: string }[] = [
  { color: BLUE, dark: "#1265A8", labelFa: "کریستال آبی", labelEn: "blue crystal" },
  { color: YELLOW, dark: "#B67F12", labelFa: "کریستال زرد", labelEn: "yellow crystal" },
  { color: RED, dark: "#9E2220", labelFa: "کریستال قرمز", labelEn: "red crystal" },
];
/* socket 0 = red (370), 1 = blue (450), 2 = yellow (530) */
const SOCKET_META: { color: string; cx: number; labelFa: string; labelEn: string }[] = [
  { color: RED, cx: 370, labelFa: "جایگاه قرمز", labelEn: "red socket" },
  { color: BLUE, cx: 450, labelFa: "جایگاه آبی", labelEn: "blue socket" },
  { color: YELLOW, cx: 530, labelFa: "جایگاه زرد", labelEn: "yellow socket" },
];
const CRYSTAL_TARGET = [1, 2, 0]; /* crystal i belongs in socket CRYSTAL_TARGET[i] */

export default function Level468({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [bases, setBases] = useState<[number, number][]>(() =>
    solved
      ? [
          [450, 330],
          [530, 330],
          [370, 330],
        ]
      : [
          [300, 418],
          [450, 418],
          [600, 418],
        ],
  );
  const [placed, setPlaced] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [opened, setOpened] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const crystalRefs = useRef<(HTMLDivElement | null)[]>([]);
  const socketRefs = useRef<(HTMLDivElement | null)[]>([]);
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
    timers.current.push(window.setTimeout(() => setOpened(true), 250));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1000));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* shared drop logic — HARD RULE: array refs accessed via .current[i] */
  function endCrystal(i: number, everMoved: boolean, api: { reset: () => void }) {
    if (solved || celebrate || placed[i]) {
      api.reset();
      return;
    }
    if (!everMoved) {
      api.reset();
      return;
    }
    const el = crystalRefs.current[i];
    if (el) {
      /* 1st pass: the crystal's OWN (color-matched) socket under the drop point wins.
         Socket rects are wider than their spacing, so a naive first-match loop would
         test a neighbor socket first and wrongly bounce correct drops. */
      const target = CRYSTAL_TARGET[i];
      if (overElement(el, socketRefs.current[target], 16)) {
        const soc = SOCKET_META[target];
        setBases((b) => {
          const nb = [...b];
          nb[i] = [soc.cx, 330];
          return nb;
        });
        const np = [...placed];
        np[i] = true;
        setPlaced(np);
        const count = np.filter(Boolean).length;
        if (count < 3) onProgress(count / 3);
        sfx.click();
        if (count === 3) winSequence();
        api.reset();
        return;
      }
      /* 2nd pass: dropped ON a foreign socket → wrong-color bounce.
         Use nearest-socket-center + band gate so tray-area drops stay silent. */
      const er = el.getBoundingClientRect();
      const ecx = er.left + er.width / 2;
      const ecy = er.top + er.height / 2;
      let nearS = -1;
      let best = Infinity;
      for (let s = 0; s < SOCKET_META.length; s++) {
        const sr = socketRefs.current[s]?.getBoundingClientRect();
        if (!sr) continue;
        const d = Math.hypot(sr.left + sr.width / 2 - ecx, sr.top + sr.height / 2 - ecy);
        if (d < best) {
          best = d;
          nearS = s;
        }
      }
      if (nearS >= 0 && nearS !== target) {
        const nr = socketRefs.current[nearS]!.getBoundingClientRect();
        const inBand = Math.abs(nr.top + nr.height / 2 - ecy) < 30 && Math.abs(nr.left + nr.width / 2 - ecx) < 55;
        if (inBand) {
          api.reset();
          wrong({ fa: "رنگش نمی‌خواند!", en: "Colors don't match!" });
          return;
        }
      }
    }
    api.reset(); /* anywhere else → silent snap back */
  }

  const drag0 = useDragMove((d, api) => endCrystal(0, d.everMoved, api));
  const drag1 = useDragMove((d, api) => endCrystal(1, d.everMoved, api));
  const drag2 = useDragMove((d, api) => endCrystal(2, d.everMoved, api));
  const drags = [drag0, drag1, drag2];

  const frozen = solved || celebrate;
  const hlArch = hintPulse === 1 && !frozen;
  const hlCrystals = hintPulse === 2 && !frozen;
  const hlSockets = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l468-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l468-glow { 0%,100% { filter: drop-shadow(0 0 6px rgba(255,209,84,.55)); } 50% { filter: drop-shadow(0 0 18px #FFD154); } }
        @keyframes l468-ring { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes l468-twinkle { 0% { opacity: .35; transform: scale(.75); } 100% { opacity: 1; transform: scale(1.1); } }
      `}</style>

      {/* scenery: space backdrop, ground, wooden crystal tray */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FB" stroke="#B58BD6" strokeWidth="7" />
          {(
            [
              [90, 80, 6],
              [260, 60, 5],
              [470, 60, 4],
              [640, 52, 5],
              [830, 86, 6],
              [40, 200, 5],
              [862, 220, 4],
              [120, 150, 5],
              [700, 150, 4],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <path key={`st${si}`} d={star(sx, sy, sr)} fill="#CBB8E0" style={{ animation: `l468-twinkle 1.7s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
          {/* ground */}
          <rect x="30" y="392" width="840" height="58" rx="18" fill="#E4D6F2" />
          <line x1="48" y1="392" x2="852" y2="392" stroke="#C9AEE2" strokeWidth="5" strokeLinecap="round" />
          {/* wooden crystal tray */}
          <rect x="180" y="398" width="540" height="50" rx="16" fill="#B98A5F" stroke="#8A6242" strokeWidth="4" />
          <rect x="188" y="402" width="524" height="12" rx="6" fill="#D9A876" />
        </svg>
      </div>

      {/* the space gate (arch + face + portal) */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(185)}%`,
          width: "30%",
          minWidth: 210,
          aspectRatio: "270 / 350",
          transform: "translate(-50%, -50%)",
          zIndex: 10,
          animation: opened ? "l468-glow 1.6s ease-in-out infinite" : hlArch ? `l468-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <GateArt open={opened} />
      </div>

      {/* three color sockets on the gate's base band */}
      {SOCKET_META.map((s, si) => (
        <div
          key={si}
          ref={(el) => {
            socketRefs.current[si] = el; /* HARD RULE: .current[si] */
          }}
          className="absolute"
          aria-label={fa ? s.labelFa : s.labelEn}
          style={{
            left: `${pctX(s.cx)}%`,
            top: `${pctY(330)}%`,
            width: "8.6%",
            minWidth: 56,
            aspectRatio: "110 / 40",
            transform: "translate(-50%, -50%)",
            zIndex: 12,
            animation: hlSockets && !placed[si] ? `l468-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <SocketArt color={s.color} filled={placed[si]} />
        </div>
      ))}

      {/* the three draggable crystals */}
      {CRYSTAL_META.map((c, i) => {
        const d = drags[i];
        return (
          <div
            key={i}
            className="absolute"
            ref={(el) => {
              crystalRefs.current[i] = el; /* HARD RULE: .current[i] */
            }}
            role="img"
            aria-label={fa ? c.labelFa : c.labelEn}
            {...(frozen || placed[i] ? {} : d.bind)}
            style={{
              touchAction: "none",
              left: `${pctX(bases[i][0])}%`,
              top: `${pctY(bases[i][1])}%`,
              width: "11%",
              minWidth: 92,
              aspectRatio: "110 / 70",
              transform: `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px))`,
              zIndex: d.dragging ? 30 : 24,
              cursor: frozen || placed[i] ? "default" : d.dragging ? "grabbing" : "grab",
              transition: d.dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease",
              animation: hlCrystals && !placed[i] && !d.dragging ? `l468-hint 1.1s ease-in-out ${hintPulse}` : undefined,
              filter: d.dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
            }}
          >
            <CrystalArt color={c.color} dark={c.dark} />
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
      <div className="absolute" style={{ left: "22%", top: "77%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5B4470]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "کریستال‌ها را در جایگاه‌های هم‌رنگ چیدم؛ دروازهٔ فضایی با نور سه‌رنگ باز شد."
              : "I placed the crystals into their matching sockets; the gate flared open in three colors."
            : fa
              ? "دروازهٔ فضایی فقط با سه رنگ فعال می‌شود."
              : "The space gate only activates with three colors."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازهٔ سه‌رنگ باز شد! 💎" : "Three-color gate open! 💎"}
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
