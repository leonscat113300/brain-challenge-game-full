"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 104 — Night Vision (Logic)                                    */
/* FIRST select the owl, THEN tap the wall switch to turn the lights   */
/* off: the room goes dark, the owl's big eyes glow and the other      */
/* animals fall asleep. Any other order triggers a gentle mistake.     */
/* ------------------------------------------------------------------ */

type Animal = "owl" | "chicken" | "rabbit";
type Outcome = "win" | "wrong" | "empty" | null;

function OwlSvg({ variant }: { variant: "full" | "glow-eyes" }) {
  const eyesOnly = variant === "glow-eyes";
  return (
    <svg viewBox="0 0 140 150" className="h-auto w-full" aria-hidden>
      {!eyesOnly && (
        <>
          {/* ear tufts */}
          <path d="M34 34 Q28 12 48 20 Q44 30 42 36 Z" fill="#8D6FCB" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M106 34 Q112 12 92 20 Q96 30 98 36 Z" fill="#8D6FCB" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          {/* wings */}
          <path d="M18 70 Q8 96 22 118 Q34 108 36 84 Z" fill="#7C5FBB" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M122 70 Q132 96 118 118 Q106 108 104 84 Z" fill="#7C5FBB" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          {/* feet */}
          <path d="M52 136 L52 144 M46 144 L58 144 M88 136 L88 144 M82 144 L94 144" stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" />
          {/* body */}
          <ellipse cx="70" cy="82" rx="54" ry="56" fill="#8D6FCB" stroke="#3B2E5A" strokeWidth="4.5" />
          {/* belly */}
          <ellipse cx="70" cy="98" rx="34" ry="32" fill="#B79BE0" />
          <path d="M56 92 Q64 100 72 92 Q80 100 88 92" fill="none" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.45" />
          <path d="M56 108 Q64 116 72 108 Q80 116 88 108" fill="none" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.45" />
          {/* beak */}
          <path d="M62 80 L70 92 L78 80 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
        </>
      )}
      {/* big round eyes — glowing in the dark */}
      <g style={eyesOnly ? { animation: "glow 1.2s ease-in-out infinite" } : undefined}>
        <circle cx="48" cy="62" r="21" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
        <circle cx="92" cy="62" r="21" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
        <circle cx="48" cy="62" r="9" fill="#3B2E5A" />
        <circle cx="92" cy="62" r="9" fill="#3B2E5A" />
        <circle cx="51" cy="58.5" r="3" fill="#FAFAFA" />
        <circle cx="95" cy="58.5" r="3" fill="#FAFAFA" />
      </g>
    </svg>
  );
}

function ChickenSvg({ variant }: { variant: "full" | "scared" }) {
  const eyesOnly = variant === "scared";
  return (
    <svg viewBox="0 0 120 140" className="h-auto w-full" aria-hidden>
      {!eyesOnly && (
        <>
          {/* comb */}
          <path d="M46 24 Q44 8 54 14 Q56 4 64 12 Q72 6 72 20 Q60 16 46 24 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          {/* beak */}
          <path d="M40 50 L20 58 L40 64 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
          {/* tail feathers */}
          <path d="M96 66 Q120 50 112 84 Q106 78 98 80 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" strokeLinejoin="round" />
          {/* feet */}
          <path d="M48 122 L48 132 M42 132 L54 132 M74 122 L74 132 M68 132 L80 132" stroke="#3B2E5A" strokeWidth="3.6" strokeLinecap="round" />
          {/* body */}
          <ellipse cx="60" cy="84" rx="42" ry="40" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
          {/* wing */}
          <path d="M60 78 Q80 74 84 92 Q70 100 58 92 Z" fill="#EDE6DA" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
          {/* blush */}
          <circle cx="38" cy="60" r="4.5" fill="#FF9FB2" opacity="0.85" />
        </>
      )}
      {/* eyes — same centers in both variants so overlays align */}
      {variant === "scared" ? (
        <>
          <circle cx="48" cy="52" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="72" cy="52" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="48" cy="52" r="4" fill="#3B2E5A" />
          <circle cx="72" cy="52" r="4" fill="#3B2E5A" />
        </>
      ) : (
        <>
          <circle cx="48" cy="52" r="5.5" fill="#3B2E5A" />
          <circle cx="72" cy="52" r="5.5" fill="#3B2E5A" />
          <circle cx="50" cy="50" r="1.6" fill="#FAFAFA" />
          <circle cx="74" cy="50" r="1.6" fill="#FAFAFA" />
        </>
      )}
    </svg>
  );
}

function RabbitSvg({ variant }: { variant: "full" | "scared" }) {
  const eyesOnly = variant === "scared";
  return (
    <svg viewBox="0 0 120 150" className="h-auto w-full" aria-hidden>
      {!eyesOnly && (
        <>
          {/* long ears */}
          <ellipse cx="44" cy="28" rx="12" ry="28" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="3.8" transform="rotate(-10 44 28)" />
          <ellipse cx="44" cy="30" rx="5.5" ry="18" fill="#FFB6C1" transform="rotate(-10 44 28)" />
          <ellipse cx="76" cy="28" rx="12" ry="28" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="3.8" transform="rotate(10 76 28)" />
          <ellipse cx="76" cy="30" rx="5.5" ry="18" fill="#FFB6C1" transform="rotate(10 76 28)" />
          {/* feet */}
          <ellipse cx="42" cy="140" rx="16" ry="8" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="3.2" />
          <ellipse cx="78" cy="140" rx="16" ry="8" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="3.2" />
          {/* body */}
          <ellipse cx="60" cy="106" rx="38" ry="34" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="4.5" />
          {/* head */}
          <circle cx="60" cy="66" r="30" fill="#E3E3EA" stroke="#3B2E5A" strokeWidth="4.5" />
          {/* nose + whiskers */}
          <circle cx="60" cy="72" r="3.4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
          <path d="M30 70 L44 72 M30 78 L44 76 M90 70 L76 72 M90 78 L76 76" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
          {/* blush */}
          <circle cx="42" cy="80" r="4.5" fill="#FF9FB2" opacity="0.85" />
          <circle cx="78" cy="80" r="4.5" fill="#FF9FB2" opacity="0.85" />
        </>
      )}
      {/* eyes — same centers in both variants so overlays align */}
      {variant === "scared" ? (
        <>
          <circle cx="48" cy="62" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="72" cy="62" r="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="48" cy="62" r="4" fill="#3B2E5A" />
          <circle cx="72" cy="62" r="4" fill="#3B2E5A" />
        </>
      ) : (
        <>
          <circle cx="48" cy="62" r="6" fill="#3B2E5A" />
          <circle cx="72" cy="62" r="6" fill="#3B2E5A" />
          <circle cx="50" cy="59.5" r="2" fill="#FAFAFA" />
          <circle cx="74" cy="59.5" r="2" fill="#FAFAFA" />
        </>
      )}
    </svg>
  );
}

function SwitchSvg({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 80 110" className="h-auto w-full" aria-hidden>
      <rect x="8" y="10" width="64" height="90" rx="12" fill="#FAF3E0" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="18" cy="22" r="2.6" fill="#3B2E5A" />
      <circle cx="62" cy="22" r="2.6" fill="#3B2E5A" />
      <circle cx="18" cy="88" r="2.6" fill="#3B2E5A" />
      <circle cx="62" cy="88" r="2.6" fill="#3B2E5A" />
      <rect x="24" y="28" width="32" height="52" rx="8" fill={on ? "#FFD154" : "#6C4AB6"} stroke="#3B2E5A" strokeWidth="3.6" />
      <g style={{ transform: on ? "translateY(0px)" : "translateY(18px)", transition: "transform 0.25s ease" }}>
        <rect x="28" y="34" width="24" height="18" rx="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      </g>
    </svg>
  );
}

export default function Level104({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [selected, setSelected] = useState<Animal | null>(null);
  const [lightOn, setLightOn] = useState(true);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const solvedRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const dark = !lightOn;

  const tapOwl = useCallback(() => {
    if (solved || !lightOn) return;
    setSelected("owl");
    sfx.sparkle();
    onProgress(0.4);
  }, [solved, lightOn, onProgress]);

  const tapChicken = useCallback(() => {
    if (solved || !lightOn) return;
    setSelected("chicken");
    sfx.click();
  }, [solved, lightOn]);

  const tapRabbit = useCallback(() => {
    if (solved || !lightOn) return;
    setSelected("rabbit");
    sfx.click();
  }, [solved, lightOn]);

  const flipSwitch = useCallback(() => {
    if (solved || !lightOn) return;
    sfx.click();
    if (selected === "owl") {
      /* correct: owl eyes glow in the dark → win */
      solvedRef.current = true;
      setOutcome("win");
      setLightOn(false);
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.chime(), 500));
      timers.current.push(setTimeout(() => sfx.cheer(), 1000));
      timers.current.push(setTimeout(onSolved, 1800));
    } else if (selected) {
      /* wrong animal: nothing glows, scared face, lights come back */
      setOutcome("wrong");
      setLightOn(false);
      timers.current.push(
        setTimeout(() => {
          setLightOn(true);
          setOutcome(null);
          setSelected(null);
          sfx.fail();
          onMistake({
            fa: "در تاریکی هیچ چیزی نمی‌درخشد؛ حیوان دیگری را انتخاب کن!",
            en: "Nothing glows in the dark; pick another animal!",
          });
        }, 1200)
      );
    } else {
      /* no selection: remind the player of the order */
      setOutcome("empty");
      setLightOn(false);
      timers.current.push(
        setTimeout(() => {
          setLightOn(true);
          setOutcome(null);
          sfx.fail();
          onMistake({
            fa: "اول حیوان درست را انتخاب کن، بعد چراغ را خاموش کن!",
            en: "First pick the right animal, then switch off the light!",
          });
        }, 1000)
      );
    }
  }, [solved, lightOn, selected, onProgress, onMistake, onSolved]);

  return (
    <Scene bg="linear-gradient(180deg,#FFE9C8 0%,#FFD9A0 68%,#E8CB96 68%,#D9B87E 100%)">
      {/* window — shows a moon once the room is dark */}
      <div className="pointer-events-none absolute left-[6%] top-[6%] w-[18%]">
        <svg viewBox="0 0 120 110" className="h-auto w-full" aria-hidden>
          <rect x="6" y="6" width="108" height="98" rx="12" fill={lightOn ? "#A8DFE8" : "#3A2B6E"} stroke="#3B2E5A" strokeWidth="4" />
          <path d="M60 6 V104 M6 55 H114" stroke="#3B2E5A" strokeWidth="4" />
          {lightOn && (
            <>
              <circle cx="86" cy="30" r="11" fill="#FFD154" />
              <path d="M22 84 Q36 72 48 80 Q60 70 74 78 Q88 72 98 78" fill="none" stroke="#7FC6DB" strokeWidth="4" strokeLinecap="round" />
            </>
          )}
        </svg>
        {!lightOn && (
          <div className="absolute inset-0 z-40">
            <svg viewBox="0 0 120 110" className="h-full w-full" aria-hidden>
              <circle cx="86" cy="30" r="11" fill="#FFD154" style={{ animation: "glow 1.6s ease-in-out infinite" }} />
              <circle cx="34" cy="78" r="2.4" fill="#FAFAFA" opacity="0.9" />
              <circle cx="46" cy="66" r="1.8" fill="#FAFAFA" opacity="0.8" />
              <circle cx="98" cy="84" r="1.8" fill="#FAFAFA" opacity="0.8" />
            </svg>
          </div>
        )}
      </div>

      {/* darkness overlay (crossfades over everything) */}
      <div
        className="pointer-events-none absolute inset-0 z-30"
        style={{
          background: "linear-gradient(180deg,#2A1D50 0%,#33205E 100%)",
          opacity: dark ? 1 : 0,
          transition: "opacity 0.8s ease",
        }}
        aria-hidden
      />

      {/* OWL (correct answer) */}
      <div className="absolute bottom-[4%] left-[3%] w-[27%]">
        <Pulse active={hintPulse > 0 && !solved}>
          <div style={{ animation: "breathe 2.8s ease-in-out infinite" }}>
            <button type="button" onClick={tapOwl} aria-label={lang === "fa" ? "جغد" : "owl"} className="block w-full cursor-pointer">
              <OwlSvg variant="full" />
            </button>
          </div>
        </Pulse>
        {selected === "owl" && lightOn && (
          <div
            className="pointer-events-none absolute -inset-2 z-20"
            style={{ border: "4px dashed #FFD154", borderRadius: "9999px", animation: "pulse-ring 1.4s ease-in-out infinite" }}
            aria-hidden
          />
        )}
        {dark && selected === "owl" && (
          <div className="pointer-events-none absolute inset-0 z-40">
            <OwlSvg variant="glow-eyes" />
          </div>
        )}
      </div>

      {/* CHICKEN (wrong) */}
      <div className="absolute bottom-[4%] left-[36%] w-[22%]">
        <div style={{ animation: "breathe 2.4s ease-in-out infinite" }}>
          <button type="button" onClick={tapChicken} aria-label={lang === "fa" ? "مرغ" : "chicken"} className="block w-full cursor-pointer">
            <ChickenSvg variant="full" />
          </button>
        </div>
        {selected === "chicken" && lightOn && (
          <div
            className="pointer-events-none absolute -inset-2 z-20"
            style={{ border: "4px dashed #1EC8CF", borderRadius: "9999px", animation: "pulse-ring 1.4s ease-in-out infinite" }}
            aria-hidden
          />
        )}
        {dark && outcome === "wrong" && selected === "chicken" && (
          <div className="pointer-events-none absolute inset-0 z-40">
            <ChickenSvg variant="scared" />
          </div>
        )}
        {dark && outcome === "win" && (
          <div className="pointer-events-none absolute -top-[14%] right-[-6%] z-40 flex items-end gap-1" aria-hidden>
            <span className="text-xl font-black text-white" style={{ animation: "bob 1.6s ease-in-out infinite" }}>
              z
            </span>
            <span className="text-3xl font-black text-white" style={{ animation: "bob 1.6s 0.3s ease-in-out infinite" }}>
              Z
            </span>
          </div>
        )}
      </div>

      {/* RABBIT (wrong) */}
      <div className="absolute bottom-[4%] right-[2%] w-[24%]">
        <div style={{ animation: "breathe 3.1s ease-in-out infinite" }}>
          <button type="button" onClick={tapRabbit} aria-label={lang === "fa" ? "خرگوش" : "rabbit"} className="block w-full cursor-pointer">
            <RabbitSvg variant="full" />
          </button>
        </div>
        {selected === "rabbit" && lightOn && (
          <div
            className="pointer-events-none absolute -inset-2 z-20"
            style={{ border: "4px dashed #1EC8CF", borderRadius: "9999px", animation: "pulse-ring 1.4s ease-in-out infinite" }}
            aria-hidden
          />
        )}
        {dark && outcome === "wrong" && selected === "rabbit" && (
          <div className="pointer-events-none absolute inset-0 z-40">
            <RabbitSvg variant="scared" />
          </div>
        )}
        {dark && outcome === "win" && (
          <div className="pointer-events-none absolute -top-[16%] right-[-6%] z-40 flex items-end gap-1" aria-hidden>
            <span className="text-xl font-black text-white" style={{ animation: "bob 1.6s 0.15s ease-in-out infinite" }}>
              z
            </span>
            <span className="text-3xl font-black text-white" style={{ animation: "bob 1.6s 0.45s ease-in-out infinite" }}>
              Z
            </span>
          </div>
        )}
      </div>

      {/* light switch on the wall (stays visible in the dark) */}
      <div className="absolute right-[5%] top-[20%] z-40 w-[11%]">
        <button type="button" onClick={flipSwitch} aria-label={lang === "fa" ? "کلید چراغ" : "light switch"} className="block w-full cursor-pointer">
          <SwitchSvg on={lightOn} />
        </button>
      </div>
    </Scene>
  );
}
