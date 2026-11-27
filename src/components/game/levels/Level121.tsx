"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 121 — Fill Precisely: hold the big pink button to pour water  */
/* into the glass and release inside the 60–75% target zone. Too       */
/* little drains away, too much overflows. A goldfish swims in once    */
/* the water passes a quarter of the glass.                            */
/* ------------------------------------------------------------------ */

function DropSvg({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 16 20" className={className} style={style} aria-hidden>
      <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#4FA3E0" stroke="#3B2E5A" strokeWidth="2" />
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

function SparkleSvg({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 2 L14 9.5 L21.5 12 L14 14.5 L12 22 L10 14.5 L2.5 12 L10 9.5 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FaucetSvg() {
  return (
    <svg viewBox="0 0 140 70" className="block w-full" aria-hidden>
      {/* pipe */}
      <rect x="10" y="10" width="88" height="22" rx="11" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="24" cy="21" r="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* connector down to the spout */}
      <rect x="80" y="26" width="22" height="28" rx="8" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      {/* spout */}
      <rect x="70" y="48" width="42" height="14" rx="7" fill="#B9B4C7" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="82" y="56" width="18" height="5" rx="2.5" fill="#3B2E5A" />
    </svg>
  );
}

function FishSvg() {
  return (
    <svg viewBox="0 0 60 40" className="block w-full" aria-hidden>
      <path d="M42 20 L57 9 L57 31 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="27" cy="20" r="15" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.5" />
      <ellipse cx="27" cy="25" rx="6" ry="3.6" fill="#FFB077" stroke="#3B2E5A" strokeWidth="2.2" />
      <circle cx="19" cy="15" r="2.8" fill="#3B2E5A" />
      <circle cx="19.9" cy="14.1" r="1" fill="#FAFAFA" />
      <path d="M13 22 Q16 25 19 23" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function WaveStrip() {
  return (
    <svg viewBox="0 0 96 12" preserveAspectRatio="none" className="absolute left-0 top-0 block h-[10px] w-full" aria-hidden>
      <path
        d="M0 12 L0 8 Q6 0 12 8 T24 8 T36 8 T48 8 T60 8 T72 8 T84 8 T96 8 L96 12 Z"
        fill="#4FA3E0"
      />
    </svg>
  );
}

export default function Level121({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [level, setLevel] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const [shake, setShake] = useState(false);
  const levelRef = useRef(0);
  const pouringRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickRef = useRef(0);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (intervalRef.current) clearInterval(intervalRef.current);
    },
    []
  );

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const stopPour = useCallback(() => {
    pouringRef.current = false;
    setPouring(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const drainToZero = useCallback((afterMs: number, thenUnbusy: boolean) => {
    timers.current.push(
      setTimeout(() => {
        levelRef.current = 0;
        setLevel(0);
        if (thenUnbusy) setBusy(false);
      }, afterMs)
    );
  }, []);

  const doOverflow = useCallback(() => {
    setBusy(true);
    setOverflowing(true);
    setShake(true);
    sfx.fail();
    onMistake({ fa: "سرریز شد! آرام‌تر بگیر.", en: "Overflow! Ease off earlier." });
    timers.current.push(setTimeout(() => setShake(false), 550));
    timers.current.push(
      setTimeout(() => {
        setOverflowing(false);
        levelRef.current = 0;
        setLevel(0);
        setBusy(false);
      }, 800)
    );
  }, [onMistake]);

  const startPour = useCallback(() => {
    if (solved || busy || pouringRef.current || won) return;
    pouringRef.current = true;
    setPouring(true);
    tickRef.current = 0;
    intervalRef.current = setInterval(() => {
      const nv = Math.min(100, levelRef.current + 0.85);
      levelRef.current = nv;
      setLevel(nv);
      if (tickRef.current % 5 === 0) onProgress(Math.min(0.85, (nv / 100) * 0.85));
      tickRef.current += 1;
      if (nv >= 100) {
        stopPour();
        doOverflow();
      }
    }, 50);
  }, [solved, busy, won, onProgress, stopPour, doOverflow]);

  const release = useCallback(() => {
    if (!pouringRef.current) return;
    stopPour();
    const lv = levelRef.current;
    if (lv > 75) {
      doOverflow();
      return;
    }
    if (lv >= 60) {
      setBusy(true);
      setWon(true);
      sfx.cheer();
      sfx.sparkle();
      onProgress(0.95);
      timers.current.push(setTimeout(finish, 1200));
      return;
    }
    /* too little */
    setBusy(true);
    sfx.boing();
    onMistake({ fa: "کم بود! دوباره پر کن.", en: "Too little! Fill it up again." });
    drainToZero(400, true);
  }, [stopPour, doOverflow, onProgress, onMistake, finish, drainToZero]);

  const hintOn = hintPulse > 0 && !solved && !won;

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FAFAFA 60%,#DFF3E1 100%)">
      {/* faucet */}
      <div className="pointer-events-none absolute left-1/2 top-[3%] w-[34%] -translate-x-1/2" aria-hidden>
        <FaucetSvg />
        {pouring && (
          <DropSvg
            className="absolute w-[10%]"
            style={{ left: "60%", top: "82%", animation: "drop-fall .5s linear infinite" }}
          />
        )}
      </div>

      {/* glass */}
      <div className="absolute left-1/2 top-[24%] h-[50%] w-[38%] -translate-x-1/2">
        {/* live percentage */}
        <div className="absolute inset-x-0 -top-8 text-center text-xl font-black text-[#3B2E5A]" aria-hidden>
          {num(Math.round(level), lang)}٪
        </div>
        <div
          className="relative h-full w-full overflow-hidden rounded-b-[2rem] rounded-t-lg border-4 border-[#3B2E5A] bg-white/40"
          style={{ animation: shake ? "shake-hard .5s ease-in-out" : undefined }}
        >
          {/* target zone */}
          <div className="absolute inset-x-0 bottom-[60%] h-[15%]">
            <Pulse active={hintOn} className="h-full w-full">
              <div className="absolute inset-0" style={{ background: "rgba(76,175,80,0.18)" }} />
              <div className="absolute inset-x-0 top-0 border-t-[3px] border-dashed border-[#4CAF50]" />
              <div className="absolute inset-x-0 bottom-0 border-t-[3px] border-dashed border-[#4CAF50]" />
              <span
                className="absolute start-1 text-[10px] font-black text-[#4CAF50]"
                style={{ bottom: "calc(100% + 2px)" }}
                aria-hidden
              >
                {num(75, lang)}
              </span>
              <span
                className="absolute start-1 text-[10px] font-black text-[#4CAF50]"
                style={{ bottom: "-20px" }}
                aria-hidden
              >
                {num(60, lang)}
              </span>
            </Pulse>
          </div>
          {/* water */}
          <div
            className="absolute inset-x-0 bottom-0 bg-[#4FA3E0]"
            style={{ height: `${level}%`, transition: "height .12s linear" }}
          >
            <WaveStrip />
            {level > 25 && (
              <div
                className="absolute bottom-[10%] left-[16%] w-[42%]"
                style={{ animation: won ? "bob .8s ease-in-out infinite" : "breathe 1.6s ease-in-out infinite" }}
              >
                <FishSvg />
              </div>
            )}
          </div>
        </div>
        {/* success sparkles around the rim */}
        {won &&
          [
            { style: { top: "-8%", left: "-14%" } },
            { style: { top: "-14%", left: "46%" } },
            { style: { top: "-6%", left: "100%" } },
          ].map((p, i) => (
            <SparkleSvg
              key={i}
              className="absolute z-30 w-4"
              style={{ ...p.style, animation: `star-pop .6s ${i * 0.1}s ease-out both` }}
            />
          ))}
      </div>

      {/* overflow side drops */}
      {overflowing &&
        (["left", "right"] as const).map((side) => (
          <div key={side} className={`pointer-events-none absolute bottom-[26%] z-20 w-[6%] ${side === "left" ? "left-[27%]" : "right-[27%]"}`} aria-hidden>
            {[0, 1, 2].map((i) => (
              <DropSvg
                key={i}
                className="w-full"
                style={{ animation: `drop-fall .7s ${i * 0.14}s linear infinite` }}
              />
            ))}
          </div>
        ))}

      {/* celebration hearts */}
      {won &&
        [
          { l: "27%", b: "62%" },
          { l: "40%", b: "72%" },
          { l: "55%", b: "66%" },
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

      {/* big hold button */}
      <button
        type="button"
        onPointerDown={startPour}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={lang === "fa" ? "نگه دار تا آب بریزد" : "hold to pour"}
        className="absolute bottom-[4%] left-1/2 aspect-square w-[30%] -translate-x-1/2 select-none rounded-full border-[5px] border-[#3B2E5A] bg-[#FF6B81] text-lg font-extrabold text-white shadow-[0_6px_0_rgba(59,46,90,0.35)] transition-transform active:translate-y-1"
        style={{ touchAction: "none" }}
      >
        {lang === "fa" ? "نگه دار!" : "Hold!"}
      </button>
    </Scene>
  );
}
