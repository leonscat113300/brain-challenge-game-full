"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { BiText, LevelProps } from "@/lib/game/types";
import { Scene, Pulse, useDragMove, overElement, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 124 — Everyone Home! Three little animals got lost after      */
/* playing: drag the owl to the tree hollow, the duckling to the pond  */
/* and the puppy to the doghouse. Wrong homes cost a life, releasing   */
/* over empty grass just springs the chip back.                        */
/* ------------------------------------------------------------------ */

const WRONG_HOME: BiText = { fa: "اینجا خانهٔ او نیست!", en: "That's not this one's home!" };

const CHIP_LEFT = ["4%", "37%", "70%"];

/** where the animal pops inside each home (percent of the home box) */
const INSIDE_POS = [
  { left: "30%", top: "52%", width: "40%" },
  { left: "46%", top: "20%", width: "32%" },
  { left: "32%", top: "44%", width: "36%" },
];

function TreeHollowSvg() {
  return (
    <svg viewBox="0 0 120 150" className="block h-auto w-full" aria-hidden>
      {/* trunk */}
      <path d="M47 58 L43 148 L77 148 L73 58 Z" fill="#C68B59" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M52 74 L50 92 M68 84 L70 104" fill="none" stroke="#B97E42" strokeWidth="3" strokeLinecap="round" />
      {/* foliage */}
      <circle cx="30" cy="50" r="21" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="90" cy="50" r="21" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="60" cy="34" r="30" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="48" cy="24" r="8" fill="#8BC34A" />
      <circle cx="72" cy="30" r="6" fill="#8BC34A" />
      {/* dark hollow entrance */}
      <ellipse cx="60" cy="102" rx="15" ry="17" fill="#3B2E5A" />
      <ellipse cx="60" cy="98" rx="9" ry="10" fill="#2A2140" />
    </svg>
  );
}

function PondSvg() {
  return (
    <svg viewBox="0 0 120 74" className="block h-auto w-full" aria-hidden>
      {/* water */}
      <ellipse cx="60" cy="41" rx="56" ry="26" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="60" cy="46" rx="44" ry="17" fill="#17B0B8" />
      <path d="M30 36 Q36 32 42 36 M64 30 Q70 26 76 30" fill="none" stroke="#FAFAFA" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
      {/* lily pad + flower */}
      <ellipse cx="30" cy="52" rx="14" ry="7.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M30 52 L43 47 L43 55 Z" fill="#17B0B8" />
      <circle cx="27" cy="49" r="3.4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.6" />
    </svg>
  );
}

function DoghouseSvg() {
  return (
    <svg viewBox="0 0 120 112" className="block h-auto w-full" aria-hidden>
      {/* roof */}
      <path d="M60 6 L112 52 L8 52 Z" fill="#FF5A5F" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <rect x="4" y="48" width="112" height="10" rx="5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
      {/* wooden body */}
      <rect x="22" y="58" width="76" height="48" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M24 74 H96 M24 90 H96" stroke="#B97E42" strokeWidth="3" />
      {/* dark doorway */}
      <path d="M45 106 L45 80 Q45 66 60 66 Q75 66 75 80 L75 106 Z" fill="#3B2E5A" />
    </svg>
  );
}

function OwlSvg() {
  return (
    <svg viewBox="0 0 90 90" className="block h-auto w-full" aria-hidden>
      {/* ear tufts */}
      <path d="M20 20 L26 6 L34 15 Z" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M70 20 L64 6 L56 15 Z" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      {/* round body */}
      <circle cx="45" cy="47" r="33" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="45" cy="62" rx="17" ry="13" fill="#F6DDBD" />
      {/* wings */}
      <path d="M14 46 Q10 60 22 66" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M76 46 Q80 60 68 66" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      {/* big white eyes */}
      <circle cx="34" cy="40" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="56" cy="40" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="34" cy="41" r="4.6" fill="#3B2E5A" />
      <circle cx="56" cy="41" r="4.6" fill="#3B2E5A" />
      <circle cx="35.6" cy="39.4" r="1.5" fill="#FAFAFA" />
      <circle cx="57.6" cy="39.4" r="1.5" fill="#FAFAFA" />
      {/* tiny beak */}
      <path d="M45 48 L49 53 L41 53 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* feet */}
      <line x1="38" y1="79" x2="38" y2="86" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="52" y1="79" x2="52" y2="86" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="33" y1="86" x2="43" y2="86" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="47" y1="86" x2="57" y2="86" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

function DucklingSvg() {
  return (
    <svg viewBox="0 0 90 90" className="block h-auto w-full" aria-hidden>
      {/* round yellow body */}
      <circle cx="45" cy="50" r="30" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* head curl */}
      <path d="M40 20 Q44 12 50 17" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* wing */}
      <path d="M56 48 Q70 44 68 56 Q66 64 54 60 Q50 54 56 48 Z" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      {/* eyes */}
      <circle cx="34" cy="42" r="4.4" fill="#3B2E5A" />
      <circle cx="35.4" cy="40.6" r="1.4" fill="#FAFAFA" />
      <circle cx="52" cy="42" r="4.4" fill="#3B2E5A" />
      <circle cx="53.4" cy="40.6" r="1.4" fill="#FAFAFA" />
      {/* orange beak */}
      <path d="M39 52 Q45 47 51 52 Q45 59 39 52 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      {/* blush */}
      <circle cx="27" cy="51" r="4" fill="#FFB3C1" opacity="0.85" />
      {/* feet */}
      <line x1="36" y1="79" x2="36" y2="86" stroke="#FF8C42" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="54" y1="79" x2="54" y2="86" stroke="#FF8C42" strokeWidth="3.5" strokeLinecap="round" />
      {/* water-drop sparkle */}
      <path d="M74 26 Q77.5 31.5 74 35 Q70.5 31.5 74 26 Z" fill="#7FE3E8" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

function PuppySvg() {
  return (
    <svg viewBox="0 0 90 90" className="block h-auto w-full" aria-hidden>
      {/* head */}
      <circle cx="45" cy="42" r="30" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* floppy ears */}
      <path d="M18 24 Q5 33 13 55 Q21 63 27 51 Q23 37 18 24 Z" fill="#B97E42" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M72 24 Q85 33 77 55 Q69 63 63 51 Q67 37 72 24 Z" fill="#B97E42" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {/* red collar */}
      <path d="M23 66 Q45 77 67 66" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
      <path d="M23 66 Q45 77 67 66" fill="none" stroke="#FF5A5F" strokeWidth="5.5" strokeLinecap="round" />
      {/* tongue (hangs over the collar) */}
      <path d="M41 58 Q40 72 45 72 Q50 72 49 58 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <line x1="45" y1="63" x2="45" y2="69" stroke="#3B2E5A" strokeWidth="1.6" strokeLinecap="round" />
      {/* snout + nose */}
      <ellipse cx="45" cy="52" rx="13" ry="10" fill="#F6DDBD" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="45" cy="47" rx="5" ry="3.6" fill="#3B2E5A" />
      {/* eyes */}
      <circle cx="33" cy="35" r="4.4" fill="#3B2E5A" />
      <circle cx="57" cy="35" r="4.4" fill="#3B2E5A" />
      <circle cx="34.4" cy="33.6" r="1.4" fill="#FAFAFA" />
      <circle cx="58.4" cy="33.6" r="1.4" fill="#FAFAFA" />
    </svg>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z"
        fill="#FF6B81"
        stroke="#3B2E5A"
        strokeWidth="2"
      />
    </svg>
  );
}

const ANIMALS: Array<{ fa: string; en: string; Art: ComponentType }> = [
  { fa: "جغد", en: "Owl", Art: OwlSvg },
  { fa: "اردک", en: "Duckling", Art: DucklingSvg },
  { fa: "توله‌سگ", en: "Puppy", Art: PuppySvg },
];

export default function Level124({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [won, setWon] = useState(false);
  const placedRef = useRef<boolean[]>([false, false, false]);
  const wonRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const owlChipRef = useRef<HTMLButtonElement | null>(null);
  const duckChipRef = useRef<HTMLButtonElement | null>(null);
  const puppyChipRef = useRef<HTMLButtonElement | null>(null);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const pondRef = useRef<HTMLDivElement | null>(null);
  const doghouseRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const placeAnimal = useCallback(
    (i: number) => {
      placedRef.current[i] = true;
      setPlaced([...placedRef.current]);
      sfx.pop();
      const count = placedRef.current.filter(Boolean).length;
      onProgress(count / 3);
      if (count === 3) {
        wonRef.current = true;
        setWon(true);
        sfx.fanfare();
        timers.current.push(setTimeout(finish, 1200));
      }
    },
    [onProgress, finish]
  );

  const dragOwl = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || wonRef.current || placedRef.current[0]) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(owlChipRef, treeRef, 14)) {
          placeAnimal(0);
        } else if (overElement(owlChipRef, pondRef, 14) || overElement(owlChipRef, doghouseRef, 14)) {
          sfx.fail();
          onMistake(WRONG_HOME);
          api.reset();
        } else {
          sfx.whoosh();
          api.reset();
        }
      },
      [solved, onMistake, placeAnimal]
    )
  );

  const dragDuck = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || wonRef.current || placedRef.current[1]) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(duckChipRef, pondRef, 14)) {
          placeAnimal(1);
        } else if (overElement(duckChipRef, treeRef, 14) || overElement(duckChipRef, doghouseRef, 14)) {
          sfx.fail();
          onMistake(WRONG_HOME);
          api.reset();
        } else {
          sfx.whoosh();
          api.reset();
        }
      },
      [solved, onMistake, placeAnimal]
    )
  );

  const dragPuppy = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || wonRef.current || placedRef.current[2]) {
          api.reset();
          return;
        }
        if (!d.everMoved) {
          sfx.click();
          api.reset();
          return;
        }
        if (overElement(puppyChipRef, doghouseRef, 14)) {
          placeAnimal(2);
        } else if (overElement(puppyChipRef, treeRef, 14) || overElement(puppyChipRef, pondRef, 14)) {
          sfx.fail();
          onMistake(WRONG_HOME);
          api.reset();
        } else {
          sfx.whoosh();
          api.reset();
        }
      },
      [solved, onMistake, placeAnimal]
    )
  );

  const chipRefs = [owlChipRef, duckChipRef, puppyChipRef];
  const drags = [dragOwl, dragDuck, dragPuppy];
  const homeDefs = [
    { ref: treeRef, Art: TreeHollowSvg, left: "2%", top: "6%" },
    { ref: pondRef, Art: PondSvg, left: "35%", top: "28%" },
    { ref: doghouseRef, Art: DoghouseSvg, left: "67%", top: "9%" },
  ];

  const hintOn = hintPulse > 0 && !solved && !won;
  const firstUnplaced = placed.findIndex((p) => !p);

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6,#E9F6DB)">
      {/* grass tufts */}
      <svg viewBox="0 0 60 30" className="pointer-events-none absolute bottom-[1%] left-[1%] w-[10%]" aria-hidden>
        <path
          d="M10 30 Q8 18 4 14 M20 30 Q20 14 16 8 M30 30 Q32 16 38 12 M44 30 Q44 20 50 16"
          fill="none"
          stroke="#4CAF50"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <svg viewBox="0 0 60 30" className="pointer-events-none absolute bottom-[1%] right-[1%] w-[10%]" aria-hidden>
        <path
          d="M16 30 Q18 18 22 14 M40 30 Q40 14 44 8 M50 30 Q48 16 42 12"
          fill="none"
          stroke="#4CAF50"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>

      {/* the three homes (drop targets) */}
      {homeDefs.map((h, i) => {
        const HomeArt = h.Art;
        const AnimalArt = ANIMALS[i].Art;
        return (
          <div key={i} className="absolute" style={{ left: h.left, top: h.top, width: "30%" }}>
            <Pulse active={hintOn && i === firstUnplaced} className="w-full">
              <div
                ref={(el) => {
                  h.ref.current = el;
                }}
                className="relative"
                style={{ animation: won ? "glow 1.4s ease-in-out" : undefined }}
              >
                <HomeArt />
                {placed[i] && (
                  <div
                    className="pointer-events-none absolute"
                    style={{
                      left: INSIDE_POS[i].left,
                      top: INSIDE_POS[i].top,
                      width: INSIDE_POS[i].width,
                      animation: "pop-in .5s ease-out both",
                    }}
                  >
                    <div style={{ animation: won ? "wobble 1.6s ease-in-out infinite" : undefined }}>
                      <AnimalArt />
                    </div>
                  </div>
                )}
              </div>
            </Pulse>
          </div>
        );
      })}

      {/* draggable animal chips */}
      {ANIMALS.map((a, i) => {
        const drag = drags[i];
        const Art = a.Art;
        if (placed[i]) return null;
        return (
          <button
            key={a.en}
            ref={(el) => {
              chipRefs[i].current = el;
            }}
            type="button"
            disabled={solved}
            aria-label={lang === "fa" ? `${a.fa} کوچولو را بکش` : `drag the little ${a.en.toLowerCase()}`}
            {...drag.bind}
            className="absolute z-20 flex cursor-grab flex-col items-center rounded-2xl border-[3px] border-[#3B2E5A] bg-white pb-1.5 pt-2 shadow-[0_4px_0_rgba(59,46,90,0.18)] active:cursor-grabbing"
            style={{
              left: CHIP_LEFT[i],
              bottom: "6%",
              width: "26%",
              touchAction: "none",
              zIndex: drag.dragging ? 30 : 20,
              transform: `translate(${drag.x}px, ${drag.y}px) scale(${drag.dragging ? 1.08 : 1})`,
              transition: drag.dragging ? "none" : "transform .55s cubic-bezier(0.34,1.6,0.64,1)",
              filter: drag.dragging ? "drop-shadow(0 10px 8px rgba(59,46,90,0.3))" : undefined,
            }}
          >
            <span className="block w-[80%]">
              <Art />
            </span>
            <span className="text-[11px] font-black leading-tight text-[#3B2E5A]">{lang === "fa" ? a.fa : a.en}</span>
          </button>
        );
      })}

      {/* celebration hearts */}
      {won &&
        [
          { l: "10%", t: "30%" },
          { l: "46%", t: "16%" },
          { l: "80%", t: "28%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, top: p.t, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-7" />
          </div>
        ))}
    </Scene>
  );
}
