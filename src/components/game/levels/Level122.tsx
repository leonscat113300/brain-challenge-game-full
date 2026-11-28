"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";
import { ChevronDown, ChevronUp } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Level 122 — The Secret Lock: a padlock with three dials. The code   */
/* is hidden in three counting clue cards: owl legs (2), spider legs   */
/* ÷ 2 (4), rainbow stripes − 4 (3). Dial 2·4·3 and press "Open!".     */
/* ------------------------------------------------------------------ */

const CORRECT = [2, 4, 3];

function ShackleSvg() {
  return (
    <svg viewBox="0 0 120 100" className="block w-full" aria-hidden>
      <path
        d="M22 96 L22 44 Q22 12 60 12 Q98 12 98 44 L98 96"
        fill="none"
        stroke="#3B2E5A"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M22 96 L22 44 Q22 12 60 12 Q98 12 98 44 L98 96"
        fill="none"
        stroke="#C7C3D4"
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
  );
}

function OwlSvg() {
  return (
    <svg viewBox="0 0 80 88" className="block h-full w-full" aria-hidden>
      {/* ear tufts */}
      <path d="M18 18 L24 4 L32 14 Z" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M62 18 L56 4 L48 14 Z" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      {/* body */}
      <circle cx="40" cy="38" r="28" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* big white eyes */}
      <circle cx="30" cy="34" r="10" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="50" cy="34" r="10" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="30" cy="34" r="4.2" fill="#3B2E5A" />
      <circle cx="31.4" cy="32.6" r="1.4" fill="#FAFAFA" />
      <circle cx="50" cy="34" r="4.2" fill="#3B2E5A" />
      <circle cx="51.4" cy="32.6" r="1.4" fill="#FAFAFA" />
      {/* small yellow beak */}
      <path d="M40 44 L44.5 50 L35.5 50 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      {/* two legs + feet */}
      <line x1="32" y1="66" x2="32" y2="79" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="48" y1="66" x2="48" y2="79" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="27" y1="79" x2="37" y2="79" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="43" y1="79" x2="53" y2="79" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function SpiderSvg() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      {/* four legs per side */}
      <path d="M28 36 Q14 28 8 16" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M26 44 Q8 42 4 30" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M26 52 Q10 58 6 68" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M30 58 Q20 68 16 76" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M52 36 Q66 28 72 16" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M54 44 Q72 42 76 30" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M54 52 Q70 58 74 68" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M50 58 Q60 68 64 76" fill="none" stroke="#3B2E5A" strokeWidth="3.5" strokeLinecap="round" />
      {/* body + head */}
      <circle cx="40" cy="46" r="15" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="4.5" />
      <circle cx="40" cy="25" r="9" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="36.5" cy="23" r="2.6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.6" />
      <circle cx="43.5" cy="23" r="2.6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="1.6" />
      <circle cx="36.5" cy="23.4" r="1.1" fill="#3B2E5A" />
      <circle cx="43.5" cy="23.4" r="1.1" fill="#3B2E5A" />
      <path d="M34 51 Q40 56 46 51" fill="none" stroke="#FAFAFA" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const RAINBOW_COLORS = ["#FF6B81", "#FF8C42", "#FFD154", "#4CAF50", "#1EC8CF", "#6C4AB6", "#9C7BD8"];

function RainbowSvg() {
  return (
    <svg viewBox="0 0 90 52" className="block h-full w-full" aria-hidden>
      {RAINBOW_COLORS.map((c, i) => {
        const r = 40 - i * 5;
        const x1 = 45 - r;
        const x2 = 45 + r;
        return <path key={c} d={`M${x1} 46 A${r} ${r} 0 0 1 ${x2} 46`} fill="none" stroke={c} strokeWidth="3.5" />;
      })}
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

const CLUES: Array<{ id: string; fa: string; en: string; Art: ComponentType }> = [
  { id: "owl", fa: "پاهای جغد", en: "Owl's legs", Art: OwlSvg },
  { id: "spider", fa: "پاهای عنکبوت ÷ ۲", en: "Spider legs ÷ 2", Art: SpiderSvg },
  { id: "rainbow", fa: "رنگین‌کمان − ۴", en: "Rainbow − 4", Art: RainbowSvg },
];

export default function Level122({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [digits, setDigits] = useState<number[]>([5, 1, 8]);
  const [touched, setTouched] = useState<boolean[]>([false, false, false]);
  const [open, setOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const touchedRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const turnDial = useCallback(
    (i: number, dir: 1 | -1) => {
      if (solved || busy || open) return;
      sfx.click();
      setDigits((prev) => {
        const n = [...prev];
        n[i] = ((n[i] - 1 + dir + 9) % 9) + 1;
        return n;
      });
      const nt = [...touched];
      nt[i] = true;
      setTouched(nt);
      if (!touchedRef.current && nt.every(Boolean)) {
        touchedRef.current = true;
        onProgress(0.5);
      }
    },
    [solved, busy, open, touched, onProgress]
  );

  const check = useCallback(() => {
    if (solved || busy || open) return;
    if (digits[0] === CORRECT[0] && digits[1] === CORRECT[1] && digits[2] === CORRECT[2]) {
      setBusy(true);
      setOpen(true);
      sfx.unlock();
      sfx.fanfare();
      onProgress(0.95);
      timers.current.push(setTimeout(finish, 1400));
    } else {
      setShake(true);
      sfx.fail();
      onMistake({
        fa: "قفل باز نشد؛ کارت‌های راهنما را دقیق بشمار!",
        en: "The lock won't open; count the clue cards carefully!",
      });
      timers.current.push(setTimeout(() => setShake(false), 550));
    }
  }, [solved, busy, open, digits, onProgress, onMistake, finish]);

  return (
    <Scene bg="linear-gradient(180deg,#EFE9F7 0%,#F3F0FA 100%)">
      {/* padlock with three dials */}
      <div className="absolute left-[5%] top-[16%] w-[44%]">
        <div className="relative" style={{ animation: shake ? "shake-hard .5s ease-in-out" : undefined }}>
          {/* shackle — rotates open on success */}
          <div
            className="relative z-0 mx-auto w-[70%]"
            style={{
              transform: open ? "rotate(-28deg) translateY(-6px)" : "none",
              transformOrigin: "82% 100%",
              transition: "transform .5s ease",
            }}
          >
            <ShackleSvg />
          </div>
          {/* body */}
          <div
            className="relative z-10 -mt-[9%] rounded-2xl border-[5px] border-[#3B2E5A] bg-[#FFD154] p-2"
            style={{ animation: open ? "glow 1.2s ease-in-out" : undefined }}
          >
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => turnDial(i, 1)}
                    aria-label={lang === "fa" ? `ستون ${num(i + 1, lang)} بالا` : `dial ${i + 1} up`}
                    className="btn-chunky flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#3B2E5A] bg-white"
                  >
                    <ChevronUp size={17} strokeWidth={3} className="text-[#3B2E5A]" />
                  </button>
                  <div className="w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white py-1 text-center text-2xl font-black leading-none text-[#3B2E5A]">
                    {num(digits[i], lang)}
                  </div>
                  <button
                    type="button"
                    onClick={() => turnDial(i, -1)}
                    aria-label={lang === "fa" ? `ستون ${num(i + 1, lang)} پایین` : `dial ${i + 1} down`}
                    className="btn-chunky flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#3B2E5A] bg-white"
                  >
                    <ChevronDown size={17} strokeWidth={3} className="text-[#3B2E5A]" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          {/* confetti hearts on success */}
          {open &&
            [
              { l: "-12%", b: "60%" },
              { l: "44%", b: "82%" },
              { l: "92%", b: "58%" },
            ].map((p, i) => (
              <div
                key={i}
                className="pointer-events-none absolute z-30"
                style={{ left: p.l, bottom: p.b, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
                aria-hidden
              >
                <HeartSvg className="w-6" />
              </div>
            ))}
        </div>
      </div>

      {/* clue cards */}
      <div className="absolute right-[4%] top-[10%] z-20 flex w-[46%] flex-col gap-2">
        {CLUES.map(({ id, fa, en, Art }) => (
          <Pulse key={id} active={hintPulse > 0 && !solved && !open}>
            <div className="flex items-center gap-2 rounded-2xl border-[3px] border-[#3B2E5A] bg-white p-2">
              <div className="h-14 w-12 shrink-0">
                <Art />
              </div>
              <span className="text-xs font-black text-[#3B2E5A]">{lang === "fa" ? fa : en}</span>
            </div>
          </Pulse>
        ))}
      </div>

      {/* check button */}
      <button
        type="button"
        onClick={check}
        aria-label={lang === "fa" ? "باز کن" : "Open!"}
        className="absolute bottom-[3.5%] left-1/2 z-30 -translate-x-1/2 rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154] px-6 py-2.5 font-extrabold text-[#3B2E5A] shadow-[0_6px_0_rgba(59,46,90,0.35)] transition-transform active:translate-y-1"
      >
        {lang === "fa" ? "باز کن" : "Open!"}
      </button>
    </Scene>
  );
}
