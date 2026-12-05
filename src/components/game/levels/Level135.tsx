"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 135 — The Peacock's Golden Tail. Five tangled feathers sit in */
/* a tray; drag each one onto the color-matched slot along the fan arc */
/* behind the peacock. When all five are placed the tail opens fully   */
/* and the peacock dances. The two teal feathers accept either outer   */
/* slot (same color family).                                           */
/* ------------------------------------------------------------------ */

type FeatherColor = "gold" | "pink" | "green" | "teal" | "teal2";

const SLOT_COLORS: Record<Exclude<FeatherColor, "teal2">, string> = {
  gold: "#FFD154",
  pink: "#FF6B81",
  green: "#8BC34A",
  teal: "#1EC8CF",
};

const FEATHERS: { id: number; color: FeatherColor; tray: { l: string; t: string; rot: number } }[] = [
  { id: 0, color: "gold", tray: { l: "6%", t: "62%", rot: -14 } },
  { id: 1, color: "pink", tray: { l: "18%", t: "70%", rot: 10 } },
  { id: 2, color: "green", tray: { l: "28%", t: "62%", rot: -6 } },
  { id: 3, color: "teal", tray: { l: "10%", t: "78%", rot: 16 } },
  { id: 4, color: "teal2", tray: { l: "22%", t: "80%", rot: -18 } },
];

/* slots along the fan arc: center, inner-left/right, outer-left/right */
const SLOTS: { color: FeatherColor; l: string; t: string; rot: number }[] = [
  { color: "teal", l: "24%", t: "10%", rot: -52 },
  { color: "pink", l: "36%", t: "6%", rot: -26 },
  { color: "gold", l: "48%", t: "4%", rot: 0 },
  { color: "green", l: "60%", t: "6%", rot: 26 },
  { color: "teal2", l: "72%", t: "10%", rot: 52 },
];

const slotDotColor = (c: FeatherColor) => (c === "teal2" ? "#2FA898" : SLOT_COLORS[c]);
const colorName = (c: FeatherColor, lang: Lang) => {
  const names: Record<FeatherColor, { fa: string; en: string }> = {
    gold: { fa: "طلایی", en: "golden" },
    pink: { fa: "صورتی", en: "pink" },
    green: { fa: "سبز", en: "green" },
    teal: { fa: "فیروزه‌ای", en: "teal" },
    teal2: { fa: "فیروزه‌ای تیره", en: "dark teal" },
  };
  return names[c][lang];
};

function FeatherSvg({ color, vaneFill }: { color: FeatherColor; vaneFill: string }) {
  return (
    <svg viewBox="0 0 60 130" className="block h-full w-full" aria-hidden>
      {/* vane */}
      <ellipse cx="30" cy="46" rx="24" ry="40" fill={vaneFill} stroke="#3B2E5A" strokeWidth="4" />
      {/* eye-spot */}
      <circle cx="30" cy="44" r="15" fill="#2FA898" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="30" cy="44" r="8.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
      <circle cx="30" cy="44" r="3.4" fill="#3B2E5A" />
      {/* shaft */}
      <path d="M30 86 L30 124" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M30 88 L30 122" stroke="#FAFAFA" strokeWidth="2.2" strokeLinecap="round" />
      {/* colored base band = matching key */}
      <rect x="22" y="92" width="16" height="12" rx="6" fill={slotDotColor(color)} stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function PeacockSvg({ dancing }: { dancing: boolean }) {
  return (
    <svg viewBox="0 0 200 170" className="block h-full w-full" aria-hidden>
      {/* fanned tail: five feathers with distinct eye-spots */}
      {[-50, -25, 0, 25, 50].map((a) => (
        <g key={a} transform={`rotate(${a} 100 126)`}>
          <path d="M100 116 L100 70" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="100" cy="48" rx="14" ry="24" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="100" cy="48" r="9.5" fill="#2FA898" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="100" cy="48" r="5.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
          <circle cx="100" cy="48" r="2.2" fill="#3B2E5A" />
        </g>
      ))}
      {/* feet */}
      <path
        d="M88 132 L88 150 M88 150 L81 155 M88 150 L95 155 M112 132 L112 150 M112 150 L105 155 M112 150 L119 155"
        fill="none"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* body */}
      <ellipse cx="100" cy="106" rx="35" ry="29" fill="#3E9BC0" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="100" cy="114" rx="23" ry="19" fill="#5FB6D4" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* neck + head */}
      <path d="M100 84 L100 60" stroke="#3B2E5A" strokeWidth="13" strokeLinecap="round" />
      <path d="M100 84 L100 60" stroke="#5FB6D4" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="100" cy="48" r="15" fill="#5FB6D4" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* crest with rounded tips */}
      <path d="M100 34 L100 20 M92 36 L84 24 M108 36 L116 24" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="100" cy="17" r="4" fill="#2FA898" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="82" cy="21" r="4" fill="#2FA898" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="118" cy="21" r="4" fill="#2FA898" stroke="#3B2E5A" strokeWidth="2.4" />
      {/* face */}
      <circle cx="94" cy="46" r="2.8" fill="#3B2E5A" />
      <circle cx="106" cy="46" r="2.8" fill="#3B2E5A" />
      <path d="M95 54 L107 54 L101 62 Z" fill="#FFB84D" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="89" cy="52" r="3" fill="#FFB3C1" opacity="0.8" />
      <circle cx="113" cy="52" r="3" fill="#FFB3C1" opacity="0.8" />
      {dancing && (
        <>
          <ellipse cx="58" cy="84" rx="14" ry="8" fill="#5FB6D4" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(-24 58 84)" />
          <ellipse cx="142" cy="84" rx="14" ry="8" fill="#5FB6D4" stroke="#3B2E5A" strokeWidth="3.4" transform="rotate(24 142 84)" />
        </>
      )}
    </svg>
  );
}

function ButterflySvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" className={className} aria-hidden>
      <ellipse cx="12" cy="12" rx="9" ry="11" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-18 12 12)" />
      <ellipse cx="28" cy="12" rx="9" ry="11" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(18 28 12)" />
      <ellipse cx="20" cy="16" rx="3.4" ry="9" fill="#3B2E5A" />
      <path d="M17 7 Q14 3 12 2 M23 7 Q26 3 28 2" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* one draggable feather; reports drops back to the parent */
function DraggableFeather({
  feather,
  placedSlot,
  lang,
  solved,
  hintActive,
  onDrop,
}: {
  feather: (typeof FEATHERS)[number];
  placedSlot: number | null;
  lang: Lang;
  solved: boolean;
  hintActive: boolean;
  onDrop: (id: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => {
    onDrop(feather.id, elRef, api);
  });
  const placed = placedSlot !== null;
  const vaneFill =
    feather.color === "gold" ? "#FFE18A" : feather.color === "pink" ? "#FFB3C1" : feather.color === "green" ? "#C5E1A5" : feather.color === "teal" ? "#9FE3E6" : "#8ED4CE";

  if (placed) {
    const slot = SLOTS[placedSlot];
    return (
      <div className="pointer-events-none absolute w-[13%]" style={{ left: slot.l, top: slot.t, animation: "pop-in .45s ease-out both" }}>
        <div style={{ transform: `rotate(${slot.rot}deg)`, transformOrigin: "50% 95%" }}>
          <div className="aspect-[60/130]">
            <FeatherSvg color={feather.color} vaneFill={vaneFill} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={elRef}
      {...drag.bind}
      role="button"
      aria-label={`${lang === "fa" ? "پر" : "feather"} ${colorName(feather.color, lang)}`}
      className="absolute cursor-grab"
      style={{
        left: feather.tray.l,
        top: feather.tray.t,
        width: "11%",
        transform: `translate(${drag.x}px, ${drag.y}px) rotate(${feather.tray.rot}deg)`,
        zIndex: drag.dragging ? 40 : 10,
        opacity: solved ? 0 : 1,
        transition: solved ? "opacity .3s" : undefined,
        touchAction: "none",
      }}
    >
      <Pulse active={hintActive}>
        <div className="aspect-[60/130]">
          <FeatherSvg color={feather.color} vaneFill={vaneFill} />
        </div>
      </Pulse>
    </div>
  );
}

export default function Level135({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placedIds, setPlacedIds] = useState<Record<number, number>>({}); // featherId -> SLOT INDEX
  const [dancing, setDancing] = useState(false);
  const [shake, setShake] = useState(false);
  const doneRef = useRef(false);
  const placedIdsRef = useRef<Record<number, number>>({});
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null, null]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const handleDrop = useCallback(
    (id: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => {
      if (solved || doneRef.current || placedIdsRef.current[id] !== undefined) {
        api.reset();
        return;
      }
      const f = FEATHERS[id];
      let hitSlot = -1;
      for (let i = 0; i < SLOTS.length; i++) {
        const taken = Object.values(placedIdsRef.current).includes(i);
        if (taken) continue;
        if (overElement(ref, { current: slotRefs.current[i] } as React.RefObject<HTMLElement | null>, 8)) {
          const slotColor = SLOTS[i].color;
          const match = slotColor === f.color || (slotColor.startsWith("teal") && f.color.startsWith("teal"));
          if (match) hitSlot = i;
          break;
        }
      }
      if (hitSlot >= 0) {
        api.reset();
        placedIdsRef.current = { ...placedIdsRef.current, [id]: hitSlot };
        setPlacedIds(placedIdsRef.current);
        sfx.sparkle();
        const count = Object.keys(placedIdsRef.current).length;
        onProgress(count / 5);
        if (count === 5) {
          doneRef.current = true;
          sfx.fanfare();
          timers.current.push(setTimeout(() => setDancing(true), 350));
          timers.current.push(setTimeout(() => onSolved(), 1500));
        }
      } else {
        api.reset();
        sfx.boing();
        setShake(true);
        onMistake({ fa: "خانهٔ هم‌رنگِ تهِ پر را پیدا کن!", en: "Find the slot matching the feather's base color!" });
        timers.current.push(setTimeout(() => setShake(false), 480));
      }
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const allPlaced = Object.keys(placedIds).length === 5;

  return (
    <Scene bg="linear-gradient(180deg,#FDEEDC 0%,#DFF3E1 100%)">
      {/* sun */}
      <svg viewBox="0 0 60 60" className="absolute left-[4%] top-[4%] w-[10%] opacity-90" aria-hidden>
        <circle cx="30" cy="30" r="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="30" y1="8" x2="30" y2="2" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 30 30)`} />
        ))}
      </svg>

      {/* fan slots */}
      {SLOTS.map((s, i) => (
        <div
          key={s.color}
          ref={(el) => {
            slotRefs.current[i] = el;
          }}
          className="absolute h-[15%] w-[15%] rounded-2xl border-[3px] border-dashed"
          style={{
            left: s.l,
            top: s.t,
            borderColor: "#B98A94",
            background: Object.values(placedIds).includes(i) ? "rgba(255,209,84,.12)" : "rgba(255,255,255,.5)",
          }}
          aria-hidden
        >
          <span className="absolute -bottom-2.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-[#3B2E5A]" style={{ background: slotDotColor(s.color) }} />
        </div>
      ))}

      {/* peacock */}
      <div
        className="absolute bottom-[2%] left-1/2 w-[34%] -translate-x-1/2"
        style={{
          animation: allPlaced ? "wobble 1.1s ease-in-out infinite" : "breathe 2.6s ease-in-out infinite",
          transform: shake ? undefined : undefined,
        }}
      >
        <PeacockSvg dancing={dancing} />
      </div>

      {/* feathers */}
      {FEATHERS.map((f) => (
        <DraggableFeather
          key={f.id}
          feather={f}
          placedSlot={placedIds[f.id] ?? null}
          lang={lang}
          solved={solved}
          hintActive={hintPulse > 0 && !solved && placedIds[f.id] === undefined && f.color !== "gold"}
          onDrop={handleDrop}
        />
      ))}
      {/* hint targets the golden feather's slot specifically */}
      {hintPulse > 0 && !solved && !allPlaced && (
        <Pulse active>
          <div className="pointer-events-none absolute h-[15%] w-[15%]" style={{ left: SLOTS[2].l, top: SLOTS[2].t }} />
        </Pulse>
      )}

      {/* butterflies on success */}
      {dancing &&
        [
          { l: "12%", t: "30%" },
          { l: "82%", t: "26%" },
        ].map((p, i) => (
          <div key={i} className="pointer-events-none absolute z-30 w-[9%]" style={{ left: p.l, top: p.t, animation: `float-up 1.6s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <ButterflySvg className="w-full" />
          </div>
        ))}

      {/* ground */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[7%] w-full" aria-hidden>
        <path d="M0 40 L0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24 L400 40 Z" fill="#8BC34A" />
        <path d="M0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
    </Scene>
  );
}
