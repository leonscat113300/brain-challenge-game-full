"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 116 — «رنگ جادویی» / The Magic Color: drop two paint colors   */
/* into the bowl and mix them. Yellow + blue makes the target green!   */
/* ------------------------------------------------------------------ */

type PaintId = "red" | "yellow" | "blue" | "orange";

const HEX: Record<PaintId, string> = {
  red: "#E4572E",
  yellow: "#FFD154",
  blue: "#4FA3E0",
  orange: "#FF8C42",
};

const JARS: Array<{ id: PaintId; fa: string; en: string }> = [
  { id: "red", fa: "قرمز", en: "Red" },
  { id: "yellow", fa: "زرد", en: "Yellow" },
  { id: "blue", fa: "آبی", en: "Blue" },
  { id: "orange", fa: "نارنجی", en: "Orange" },
];

const GREEN = "#4CAF50";
const MUDDY = "#8B5E3C";

function mixHex(a: PaintId, b: PaintId): string {
  if (a === "orange" || b === "orange") return MUDDY;
  const key = [a, b].sort().join("+");
  if (key === "blue+red") return "#9C7BD8";
  if (key === "blue+yellow") return GREEN;
  if (key === "red+yellow") return "#FF8C42";
  return MUDDY;
}

const SPARKS = [
  { l: "2%", t: "4%" },
  { l: "36%", t: "-7%" },
  { l: "72%", t: "-4%" },
  { l: "94%", t: "16%" },
  { l: "0%", t: "44%" },
  { l: "90%", t: "52%" },
  { l: "18%", t: "82%" },
  { l: "64%", t: "88%" },
];

const WIN_HEARTS = [
  { l: "24%", t: "-16%", d: 0 },
  { l: "50%", t: "-24%", d: 0.2 },
  { l: "72%", t: "-14%", d: 0.4 },
];

function JarSvg({ hex }: { hex: string }) {
  return (
    <svg viewBox="0 0 60 80" className="h-auto w-full" aria-hidden>
      {/* gray lid */}
      <rect x="9" y="2" width="42" height="13" rx="6.5" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* body */}
      <rect x="5" y="15" width="50" height="60" rx="15" fill={hex} stroke="#3B2E5A" strokeWidth="4" />
      {/* white shine stripe */}
      <rect x="13" y="26" width="8" height="34" rx="4" fill="#FAFAFA" opacity="0.55" />
    </svg>
  );
}

function BowlSvg({ color, face, mixing }: { color: string | null; face: "happy" | "sad" | null; mixing: boolean }) {
  return (
    <svg viewBox="0 0 200 136" className="h-auto w-full" aria-hidden>
      <defs>
        <clipPath id="lvl116-bowl-clip">
          <ellipse cx="100" cy="44" rx="70" ry="12" />
        </clipPath>
      </defs>
      {/* stand */}
      <rect x="84" y="106" width="32" height="16" rx="6" fill="#C9C2DC" stroke="#3B2E5A" strokeWidth="3.5" />
      <ellipse cx="100" cy="124" rx="36" ry="7" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* bowl body */}
      <path d="M18 44 Q18 108 100 108 Q182 108 182 44 Z" fill="#F3F0FA" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
      {/* liquid content (spins while mixing) */}
      <g clipPath="url(#lvl116-bowl-clip)">
        <ellipse cx="100" cy="44" rx="72" ry="13" fill={color ?? "#FFFFFF"} />
        <g
          style={{
            animation: mixing ? "spin .9s linear" : undefined,
            transformBox: "view-box",
            transformOrigin: "100px 44px",
          }}
        >
          <path d="M28 44 Q64 30 100 44 Q136 58 172 44" fill="none" stroke="rgba(59,46,90,0.3)" strokeWidth="4" />
          <path d="M28 44 Q64 58 100 44 Q136 30 172 44" fill="none" stroke="rgba(59,46,90,0.2)" strokeWidth="3" />
        </g>
      </g>
      {/* rim */}
      <ellipse cx="100" cy="44" rx="76" ry="15" fill="none" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* happy face */}
      {face === "happy" && (
        <g>
          <circle cx="78" cy="76" r="5" fill="#3B2E5A" />
          <circle cx="80" cy="74" r="1.8" fill="#FAFAFA" />
          <circle cx="122" cy="76" r="5" fill="#3B2E5A" />
          <circle cx="124" cy="74" r="1.8" fill="#FAFAFA" />
          <path d="M86 88 Q100 98 114 88" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="64" cy="84" r="5" fill="#FF9FB2" opacity="0.85" />
          <circle cx="136" cy="84" r="5" fill="#FF9FB2" opacity="0.85" />
        </g>
      )}
      {/* sad face */}
      {face === "sad" && (
        <g>
          <circle cx="78" cy="78" r="5" fill="#3B2E5A" />
          <circle cx="80" cy="76" r="1.8" fill="#FAFAFA" />
          <circle cx="122" cy="78" r="5" fill="#3B2E5A" />
          <circle cx="124" cy="76" r="1.8" fill="#FAFAFA" />
          <path d="M86 94 Q100 84 114 94" fill="none" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export default function Level116({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [slots, setSlots] = useState<Array<PaintId | null>>([null, null]);
  const [mixing, setMixing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [face, setFace] = useState<"happy" | "sad" | null>(null);
  const [busy, setBusy] = useState(false);
  const [shakeK, setShakeK] = useState(0);
  const [wiggle, setWiggle] = useState<{ id: PaintId; k: number } | null>(null);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapJar = useCallback(
    (id: PaintId) => {
      if (solved || busy) return;
      if (slots.includes(id)) {
        /* same color twice */
        setWiggle((w) => ({ id, k: (w && w.id === id ? w.k : 0) + 1 }));
        sfx.boing();
        onMistake({
          fa: "دو رنگ یکسان سبز نمی‌سازد!",
          en: "Two same colors won't make green!",
        });
        return;
      }
      const idx = slots.findIndex((s) => s === null);
      if (idx < 0) return;
      const next: Array<PaintId | null> = [...slots];
      next[idx] = id;
      setSlots(next);
      sfx.pop();
      if (next[0] !== null && next[1] !== null) {
        const pair: PaintId[] = [];
        for (const s of next) {
          if (s !== null) pair.push(s);
        }
        /* both drops in — mix! */
        onProgress(0.4);
        setBusy(true);
        timers.current.push(
          setTimeout(() => {
            setMixing(true);
            sfx.whoosh();
          }, 350)
        );
        timers.current.push(
          setTimeout(() => {
            setMixing(false);
            const hex = mixHex(pair[0], pair[1]);
            setResult(hex);
            if (hex === GREEN) {
              setFace("happy");
              sfx.cheer();
              sfx.sparkle();
              onProgress(0.9);
              timers.current.push(setTimeout(finish, 1300));
            } else {
              setFace("sad");
              setShakeK((k) => k + 1);
              sfx.fail();
              onMistake({
                fa: "این ترکیب رنگ دیگری ساخت! دوباره امتحان کن.",
                en: "That mix makes a different color! Try again.",
              });
              timers.current.push(
                setTimeout(() => {
                  setSlots([null, null]);
                  setResult(null);
                  setFace(null);
                  setBusy(false);
                }, 900)
              );
            }
          }, 1250)
        );
      }
    },
    [solved, busy, slots, onProgress, onMistake, finish]
  );

  const tapSlot = useCallback(
    (i: number) => {
      if (solved || busy) return;
      if (slots[i] === null) return;
      sfx.click();
      setSlots((prev) => prev.map((s, j) => (j === i ? null : s)));
    },
    [solved, busy, slots]
  );

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FAFAFA 55%,#F3F0FA 100%)">
      <div className="absolute inset-0 flex flex-col items-center">
        {/* target card */}
        <div className="card-chunky mt-[2.5%] flex items-center gap-3 bg-white px-4 py-2">
          <span aria-hidden className="h-10 w-16 rounded-xl border-[3px] border-[#3B2E5A] bg-[#4CAF50]" />
          <span className="text-base font-black text-[#3B2E5A]">{lang === "fa" ? "هدف: سبز" : "Target: Green"}</span>
        </div>

        {/* drop slots + mixing bowl */}
        <div className="flex w-[min(62%,268px)] flex-1 flex-col items-center justify-center">
          <div className="mb-2 flex items-center justify-center gap-7">
            {slots.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => tapSlot(i)}
                disabled={s === null || solved || busy}
                aria-label={lang === "fa" ? "پاک کردن رنگ" : "remove color"}
                className="relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-dashed border-[#3B2E5A]/55 bg-white/70 disabled:cursor-default"
              >
                {s !== null && (
                  <span
                    key={s}
                    aria-hidden
                    className="block h-9 w-9 rounded-full border-[3px] border-[#3B2E5A]"
                    style={{ background: HEX[s], animation: "pop-in .3s ease-out" }}
                  />
                )}
              </button>
            ))}
          </div>
          <div
            key={`bowl-${shakeK}`}
            className="relative w-full"
            style={{ animation: shakeK > 0 ? "shake-hard .6s ease-in-out" : undefined }}
          >
            <BowlSvg color={result} face={face} mixing={mixing} />
            {/* sparkle ring */}
            {face === "happy" &&
              SPARKS.map((p, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="pointer-events-none absolute block w-4"
                  style={{ left: p.l, top: p.t, animation: `star-pop .55s ${i * 0.06}s both` }}
                >
                  <svg viewBox="0 0 24 24" className="h-auto w-full">
                    <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
                  </svg>
                </span>
              ))}
            {/* floating hearts */}
            {face === "happy" &&
              WIN_HEARTS.map((p, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="pointer-events-none absolute block w-6"
                  style={{ left: p.l, top: p.t, animation: `float-up 1.3s ${p.d}s ease-out infinite` }}
                >
                  <svg viewBox="0 0 24 24" className="h-auto w-full">
                    <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
                  </svg>
                </span>
              ))}
          </div>
        </div>

        {/* paint jars */}
        <div className="mb-[3%] flex w-full items-end justify-center gap-[4%] px-5">
          {JARS.map((j) => {
            const pulsed = (j.id === "blue" || j.id === "yellow") && hintPulse > 0 && !solved;
            const wiggleK = wiggle && wiggle.id === j.id ? wiggle.k : 0;
            return (
              <Pulse key={j.id} active={pulsed} className="w-[18%] max-w-[84px]">
                <button
                  type="button"
                  onClick={() => tapJar(j.id)}
                  disabled={solved || busy}
                  aria-label={lang === "fa" ? `رنگ ${j.fa}` : `${j.en} paint`}
                  className="flex w-full flex-col items-center gap-1"
                >
                  <span
                    key={`jar-${j.id}-${wiggleK}`}
                    className="block w-full"
                    style={{ animation: wiggleK > 0 ? "wobble .5s ease-in-out" : undefined }}
                  >
                    <JarSvg hex={HEX[j.id]} />
                  </span>
                  <span className="text-[11px] font-black text-[#3B2E5A]">{lang === "fa" ? j.fa : j.en}</span>
                </button>
              </Pulse>
            );
          })}
        </div>
      </div>
    </Scene>
  );
}
