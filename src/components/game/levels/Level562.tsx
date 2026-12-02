"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, type DragState } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 562 — The Last Gate («دروازهٔ آخر»). DOCX (562):                */
/* «دروازه آخر جهان دوازدهم قفل شده؛ سه قطعه گمشده را پیدا کن.»          */
/* solution: find the pieces in the environment and set them in the     */
/* gate ordered by size.                                                */
/* Mechanic: Find-and-Order Gate Pieces (hard). Final level.            */
/* SCENE: ancient violet-stone gate on the left-center with 3 dashed    */
/* sockets stacked on its face (بزرگ r=26 top, متوسط r=19 middle,       */
/* کوچک r=13 bottom) and closed double doors; ruins to the right —      */
/* a rock, a bush, a leaning vase by a pillar, grass, stars.            */
/* INTERACTION: phase 1 — tap the rock/bush/vase (HTML overlay buttons) */
/* to shake/scale/tip them and pop out the hidden gear (sparkle at      */
/* source, gear pops into the inventory tray). phase 2 — drag each tray */
/* gear to its size-matching socket (ONE useDragMove, activeGear ref +  */
/* ghost pos via toSvg; SINGLE nearest socket by center distance,       */
/* dist < 60, size must match). Match → socket fills gold; mismatch →   */
/* mistake toast + gear returns to tray; far drop → silent reset.       */
/* WIN: all 3 placed → doors swing open (l562-open), gold rays, win.    */
/* Progress: 0.2 per found piece, 0.08 per placement, win sets 1.       */
/* hintPulse: FIRST unfound hiding spot's overlay button (l562-hint).   */
/* DIFFERS from L546 drag-domino tiling: hidden-object search plus      */
/* size-ordered drag placement with nearest-socket matching.            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#4A2C6D", "#9575CD", "#FFD154", "#B39DDB"];
const SNAP_DIST = 60;

type GearKey = "large" | "medium" | "small";

/* sockets stacked on the gate face, top → bottom */
const SOCKETS: Array<{ key: GearKey; x: number; y: number; r: number; fa: string; en: string }> = [
  { key: "large", x: 275, y: 190, r: 26, fa: "بزرگ", en: "big" },
  { key: "medium", x: 275, y: 250, r: 19, fa: "متوسط", en: "mid" },
  { key: "small", x: 275, y: 306, r: 13, fa: "کوچک", en: "small" },
];

/* hiding spots: peek pos (gear behind prop), pop pos (reveal spot), prop center + tap button size */
const SPOTS: Record<
  GearKey,
  { peek: { x: number; y: number }; pop: { x: number; y: number }; prop: { x: number; y: number }; w: number; h: number; labelFa: string; labelEn: string }
> = {
  small: { peek: { x: 600, y: 312 }, pop: { x: 634, y: 288 }, prop: { x: 560, y: 330 }, w: 112, h: 76, labelFa: "صخره", labelEn: "rock" },
  medium: { peek: { x: 654, y: 284 }, pop: { x: 706, y: 246 }, prop: { x: 690, y: 300 }, w: 124, h: 84, labelFa: "بوته", labelEn: "bush" },
  large: { peek: { x: 800, y: 296 }, pop: { x: 760, y: 206 }, prop: { x: 812, y: 252 }, w: 96, h: 140, labelFa: "کوزه", labelEn: "vase" },
};

/* hint order: rock → bush → vase */
const GEAR_ORDER: GearKey[] = ["small", "medium", "large"];

/* tray slot dashed-circle diameter and gear button size (px) */
const TRAY_SIZE: Record<GearKey, { slot: number; btn: number }> = {
  large: { slot: 38, btn: 44 },
  medium: { slot: 29, btn: 34 },
  small: { slot: 21, btn: 26 },
};

function star4(cx: number, cy: number, r: number): string {
  const q = r * 0.32;
  return `M ${cx} ${cy - r} L ${cx + q} ${cy - q} L ${cx + r} ${cy} L ${cx + q} ${cy + q} L ${cx} ${cy + r} L ${cx - q} ${cy + q} L ${cx - r} ${cy} L ${cx - q} ${cy - q} Z`;
}

function tuft(x: number, y: number): string {
  return `M ${x - 7} ${y} q -3 -12 -7 -3 M ${x} ${y} q 0 -14 1 -17 M ${x + 7} ${y} q 4 -11 8 -4`;
}

/* flat cute gear: 8 teeth + rim + violet hub */
function Gear({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i * Math.PI) / 4;
        const tx = cx + Math.cos(a) * r;
        const ty = cy + Math.sin(a) * r;
        const tw = r * 0.52;
        const th = r * 0.4;
        return (
          <rect
            key={`t${i}`}
            x={tx - tw / 2}
            y={ty - th / 2}
            width={tw}
            height={th}
            rx={r * 0.14}
            fill="#E0A62B"
            stroke="#4A2C6D"
            strokeWidth="2"
            transform={`rotate(${(a * 180) / Math.PI} ${tx} ${ty})`}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="#FFD154" stroke="#4A2C6D" strokeWidth="3.5" />
      <circle cx={cx} cy={cy} r={r * 0.46} fill="#9575CD" stroke="#4A2C6D" strokeWidth="2.5" />
      <circle cx={cx} cy={cy} r={r * 0.16} fill="#4A2C6D" />
    </g>
  );
}

export default function Level562({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [found, setFound] = useState<Record<GearKey, boolean>>(() => ({ large: solved, medium: solved, small: solved }));
  const [trayGears, setTrayGears] = useState<GearKey[]>([]);
  const [placed, setPlaced] = useState<GearKey[]>(() => (solved ? ["large", "medium", "small"] : []));
  const [gateOpen, setGateOpen] = useState(() => solved);
  const [fxKeys, setFxKeys] = useState<GearKey[]>([]);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [activeGear, setActiveGear] = useState<GearKey | null>(null);
  const ghostRef = useRef<{ x: number; y: number } | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function toSvg(clientX: number, clientY: number) {
    const r = sceneRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 900, y: ((clientY - r.top) / r.height) * 460 };
  }

  function onDragEnd(d: DragState, api: { reset: () => void; setPos: (x: number, y: number) => void }) {
    const g = activeGear;
    setActiveGear(null);
    setGhost(null);
    if (!g || !d.everMoved || !ghostRef.current) {
      api.reset();
      return;
    }
    const p = ghostRef.current;
    let best: GearKey | null = null;
    let bd = SNAP_DIST;
    SOCKETS.forEach((s) => {
      const dist = Math.hypot(s.x - p.x, s.y - p.y);
      if (dist < bd) {
        bd = dist;
        best = s.key;
      }
    });
    api.reset();
    if (!best) return; /* far drop: silent reset */
    const hit = best as GearKey; /* single NEAREST socket by center distance */
    if (hit !== g) {
      api.reset();
      wrong({ fa: "اندازهٔ قطعه با این سوراخ جور نیست!", en: "That piece doesn't fit this socket size!" });
      return;
    }
    /* size matches → snap into the socket */
    sfx.chime();
    const nextPlaced = placed.includes(g) ? placed : [...placed, g];
    setPlaced(nextPlaced);
    setTrayGears((l) => l.filter((k) => k !== g));
    if (!solved) onProgress(Math.min(0.85, 0.6 + nextPlaced.length * 0.08));
    if (nextPlaced.length === 3) {
      setGateOpen(true);
      timers.current.push(window.setTimeout(() => win(), 900));
    }
  }

  const drag = useDragMove(onDragEnd);

  function reveal(key: GearKey) {
    if (solved || celebrate || found[key]) return;
    sfx.pop();
    const next = { ...found, [key]: true };
    setFound(next);
    setFxKeys((l) => [...l, key]);
    timers.current.push(window.setTimeout(() => setFxKeys((l) => l.filter((k) => k !== key)), 750));
    setTrayGears((l) => (l.includes(key) ? l : [...l, key]));
    const n = GEAR_ORDER.filter((k) => next[k]).length;
    if (!solved) onProgress(0.2 * n);
  }

  function startGear(e: React.PointerEvent, key: GearKey) {
    if (solved || celebrate || activeGear) return;
    setActiveGear(key);
    sfx.tick();
    drag.bind.onPointerDown(e);
  }

  function moveGear(e: React.PointerEvent) {
    drag.bind.onPointerMove(e);
    if (!activeGear) return;
    const p = toSvg(e.clientX, e.clientY);
    ghostRef.current = p;
    setGhost(p);
  }

  function endGear() {
    drag.bind.onPointerUp();
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const hintKey = GEAR_ORDER.find((k) => !found[k]);
  const dragGear = activeGear;
  const ghostSocket = dragGear ? SOCKETS.find((s) => s.key === dragGear) : undefined;

  function doorStyle(origin: string): React.CSSProperties {
    if (solved) return { transformBox: "fill-box", transformOrigin: origin, transform: "scaleX(.14)" };
    if (!gateOpen) return {};
    return { transformBox: "fill-box", transformOrigin: origin, animation: "l562-open .9s ease forwards" };
  }

  const raysStyle: React.CSSProperties | undefined = !gateOpen
    ? undefined
    : solved
      ? { opacity: 0.65 }
      : { animation: "l562-rays 1.6s ease-in-out infinite" };

  return (
    <Scene bg="#EDE7F6">
      <style>{`
        @keyframes l562-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l562-rock { 0%,100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-5px) rotate(-2deg); } 45% { transform: translateX(5px) rotate(2deg); } 70% { transform: translateX(-3px) rotate(-1deg); } }
        @keyframes l562-bush { 0% { transform: scale(1); } 55% { transform: scale(1.2); } 100% { transform: scale(1.1); } }
        @keyframes l562-tip { 0% { transform: rotate(-6deg); } 60% { transform: rotate(-42deg); } 100% { transform: rotate(-38deg); } }
        @keyframes l562-pop { 0% { transform: scale(0); } 60% { transform: scale(1.35); } 100% { transform: scale(1); } }
        @keyframes l562-sparkle { 0% { opacity: 0; transform: scale(.4); } 35% { opacity: 1; } 100% { opacity: 0; transform: scale(1.5); } }
        @keyframes l562-open { 0% { transform: scaleX(1); } 60% { transform: scaleX(.1); } 100% { transform: scaleX(.14); } }
        @keyframes l562-rays { 0%,100% { opacity: .45; } 50% { opacity: .95; } }
      `}</style>

      {/* ruins + gate */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F3EDFB" stroke="#4A2C6D" strokeWidth="7" />
          {/* stars */}
          {[[486, 74, 9], [574, 112, 7], [668, 62, 10], [778, 120, 7], [846, 66, 8], [520, 150, 6]].map(([sx, sy, sr], i) => (
            <path key={`st${i}`} d={star4(sx, sy, sr)} fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" opacity={0.55 + (i % 3) * 0.15} />
          ))}
          {/* ground */}
          <rect x="6" y="372" width="888" height="82" rx="24" fill="#DCD2EE" />
          {[[70, 410], [470, 408], [530, 420], [640, 412], [760, 420], [860, 408]].map(([gx, gy]) => (
            <path key={`gr${gx}`} d={tuft(gx, gy)} fill="none" stroke="#9575CD" strokeWidth="3" strokeLinecap="round" />
          ))}

          {/* hidden gears peeking behind their props (drawn first → occluded) */}
          {!found.small && <Gear cx={SPOTS.small.peek.x} cy={SPOTS.small.peek.y} r={13} />}
          {!found.medium && <Gear cx={SPOTS.medium.peek.x} cy={SPOTS.medium.peek.y} r={19} />}
          {!found.large && <Gear cx={SPOTS.large.peek.x} cy={SPOTS.large.peek.y} r={26} />}

          {/* rock */}
          <g
            style={
              found.small && !solved
                ? { transformBox: "fill-box", transformOrigin: "center", animation: "l562-rock .5s ease" }
                : undefined
            }
          >
            <ellipse cx="560" cy="332" rx="48" ry="34" fill="#A99BC1" stroke="#4A2C6D" strokeWidth="5" />
            <ellipse cx="540" cy="344" rx="22" ry="14" fill="#C4B7DC" stroke="#4A2C6D" strokeWidth="3.5" />
          </g>

          {/* bush */}
          <g
            style={
              found.medium && !solved
                ? { transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l562-bush .55s ease forwards" }
                : undefined
            }
          >
            <circle cx="664" cy="312" r="22" fill="#A5C88A" stroke="#4A2C6D" strokeWidth="4.5" />
            <circle cx="716" cy="312" r="22" fill="#A5C88A" stroke="#4A2C6D" strokeWidth="4.5" />
            <circle cx="690" cy="300" r="30" fill="#B7D69E" stroke="#4A2C6D" strokeWidth="4.5" />
            <circle cx="680" cy="294" r="4" fill="#FFD154" />
            <circle cx="700" cy="306" r="4" fill="#FFD154" />
            <circle cx="690" cy="284" r="4" fill="#FFD154" />
          </g>

          {/* leaning pillar + vase */}
          <rect x="838" y="180" width="26" height="200" rx="8" fill="#B79FD6" stroke="#4A2C6D" strokeWidth="5" transform="rotate(4 851 380)" />
          <g
            style={
              found.large && !solved
                ? { transformBox: "fill-box", transformOrigin: "50% 100%", animation: "l562-tip .6s ease forwards" }
                : undefined
            }
          >
            <g transform="rotate(-6 812 332)">
              <rect x="804" y="228" width="16" height="34" fill="#B39DDB" stroke="#4A2C6D" strokeWidth="4" />
              <ellipse cx="812" cy="228" rx="15" ry="7" fill="#CDBFF0" stroke="#4A2C6D" strokeWidth="4" />
              <ellipse cx="812" cy="296" rx="26" ry="36" fill="#B39DDB" stroke="#4A2C6D" strokeWidth="5" />
              <line x1="788" y1="290" x2="836" y2="290" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="812" cy="332" rx="18" ry="7" fill="#CDBFF0" stroke="#4A2C6D" strokeWidth="4" />
            </g>
          </g>

          {/* gate */}
          <rect x="120" y="88" width="310" height="316" rx="26" fill="#B79FD6" stroke="#4A2C6D" strokeWidth="6" />
          <path d="M 170 380 L 170 200 Q 170 152 275 152 Q 380 152 380 200 L 380 380 Z" fill="#2E1D44" stroke="#4A2C6D" strokeWidth="5" />
          {/* closed double doors (fake swing via scaleX toward hinges) */}
          <g style={doorStyle("left center")}>
            <rect x="174" y="206" width="99" height="172" fill="#7E5FA8" stroke="#4A2C6D" strokeWidth="4" />
            <line x1="222" y1="210" x2="222" y2="374" stroke="#5E4390" strokeWidth="3" />
            <circle cx="262" cy="292" r="5" fill="#FFD154" />
          </g>
          <g style={doorStyle("right center")}>
            <rect x="277" y="206" width="99" height="172" fill="#7E5FA8" stroke="#4A2C6D" strokeWidth="4" />
            <line x1="328" y1="210" x2="328" y2="374" stroke="#5E4390" strokeWidth="3" />
            <circle cx="288" cy="292" r="5" fill="#FFD154" />
          </g>
          {/* gold light rays behind sockets once open */}
          {gateOpen && (
            <g style={raysStyle}>
              <circle cx="275" cy="248" r="64" fill="rgba(255,209,84,.3)" />
              {[-64, -32, 0, 32, 64].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={`ry${deg}`}
                    x1={275}
                    y1={248}
                    x2={275 + Math.sin(rad) * 128}
                    y2={248 - Math.cos(rad) * 128}
                    stroke="#FFD154"
                    strokeWidth="9"
                    strokeLinecap="round"
                    opacity="0.8"
                  />
                );
              })}
            </g>
          )}
          <text x="275" y="128" fontSize="15" fontWeight={900} fill="#FFD154" textAnchor="middle">
            {fa ? "دروازهٔ آخر" : "THE LAST GATE"}
          </text>
          {[[140, 108], [410, 108], [140, 388], [410, 388]].map(([cx, cy]) => (
            <circle key={`sd${cx}-${cy}`} cx={cx} cy={cy} r="5" fill="#4A2C6D" />
          ))}
          {/* sockets (dashed) + size captions */}
          {SOCKETS.map((s) => {
            const done = placed.includes(s.key);
            return (
              <g key={`sk${s.key}`}>
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  fill={done ? "#FFD154" : "rgba(255,209,84,.08)"}
                  stroke={done ? "#E0A62B" : "#FFD154"}
                  strokeWidth="3"
                  strokeDasharray={done ? undefined : "6 5"}
                />
                <text x="345" y={s.y + 4} fontSize="12" fontWeight={900} fill="#FFD154" textAnchor="middle">
                  {fa ? s.fa : s.en}
                </text>
              </g>
            );
          })}
          {/* placed gears fill sockets solid gold */}
          {SOCKETS.filter((s) => placed.includes(s.key)).map((s) => (
            <g key={`pg${s.key}`}>
              <circle cx={s.x} cy={s.y} r={s.r + 7} fill="rgba(255,209,84,.35)" />
              <Gear cx={s.x} cy={s.y} r={s.r} />
            </g>
          ))}

          {/* reveal fx: popped-out gear + sparkles at the source */}
          {fxKeys.map((k) => {
            const sp = SPOTS[k];
            const r = SOCKETS.find((s) => s.key === k)?.r ?? 13;
            return (
              <g key={`fx${k}`}>
                <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "l562-pop .5s ease both" }}>
                  <Gear cx={sp.pop.x} cy={sp.pop.y} r={r} />
                </g>
                {[[-14, -18], [16, -10], [6, -30]].map(([dx, dy], i) => (
                  <path
                    key={`spx${i}`}
                    d={star4(sp.pop.x + dx, sp.pop.y + dy, 7)}
                    fill="#FFD154"
                    stroke="#C9A227"
                    strokeWidth="2"
                    style={{ transformBox: "fill-box", transformOrigin: "center", animation: `l562-sparkle .7s ${i * 0.12}s ease-out both` }}
                  />
                ))}
              </g>
            );
          })}

          {/* dragging ghost */}
          {drag.dragging && ghost && dragGear && ghostSocket && (
            <g opacity="0.85">
              <Gear cx={ghost.x} cy={ghost.y} r={ghostSocket.r} />
            </g>
          )}
        </svg>
      </div>

      {/* hiding-spot tap targets (HTML overlays so hint box-shadow works uniformly) */}
      {GEAR_ORDER.filter((k) => !found[k]).map((k) => {
        const sp = SPOTS[k];
        return (
          <button
            key={`hb${k}`}
            type="button"
            onClick={() => reveal(k)}
            disabled={frozen}
            aria-label={fa ? `${sp.labelFa} را لمس کن` : `tap the ${sp.labelEn}`}
            className="absolute rounded-full border-0 bg-transparent p-0"
            style={{
              left: `${pctX(sp.prop.x)}%`,
              top: `${pctY(sp.prop.y)}%`,
              width: sp.w,
              height: sp.h,
              transform: "translate(-50%, -50%)",
              border: "2px dashed rgba(74,44,109,.22)",
              zIndex: 20,
              cursor: frozen ? "default" : "pointer",
              animation: hl && hintKey === k ? "l562-hint 1.1s ease-in-out infinite" : undefined,
            }}
          />
        );
      })}

      {/* inventory tray — anchored to the scene BOTTOM so it never clips below the frame */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: "1.5%", margin: "0 auto", width: "fit-content", zIndex: 22 }} dir={fa ? "rtl" : "ltr"}>
        <div className="relative flex items-center gap-1.5 rounded-3xl px-2.5 py-1" style={{ background: "rgba(251,247,255,.92)", border: "3px solid #4A2C6D" }}>
          <span
            className="absolute font-black"
            style={{ top: -9, left: 12, background: "#4A2C6D", color: "#FFD154", borderRadius: 999, padding: "1px 8px", fontSize: 9, whiteSpace: "nowrap" }}
          >
            {fa ? `قطعه‌ها ×${num(trayGears.length, fa ? "fa" : "en")}` : `pieces ×${num(trayGears.length, fa ? "fa" : "en")}`}
          </span>
          {SOCKETS.map((s) => {
            const inTray = trayGears.includes(s.key);
            const sz = TRAY_SIZE[s.key];
            const vb = -(s.r + 9);
            return (
              <div key={`ts${s.key}`} className="grid place-items-center rounded-full" style={{ width: sz.slot + 8, height: sz.slot + 8, border: "3px dashed #9575CD", background: inTray ? "transparent" : "rgba(149,117,205,.08)" }}>
                {inTray && (
                  <button
                    type="button"
                    {...drag.bind}
                    onPointerDown={(e) => startGear(e, s.key)}
                    onPointerMove={moveGear}
                    onPointerUp={endGear}
                    disabled={frozen}
                    aria-label={fa ? `قطعهٔ ${s.fa} را بکش` : `drag the ${s.en} gear`}
                    className="block rounded-full border-0 bg-transparent p-0"
                    style={{ width: sz.btn, height: sz.btn, cursor: frozen ? "default" : "grab", touchAction: "none", animation: "pop-in .35s ease both" }}
                  >
                    <svg viewBox={`${vb} ${vb} ${-vb * 2} ${-vb * 2}`} className="h-full w-full" aria-hidden>
                      <Gear cx={0} cy={0} r={s.r} />
                    </svg>
                  </button>
                )}
                {!inTray && (
                  <span className="text-[11px] font-black" style={{ color: "rgba(74,44,109,.4)" }}>
                    ?
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "58%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4A2C6D]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "هر قطعه در سوراخِ هم‌اندازهٔ خود نشست؛ دروازهٔ آخر باز شد!"
              : "Every piece clicked into its matching socket — the last gate is open!"
            : fa
              ? "سه قطعه را پیدا کن و به ترتیب اندازه در دروازه بچین."
              : "Find the three pieces and set them by size in the gate."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C6D", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دروازهٔ آخر باز شد! جهان دوازدهم کامل است." : "The last gate swings open — world twelve is complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#9575CD" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
