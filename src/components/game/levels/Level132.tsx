"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 132 — The Garden Plumber: rotate the pipe pieces so water can */
/* run from the teal faucet (cell 0,0, spout → east) to the flower pot */
/* (cell 2,2, water enters from the top). Connected when A is horizon- */
/* tal, B is the W+S elbow and C is vertical. Then tap the faucet:     */
/* water flows, the sprout blooms and the level is solved.             */
/* ------------------------------------------------------------------ */

type PieceKey = "A" | "B" | "C" | "D";

function FaucetSvg() {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* spout pointing east */}
      <rect x="58" y="40" width="42" height="22" rx="8" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" />
      <rect x="88" y="35" width="12" height="32" rx="4" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* neck + handle */}
      <rect x="44" y="14" width="12" height="20" rx="5" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="50" cy="13" rx="17" ry="7.5" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="4" />
      {/* body */}
      <rect x="34" y="30" width="32" height="42" rx="10" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* cute face */}
      <circle cx="44" cy="48" r="2.6" fill="#3B2E5A" />
      <circle cx="56" cy="48" r="2.6" fill="#3B2E5A" />
      <path d="M44 56 Q50 61 56 56" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function StraightPipeSvg({ flowing }: { flowing: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* body (openings W ↔ E in base rotation) */}
      <rect x="0" y="32" width="100" height="36" fill="#B8B2C8" stroke="#3B2E5A" strokeWidth="5" />
      {/* water */}
      <rect x="3" y="41" width="94" height="18" rx="6" fill="#1EC8CF" style={{ opacity: flowing ? 1 : 0, transition: "opacity .4s ease" }} />
      {/* flanges */}
      <rect x="0" y="26" width="12" height="48" rx="4" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="3.5" />
      <rect x="88" y="26" width="12" height="48" rx="4" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="3.5" />
    </svg>
  );
}

function ElbowPipeSvg({ flowing }: { flowing: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      {/* base rotation: openings W + S */}
      <path d="M0 50 L20 50 Q50 50 50 80 L50 100" fill="none" stroke="#3B2E5A" strokeWidth="36" strokeLinecap="butt" />
      <path d="M0 50 L20 50 Q50 50 50 80 L50 100" fill="none" stroke="#B8B2C8" strokeWidth="26" strokeLinecap="butt" />
      {/* water */}
      <path
        d="M0 50 L20 50 Q50 50 50 80 L50 100"
        fill="none"
        stroke="#1EC8CF"
        strokeWidth="12"
        strokeLinecap="butt"
        style={{ opacity: flowing ? 1 : 0, transition: "opacity .4s ease" }}
      />
      {/* flanges */}
      <rect x="0" y="26" width="12" height="48" rx="4" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="3.5" />
      <rect x="26" y="88" width="48" height="12" rx="4" fill="#C7C3D4" stroke="#3B2E5A" strokeWidth="3.5" />
    </svg>
  );
}

function PotSvg({ bloomed }: { bloomed: boolean }) {
  return (
    <svg viewBox="0 0 100 110" className="block h-full w-full" aria-hidden>
      {bloomed ? (
        <g
          style={{
            animation: "star-pop .6s ease-out both, glow 1.6s .3s ease-in-out infinite",
            transformOrigin: "50px 66px",
          }}
        >
          {/* stem + leaves */}
          <path d="M50 66 Q47 56 50 44" fill="none" stroke="#4CAF50" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M50 58 Q38 54 36 44 Q47 45 50 52 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M50 52 Q62 48 64 38 Q53 39 50 46 Z" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
          {/* petals + centre */}
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="50" cy="22" rx="8" ry="12" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" transform={`rotate(${a} 50 32)`} />
          ))}
          <circle cx="50" cy="32" r="8.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
        </g>
      ) : (
        <g>
          {/* little sprout */}
          <path d="M50 66 Q50 60 50 55" fill="none" stroke="#4CAF50" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M50 58 Q42 56 40 50 Q48 50 50 55 Z" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M50 56 Q58 54 60 48 Q52 48 50 53 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}
      {/* terracotta pot */}
      <rect x="20" y="66" width="60" height="16" rx="7" fill="#E2725B" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M28 82 L72 82 L64 104 Q63 108 58 108 L42 108 Q37 108 36 104 Z" fill="#D05B41" stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* cute face */}
      <circle cx="44" cy="90" r="2.4" fill="#3B2E5A" />
      <circle cx="56" cy="90" r="2.4" fill="#3B2E5A" />
      <path d="M45 96 Q50 100 55 96" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function DropSvg({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 16 20" className={className} style={style} aria-hidden>
      <path d="M8 1 C8 1 2.5 9 2.5 13 A5.5 5.5 0 0 0 13.5 13 C13.5 9 8 1 8 1 Z" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

function ButterflySvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" className={className} aria-hidden>
      <ellipse cx="12" cy="12" rx="9" ry="11" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-18 12 12)" />
      <ellipse cx="28" cy="12" rx="9" ry="11" fill="#FFB3C1" stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(18 28 12)" />
      <ellipse cx="20" cy="16" rx="3.4" ry="9" fill="#3B2E5A" />
      <path d="M17 7 Q14 3 12 2 M23 7 Q26 3 28 2" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PipeTile({
  rot,
  kind,
  flowing,
  disabled,
  hint,
  lang,
  onTurn,
}: {
  rot: number;
  kind: "straight" | "elbow";
  flowing: boolean;
  disabled: boolean;
  hint: boolean;
  lang: Lang;
  onTurn: () => void;
}) {
  return (
    <Pulse active={hint}>
      <button
        type="button"
        onClick={onTurn}
        disabled={disabled}
        aria-label={lang === "fa" ? "قطعه لوله" : "pipe piece"}
        className="relative block aspect-square w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white/70"
      >
        <div
          className="h-full w-full"
          style={{ transform: `rotate(${rot * 90}deg)`, transition: "transform .3s ease", transformOrigin: "center center" }}
        >
          {kind === "straight" ? <StraightPipeSvg flowing={flowing} /> : <ElbowPipeSvg flowing={flowing} />}
        </div>
      </button>
    </Pulse>
  );
}

export default function Level132({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [rotA, setRotA] = useState(1); // vertical — wrong
  const [rotB, setRotB] = useState(2); // elbow E+N — wrong
  const [rotC, setRotC] = useState(0); // horizontal — wrong
  const [rotD, setRotD] = useState(1); // decoy, free rotation
  const [flowing, setFlowing] = useState(false);
  const [shakeTap, setShakeTap] = useState(false);
  const flowingRef = useRef(false);
  const connectedReportedRef = useRef(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const turn = useCallback(
    (p: PieceKey) => {
      if (solved || flowingRef.current) return;
      sfx.tick();
      const nextA = p === "A" ? (rotA + 1) % 2 : rotA;
      const nextB = p === "B" ? (rotB + 1) % 4 : rotB;
      const nextC = p === "C" ? (rotC + 1) % 2 : rotC;
      if (p === "A") setRotA(nextA);
      else if (p === "B") setRotB(nextB);
      else if (p === "C") setRotC(nextC);
      else setRotD((r) => (r + 1) % 4);
      if (!connectedReportedRef.current && nextA === 0 && nextB === 0 && nextC === 1) {
        connectedReportedRef.current = true;
        onProgress(0.7);
      }
    },
    [solved, rotA, rotB, rotC, onProgress]
  );

  const openTap = useCallback(() => {
    if (solved || flowingRef.current || doneRef.current) return;
    if (rotA === 0 && rotB === 0 && rotC === 1) {
      flowingRef.current = true;
      setFlowing(true);
      sfx.fanfare();
      onProgress(1);
      timers.current.push(
        setTimeout(() => {
          if (!doneRef.current) {
            doneRef.current = true;
            onSolved();
          }
        }, 1400)
      );
    } else {
      setShakeTap(true);
      sfx.fail();
      onMistake({ fa: "لوله‌ها هنوز به هم وصل نیستند!", en: "The pipes aren't connected yet!" });
      timers.current.push(setTimeout(() => setShakeTap(false), 450));
    }
  }, [solved, rotA, rotB, rotC, onMistake, onProgress, onSolved]);

  const frozen = solved || flowing;
  const hintPiece: PieceKey | null =
    hintPulse > 0 && !frozen ? (rotA !== 0 ? "A" : rotB !== 0 ? "B" : rotC !== 1 ? "C" : null) : null;

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#E9F6DB 100%)">
      {/* clouds */}
      <svg viewBox="0 0 120 60" className="absolute left-[6%] top-[2%] w-[18%] opacity-90" aria-hidden>
        <ellipse cx="42" cy="34" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="76" cy="40" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>
      <svg viewBox="0 0 120 60" className="absolute right-[8%] top-[1%] w-[14%] opacity-80" aria-hidden>
        <ellipse cx="42" cy="34" rx="26" ry="16" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
        <ellipse cx="76" cy="40" rx="22" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.4" />
      </svg>

      {/* 3×3 garden board */}
      <div dir="ltr" className="absolute left-1/2 top-[10%] grid w-[80%] -translate-x-1/2 grid-cols-3 gap-[6px]">
        {/* (0,0) faucet */}
        <button
          type="button"
          onClick={openTap}
          disabled={solved || flowing}
          aria-label={lang === "fa" ? "شیر آب" : "tap"}
          className="relative block aspect-square w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white/70"
          style={{ animation: shakeTap ? "shake-hard .4s ease-in-out" : undefined }}
        >
          <div className="flex h-full w-full items-center justify-center p-[8%]">
            <FaucetSvg />
          </div>
        </button>

        {/* (0,1) straight pipe A — start vertical (wrong) */}
        <PipeTile rot={rotA} kind="straight" flowing={flowing} disabled={frozen} hint={hintPiece === "A"} lang={lang} onTurn={() => turn("A")} />

        {/* (0,2) elbow pipe B — start E+N (wrong); correct is W+S (rot 0) */}
        <PipeTile rot={rotB} kind="elbow" flowing={flowing} disabled={frozen} hint={hintPiece === "B"} lang={lang} onTurn={() => turn("B")} />

        {/* (1,0) decoy elbow — never affects the win check */}
        <PipeTile rot={rotD} kind="elbow" flowing={false} disabled={frozen} hint={false} lang={lang} onTurn={() => turn("D")} />

        {/* (1,1) empty tile */}
        <div className="aspect-square w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white/70" />

        {/* (1,2) straight pipe C — start horizontal (wrong) */}
        <PipeTile rot={rotC} kind="straight" flowing={flowing} disabled={frozen} hint={hintPiece === "C"} lang={lang} onTurn={() => turn("C")} />

        {/* (2,0) empty tile */}
        <div className="aspect-square w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white/70" />

        {/* (2,1) empty tile */}
        <div className="aspect-square w-full rounded-xl border-[3px] border-[#3B2E5A] bg-white/70" />

        {/* (2,2) flower pot — water enters from the top */}
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#3B2E5A] bg-white/70">
          {/* water stream falling into the pot */}
          <div
            className="absolute left-1/2 top-0 w-[14%] -translate-x-1/2 rounded-b-full"
            style={{ height: "26%", background: "#1EC8CF", opacity: flowing ? 1 : 0, transition: "opacity .4s ease" }}
          />
          {flowing &&
            [0, 1].map((i) => (
              <div
                key={i}
                className="pointer-events-none absolute top-[2%] w-[10%]"
                style={{ left: `${44 + i * 10}%`, animation: `drop-fall .7s ${i * 0.25}s linear infinite` }}
                aria-hidden
              >
                <DropSvg className="w-full" />
              </div>
            ))}
          <div className="absolute inset-0 flex items-end justify-center p-[10%]">
            <div className="h-[92%] w-[92%]">
              <PotSvg bloomed={flowing} />
            </div>
          </div>
        </div>
      </div>

      {/* water flow: cyan droplets pop in at the pipe joints */}
      {flowing &&
        [
          { l: "59%", t: "19%" },
          { l: "73%", t: "32%" },
          { l: "73%", t: "58%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-20 w-[8%]"
            style={{ left: p.l, top: p.t, animation: `pop-in .4s ${0.15 + i * 0.2}s ease-out both` }}
            aria-hidden
          >
            <DropSvg className="w-full" />
          </div>
        ))}

      {/* celebration butterflies */}
      {flowing &&
        [
          { l: "12%", t: "40%" },
          { l: "78%", t: "36%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30 w-[9%]"
            style={{ left: p.l, top: p.t, animation: `float-up 1.6s ${i * 0.3}s ease-out infinite` }}
            aria-hidden
          >
            <ButterflySvg className="w-full" />
          </div>
        ))}

      {/* grass strip */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-[6%] w-full" aria-hidden>
        <path
          d="M0 40 L0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24 L400 40 Z"
          fill="#8BC34A"
        />
        <path
          d="M0 24 Q20 8 40 24 Q60 8 80 24 Q100 8 120 24 Q140 8 160 24 Q180 8 200 24 Q220 8 240 24 Q260 8 280 24 Q300 8 320 24 Q340 8 360 24 Q380 8 400 24"
          fill="none"
          stroke="#3B2E5A"
          strokeWidth="3"
        />
      </svg>
    </Scene>
  );
}
