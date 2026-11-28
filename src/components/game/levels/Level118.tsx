"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { Apple, Check, Key, Star } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Level 118 — The Hidden Key: a hidden-object search. A golden key    */
/* hides between books on the bookshelf, a star peeks from behind the  */
/* plant leaves, and an apple hides behind an orange in the fruit      */
/* bowl. Find all three to win. Exploring furniture never punishes.    */
/* ------------------------------------------------------------------ */

type TargetId = "key" | "star" | "apple";

const ORDER: TargetId[] = ["key", "star", "apple"];

const CHIP_DEFS: Array<{ id: TargetId; fa: string; en: string; Icon: typeof Key }> = [
  { id: "key", fa: "کلید", en: "Key", Icon: Key },
  { id: "star", fa: "ستاره", en: "Star", Icon: Star },
  { id: "apple", fa: "سیب", en: "Apple", Icon: Apple },
];

function Chip({ ok, label, children }: { ok: boolean; label: string; children: ReactNode }) {
  return (
    <div
      className={`flex items-center gap-1 rounded-full border-2 border-[#3B2E5A] px-2.5 py-1 text-xs font-black ${
        ok ? "bg-[#DFF3E1]" : "bg-white"
      }`}
    >
      {ok ? <Check size={13} strokeWidth={3.5} className="text-[#4CAF50]" /> : children}
      <span className="text-[#3B2E5A]">{label}</span>
    </div>
  );
}

function Sparkles() {
  return (
    <div className="pointer-events-none absolute -inset-3 z-40" aria-hidden>
      {[
        { style: { top: "-12%", left: "-28%" } },
        { style: { top: "38%", left: "86%" } },
        { style: { top: "84%", left: "12%" } },
      ].map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="absolute w-4"
          style={{ ...p.style, animation: `star-pop .55s ${i * 0.09}s ease-out both` }}
        >
          <path
            d="M12 2 L14 9.5 L21.5 12 L14 14.5 L12 22 L10 14.5 L2.5 12 L10 9.5 Z"
            fill="#FFD154"
            stroke="#3B2E5A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}

function BookshelfSvg() {
  return (
    <svg viewBox="0 0 200 260" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      {/* frame + back panel */}
      <rect x="2" y="2" width="196" height="256" rx="10" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4.5" />
      <rect x="14" y="14" width="172" height="232" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* shelf boards */}
      <rect x="14" y="80" width="172" height="9" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="14" y="162" width="172" height="9" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="3" />
      {/* top shelf books */}
      <rect x="18" y="44" width="22" height="36" rx="3" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="42" y="50" width="20" height="30" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="64" y="42" width="24" height="38" rx="3" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="90" y="48" width="20" height="32" rx="3" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="112" y="40" width="24" height="40" rx="3" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="138" y="50" width="20" height="30" rx="3" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="160" y="44" width="24" height="36" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* middle shelf books — a gap between x64 and x112 hides the key */}
      <rect x="18" y="128" width="22" height="34" rx="3" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="42" y="120" width="22" height="42" rx="3" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="136" y="128" width="22" height="34" rx="3" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="160" y="122" width="24" height="40" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* bottom shelf books */}
      <rect x="18" y="206" width="22" height="40" rx="3" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="42" y="212" width="24" height="34" rx="3" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="68" y="204" width="20" height="42" rx="3" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="90" y="212" width="24" height="34" rx="3" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="116" y="206" width="22" height="40" rx="3" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="140" y="212" width="20" height="34" rx="3" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="162" y="204" width="24" height="42" rx="3" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function LeaningBookSvg() {
  return (
    <svg viewBox="0 0 30 46" className="block w-full" aria-hidden>
      <rect x="2" y="2" width="26" height="42" rx="4" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3.5" />
      <line x1="9" y1="4" x2="9" y2="42" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

function KeySvg() {
  return (
    <svg viewBox="0 0 46 76" className="block w-full" aria-hidden>
      {/* bow */}
      <circle cx="23" cy="14" r="11" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="23" cy="14" r="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      {/* blade */}
      <rect x="18" y="24" width="10" height="46" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      <rect x="28" y="52" width="10" height="7" rx="2.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="28" y="63" width="8" height="7" rx="2.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function WindowSvg() {
  return (
    <svg viewBox="0 0 120 110" className="block w-full" aria-hidden>
      <rect x="4" y="4" width="112" height="102" rx="10" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4.5" />
      <rect x="16" y="16" width="88" height="78" rx="6" fill="#BFE7F5" stroke="#3B2E5A" strokeWidth="3.5" />
      <line x1="60" y1="16" x2="60" y2="94" stroke="#3B2E5A" strokeWidth="3.5" />
      <line x1="16" y1="55" x2="104" y2="55" stroke="#3B2E5A" strokeWidth="3.5" />
      <ellipse cx="80" cy="36" rx="13" ry="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.8" />
    </svg>
  );
}

function ClockSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
      <circle cx="40" cy="40" r="34" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="40" cy="40" r="26" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <line x1="40" y1="18" x2="40" y2="23" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <line x1="40" y1="57" x2="40" y2="62" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <line x1="18" y1="40" x2="23" y2="40" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <line x1="57" y1="40" x2="62" y2="40" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <line x1="40" y1="40" x2="30" y2="26" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
      <line x1="40" y1="40" x2="53" y2="33" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="40" cy="40" r="3.4" fill="#3B2E5A" />
    </svg>
  );
}

function PictureSvg() {
  return (
    <svg viewBox="0 0 110 90" className="block w-full" aria-hidden>
      <rect x="3" y="3" width="104" height="84" rx="8" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4.5" />
      <rect x="14" y="14" width="82" height="62" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="74" cy="30" r="7" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" />
      <path d="M20 76 L40 48 L56 76 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M46 76 L64 54 L84 76 Z" fill="#57B257" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function PlantSvg() {
  return (
    <svg viewBox="0 0 160 200" className="block w-full" aria-hidden>
      {/* leaves (the star hides behind the left one) */}
      <ellipse cx="42" cy="92" rx="20" ry="44" fill="#57B257" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-35 42 92)" />
      <ellipse cx="122" cy="90" rx="20" ry="44" fill="#6BC36B" stroke="#3B2E5A" strokeWidth="4" transform="rotate(35 122 90)" />
      <ellipse cx="80" cy="52" rx="24" ry="50" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* pot */}
      <path d="M46 128 L54 182 L106 182 L114 128 Z" fill="#D9A276" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <rect x="38" y="112" width="84" height="18" rx="8" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

function StarSvg() {
  return (
    <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
      <path
        d="M20 4 L24.4 14.9 L36.2 15.7 L27.1 23.3 L30 34.7 L20 28.5 L10 34.7 L12.9 23.3 L3.8 15.7 L15.6 14.9 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TableSvg() {
  return (
    <svg viewBox="0 0 200 130" className="block w-full" aria-hidden>
      {/* legs */}
      <rect x="28" y="40" width="14" height="80" rx="6" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="158" y="40" width="14" height="80" rx="6" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4" />
      {/* top */}
      <rect x="10" y="24" width="180" height="16" rx="8" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* fruit bowl */}
      <path d="M66 4 Q100 46 134 4 Z" fill="#F3F0FA" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

function FruitsSvg() {
  return (
    <svg viewBox="0 0 90 60" className="block w-full" aria-hidden>
      {/* apple (partly hidden behind the orange) */}
      <circle cx="58" cy="34" r="16" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M58 18 Q56 12 60 8" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 10 Q68 8 70 15 Q63 18 60 10 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      {/* orange ball overlapping the apple's edge */}
      <circle cx="34" cy="36" r="16" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="29" cy="31" r="3" fill="#FAFAFA" opacity="0.8" />
    </svg>
  );
}

function RugSvg() {
  return (
    <svg viewBox="0 0 200 70" className="block w-full" aria-hidden>
      <ellipse cx="100" cy="35" rx="96" ry="30" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="100" cy="35" rx="72" ry="21" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="100" cy="35" rx="48" ry="14" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="3.2" />
      <ellipse cx="100" cy="35" rx="24" ry="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function BallSvg() {
  return (
    <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
      <circle cx="20" cy="20" r="17" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M3.5 15 Q20 24 36.5 15" fill="none" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" />
      <path d="M3.5 15 Q20 24 36.5 15" fill="none" stroke="#3B2E5A" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

function HeartSvg({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z"
        fill="#FF6B81"
        stroke="#3B2E5A"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function Level118({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<Record<TargetId, boolean>>({ key: false, star: false, apple: false });
  const [burst, setBurst] = useState<TargetId | null>(null);
  const [wiggle, setWiggle] = useState<string | null>(null);
  const [hearts, setHearts] = useState(false);
  const [busy, setBusy] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapTarget = useCallback(
    (id: TargetId) => {
      if (solved || busy || found[id]) return;
      const nf = { ...found, [id]: true };
      setFound(nf);
      setBurst(id);
      sfx.sparkle();
      const count = ORDER.filter((k) => nf[k]).length;
      onProgress((count / 3) * 0.95);
      if (count === 3) {
        setBusy(true);
        setHearts(true);
        timers.current.push(setTimeout(() => sfx.cheer(), 250));
        timers.current.push(setTimeout(finish, 1300));
      }
      timers.current.push(setTimeout(() => setBurst(null), 900));
    },
    [solved, busy, found, onProgress, finish]
  );

  const tapDecor = useCallback(
    (id: string) => {
      if (solved || busy) return;
      setWiggle(id);
      sfx.pop();
      timers.current.push(setTimeout(() => setWiggle(null), 500));
    },
    [solved, busy]
  );

  const hintOn = hintPulse > 0 && !solved;

  return (
    <Scene bg="linear-gradient(180deg,#F3F0FA 0%,#EFE9F7 78%,#C98A4B 79%,#B97B3C 100%)">
      {/* checklist chips */}
      <div className="absolute start-2 top-2 z-30 flex gap-2">
        {CHIP_DEFS.map(({ id, fa, en, Icon }) => (
          <Chip key={id} ok={found[id]} label={lang === "fa" ? fa : en}>
            <Icon size={13} strokeWidth={2.8} className="text-[#3B2E5A]" />
          </Chip>
        ))}
      </div>

      {/* bookshelf with the hidden golden key */}
      <div className="absolute left-[3%] top-[10%] z-10 h-[52%] w-[30%]">
        <BookshelfSvg />
        <div className="absolute z-10" style={{ left: "33%", bottom: "38%", width: "23%", transform: "rotate(14deg)" }}>
          <Pulse active={hintOn && !found.key}>
            <button
              type="button"
              onClick={() => tapTarget("key")}
              aria-label={lang === "fa" ? "کلید" : "key"}
              className="block w-full cursor-pointer"
            >
              <div style={{ animation: burst === "key" ? "pop-in .5s ease-in-out" : undefined }}>
                <KeySvg />
              </div>
            </button>
          </Pulse>
          {burst === "key" && <Sparkles />}
        </div>
        {/* neighbor book leaning over the key */}
        <div
          className="pointer-events-none absolute z-20"
          style={{ left: "51%", bottom: "37.5%", width: "16%", transform: "rotate(-6deg)", transformOrigin: "50% 100%" }}
          aria-hidden
        >
          <LeaningBookSvg />
        </div>
      </div>

      {/* window */}
      <button
        type="button"
        onClick={() => tapDecor("window")}
        aria-label={lang === "fa" ? "پنجره" : "window"}
        className="absolute right-[6%] top-[6%] z-10 block w-[22%] cursor-pointer"
      >
        <div style={{ animation: wiggle === "window" ? "wobble .45s ease-in-out" : undefined }}>
          <WindowSvg />
        </div>
      </button>

      {/* wall clock */}
      <button
        type="button"
        onClick={() => tapDecor("clock")}
        aria-label={lang === "fa" ? "ساعت دیواری" : "wall clock"}
        className="absolute left-[38%] top-[5%] z-10 block w-[13%] cursor-pointer"
      >
        <div style={{ animation: wiggle === "clock" ? "wobble .45s ease-in-out" : undefined }}>
          <ClockSvg />
        </div>
      </button>

      {/* picture frame */}
      <button
        type="button"
        onClick={() => tapDecor("picture")}
        aria-label={lang === "fa" ? "قاب عکس" : "picture frame"}
        className="absolute right-[32%] top-[30%] z-10 block w-[15%] cursor-pointer"
      >
        <div style={{ animation: wiggle === "picture" ? "wobble .45s ease-in-out" : undefined }}>
          <PictureSvg />
        </div>
      </button>

      {/* striped rug */}
      <div className="pointer-events-none absolute bottom-[3%] left-[6%] z-0 w-[26%]" aria-hidden>
        <RugSvg />
      </div>

      {/* toy ball */}
      <button
        type="button"
        onClick={() => tapDecor("ball")}
        aria-label={lang === "fa" ? "توپ" : "ball"}
        className="absolute bottom-[7%] left-[44%] z-10 block w-[7%] cursor-pointer"
      >
        <div style={{ animation: wiggle === "ball" ? "wobble .45s ease-in-out" : undefined }}>
          <BallSvg />
        </div>
      </button>

      {/* table with fruit bowl */}
      <div className="absolute bottom-[6%] right-[26%] z-10 w-[26%]">
        <button
          type="button"
          onClick={() => tapDecor("table")}
          aria-label={lang === "fa" ? "میز" : "table"}
          className="block w-full cursor-pointer"
        >
          <div style={{ animation: wiggle === "table" ? "wobble .45s ease-in-out" : undefined }}>
            <TableSvg />
          </div>
        </button>
        {/* apple hidden behind the orange ball */}
        <div className="absolute left-[30%] top-0 z-20 w-[52%]">
          <Pulse active={hintOn && !found.apple}>
            <button
              type="button"
              onClick={() => tapTarget("apple")}
              aria-label={lang === "fa" ? "سیب" : "apple"}
              className="block w-full cursor-pointer"
            >
              <div style={{ animation: burst === "apple" ? "pop-in .5s ease-in-out" : undefined }}>
                <FruitsSvg />
              </div>
            </button>
          </Pulse>
          {burst === "apple" && <Sparkles />}
        </div>
      </div>

      {/* star button — painted below the plant so the leaves hide it */}
      <div className="absolute bottom-[10%] right-[19.5%] z-10 w-[6.5%]">
        <Pulse active={hintOn && !found.star}>
          <button
            type="button"
            onClick={() => tapTarget("star")}
            aria-label={lang === "fa" ? "ستاره" : "star"}
            className="block w-full cursor-pointer"
          >
            <div style={{ animation: burst === "star" ? "pop-in .5s ease-in-out" : undefined }}>
              <StarSvg />
            </div>
          </button>
        </Pulse>
        {burst === "star" && <Sparkles />}
      </div>

      {/* plant (covers the star; never captures taps) */}
      <div className="pointer-events-none absolute bottom-[4%] right-[4%] z-20 w-[24%]" aria-hidden>
        <PlantSvg />
      </div>

      {/* celebration hearts */}
      {hearts &&
        [
          { l: "44%", b: "40%" },
          { l: "52%", b: "48%" },
          { l: "47%", b: "56%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-40"
            style={{ left: p.l, bottom: p.b, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
