"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 149 — Everyone Home! Four animals (hen, bee, bird, fish)     */
/* drift above four homes (straw nest, hexagon hive, wooden           */
/* birdhouse, glass aquarium). Drag each animal onto the home whose   */
/* shape fits it. DOCX: حیوانات را با توجه به شکل خانه‌هایشان مرتب کن: */
/* لانه، کندو، آشیانه و آکواریوم.                                     */
/* ------------------------------------------------------------------ */

type AnimalId = "hen" | "bee" | "bird" | "fish";
type HomeId = "nest" | "hive" | "birdhouse" | "aquarium";

const MATCH: Record<AnimalId, HomeId> = { hen: "nest", bee: "hive", bird: "birdhouse", fish: "aquarium" };

const ANIMAL_POS: Record<AnimalId, { l: string; t: string }> = {
  bee: { l: "6%", t: "13%" },
  fish: { l: "29%", t: "10%" },
  hen: { l: "53%", t: "12%" },
  bird: { l: "76%", t: "11%" },
};

const HOME_POS: Record<HomeId, { l: string; t: string }> = {
  nest: { l: "5%", t: "60%" },
  hive: { l: "28%", t: "56%" },
  birdhouse: { l: "52%", t: "54%" },
  aquarium: { l: "76%", t: "58%" },
};

function HenSvg() {
  return (
    <svg viewBox="0 0 80 84" className="block h-full w-full" aria-hidden>
      <ellipse cx="42" cy="56" rx="26" ry="22" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.2" />
      <circle cx="30" cy="30" r="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.2" />
      <path d="M24 14 L28 8 L32 14 M34 13 L38 8 L41 14" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="24" cy="30" r="3" fill="#3B2E5A" />
      <path d="M16 36 L8 38 L16 41 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="38" cy="38" r="4" fill="#FF9FB2" opacity="0.85" />
      <path d="M50 48 Q56 54 50 58" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M36 78 L36 84 M50 78 L50 84" stroke="#FF9F45" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function BeeSvg() {
  return (
    <svg viewBox="0 0 70 64" className="block h-full w-full" aria-hidden>
      <ellipse cx="22" cy="18" rx="12" ry="7" fill="#BFE7F5" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-24 22 18)" />
      <ellipse cx="46" cy="16" rx="12" ry="7" fill="#DCF7F8" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(18 46 16)" />
      <ellipse cx="35" cy="38" rx="20" ry="16" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.6" />
      <path d="M27 24 L27 52 M35 22 L35 54 M43 24 L43 52" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="34" r="2.6" fill="#3B2E5A" />
      <path d="M14 44 Q6 48 8 54" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function BirdSvg() {
  return (
    <svg viewBox="0 0 76 70" className="block h-full w-full" aria-hidden>
      <ellipse cx="40" cy="40" rx="24" ry="20" fill="#5AB6E8" stroke="#3B2E5A" strokeWidth="4.2" />
      <circle cx="24" cy="26" r="13" fill="#5AB6E8" stroke="#3B2E5A" strokeWidth="4.2" />
      <path d="M12 26 L2 30 L12 34 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="20" cy="24" r="3" fill="#3B2E5A" />
      <path d="M40 38 Q52 34 58 40 Q52 50 40 46" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M56 44 Q66 40 68 34" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M32 60 L32 68 M46 60 L46 68" stroke="#FF9F45" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

function FishSvg() {
  return (
    <svg viewBox="0 0 80 60" className="block h-full w-full" aria-hidden>
      <ellipse cx="36" cy="30" rx="22" ry="14" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M56 30 L72 20 L68 30 L72 40 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      <circle cx="24" cy="26" r="3" fill="#3B2E5A" />
      <path d="M30 36 Q36 40 42 36" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 16 Q36 10 40 16" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function HomeSvg({ id, lit }: { id: HomeId; lit: boolean }) {
  if (id === "nest")
    return (
      <svg viewBox="0 0 100 76" className="block h-full w-full" aria-hidden>
        <ellipse cx="50" cy="58" rx="40" ry="14" fill="#E3C79A" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M14 56 Q30 42 50 46 Q70 42 86 56 M20 62 Q50 52 80 62" fill="none" stroke="#8C5A2B" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="50" cy="50" rx="14" ry="11" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.4" />
        {lit && <circle cx="50" cy="50" r="7" fill="#FFD154" opacity="0.75" />}
      </svg>
    );
  if (id === "hive")
    return (
      <svg viewBox="0 0 100 84" className="block h-full w-full" aria-hidden>
        <path d="M30 24 L44 16 L58 24 L58 40 L44 48 L30 40 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
        <path d="M30 40 L44 48 L58 40 L58 56 L44 64 L30 56 Z" fill="#FFC04D" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
        <path d="M30 56 L44 64 L58 56 L58 72 L44 80 L30 72 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="44" cy="62" rx="8" ry="6" fill="#5A3A2E" stroke="#3B2E5A" strokeWidth="3" />
        {lit && <ellipse cx="44" cy="50" rx="22" ry="24" fill="#FFD154" opacity="0.35" />}
      </svg>
    );
  if (id === "birdhouse")
    return (
      <svg viewBox="0 0 100 96" className="block h-full w-full" aria-hidden>
        <rect x="46" y="60" width="8" height="34" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="24" y="26" width="52" height="38" rx="8" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="4.2" />
        <path d="M18 28 L50 8 L82 28 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4.2" strokeLinejoin="round" />
        <circle cx="50" cy="44" r="10" fill="#5A3A2E" stroke="#3B2E5A" strokeWidth="3.4" />
        {lit && <circle cx="50" cy="44" r="6" fill="#FFD154" opacity="0.8" />}
      </svg>
    );
  return (
    <svg viewBox="0 0 110 76" className="block h-full w-full" aria-hidden>
      <rect x="10" y="14" width="90" height="56" rx="12" fill={lit ? "#7FD6E8" : "#DCF7F8"} stroke="#3B2E5A" strokeWidth="4.4" />
      <path d="M10 30 Q30 24 50 30 Q75 36 100 30" fill="none" stroke="#3B2E5A" strokeWidth="2.6" opacity="0.5" />
      <path d="M20 64 Q26 56 32 64 M64 62 Q70 54 76 62" fill="none" stroke="#4CAF50" strokeWidth="3.4" strokeLinecap="round" />
      {lit && (
        <g style={{ animation: "bob 1.4s ease-in-out infinite" }}>
          <ellipse cx="46" cy="44" rx="12" ry="7" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.6" />
          <path d="M56 44 L66 38 L63 44 L66 50 Z" fill="#FF9F45" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="40" cy="42" r="2" fill="#3B2E5A" />
        </g>
      )}
    </svg>
  );
}

function DragAnimal({
  id,
  matched,
  lang,
  solved,
  hintActive,
  onDrop,
}: {
  id: AnimalId;
  matched: boolean;
  lang: string;
  solved: boolean;
  hintActive: boolean;
  onDrop: (id: AnimalId, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const drag = useDragMove((d, api) => onDrop(id, elRef, api));
  const Art = { hen: HenSvg, bee: BeeSvg, bird: BirdSvg, fish: FishSvg }[id];
  return (
    <div
      ref={elRef}
      {...(matched || solved ? {} : drag.bind)}
      role="button"
      aria-label={lang === "fa" ? "حیوان" : "animal"}
      className={matched ? "hidden" : "absolute cursor-grab"}
      style={{
        left: ANIMAL_POS[id].l,
        top: ANIMAL_POS[id].t,
        width: "17%",
        transform: `translate(${drag.x}px, ${drag.y}px)`,
        zIndex: drag.dragging ? 40 : 20,
        touchAction: "none",
        filter: hintActive ? "drop-shadow(0 0 8px #FFD154)" : undefined,
        animation: drag.dragging ? undefined : "bob 2.2s ease-in-out infinite",
      }}
    >
      <Art />
    </div>
  );
}

export default function Level149({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [matched, setMatched] = useState<Record<AnimalId, boolean>>({ hen: false, bee: false, bird: false, fish: false });
  const matchedRef = useRef(matched);
  const [allHome, setAllHome] = useState(false);
  const homeRefs = useRef<Record<HomeId, HTMLDivElement | null>>({ nest: null, hive: null, birdhouse: null, aquarium: null });
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const wrongMsg = (animal: AnimalId, home: HomeId): { fa: string; en: string } => {
    if (animal === "fish")
      return { fa: "ماهی بدون آب نمی‌تواند!", en: "The fish can't live without water!" };
    if (home === "nest") return { fa: "این لانهٔ کاهی، خانهٔ مرغ است!", en: "The straw nest is the hen's home!" };
    if (home === "hive") return { fa: "کندو، خانهٔ زنبور شش‌ضلعی است!", en: "The hexagon hive is the bee's home!" };
    if (home === "birdhouse") return { fa: "خانهٔ چوبی روی تیرک، خانهٔ پرنده است!", en: "The wooden house on the pole is the bird's home!" };
    return { fa: "آکواریوم، خانهٔ آبِ ماهی است!", en: "The aquarium is the fish's watery home!" };
  };

  const onDrop = useCallback(
    (animal: AnimalId, ref: React.RefObject<HTMLDivElement | null>, api: { reset: () => void }) => {
      api.reset();
      if (solved || doneRef.current) return;
      let hit: HomeId | null = null;
      (["nest", "hive", "birdhouse", "aquarium"] as HomeId[]).forEach((h) => {
        if (!hit && overElement(ref, { current: homeRefs.current[h] } as React.RefObject<HTMLElement | null>, 22)) hit = h;
      });
      if (!hit) {
        sfx.boing();
        onMistake({ fa: "هر حیوان را روی خانه‌اش رها کن!", en: "Drop each animal onto its own home!" });
        return;
      }
      if (MATCH[animal] !== hit) {
        sfx.fail();
        onMistake(wrongMsg(animal, hit));
        return;
      }
      const next = { ...matchedRef.current, [animal]: true };
      matchedRef.current = next;
      setMatched(next);
      sfx.chime();
      const count = Object.values(next).filter(Boolean).length;
      onProgress(count / 4);
      if (count === 4) {
        doneRef.current = true;
        timers.current.push(setTimeout(() => setAllHome(true), 300));
        timers.current.push(setTimeout(() => sfx.fanfare(), 1200));
        timers.current.push(setTimeout(() => onSolved(), 2200));
      }
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const hintId = (Object.keys(matched) as AnimalId[]).find((k) => !matched[k]);
  const lit = (h: HomeId) => Object.entries(MATCH).some(([a, hh]) => hh === h && matched[a as AnimalId]);

  return (
    <Scene bg="linear-gradient(180deg,#F7C6D8 0%,#F9DCC8 40%,#EAD9A8 100%)">
      {/* sun setting + moon rising */}
      <svg viewBox="0 0 70 70" className="pointer-events-none absolute w-[12%]" style={{ right: "6%", top: allHome ? "4%" : "18%", transition: "top 1s ease", opacity: allHome ? 1 : 0.9 }} aria-hidden>
        {allHome ? (
          <circle cx="35" cy="35" r="22" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="4" style={{ animation: "glow 2s ease-in-out infinite" }} />
        ) : (
          <g>
            <circle cx="35" cy="35" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <path key={a} d="M35 8 L35 1" stroke="#FFD154" strokeWidth="4" strokeLinecap="round" transform={`rotate(${a} 35 35)`} />
            ))}
          </g>
        )}
      </svg>

      {/* floating clouds */}
      <svg viewBox="0 0 120 44" className="pointer-events-none absolute left-[8%] top-[6%] w-[16%]" aria-hidden>
        <ellipse cx="40" cy="26" rx="26" ry="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="76" cy="22" rx="22" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* animals */}
      {(["hen", "bee", "bird", "fish"] as AnimalId[]).map((a) => (
        <DragAnimal key={a} id={a} matched={matched[a]} lang={lang} solved={solved} hintActive={hintPulse > 0 && !solved && a === hintId} onDrop={onDrop} />
      ))}

      {/* homes */}
      {(["nest", "hive", "birdhouse", "aquarium"] as HomeId[]).map((h) => (
        <div
          key={h}
          ref={(el) => {
            homeRefs.current[h] = el;
          }}
          className="absolute"
          style={{ left: HOME_POS[h].l, top: HOME_POS[h].t, width: h === "aquarium" ? "21%" : "20%" }}
        >
          <HomeSvg id={h} lit={lit(h)} />
        </div>
      ))}

      {/* Zzz when everyone is home */}
      {allHome &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 40 24" className="pointer-events-none absolute z-30 w-[6%]" style={{ left: `${12 + i * 24}%`, top: `${44 + i * 6}%`, animation: `float-up 1.6s ${i * 0.3}s ease-out infinite` }} aria-hidden>
            <text x="2" y="20" fontSize="20" fontWeight="900" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="0.8">z</text>
          </svg>
        ))}
    </Scene>
  );
}
