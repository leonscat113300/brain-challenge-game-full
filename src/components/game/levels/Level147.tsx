"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 147 — Who Changes Color? Frog, parrot and chameleon sit on   */
/* a branch. Tap a leaf button to change the background: only the     */
/* chameleon's body eases into the scene color (CSS fill transition). */
/* After at least one change, tapping the chameleon solves it.        */
/* DOCX: آفتاب‌پرست را انتخاب کن؛ پس‌زمینه را تغییر بده تا رنگ بدنش    */
/* هماهنگ شود.                                                        */
/* ------------------------------------------------------------------ */

type ThemeIdx = 0 | 1 | 2;

const THEMES: Array<{ bg: string; leaf: string; chameleon: string; flower: string }> = [
  { bg: "linear-gradient(180deg,#E7F4DE 0%,#CFEABF 70%,#B7DBA3 100%)", leaf: "#4CAF50", chameleon: "#58B85C", flower: "#FF6B81" },
  { bg: "linear-gradient(180deg,#FFE3C8 0%,#FFD1A3 70%,#F7BC85 100%)", leaf: "#FF8C42", chameleon: "#F4933F", flower: "#FFD154" },
  { bg: "linear-gradient(180deg,#FBE0EA 0%,#F7C6D8 70%,#EBADC5 100%)", leaf: "#FF6B81", chameleon: "#E86A9E", flower: "#FFD154" },
];

function FrogSvg() {
  return (
    <svg viewBox="0 0 90 84" className="block h-full w-full" aria-hidden>
      <circle cx="30" cy="24" r="10" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.6" />
      <circle cx="62" cy="24" r="10" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.6" />
      <circle cx="30" cy="24" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="62" cy="24" r="4.4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="30" cy="24" r="2.2" fill="#3B2E5A" />
      <circle cx="62" cy="24" r="2.2" fill="#3B2E5A" />
      <ellipse cx="46" cy="52" rx="24" ry="22" fill="#58B85C" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M37 58 Q46 63 55 58" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="37" cy="49" r="3" fill="#FF9FB2" opacity="0.85" />
      <circle cx="55" cy="49" r="3" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

function ParrotSvg() {
  return (
    <svg viewBox="0 0 90 92" className="block h-full w-full" aria-hidden>
      <ellipse cx="45" cy="48" rx="24" ry="30" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.2" />
      <path d="M45 24 Q38 8 50 10 Q60 12 56 24" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
      <circle cx="38" cy="34" r="3" fill="#3B2E5A" />
      <circle cx="53" cy="34" r="3" fill="#3B2E5A" />
      <path d="M36 44 Q30 46 26 52 M54 44 Q60 46 64 52" stroke="#1EC8CF" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="26" cy="54" rx="6" ry="4.4" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-30 26 54)" />
      <ellipse cx="64" cy="54" rx="6" ry="4.4" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(30 64 54)" />
      <path d="M45 42 Q42 48 47 50 Q52 48 45 42" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" />
      <path d="M45 78 L41 88 M45 78 L49 88" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function ChameleonSvg({ color, glow }: { color: string; glow: boolean }) {
  return (
    <svg viewBox="0 0 110 92" className="block h-full w-full" aria-hidden style={{ filter: glow ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
      {/* curled tail */}
      <path d="M80 62 Q102 58 100 42 Q98 30 86 34 Q78 38 84 46" fill="none" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <path d="M80 62 Q102 58 100 42 Q98 30 86 34 Q78 38 84 46" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" style={{ transition: "stroke 1.2s ease" }} />
      {/* body */}
      <ellipse cx="52" cy="56" rx="34" ry="22" fill={color} stroke="#3B2E5A" strokeWidth="4.4" style={{ transition: "fill 1.2s ease" }} />
      {/* back crest */}
      <path d="M30 42 Q40 30 52 32 Q66 32 76 42" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      {/* legs */}
      <path d="M36 76 L34 86 M60 76 L62 86" stroke="#3B2E5A" strokeWidth="4.6" strokeLinecap="round" />
      {/* head + big round eye */}
      <circle cx="28" cy="44" r="15" fill={color} stroke="#3B2E5A" strokeWidth="4.2" style={{ transition: "fill 1.2s ease" }} />
      <circle cx="24" cy="42" r="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="24" cy="42" r="2.6" fill="#3B2E5A" />
      <path d="M16 52 Q22 56 28 54" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="14" cy="38" r="3.4" fill="#FF9FB2" opacity="0.85" />
      {/* spots */}
      <circle cx="56" cy="52" r="3" fill="#FAFAFA" opacity="0.5" />
      <circle cx="66" cy="60" r="2.4" fill="#FAFAFA" opacity="0.5" />
    </svg>
  );
}

function LeafButton({ idx, active, onClick, label }: { idx: number; active: boolean; onClick: () => void; label: string }) {
  const colors = ["#4CAF50", "#FF8C42", "#FF6B81"];
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="absolute cursor-pointer"
      style={{ left: `${24 + idx * 19}%`, bottom: "5%", width: "15%", touchAction: "manipulation" }}
    >
      <svg viewBox="0 0 80 70" className="block w-full" style={{ filter: active ? "drop-shadow(0 0 8px rgba(255,209,84,.9))" : undefined }}>
        <path d="M40 8 Q66 20 64 44 Q60 60 40 62 Q20 60 16 44 Q14 20 40 8 Z" fill={colors[idx]} stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
        <path d="M40 14 L40 56 M40 26 Q32 30 28 38 M40 26 Q48 30 52 38 M40 40 Q33 44 30 50 M40 40 Q47 44 50 50" fill="none" stroke="#FAFAFA" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      </svg>
    </button>
  );
}

export default function Level147({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [theme, setTheme] = useState<ThemeIdx>(0);
  const [changed, setChanged] = useState(false);
  const [won, setWon] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pickAnimal = useCallback(
    (kind: "frog" | "parrot" | "chameleon") => {
      if (solved || doneRef.current) return;
      if (kind === "frog") {
        sfx.fail();
        onMistake({ fa: "قورباغه همیشه سبز می‌ماند!", en: "The frog always stays green!" });
        return;
      }
      if (kind === "parrot") {
        sfx.fail();
        onMistake({ fa: "طوطی رنگ‌های خودش را دارد!", en: "The parrot keeps its own colors!" });
        return;
      }
      if (!changed) {
        sfx.boing();
        onMistake({ fa: "اول پس‌زمینه را عوض کن تا رازش را ببینی!", en: "Change the background first to see its secret!" });
        return;
      }
      // correct: prove it three times, then celebrate
      doneRef.current = true;
      onProgress(1);
      sfx.sparkle();
      setWon(true);
      const order: ThemeIdx[] = [1, 2, 0];
      order.forEach((t, i) => {
        timers.current.push(setTimeout(() => setTheme(t), 400 + i * 420));
      });
      timers.current.push(setTimeout(() => sfx.fanfare(), 1900));
      timers.current.push(setTimeout(() => onSolved(), 2700));
    },
    [solved, changed, onMistake, onProgress, onSolved]
  );

  const th = THEMES[theme];

  return (
    <Scene bg={th.bg}>
      {/* floating leaves reacting to theme */}
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 40 30" className="pointer-events-none absolute w-[7%]" style={{ left: `${8 + i * 34}%`, top: `${8 + i * 6}%`, opacity: 0.85, animation: `bob 2.4s ${i * 0.4}s ease-in-out infinite` }} aria-hidden>
          <path d="M8 22 Q6 8 20 6 Q34 8 32 22 Q30 30 20 28 Q10 30 8 22 Z" fill={th.leaf} stroke="#3B2E5A" strokeWidth="2.6" />
        </svg>
      ))}

      {/* the branch */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute left-0 w-full" style={{ top: "56%", height: "7%" }} aria-hidden>
        <path d="M0 22 Q100 8 200 20 Q300 32 400 18" fill="none" stroke="#8C5A2B" strokeWidth="16" strokeLinecap="round" />
        <path d="M0 22 Q100 8 200 20 Q300 32 400 18" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      </svg>

      {/* animals on the branch */}
      <button onClick={() => pickAnimal("frog")} aria-label={lang === "fa" ? "قورباغه" : "frog"} className="absolute w-[19%]" style={{ left: "7%", top: "38%", touchAction: "manipulation" }}>
        <FrogSvg />
      </button>
      <button onClick={() => pickAnimal("parrot")} aria-label={lang === "fa" ? "طوطی" : "parrot"} className="absolute w-[20%]" style={{ left: "63%", top: "34%", touchAction: "manipulation" }}>
        <ParrotSvg />
      </button>
      <button
        onClick={() => pickAnimal("chameleon")}
        aria-label={lang === "fa" ? "آفتاب‌پرست" : "chameleon"}
        className="absolute w-[24%]"
        style={{ left: "32%", top: "36%", touchAction: "manipulation", filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
      >
        <ChameleonSvg color={th.chameleon} glow={won} />
      </button>

      {/* crown of leaves when solved */}
      {won && (
        <svg viewBox="0 0 90 40" className="pointer-events-none absolute z-30 w-[14%]" style={{ left: "37%", top: "26%", animation: "star-pop .6s ease-out both" }} aria-hidden>
          <path d="M10 34 L18 14 L30 26 L45 8 L60 26 L72 14 L80 34 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          <circle cx="45" cy="24" r="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.4" />
        </svg>
      )}

      {/* three leaf buttons */}
      {([0, 1, 2] as ThemeIdx[]).map((i) => (
        <LeafButton
          key={i}
          idx={i}
          active={theme === i && !won}
          label={lang === "fa" ? "تغییر پس‌زمینه" : "change background"}
          onClick={() => {
            if (solved || doneRef.current) return;
            sfx.click();
            setTheme(i);
            setChanged(true);
            onProgress(0.5);
          }}
        />
      ))}
    </Scene>
  );
}
