"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 148 — The Hedgehog's Blocked Path. Three round fruits block  */
/* the leafy road. Drag each fruit into one of the three dotted side  */
/* nooks (one per nook). When the road is clear the hedgehog waddles  */
/* up to his leaf house. DOCX: میوه‌های گرد را کنار بزن و مسیر را باز کن*/
/* ------------------------------------------------------------------ */

const NOOKS = [
  { l: "10%", t: "50%" },
  { l: "78%", t: "42%" },
  { l: "70%", t: "18%" },
];

const FRUITS = [
  { l: "36%", t: "58%" },
  { l: "46%", t: "42%" },
  { l: "38%", t: "27%" },
];

function OrangeSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <circle cx="40" cy="44" r="28" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="4.4" />
      <circle cx="30" cy="36" r="4" fill="#FFC98F" />
      <path d="M40 16 Q44 6 54 8" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="56" cy="8" rx="9" ry="5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-18 56 8)" />
      <circle cx="48" cy="34" r="2.4" fill="#3B2E5A" />
      <circle cx="36" cy="30" r="1.6" fill="#3B2E5A" />
    </svg>
  );
}

function AppleSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <path d="M40 26 Q20 18 14 38 Q8 58 26 66 Q36 70 40 64 Q44 70 54 66 Q72 58 66 38 Q60 18 40 26 Z" fill="#FF6B6B" stroke="#3B2E5A" strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M40 26 Q40 14 46 8" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="52" cy="8" rx="8" ry="4.6" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-20 52 8)" />
      <ellipse cx="30" cy="40" rx="6" ry="9" fill="#FFB3B3" opacity="0.8" />
    </svg>
  );
}

function MelonSvg() {
  return (
    <svg viewBox="0 0 84 80" className="block h-full w-full" aria-hidden>
      <path d="M10 46 A34 34 0 0 1 74 46 L74 52 Q42 62 10 52 Z" fill="#FF7B7B" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M6 46 Q42 58 78 46 L78 52 Q42 66 6 52 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      <circle cx="26" cy="42" r="2.4" fill="#3B2E5A" />
      <circle cx="42" cy="38" r="2.4" fill="#3B2E5A" />
      <circle cx="56" cy="44" r="2.4" fill="#3B2E5A" />
    </svg>
  );
}

function HedgehogSvg({ walking }: { walking: boolean }) {
  return (
    <svg viewBox="0 0 110 100" className="block h-full w-full" aria-hidden>
      <ellipse cx="55" cy="94" rx="38" ry="5" fill="#3B2E5A" opacity="0.12" />
      {/* spikes */}
      <path d="M18 60 L10 46 L22 44 L18 30 L32 34 L36 20 L48 30 L58 18 L64 32 L78 24 L76 38 L92 36 L84 50 L96 56 L82 64 L74 72 Q55 84 34 72 L24 66 Z" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* face */}
      <ellipse cx="38" cy="64" rx="26" ry="20" fill="#E8B87E" stroke="#3B2E5A" strokeWidth="4.2" />
      <path d="M14 66 L4 72 L16 76 Z" fill="#3B2E5A" />
      <circle cx="30" cy="58" r="3.4" fill="#3B2E5A" />
      <circle cx="44" cy="58" r="3.4" fill="#3B2E5A" />
      <circle cx="24" cy="66" r="4" fill="#FF9FB2" opacity="0.85" />
      <circle cx="48" cy="66" r="4" fill="#FF9FB2" opacity="0.85" />
      <path d="M32 72 Q38 76 44 72" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      {/* tiny backpack */}
      <rect x="62" y="56" width="16" height="18" rx="6" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      {walking && <path d="M30 86 L30 94 M50 86 L50 94" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" style={{ animation: "bob .4s ease-in-out infinite alternate" }} />}
    </svg>
  );
}

function LeafHouseSvg({ waving }: { waving: boolean }) {
  return (
    <svg viewBox="0 0 110 110" className="block h-full w-full" aria-hidden>
      <path d="M18 56 Q14 24 40 14 Q55 6 70 14 Q96 24 92 56 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M30 34 Q45 22 62 30 M26 44 Q45 32 68 40" stroke="#2E6B34" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="55" cy="78" r="12" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="59" cy="78" r="2.4" fill="#FAFAFA" />
      <rect x="74" y="66" width="20" height="16" rx="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      {waving && (
        <g style={{ animation: "pop-in .4s ease-out both" }}>
          <circle cx="84" cy="74" r="6" fill="#E8B87E" stroke="#3B2E5A" strokeWidth="2.6" />
          <circle cx="82" cy="73" r="1.4" fill="#3B2E5A" />
          <path d="M88 70 L94 64" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" style={{ animation: "bob .4s ease-in-out infinite alternate" }} />
        </g>
      )}
    </svg>
  );
}

function Fruit({
  idx,
  parked,
  lang,
  solved,
  hintActive,
  onDrop,
}: {
  idx: number;
  parked: boolean;
  lang: string;
  solved: boolean;
  hintActive: boolean;
  onDrop: (idx: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => onDrop(idx, elRef, api));
  const Art = [OrangeSvg, AppleSvg, MelonSvg][idx];
  return (
    <div
      ref={elRef}
      {...(parked || solved ? {} : drag.bind)}
      role="button"
      aria-label={lang === "fa" ? "میوه" : "fruit"}
      className={parked ? "absolute" : "absolute cursor-grab"}
      style={{
        left: parked ? NOOKS[idx % 3].l : FRUITS[idx].l,
        top: parked ? NOOKS[idx % 3].t : FRUITS[idx].t,
        width: "15%",
        transform: parked ? undefined : `translate(${drag.x}px, ${drag.y}px)`,
        zIndex: drag.dragging ? 40 : 20,
        touchAction: "none",
        filter: hintActive ? "drop-shadow(0 0 8px #FFD154)" : undefined,
        animation: parked ? "pop-in .4s ease-out both" : undefined,
      }}
    >
      <Art />
    </div>
  );
}

export default function Level148({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [parked, setParked] = useState<boolean[]>([false, false, false]);
  const [nookOwner, setNookOwner] = useState<Array<number | null>>([null, null, null]);
  const [walking, setWalking] = useState(false);
  const [arrived, setArrived] = useState(false);
  const nookRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const parkedRef = useRef<boolean[]>([false, false, false]);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDrop = useCallback(
    (idx: number, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => {
      api.reset();
      if (solved || doneRef.current) return;
      let hit = -1;
      for (let i = 0; i < 3; i++) {
        if (nookOwner[i] !== null) continue;
        if (overElement(ref, { current: nookRefs.current[i] } as React.RefObject<HTMLElement | null>, 30)) {
          hit = i;
          break;
        }
      }
      if (hit < 0) {
        sfx.boing();
        onMistake({ fa: "میوه را در فرورفتگی کناری پارک کن!", en: "Park the fruit in a side nook!" });
        return;
      }
      const nextParked = parkedRef.current.map((p, i) => (i === idx ? true : p));
      parkedRef.current = nextParked;
      setParked(nextParked);
      setNookOwner((old) => old.map((o, i) => (i === hit ? idx : o)));
      sfx.pop();
      const count = nextParked.filter(Boolean).length;
      onProgress(count / 3);
      if (count === 3) {
        doneRef.current = true;
        timers.current.push(setTimeout(() => { setWalking(true); sfx.tick(); }, 400));
        timers.current.push(setTimeout(() => { setArrived(true); sfx.pop(); }, 2800));
        timers.current.push(setTimeout(() => { sfx.fanfare(); onSolved(); }, 3600));
      }
    },
    [solved, nookOwner, onMistake, onProgress, onSolved]
  );

  const hintIdx = parked.findIndex((p) => !p);

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#CDE8C0 55%,#B7DBA3 100%)">
      {/* winding leafy road */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d="M46 100 Q52 84 42 70 Q32 56 44 42 Q56 28 48 14 Q44 6 46 0" fill="none" stroke="#EAD9A8" strokeWidth="13" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.9" />
        <path d="M46 100 Q52 84 42 70 Q32 56 44 42 Q56 28 48 14 Q44 6 46 0" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" opacity="0.5" />
      </svg>

      {/* side bushes */}
      <svg viewBox="0 0 70 50" className="pointer-events-none absolute w-[14%]" style={{ left: "2%", top: "72%" }} aria-hidden>
        <ellipse cx="34" cy="34" rx="30" ry="14" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>
      <svg viewBox="0 0 70 50" className="pointer-events-none absolute w-[14%]" style={{ right: "2%", top: "62%" }} aria-hidden>
        <ellipse cx="34" cy="34" rx="30" ry="14" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>

      {/* hedgehog (walks up when clear) */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: "36%",
          width: "26%",
          top: arrived ? "26%" : walking ? "14%" : "76%",
          transition: "top 2.4s ease-in-out",
          animation: walking ? "wobble 1.2s ease-in-out infinite" : undefined,
        }}
        aria-hidden
      >
        <HedgehogSvg walking={walking && !arrived} />
      </div>

      {/* the leaf house */}
      <div className="pointer-events-none absolute" style={{ left: "55%", top: "4%", width: "26%" }} aria-hidden>
        <LeafHouseSvg waving={arrived} />
      </div>

      {/* nooks (drop targets) */}
      {NOOKS.map((n, i) => (
        <div
          key={i}
          ref={(el) => {
            nookRefs.current[i] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: n.l, top: n.t, width: "18%" }}
          aria-hidden
        >
          <svg viewBox="0 0 90 70" className="block w-full">
            <ellipse cx="45" cy="46" rx="34" ry="16" fill="#DCC98F" opacity="0.85" />
            <ellipse cx="45" cy="46" rx="34" ry="16" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeDasharray="7 6" />
          </svg>
        </div>
      ))}

      {/* fruits */}
      {FRUITS.map((_, i) => (
        <Fruit
          key={i}
          idx={i}
          parked={parked[i]}
          lang={lang}
          solved={solved}
          hintActive={hintPulse > 0 && !solved && i === hintIdx}
          onDrop={onDrop}
        />
      ))}

      {/* confetti on success */}
      {arrived &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.4%]" style={{ left: `${20 + i * 18}%`, top: "20%", animation: `confetti-fall 1.6s ${i * 0.18}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
