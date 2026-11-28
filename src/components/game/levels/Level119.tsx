"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";
import { Check } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Level 119 — The Busy Elevator: deliver each queued passenger to     */
/* their floor. Press the matching big floor button; the elevator car  */
/* travels there, the passenger pops with joy. Wrong floor shakes the  */
/* car. All four delivered → doors slide open with hearts.             */
/* ------------------------------------------------------------------ */

function TurtleArt() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden>
      <rect x="14" y="40" width="9" height="10" rx="4" fill="#57B257" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="34" y="40" width="9" height="10" rx="4" fill="#57B257" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M8 42 A22 22 0 0 1 52 42 Z" fill="#57B257" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M18 34 Q22 28 27 32 M30 30 Q35 25 40 31" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="53" cy="45" r="7" fill="#57B257" stroke="#3B2E5A" strokeWidth="3.4" />
      <circle cx="55.5" cy="43" r="1.8" fill="#3B2E5A" />
      <circle cx="56.1" cy="42.4" r="0.7" fill="#FAFAFA" />
      <path d="M52 48 Q54 50 56.5 48.5" fill="none" stroke="#3B2E5A" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function CatArt() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden>
      <path d="M14 24 L18 7 L28 17 Z" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M46 24 L42 7 L32 17 Z" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M18.5 16.5 L20.5 11 L24.5 15.5 Z" fill="#FF9FB2" />
      <path d="M41.5 16.5 L39.5 11 L35.5 15.5 Z" fill="#FF9FB2" />
      <circle cx="30" cy="34" r="17" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="24" cy="31" r="2.6" fill="#3B2E5A" />
      <circle cx="24.8" cy="30.2" r="0.9" fill="#FAFAFA" />
      <circle cx="36" cy="31" r="2.6" fill="#3B2E5A" />
      <circle cx="36.8" cy="30.2" r="0.9" fill="#FAFAFA" />
      <path d="M28.5 38 Q30 40 31.5 38" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M30 36.5 L30 38.5" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 38.5 L27.5 40.5 M30 38.5 L32.5 40.5" fill="none" stroke="#3B2E5A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10 34 L18 35 M10 40 L18 39 M50 34 L42 35 M50 40 L42 39" stroke="#3B2E5A" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function RabbitArt() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden>
      <ellipse cx="21" cy="14" rx="6.5" ry="13" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="39" cy="14" rx="6.5" ry="13" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="3.4" />
      <ellipse cx="21" cy="15" rx="2.6" ry="8.5" fill="#FAFAFA" />
      <ellipse cx="39" cy="15" rx="2.6" ry="8.5" fill="#FAFAFA" />
      <circle cx="30" cy="38" r="15" fill="#FF9FB2" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="24.5" cy="35" r="2.6" fill="#3B2E5A" />
      <circle cx="25.3" cy="34.2" r="0.9" fill="#FAFAFA" />
      <circle cx="35.5" cy="35" r="2.6" fill="#3B2E5A" />
      <circle cx="36.3" cy="34.2" r="0.9" fill="#FAFAFA" />
      <path d="M28.5 41 Q30 43 31.5 41" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="30" cy="39.5" r="1.8" fill="#FF6B81" />
      <circle cx="19" cy="42" r="3" fill="#FFD1D1" opacity="0.9" />
      <circle cx="41" cy="42" r="3" fill="#FFD1D1" opacity="0.9" />
    </svg>
  );
}

function BirdArt() {
  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden>
      <path d="M14 34 L4 28 L7 40 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="31" cy="33" r="16" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="28" cy="38" rx="8" ry="7" fill="#FAFAFA" opacity="0.85" />
      <path d="M45 30 L57 34 L45 38 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
      <ellipse cx="25" cy="33" rx="7" ry="5" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-18 25 33)" />
      <circle cx="36" cy="28" r="2.8" fill="#3B2E5A" />
      <circle cx="36.9" cy="27.1" r="1" fill="#FAFAFA" />
      <rect x="24" y="48" width="4" height="7" rx="2" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.4" />
      <rect x="33" y="48" width="4" height="7" rx="2" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="2.4" />
    </svg>
  );
}

const PASSENGERS: Array<{ id: string; floor: number; fa: string; en: string; Art: ComponentType }> = [
  { id: "turtle", floor: 2, fa: "لاک‌پشت", en: "Turtle", Art: TurtleArt },
  { id: "cat", floor: 1, fa: "گربه", en: "Cat", Art: CatArt },
  { id: "rabbit", floor: 3, fa: "خرگوش", en: "Rabbit", Art: RabbitArt },
  { id: "bird", floor: 4, fa: "پرنده", en: "Bird", Art: BirdArt },
];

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

export default function Level119({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [carFloor, setCarFloor] = useState(1);
  const [activeIdx, setActiveIdx] = useState(0);
  const [delivered, setDelivered] = useState<boolean[]>([false, false, false, false]);
  const [busy, setBusy] = useState(false);
  const [happy, setHappy] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [hearts, setHearts] = useState(false);
  const [wrongBtn, setWrongBtn] = useState<number | null>(null);
  const [carWobble, setCarWobble] = useState(false);
  const [justDelivered, setJustDelivered] = useState<number | null>(null);
  const deliveredRef = useRef<boolean[]>([false, false, false, false]);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const pressFloor = useCallback(
    (n: number) => {
      if (solved || busy || doorsOpen) return;
      const target = PASSENGERS[activeIdx];
      if (n === target.floor) {
        setBusy(true);
        setCarFloor(n);
        sfx.chime();
        timers.current.push(
          setTimeout(() => {
            const nd = [...deliveredRef.current];
            nd[activeIdx] = true;
            deliveredRef.current = nd;
            setDelivered(nd);
            setJustDelivered(activeIdx);
            setHappy(true);
            sfx.pop();
            const count = nd.filter(Boolean).length;
            onProgress((count / 4) * 0.9);
            timers.current.push(setTimeout(() => setJustDelivered(null), 600));
            if (count === 4) {
              timers.current.push(
                setTimeout(() => {
                  setDoorsOpen(true);
                  setHearts(true);
                  sfx.cheer();
                }, 700)
              );
              timers.current.push(setTimeout(finish, 2100));
            } else {
              setActiveIdx((i) => Math.min(3, i + 1));
              setBusy(false);
            }
          }, 800)
        );
      } else {
        setWrongBtn(n);
        setCarWobble(true);
        sfx.fail();
        onMistake({
          fa: `طبقهٔ ${num(n, lang)} مالِ این مسافر نیست!`,
          en: `Floor ${num(n, lang)} is not this passenger's!`,
        });
        timers.current.push(setTimeout(() => setWrongBtn(null), 500));
        timers.current.push(setTimeout(() => setCarWobble(false), 550));
      }
    },
    [solved, busy, doorsOpen, activeIdx, onProgress, onMistake, lang, finish]
  );

  const carY = ((4 - carFloor) / 4) * 100;

  return (
    <Scene bg="linear-gradient(180deg,#E6DFF7 0%,#F3F0FA 100%)">
      {/* building with elevator shaft */}
      <div className="absolute left-[4%] top-[8%] h-[76%] w-[42%] rounded-2xl border-4 border-[#3B2E5A] bg-[#FAFAFA]" aria-hidden>
        <div className="flex h-full w-full flex-col">
          {[0, 1, 2, 3].map((row) => {
            const floorNum = 4 - row;
            return (
              <div key={floorNum} className={`relative flex h-1/4 items-center gap-2 px-2 ${row < 3 ? "border-b-[3px] border-[#E6DFF7]" : ""}`}>
                <span className="flex items-center rounded-full border-2 border-[#3B2E5A] bg-[#E6DFF7] px-2 py-0.5 text-xs font-black text-[#3B2E5A]">
                  {num(floorNum, lang)}
                </span>
                <div className="h-[46%] w-[24%] rounded-lg border-[3px] border-[#3B2E5A] bg-[#BFE7F5]" />
              </div>
            );
          })}
        </div>
        {/* shaft */}
        <div className="absolute right-[7%] top-[3%] h-[94%] w-[32%] rounded-xl border-2 border-dashed border-[#3B2E5A]/60 bg-white/40">
          {/* car */}
          <div
            className="absolute left-[15%] top-0 h-[20%] w-[70%]"
            style={{
              transform: `translateY(${carY}%)`,
              transition: "transform .7s cubic-bezier(.4,0,.2,1)",
            }}
          >
            <div
              className="relative h-full w-full overflow-hidden rounded-xl border-4 border-[#3B2E5A] bg-[#FFD154]"
              style={{
                animation: carWobble ? "wobble .5s ease-in-out" : doorsOpen ? "glow 1.2s ease-in-out" : undefined,
              }}
            >
              {/* door halves */}
              <div
                className="absolute left-0 top-0 h-full w-1/2 border-[3px] border-[#3B2E5A] bg-[#FFC93C]"
                style={{ transform: doorsOpen ? "translateX(-101%)" : "translateX(0)", transition: "transform .5s ease-in-out" }}
              />
              <div
                className="absolute right-0 top-0 h-full w-1/2 border-[3px] border-[#3B2E5A] bg-[#FFC93C]"
                style={{ transform: doorsOpen ? "translateX(101%)" : "translateX(0)", transition: "transform .5s ease-in-out" }}
              />
              {/* cute face */}
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <svg viewBox="0 0 60 30" className="w-[62%]">
                  <circle cx="20" cy="11" r="4" fill="#3B2E5A" />
                  <circle cx="21.2" cy="9.8" r="1.4" fill="#FAFAFA" />
                  <circle cx="40" cy="11" r="4" fill="#3B2E5A" />
                  <circle cx="41.2" cy="9.8" r="1.4" fill="#FAFAFA" />
                  {happy && (
                    <>
                      <circle cx="12" cy="16" r="3" fill="#FF9FB2" opacity="0.85" />
                      <circle cx="48" cy="16" r="3" fill="#FF9FB2" opacity="0.85" />
                    </>
                  )}
                  {happy ? (
                    <path d="M20 18 Q30 27 40 18" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
                  ) : (
                    <path d="M23 19 Q30 23 37 19" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
                  )}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* passenger queue */}
      <div className="absolute right-[4%] top-[10%] z-20 flex w-[46%] flex-col gap-2">
        {PASSENGERS.map(({ id, floor, fa, en, Art }, i) => {
          const isDelivered = delivered[i];
          const isActive = i === activeIdx && !isDelivered;
          return (
            <Pulse key={id} active={hintPulse > 0 && !solved && isActive}>
              <div
                className={`flex items-center gap-2 rounded-2xl border-[3px] border-[#3B2E5A] bg-white p-2 ${
                  isActive ? "ring-4 ring-[#FFD154]" : ""
                } ${isDelivered ? "opacity-55" : ""}`}
                style={{
                  animation: isActive ? "bob 1.2s ease-in-out infinite" : justDelivered === i ? "pop-in .5s ease-in-out" : undefined,
                }}
              >
                <div className="h-11 w-11 shrink-0">
                  <Art />
                </div>
                <span
                  className={`text-xs font-black ${isDelivered ? "text-[#3B2E5A]/60 line-through" : "text-[#3B2E5A]"}`}
                >
                  {lang === "fa" ? fa : en}
                </span>
                <span className="ms-auto flex items-center gap-1">
                  {isDelivered && <Check size={15} strokeWidth={3.5} className="text-[#4CAF50]" />}
                  <span className="rounded-full border-2 border-[#3B2E5A] bg-[#FFD154] px-2 py-0.5 text-xs font-black text-[#3B2E5A]">
                    {num(floor, lang)}
                  </span>
                </span>
              </div>
            </Pulse>
          );
        })}
      </div>

      {/* big floor buttons */}
      <div className="absolute inset-x-0 bottom-[2.5%] z-30 flex justify-center gap-3">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => pressFloor(n)}
            aria-label={lang === "fa" ? `طبقهٔ ${num(n, lang)}` : `floor ${n}`}
            className="btn-chunky flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-[#3B2E5A] bg-white text-lg font-black text-[#3B2E5A]"
            style={{ animation: wrongBtn === n ? "shake-hard .45s ease-in-out" : undefined }}
          >
            {num(n, lang)}
          </button>
        ))}
      </div>

      {/* celebration hearts */}
      {hearts &&
        [
          { l: "24%", b: "52%" },
          { l: "34%", b: "62%" },
          { l: "18%", b: "66%" },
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
