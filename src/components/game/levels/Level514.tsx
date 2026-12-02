"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 514 — The Shape in the Wrong Spot («شکل در جای اشتباه»).      */
/* World 54 museum wall: four wooden pedestals ordered by side count   */
/* ۳،۴،۵،۶ with dashed silhouettes of the shape that belongs on each.  */
/* START: triangle on 3 (ok), square on 4 (ok), HEXAGON sitting on the */
/* 5-pedestal (wrong spot), 6-pedestal EMPTY (dashed hex + sparkle),   */
/* and a PENTAGON lying on the floor. MECHANIC: repositioning onto     */
/* pedestals (dedup: no tap-into-box like L502, no card rotation).     */
/* Tap any shape → its side-count badge pops («۶ ضلع!»); the hexagon   */
/* also toasts once «شش‌ضلعی ترتیب را به‌هم زده!». Drag the hexagon     */
/* onto pedestal 6 and the pentagon onto pedestal 5 (overElement).     */
/* Wrong pedestal → spring back + mistake. First successful drop →     */
/* progress .5. All four correct → silhouettes glow gold + win flow.   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#B26A00", "#7CB56B"];

const PEDS = [
  { x: 150, sides: 3 },
  { x: 330, sides: 4 },
  { x: 510, sides: 5 },
  { x: 690, sides: 6 },
];
const SHAPE_Y = 196;
const SHAPE_COLORS: Record<number, string> = { 3: "#E57373", 4: "#64B5F6", 5: "#FFB74D", 6: "#81C784" };
const FACE: Record<number, { ex1: number; ex2: number; ey: number; smile: string }> = {
  3: { ex1: 42, ex2: 58, ey: 56, smile: "M 45 66 Q 50 72 55 66" },
  4: { ex1: 40, ex2: 60, ey: 48, smile: "M 42 62 Q 50 70 58 62" },
  5: { ex1: 42, ex2: 58, ey: 48, smile: "M 44 60 Q 50 67 56 60" },
  6: { ex1: 42, ex2: 58, ey: 46, smile: "M 44 58 Q 50 65 56 58" },
};

function starPath(cx: number, cy: number, r = 6): string {
  return `M ${cx} ${cy - r} L ${cx + r * 0.3} ${cy - r * 0.3} L ${cx + r} ${cy} L ${cx + r * 0.3} ${cy + r * 0.3} L ${cx} ${cy + r} L ${cx - r * 0.3} ${cy + r * 0.3} L ${cx - r} ${cy} L ${cx - r * 0.3} ${cy - r * 0.3} Z`;
}

function ShapeSvg({ kind, ghost }: { kind: 3 | 4 | 5 | 6; ghost?: boolean }) {
  const fill = ghost ? "rgba(255,253,245,.4)" : SHAPE_COLORS[kind];
  const stroke = ghost ? "#B99C6B" : "#4E342E";
  const w = ghost ? 3.5 : 5;
  const dash = ghost ? { strokeDasharray: "7 5" } : {};
  const face = FACE[kind];
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {kind === 3 && <polygon points="50,16 90,86 10,86" fill={fill} stroke={stroke} strokeWidth={w} strokeLinejoin="round" {...dash} />}
      {kind === 4 && <rect x="16" y="22" width="68" height="62" rx="8" fill={fill} stroke={stroke} strokeWidth={w} {...dash} />}
      {kind === 5 && <polygon points="50,10 91,42 76,90 24,90 9,42" fill={fill} stroke={stroke} strokeWidth={w} strokeLinejoin="round" {...dash} />}
      {kind === 6 && <polygon points="50,8 88,29 88,71 50,92 12,71 12,29" fill={fill} stroke={stroke} strokeWidth={w} strokeLinejoin="round" {...dash} />}
      {!ghost && (
        <g>
          <circle cx={face.ex1} cy={face.ey} r="3.4" fill="#4E342E" />
          <circle cx={face.ex2} cy={face.ey} r="3.4" fill="#4E342E" />
          <path d={face.smile} stroke="#4E342E" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function PedestalArt({ sides, lang }: { sides: number; lang: "fa" | "en" }) {
  return (
    <svg viewBox="0 0 110 190" className="block h-full w-full" aria-hidden>
      <rect x="8" y="170" width="94" height="14" rx="6" fill="#C9B48E" stroke="#8A6E4F" strokeWidth="3" />
      <rect x="18" y="154" width="74" height="16" rx="5" fill="#D9C6A0" stroke="#8A6E4F" strokeWidth="3" />
      <rect x="30" y="26" width="50" height="130" rx="8" fill="#E3D2B8" stroke="#8A6E4F" strokeWidth="3.5" />
      <line x1="42" y1="34" x2="42" y2="150" stroke="#C9B48E" strokeWidth="3" />
      <line x1="55" y1="34" x2="55" y2="150" stroke="#C9B48E" strokeWidth="3" />
      <line x1="68" y1="34" x2="68" y2="150" stroke="#C9B48E" strokeWidth="3" />
      <rect x="6" y="8" width="98" height="20" rx="7" fill="#D9C6A0" stroke="#8A6E4F" strokeWidth="3.5" />
      <circle cx="55" cy="100" r="23" fill="#F7E7C5" stroke="#B26A00" strokeWidth="4" />
      <text x="55" y="108" textAnchor="middle" fill="#5D3A21" fontSize="22" fontWeight={900}>
        {num(sides, lang)}
      </text>
    </svg>
  );
}

export default function Level514({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [hexPlaced, setHexPlaced] = useState(() => solved);
  const [pentPlaced, setPentPlaced] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [shakeOn, setShakeOn] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [bubble, setBubble] = useState<{ kind: number; x: number; y: number; k: number } | null>(null);
  const winRef = useRef(false);
  const progressRef = useRef(false);
  const lastWrongRef = useRef(0);
  const hexPlacedRef = useRef(solved);
  const pentPlacedRef = useRef(solved);
  const hexToastedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const pedRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hexRef = useRef<HTMLDivElement | null>(null);
  const pentRef = useRef<HTMLDivElement | null>(null);
  const frozen = solved || celebrate;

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

  function showToast(msg: { fa: string; en: string }) {
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2400));
  }

  function win() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    onProgress(1);
    sfx.unlock();
    sfx.cheer();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 1750));
  }

  function dropShape(id: "hex" | "pent", ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) {
    if (frozen) {
      api.reset();
      return;
    }
    const want = id === "hex" ? 3 : 2;
    /* nearest-pedestal matching: pedestal centers are only ~73px apart,
       so first-hit-with-pad would misassign drops between neighbours */
    const a = ref.current?.getBoundingClientRect();
    let over = -1;
    if (a) {
      const ax = a.left + a.width / 2;
      const ay = a.top + a.height / 2;
      let bestD = Infinity;
      for (let i = 0; i < 4; i++) {
        const b = pedRefs.current[i]?.getBoundingClientRect();
        if (!b) continue;
        const d = Math.hypot(ax - (b.left + b.width / 2), ay - (b.top + b.height / 2));
        if (d < bestD) {
          bestD = d;
          over = i;
        }
      }
      if (bestD > 120) over = -1; /* dropped far from every pedestal */
    }
    /* dropping the hexagon right back on its start pedestal is a silent no-op */
    if (id === "hex" && over === 2 && !hexPlacedRef.current) {
      api.reset();
      return;
    }
    /* pentagon cannot land on pedestal 5 while the hexagon still sits there */
    if (id === "pent" && over === 2 && !hexPlacedRef.current) {
      api.reset();
      wrong({ fa: "اول شش‌ضلعی را بردار!", en: "Move the hexagon away first!" });
      return;
    }
    if (over === want) {
      if (id === "hex") {
        hexPlacedRef.current = true;
        setHexPlaced(true);
      } else {
        pentPlacedRef.current = true;
        setPentPlaced(true);
      }
      api.reset();
      sfx.pop();
      sfx.sparkle();
      if (!progressRef.current) {
        progressRef.current = true;
        onProgress(0.5);
      }
      if (hexPlacedRef.current && pentPlacedRef.current) win();
      return;
    }
    api.reset();
    if (over >= 0) {
      wrong(
        id === "hex"
          ? { fa: `شش‌ضلعی باید روی طاقچهٔ ${num(6, lang)} برود!`, en: "The hexagon belongs on pedestal 6!" }
          : { fa: `پنج‌ضلعی باید روی طاقچهٔ ${num(5, lang)} برود!`, en: "The pentagon belongs on pedestal 5!" }
      );
    }
  }

  const hexDrag = useDragMove((d, api) => {
    if (d.everMoved) dropShape("hex", hexRef, api);
    else api.reset();
  });
  const pentDrag = useDragMove((d, api) => {
    if (d.everMoved) dropShape("pent", pentRef, api);
    else api.reset();
  });

  function shapePos(kind: 3 | 4 | 5 | 6): { x: number; y: number } {
    if (kind === 3) return { x: 150, y: SHAPE_Y };
    if (kind === 4) return { x: 330, y: SHAPE_Y };
    if (kind === 5) return pentPlaced ? { x: 510, y: SHAPE_Y } : { x: 250, y: 382 };
    return hexPlaced ? { x: 690, y: SHAPE_Y } : { x: 510, y: SHAPE_Y };
  }

  function tapShape(kind: 3 | 4 | 5 | 6) {
    if (frozen) return;
    sfx.click();
    const pos = shapePos(kind);
    const k = Date.now();
    setBubble({ kind, x: pos.x, y: pos.y, k });
    timers.current.push(
      window.setTimeout(() => {
        setBubble((b) => (b && b.k === k ? null : b));
      }, 1300)
    );
    if (kind === 6 && !hexToastedRef.current) {
      hexToastedRef.current = true;
      showToast({ fa: "شش‌ضلعی ترتیب را به‌هم زده!", en: "The hexagon broke the order!" });
    }
  }

  const hlPeds = hintPulse === 1 && !frozen;
  const hlShapes = hintPulse === 2 && !frozen;
  const hlMovers = hintPulse >= 3 && !frozen;
  const hexPulse = !frozen && !hexPlaced && (hlShapes || hlMovers);
  const pentPulse = !frozen && !pentPlaced && (hlShapes || hlMovers);

  const dragStyle = (drag: { x: number; y: number; dragging: boolean }) => ({
    transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
    transition: drag.dragging ? "none" : "transform .35s ease",
  });

  return (
    <Scene bg="#F6ECDB">
      <style>{`
        @keyframes l514-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l514-glow { 0%,100% { filter: drop-shadow(0 0 4px rgba(217,169,59,.5)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l514-twinkle { 0% { opacity: .3; transform: scale(.7); } 100% { opacity: 1; transform: scale(1.15); } }
        @keyframes l514-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>

      <div className="absolute inset-0" style={{ animation: shakeOn ? "l514-shake .45s ease" : undefined }}>
        {/* museum scenery: wall, bunting, frames, floor */}
        <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
          <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6ECDB" stroke="#8A6E4F" strokeWidth="7" />
            <rect x="6" y="396" width="888" height="58" fill="#E7D9BD" />
            <line x1="6" y1="396" x2="894" y2="396" stroke="#C9B48E" strokeWidth="4" />
            {[60, 130, 200, 270, 340, 560, 630, 700, 770, 840].map((bx, k) => (
              <path key={bx} d={`M ${bx} 14 L ${bx + 34} 14 L ${bx + 17} 44 Z`} fill={k % 2 ? "#F48FB1" : "#90CAF9"} stroke="#C9B48E" strokeWidth="2" />
            ))}
            <rect x="40" y="56" width="100" height="76" rx="8" fill="#FFF8EA" stroke="#B26A00" strokeWidth="5" />
            <circle cx="90" cy="94" r="20" fill="#FFD154" stroke="#E5A231" strokeWidth="3" />
            <path d="M 55 118 L 90 96 L 125 118 Z" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <rect x="760" y="56" width="100" height="76" rx="8" fill="#FFF8EA" stroke="#B26A00" strokeWidth="5" />
            <circle cx="810" cy="94" r="20" fill="#90CAF9" stroke="#5C8BC4" strokeWidth="3" />
            <path d="M 775 118 L 810 96 L 845 118 Z" fill="#64B5F6" stroke="#3F7CB8" strokeWidth="3" />
          </svg>
        </div>

        {/* pedestals (drop targets + side-count badges) */}
        {PEDS.map((p, i) => (
          <div
            key={`ped${i}`}
            ref={(el) => {
              pedRefs.current[i] = el;
            }}
            className="absolute"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(340)}%`,
              width: "14%",
              minWidth: 118,
              aspectRatio: "110 / 190",
              transform: "translate(-50%, -50%)",
              zIndex: 10,
              animation: hlPeds ? "l514-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <PedestalArt sides={p.sides} lang={lang} />
          </div>
        ))}

        {/* dashed silhouettes of the shapes that belong on each pedestal */}
        {PEDS.map((p, i) => (
          <div
            key={`sil${i}`}
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(p.x)}%`,
              top: `${pctY(SHAPE_Y)}%`,
              width: "13%",
              minWidth: 96,
              aspectRatio: "100 / 92",
              transform: "translate(-50%, -50%)",
              zIndex: 11,
              animation: celebrate ? "l514-glow 1.2s ease-in-out infinite" : undefined,
            }}
          >
            <ShapeSvg kind={p.sides as 3 | 4 | 5 | 6} ghost />
          </div>
        ))}

        {/* sparkle over the empty 6-pedestal until the hexagon arrives */}
        {!hexPlaced && (
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute w-[3%]" style={{ left: `${pctX(726)}%`, top: `${pctY(148)}%`, zIndex: 13, animation: "l514-twinkle .9s ease-in-out infinite alternate" }} aria-hidden>
            <path d={starPath(12, 12, 8)} fill="#FFD154" stroke="#B98A1F" strokeWidth="1.5" />
          </svg>
        )}

        {/* triangle (correct, tap to count) */}
        <div
          role="button"
          aria-label={fa ? "مثلث" : "triangle"}
          onClick={() => tapShape(3)}
          className="absolute"
          style={{
            left: `${pctX(150)}%`,
            top: `${pctY(SHAPE_Y)}%`,
            width: "13%",
            minWidth: 96,
            aspectRatio: "100 / 92",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
            animation: hlShapes ? "l514-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 4px 6px rgba(80,60,30,.25))",
          }}
        >
          <ShapeSvg kind={3} />
        </div>

        {/* square (correct, tap to count) */}
        <div
          role="button"
          aria-label={fa ? "چهارضلعی" : "square"}
          onClick={() => tapShape(4)}
          className="absolute"
          style={{
            left: `${pctX(330)}%`,
            top: `${pctY(SHAPE_Y)}%`,
            width: "13%",
            minWidth: 96,
            aspectRatio: "100 / 92",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            cursor: frozen ? "default" : "pointer",
            animation: hlShapes ? "l514-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 4px 6px rgba(80,60,30,.25))",
          }}
        >
          <ShapeSvg kind={4} />
        </div>

        {/* hexagon — starts in the wrong spot, drag it to pedestal 6 */}
        <div
          ref={hexRef}
          role="button"
          aria-label={fa ? "شش‌ضلعی" : "hexagon"}
          onClick={() => tapShape(6)}
          {...(frozen || hexPlaced ? {} : hexDrag.bind)}
          className="absolute"
          style={{
            touchAction: "none",
            left: `${pctX(hexPlaced ? 690 : 510)}%`,
            top: `${pctY(SHAPE_Y)}%`,
            width: "13%",
            minWidth: 96,
            aspectRatio: "100 / 92",
            ...dragStyle(hexDrag),
            zIndex: 24,
            cursor: frozen || hexPlaced ? "default" : hexDrag.dragging ? "grabbing" : "grab",
            animation: hexPulse ? "l514-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 4px 6px rgba(80,60,30,.25))",
          }}
        >
          <ShapeSvg kind={6} />
        </div>

        {/* pentagon — starts on the floor, drag it to pedestal 5 */}
        <div
          ref={pentRef}
          role="button"
          aria-label={fa ? "پنج‌ضلعی" : "pentagon"}
          onClick={() => tapShape(5)}
          {...(frozen || pentPlaced ? {} : pentDrag.bind)}
          className="absolute"
          style={{
            touchAction: "none",
            left: `${pctX(pentPlaced ? 510 : 250)}%`,
            top: `${pctY(pentPlaced ? SHAPE_Y : 382)}%`,
            width: "13%",
            minWidth: 96,
            aspectRatio: "100 / 92",
            ...dragStyle(pentDrag),
            zIndex: pentPlaced ? 23 : 25,
            cursor: frozen || pentPlaced ? "default" : pentDrag.dragging ? "grabbing" : "grab",
            animation: pentPulse ? "l514-hint 1.1s ease-in-out infinite" : undefined,
            filter: "drop-shadow(0 4px 6px rgba(80,60,30,.25))",
          }}
        >
          <ShapeSvg kind={5} />
        </div>

        {/* side-count bubble */}
        {bubble && (
          <div className="pointer-events-none absolute" style={{ left: `${pctX(bubble.x)}%`, top: `${pctY(bubble.y - 64)}%`, transform: "translate(-50%, -50%)", zIndex: 36, animation: "pop-in .3s ease both" }} role="status">
            <span className="block rounded-full px-3 py-1 text-xs font-black" style={{ background: "#FFFDF6", border: "3px solid #B26A00", color: "#5D3A21", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? `${num(bubble.kind, lang)} ضلع!` : `${bubble.kind} sides!`}
            </span>
          </div>
        )}

        {/* toast bubble */}
        {toast && (
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
              {fa ? toast.fa : toast.en}
            </span>
          </div>
        )}

        {/* caption */}
        <div className="absolute" style={{ left: "20%", top: "92%", width: "60%" }} aria-hidden>
          <p className="text-center text-xs font-black text-[#6B573D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
            {frozen
              ? fa
                ? `${num(3, lang)}، ${num(4, lang)}، ${num(5, lang)}، ${num(6, lang)} ضلع — همه سر جایشان نشستند!`
                : "3, 4, 5, 6 sides — everyone is in the right spot!"
              : fa
                ? "چهار شکل داریم؛ کدام‌یک در جای اشتباه قرار گرفته؟"
                : "Four shapes; which one sits in the wrong spot?"}
          </p>
        </div>

        {/* celebration */}
        {celebrate && (
          <>
            <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #B98A1F", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
              <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
                {fa ? "ترتیب درست شد!" : "The order is fixed!"}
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
