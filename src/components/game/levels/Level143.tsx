"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 143 — Who Jumps the Highest? Three jumpers stand on pads:    */
/* a kangaroo, a rabbit and a frog. Drag an animal down (spring       */
/* squish) and release to launch it. Only the kangaroo reaches the    */
/* golden star ribbon at the top; the others jump low (mistake).      */
/* DOCX: کانگورو را انتخاب کن؛ سپس پاهایش را به سمت پایین بکش و رها کن */
/* ------------------------------------------------------------------ */

type JumperKind = "rabbit" | "kangaroo" | "frog";

const JUMP_HEIGHT: Record<JumperKind, number> = { frog: -20, rabbit: -42, kangaroo: -82 };

function RabbitSvg({ ready }: { ready: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden style={{ transform: ready ? "translateY(-3px)" : undefined, transition: "transform .25s" }}>
      <ellipse cx="50" cy="114" rx="26" ry="4.5" fill="#3B2E5A" opacity="0.14" />
      {/* long upright ears with inner pink */}
      <ellipse cx="40" cy="18" rx="8.5" ry="16" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-9 40 18)" />
      <ellipse cx="40" cy="20" rx="4" ry="10" fill="#FF9FB2" transform="rotate(-9 40 20)" />
      <ellipse cx="60" cy="18" rx="8.5" ry="16" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="4" transform="rotate(9 60 18)" />
      <ellipse cx="60" cy="20" rx="4" ry="10" fill="#FF9FB2" transform="rotate(9 60 20)" />
      <ellipse cx="50" cy="58" rx="24" ry="26" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="4.4" />
      <circle cx="42" cy="52" r="3.4" fill="#3B2E5A" />
      <circle cx="58" cy="52" r="3.4" fill="#3B2E5A" />
      <circle cx="37" cy="60" r="4.6" fill="#FF9FB2" opacity="0.85" />
      <circle cx="63" cy="60" r="4.6" fill="#FF9FB2" opacity="0.85" />
      <path d="M47.4 57.4 h5.2 l-2.6 3.6 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M46 64 Q50 68 54 64" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      {/* neat body with belly patch and front paws */}
      <ellipse cx="50" cy="88" rx="18" ry="16" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="50" cy="91" rx="10.5" ry="9.5" fill="#F4F4F9" />
      <ellipse cx="42.5" cy="99" rx="5.2" ry="3.6" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="3" />
      <ellipse cx="57.5" cy="99" rx="5.2" ry="3.6" fill="#DCDCE6" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M38 100 Q36 112 44 112 M62 100 Q64 112 56 112" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function KangarooSvg({ ready, joey }: { ready: boolean; joey: boolean }) {
  return (
    <svg viewBox="0 0 120 140" className="block h-full w-full" aria-hidden style={{ transform: ready ? "translateY(-4px) scaleY(.94)" : undefined, transition: "transform .25s", transformOrigin: "60px 130px" }}>
      <ellipse cx="60" cy="134" rx="32" ry="5" fill="#3B2E5A" opacity="0.14" />
      {/* strong springy tail */}
      <path d="M22 96 Q2 104 8 122 Q12 130 24 124" fill="#F4933F" stroke="#3B2E5A" strokeWidth="4.4" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="62" cy="76" rx="28" ry="36" fill="#F4933F" stroke="#3B2E5A" strokeWidth="4.6" />
      {/* neat pouch + joey */}
      <path d="M42 86 Q62 106 82 86 Q79 99 62 101 Q45 99 42 86 Z" fill="#E8843A" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      {joey && (
        <g>
          <ellipse cx="62" cy="96" rx="10" ry="8" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="58" cy="93" r="1.8" fill="#3B2E5A" />
          <circle cx="66" cy="93" r="1.8" fill="#3B2E5A" />
        </g>
      )}
      {/* upright ears with inner pink (behind the head) */}
      <ellipse cx="55" cy="12" rx="7" ry="11" fill="#F4933F" stroke="#3B2E5A" strokeWidth="3.8" transform="rotate(-12 55 12)" />
      <ellipse cx="55.5" cy="13" rx="3" ry="6" fill="#FFC9A3" transform="rotate(-12 55.5 13)" />
      <ellipse cx="79" cy="12" rx="7" ry="11" fill="#F4933F" stroke="#3B2E5A" strokeWidth="3.8" transform="rotate(12 79 12)" />
      <ellipse cx="78.5" cy="13" rx="3" ry="6" fill="#FFC9A3" transform="rotate(12 78.5 13)" />
      {/* head */}
      <circle cx="66" cy="30" r="17" fill="#F4933F" stroke="#3B2E5A" strokeWidth="4.4" />
      <circle cx="60" cy="27" r="3.2" fill="#3B2E5A" />
      <circle cx="72" cy="27" r="3.2" fill="#3B2E5A" />
      <circle cx="55" cy="34" r="4.4" fill="#FF9FB2" opacity="0.85" />
      <circle cx="77" cy="34" r="4.4" fill="#FF9FB2" opacity="0.85" />
      {/* soft muzzle with nose */}
      <ellipse cx="66" cy="39.5" rx="9.5" ry="5.5" fill="#F8B269" stroke="#3B2E5A" strokeWidth="2.8" />
      <circle cx="66" cy="37" r="2.5" fill="#3B2E5A" />
      <path d="M61.5 42 Q66 45 70.5 42" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      {/* arms */}
      <path d="M46 66 Q38 72 42 80 M78 66 Q86 72 82 80" fill="none" stroke="#3B2E5A" strokeWidth="4.4" strokeLinecap="round" />
      {/* strong springy legs */}
      <ellipse cx="48" cy="103" rx="9.5" ry="7" fill="#F4933F" stroke="#3B2E5A" strokeWidth="3.6" />
      <ellipse cx="76" cy="103" rx="9.5" ry="7" fill="#F4933F" stroke="#3B2E5A" strokeWidth="3.6" />
      <path d="M48 109 Q42 116 45 124 M76 109 Q82 116 79 124" fill="none" stroke="#3B2E5A" strokeWidth="6.5" strokeLinecap="round" />
      <ellipse cx="44" cy="128" rx="11" ry="5" fill="#F4933F" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="80" cy="128" rx="11" ry="5" fill="#F4933F" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

function FrogSvg({ ready }: { ready: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className="block h-full w-full" aria-hidden style={{ transform: ready ? "translateY(-3px) scaleY(.92)" : undefined, transition: "transform .25s", transformOrigin: "50px 112px" }}>
      <ellipse cx="50" cy="112" rx="26" ry="4.5" fill="#3B2E5A" opacity="0.14" />
      <circle cx="34" cy="34" r="12" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="66" cy="34" r="12" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="34" cy="34" r="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="66" cy="34" r="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" />
      <circle cx="34" cy="34" r="2.4" fill="#3B2E5A" />
      <circle cx="66" cy="34" r="2.4" fill="#3B2E5A" />
      <ellipse cx="50" cy="66" rx="26" ry="24" fill="#58B85C" stroke="#3B2E5A" strokeWidth="4.4" />
      <path d="M40 72 Q50 78 60 72" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="40" cy="62" r="3.4" fill="#FF9FB2" opacity="0.85" />
      <circle cx="60" cy="62" r="3.4" fill="#FF9FB2" opacity="0.85" />
      <path d="M30 86 Q22 96 30 102 M70 86 Q78 96 70 102" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function StarRibbon({ lit }: { lit: boolean }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-[4%] w-[24%] -translate-x-1/2" aria-hidden style={{ filter: lit ? "drop-shadow(0 0 10px #FFD154)" : undefined }}>
      <svg viewBox="0 0 120 60" className="block w-full">
        <path d="M10 30 Q40 18 60 30 Q80 42 110 30" fill="none" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" />
        <path d="M60 14 L64 26 L77 26 L67 34 L71 46 L60 39 L49 46 L53 34 L43 26 L56 26 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" style={{ animation: lit ? "star-pop .6s ease-out" : undefined }} />
      </svg>
    </div>
  );
}

function Jumper({
  kind,
  lang,
  solved,
  hintActive,
  onLaunch,
}: {
  kind: JumperKind;
  lang: string;
  solved: boolean;
  hintActive: boolean;
  onLaunch: (kind: JumperKind, dy: number, moved: boolean, reset: () => void) => void;
}) {
  const drag = useDragMove((d, api) => onLaunch(kind, d.y, d.everMoved, api.reset));
  const pos: Record<JumperKind, { l: string; w: string }> = {
    rabbit: { l: "8%", w: "26%" },
    kangaroo: { l: "37%", w: "30%" },
    frog: { l: "72%", w: "24%" },
  };
  return (
    <div
      {...drag.bind}
      role="button"
      aria-label={lang === "fa" ? "حیوان پرنده" : "jumper"}
      className="absolute cursor-grab"
      style={{
        left: pos[kind].l,
        top: "34%",
        width: pos[kind].w,
        transform: `translate(0px, ${drag.y}px) scale(${drag.y > 12 ? 1.06 : 1})`,
        transformOrigin: "center bottom",
        zIndex: drag.dragging ? 40 : 20,
        touchAction: "none",
        filter: hintActive ? "drop-shadow(0 0 8px #FFD154)" : undefined,
      }}
    >
      {kind === "kangaroo" && <KangarooSvg ready={drag.y > 12} joey={false} />}
      {kind === "rabbit" && <RabbitSvg ready={drag.y > 12} />}
      {kind === "frog" && <FrogSvg ready={drag.y > 12} />}
    </div>
  );
}

/** a launched animal flying up to its own height (two-phase CSS transition) */
function Flyer({ kind }: { kind: JumperKind }) {
  const [up, setUp] = useState(false);
  const [down, setDown] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setUp(true), 30);
    const t2 = setTimeout(() => setDown(true), kind === "kangaroo" ? 560 : 420);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [kind]);
  const arts: Record<JumperKind, React.ReactNode> = {
    rabbit: <RabbitSvg ready={false} />,
    kangaroo: <KangarooSvg ready={false} joey={false} />,
    frog: <FrogSvg ready={false} />,
  };
  const lift = JUMP_HEIGHT[kind];
  const transform = down ? "translateY(0%)" : up ? `translateY(${lift}%) scale(${kind === "kangaroo" ? 1.05 : 1})` : "translateY(0%)";
  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{
        left: kind === "kangaroo" ? "37%" : kind === "rabbit" ? "8%" : "72%",
        top: "34%",
        width: kind === "kangaroo" ? "30%" : kind === "rabbit" ? "26%" : "24%",
        transform,
        transformOrigin: "center bottom",
        transition: down ? "transform .5s ease-in" : "transform .5s cubic-bezier(.2,.9,.35,1)",
      }}
      aria-hidden
    >
      {arts[kind]}
    </div>
  );
}

export default function Level143({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [flyer, setFlyer] = useState<JumperKind | null>(null);
  const [lit, setLit] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onLaunch = useCallback(
    (kind: JumperKind, dy: number, moved: boolean, reset: () => void) => {
      if (solved || doneRef.current) {
        reset();
        return;
      }
      if (!moved || dy < 40) {
        reset();
        if (moved) {
          sfx.boing();
          onMistake({ fa: "", en: "" });
        }
        return;
      }
      reset();
      onProgress(kind === "kangaroo" ? 1 : 0.4);
      sfx.whoosh();
      setFlyer(kind);
      timers.current.push(
        setTimeout(() => {
          if (kind === "kangaroo") {
            sfx.pop();
            setLit(true);
            onProgress(1);
            timers.current.push(setTimeout(() => sfx.fanfare(), 500));
            timers.current.push(setTimeout(() => onSolved(), 1400));
          } else {
            sfx.fail();
            onMistake(
              kind === "rabbit"
                ? { fa: "خرگوش فقط تا شاخهٔ کوتاه می‌رسد!", en: "The rabbit only reaches the low branch!" }
                : { fa: "قورباغه کوچک‌ترین پرش را دارد!", en: "The little frog makes the smallest jump!" }
            );
          }
          setFlyer(null);
        }, kind === "kangaroo" ? 1100 : 800)
      );
    },
    [solved, onMistake, onProgress, onSolved]
  );

  const hintActive = hintPulse > 0 && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#CFEAF4 0%,#DFF3E1 58%,#BCE29E 100%)">
      {/* clouds */}
      <svg viewBox="0 0 120 44" className="pointer-events-none absolute left-[6%] top-[7%] w-[18%]" aria-hidden>
        <ellipse cx="40" cy="26" rx="26" ry="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        <ellipse cx="76" cy="22" rx="22" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>
      <svg viewBox="0 0 120 44" className="pointer-events-none absolute right-[8%] top-[13%] w-[15%]" aria-hidden>
        <ellipse cx="50" cy="26" rx="28" ry="13" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      <StarRibbon lit={lit} />

      {/* dotted height gauge */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d="M15 60 L85 60 M15 42 L85 42 M15 24 L85 24" stroke="#3B2E5A" strokeWidth="0.4" strokeDasharray="2.6 3" opacity="0.35" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>

      {/* ground pads */}
      <svg viewBox="0 0 400 46" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[10%] w-full" aria-hidden>
        <path d="M0 46 L0 28 Q25 12 50 28 Q75 12 100 28 Q125 12 150 28 Q175 12 200 28 Q225 12 250 28 Q275 12 300 28 Q325 12 350 28 Q375 12 400 28 L400 46 Z" fill="#8BC34A" />
        <path d="M0 28 Q25 12 50 28 Q75 12 100 28 Q125 12 150 28 Q175 12 200 28 Q225 12 250 28 Q275 12 300 28 Q325 12 350 28 Q375 12 400 28" fill="none" stroke="#3B2E5A" strokeWidth="3" />
      </svg>

      {/* jumpers */}
      {(["rabbit", "kangaroo", "frog"] as JumperKind[]).map((k) =>
        flyer === k ? null : (
          <Jumper key={k} kind={k} lang={lang} solved={solved} hintActive={hintActive && k === "kangaroo"} onLaunch={onLaunch} />
        )
      )}
      {flyer && <Flyer kind={flyer} />}

      {/* hearts + confetti on success */}
      {lit &&
        [0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute z-30 w-[6%]" style={{ left: `${38 + i * 10}%`, top: "40%", animation: `float-up 1.4s ${i * 0.2}s ease-out infinite` }} aria-hidden>
            <path d="M12 21 C6 15 3 11 3 7.5 C3 4.5 5.5 2 8.5 2 C10 2 11.3 2.7 12 3.8 C12.7 2.7 14 2 15.5 2 C18.5 2 21 4.5 21 7.5 C21 11 18 15 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        ))}
    </Scene>
  );
}
