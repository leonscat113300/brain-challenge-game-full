"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 475 — The Endless Room («اتاق بی‌انتها») — World 50.           */
/* DOCX question: «شخصیت در یک اتاق بی‌انتها گرفتار شده است.» /          */
/* "The character is trapped in an endless room."                       */
/* DOCX solution: «آینهٔ روبه‌رو را لمس کن تا تصویر واقعی در خروجی        */
/* آشکار شود.» / "Touch the facing mirror to reveal the real image at   */
/* the exit."                                                           */
/* Mechanic: Mirror-Touch Reveal (medium).                              */
/* SCENE: corridor of 4 nested door frames receding to the right at     */
/* x 320/430/540/650 (y 240), each smaller + more transparent with a    */
/* faint mirrored mini copy of the character inside ("infinite room");  */
/* at the far right a BIG mirror (760,240): tall rounded rect, silvery  */
/* frame + sparkles. The real character stands at (170,290).            */
/* INTERACTION: tap the big mirror → it flashes, crack lines animate    */
/* (SVG stroke-dashoffset), the nested frames fade out one by one       */
/* (150ms apart, timers!), a REAL amber door with a round handle fades  */
/* in behind the mirror, and the character walks right through with     */
/* little hops; then badge «راه واقعی پیدا شد!» / "The real way out     */
/* revealed!" → win sequence.                                           */
/* MISTAKE: tapping any nested frame → throttled toast                  */
/* «این‌ها فقط بازتاب‌اند؛ آینهٔ بزرگ را لمس کن!».                        */
/* hintPulse: 1→glow corridor frames softly · 2→glow the big mirror ·   */
/* 3→glow mirror strongly + sparkle ring.                               */
/* KEY LAYOUT: frames (320/430/540/650, 240) · mirror (760,240) ·       */
/* character (170,290) → walks to (460) → (724).                        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const FRAMES: { x: number; w: string; o: number }[] = [
  { x: 320, w: "15%", o: 0.9 },
  { x: 430, w: "12.4%", o: 0.68 },
  { x: 540, w: "10.2%", o: 0.5 },
  { x: 650, w: "8.2%", o: 0.34 },
];

/* cute little character (faces right, waving) */
function CharacterArt() {
  return (
    <svg viewBox="0 0 100 140" className="block h-full w-full" aria-hidden>
      <ellipse cx="50" cy="134" rx="26" ry="4.5" fill="#1A1A2E" opacity="0.12" />
      <line x1="36" y1="66" x2="28" y2="86" stroke="#4DB6AC" strokeWidth="7" strokeLinecap="round" />
      <line x1="64" y1="64" x2="84" y2="48" stroke="#4DB6AC" strokeWidth="7" strokeLinecap="round" />
      <circle cx="87" cy="45" r="5.5" fill="#FFDCB8" stroke="#D9A06B" strokeWidth="2" />
      <rect x="34" y="58" width="32" height="42" rx="13" fill="#4DB6AC" stroke="#2E8B84" strokeWidth="3.5" />
      <rect x="40" y="98" width="8" height="20" rx="4" fill="#5B4B7A" />
      <rect x="52" y="98" width="8" height="20" rx="4" fill="#5B4B7A" />
      <rect x="36" y="116" width="14" height="10" rx="5" fill="#E8654F" />
      <rect x="50" y="116" width="14" height="10" rx="5" fill="#E8654F" />
      <circle cx="50" cy="34" r="22" fill="#FFDCB8" stroke="#D9A06B" strokeWidth="3.5" />
      <path d="M 28 30 Q 32 10 50 10 Q 68 10 72 30 Q 60 20 50 22 Q 40 20 28 30 Z" fill="#6B4B3A" />
      <circle cx="42" cy="37" r="3" fill="#3A2B5F" />
      <circle cx="58" cy="37" r="3" fill="#3A2B5F" />
      <path d="M 44 45 Q 50 50 56 45" fill="none" stroke="#3A2B5F" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="34" cy="43" r="3" fill="#F48FB1" opacity="0.55" />
      <circle cx="66" cy="43" r="3" fill="#F48FB1" opacity="0.55" />
    </svg>
  );
}

/* nested doorway frame (inner void slightly darker = endless room) */
function FrameArt() {
  return (
    <svg viewBox="0 0 120 160" className="block h-full w-full" aria-hidden>
      <rect x="6" y="8" width="108" height="144" rx="14" fill="#8E76B8" opacity="0.28" />
      <rect x="6" y="8" width="108" height="144" rx="14" fill="none" stroke="#A98BD4" strokeWidth="7" />
      <rect x="22" y="24" width="76" height="112" rx="8" fill="none" stroke="#C9B8E8" strokeWidth="3" strokeDasharray="6 5" opacity="0.7" />
    </svg>
  );
}

/* big sparkly mirror with silvery frame */
function MirrorArt() {
  return (
    <svg viewBox="0 0 130 220" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="l475-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2F7FA" />
          <stop offset="55%" stopColor="#DFE9F0" />
          <stop offset="100%" stopColor="#D0DCE7" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="114" height="204" rx="26" fill="#DCE6EE" stroke="#8FA1B3" strokeWidth="7" />
      <rect x="21" y="21" width="88" height="178" rx="18" fill="url(#l475-glass)" />
      <path d="M 34 60 L 62 24 M 46 150 L 96 96" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
      <path d="M 30 120 L 58 88" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.4" />
      {(
        [
          [36, 42, 6],
          [98, 66, 5],
          [30, 170, 5],
          [92, 186, 6],
        ] as [number, number, number][]
      ).map(([sx, sy, sr], i) => (
        <path
          key={`sp${i}`}
          d={`M ${sx} ${sy - sr} L ${sx + sr * 0.3} ${sy - sr * 0.3} L ${sx + sr} ${sy} L ${sx + sr * 0.3} ${sy + sr * 0.3} L ${sx} ${sy + sr} L ${sx - sr * 0.3} ${sy + sr * 0.3} L ${sx - sr} ${sy} L ${sx - sr * 0.3} ${sy - sr * 0.3} Z`}
          fill="#FFD154"
          stroke="#E8A832"
          strokeWidth="1.5"
          style={{ animation: `l475-twinkle ${1.1 + i * 0.25}s ease-in-out ${i * 0.2}s infinite alternate` }}
        />
      ))}
    </svg>
  );
}

/* animated crack lines drawn across the mirror glass */
function CracksArt() {
  const paths = [
    "M 65 16 L 56 66 L 70 112 L 60 170",
    "M 65 16 L 86 74 L 80 128",
    "M 22 96 L 56 66 L 100 92 L 88 128",
    "M 100 60 L 86 74",
    "M 34 150 L 60 170",
  ];
  return (
    <svg viewBox="0 0 130 220" className="absolute inset-0 h-full w-full" aria-hidden>
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={100}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.95"
          style={{ strokeDasharray: 100, strokeDashoffset: 100, animation: `l475-crack .6s ease-out ${(i * 0.12).toFixed(2)}s forwards` }}
        />
      ))}
    </svg>
  );
}

/* the real warm amber door with a round handle */
function DoorArt() {
  return (
    <svg viewBox="0 0 130 220" className="block h-full w-full" aria-hidden>
      <rect x="10" y="206" width="110" height="11" rx="5" fill="#D9C3A6" />
      <rect x="18" y="16" width="94" height="192" rx="16" fill="#F0B25C" stroke="#C98A3E" strokeWidth="6" />
      <rect x="30" y="40" width="70" height="70" rx="10" fill="#E8A34B" stroke="#C98A3E" strokeWidth="3" />
      <rect x="30" y="124" width="70" height="62" rx="10" fill="#E8A34B" stroke="#C98A3E" strokeWidth="3" />
      <circle cx="99" cy="118" r="7" fill="#7A4E2A" stroke="#5D3A18" strokeWidth="2.5" />
      <circle cx="65" cy="28" r="4" fill="#C98A3E" opacity="0.7" />
    </svg>
  );
}

export default function Level475({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [phase, setPhase] = useState<"idle" | "revealing" | "done">(() => (solved ? "done" : "idle"));
  const [hidden, setHidden] = useState<boolean[]>(() => [solved, solved, solved, solved]);
  const [flash, setFlash] = useState(() => solved);
  const [doorShown, setDoorShown] = useState(() => solved);
  const [charX, setCharX] = useState(() => (solved ? 724 : 170));
  const [charGone, setCharGone] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const winRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function winSequence() {
    if (winRef.current) return;
    winRef.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 800));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1350));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tapping a nested frame = just a reflection (throttled mistake) */
  function tapFrame() {
    if (solved || winRef.current || phase !== "idle") return;
    wrong({ fa: "این‌ها فقط بازتاب‌اند؛ آینهٔ بزرگ را لمس کن!", en: "Those are just reflections; touch the big mirror!" });
  }

  /* touching the big mirror reveals the real exit */
  function tapMirror() {
    if (solved || winRef.current || phase !== "idle") return;
    setPhase("revealing");
    setFlash(true);
    sfx.sparkle();
    for (let i = 0; i < FRAMES.length; i++) {
      timers.current.push(
        window.setTimeout(() => {
          setHidden((h) => {
            const nh = [...h];
            nh[i] = true;
            return nh;
          });
          sfx.tick();
        }, 380 + i * 150),
      );
    }
    timers.current.push(
      window.setTimeout(() => {
        setDoorShown(true);
        sfx.whoosh();
      }, 1050),
    );
    timers.current.push(
      window.setTimeout(() => {
        setCharX(460);
        sfx.click();
      }, 1300),
    );
    timers.current.push(
      window.setTimeout(() => {
        setCharX(724);
        sfx.click();
      }, 2000),
    );
    timers.current.push(
      window.setTimeout(() => {
        setCharGone(true);
      }, 2380),
    );
    timers.current.push(window.setTimeout(() => winSequence(), 2480));
  }

  const frozen = solved || celebrate;
  const revealing = phase !== "idle";
  const hlFrames = !frozen && hintPulse === 1;
  const hlMirror = !frozen && (hintPulse === 2 || hintPulse === 3);
  const hlMirrorStrong = !frozen && hintPulse === 3;

  return (
    <Scene bg="#F1EBF7">
      <style>{`
        @keyframes l475-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.45)); transform: scale(1); } 50% { filter: drop-shadow(0 0 10px #FFD154); transform: scale(1.05); } }
        @keyframes l475-hint-soft { 0%,100% { filter: drop-shadow(0 0 2px rgba(255,209,84,.3)); transform: scale(1); } 50% { filter: drop-shadow(0 0 6px rgba(255,209,84,.75)); transform: scale(1.02); } }
        @keyframes l475-hint-strong { 0%,100% { filter: drop-shadow(0 0 5px rgba(255,209,84,.6)); transform: scale(1); } 50% { filter: drop-shadow(0 0 16px #FFD154); transform: scale(1.07); } }
        @keyframes l475-twinkle { from { opacity: .25; transform: scale(.7); } to { opacity: 1; transform: scale(1.15); } }
        @keyframes l475-crack { to { stroke-dashoffset: 0; } }
        @keyframes l475-flash { 0% { opacity: 0; } 25% { opacity: .95; } 100% { opacity: 0; } }
        @keyframes l475-hop { 0%,100% { transform: translate(-50%, -50%); } 50% { transform: translate(-50%, -58%); } }
      `}</style>

      {/* scenery: corridor converging toward the far wall / mirror */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FC" stroke="#C9B8E8" strokeWidth="7" />
          {/* perspective guide lines */}
          <line x1="40" y1="40" x2="700" y2="150" stroke="#E2D7F2" strokeWidth="3.5" />
          <line x1="40" y1="420" x2="700" y2="332" stroke="#E2D7F2" strokeWidth="3.5" />
          <line x1="40" y1="232" x2="700" y2="242" stroke="#E2D7F2" strokeWidth="3" opacity="0.8" />
          {/* far wall panel behind the mirror */}
          <rect x="692" y="82" width="182" height="330" rx="20" fill="#EDE4F8" stroke="#C9B8E8" strokeWidth="4" />
          {/* floor */}
          <path d="M 6 454 L 6 378 Q 350 364 894 382 L 894 454 Z" fill="#EAE0F6" />
          <line x1="24" y1="380" x2="876" y2="398" stroke="#D7C9EC" strokeWidth="5" strokeLinecap="round" />
          {/* dust motes */}
          {(
            [
              [120, 110],
              [260, 80],
              [520, 100],
              [430, 350],
              [170, 220],
            ] as [number, number][]
          ).map(([mx, my], i) => (
            <circle key={`dm${i}`} cx={mx} cy={my} r="3.5" fill="#D7C9EC" style={{ animation: `l475-twinkle ${1.5 + i * 0.3}s ease-in-out ${i * 0.3}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* corridor of nested door frames with mirrored mini reflections */}
      {FRAMES.map((f, i) => (
        <div
          key={`fr${i}`}
          className="absolute"
          role={revealing ? undefined : "button"}
          aria-label={fa ? "چارچوب بازتابی" : "reflected door frame"}
          onClick={tapFrame}
          style={{
            left: `${pctX(f.x)}%`,
            top: `${pctY(240)}%`,
            width: f.w,
            minWidth: 56,
            aspectRatio: "120 / 160",
            transform: "translate(-50%, -50%)",
            zIndex: 14,
            opacity: hidden[i] ? 0 : f.o,
            transition: "opacity .45s ease",
            cursor: revealing ? "default" : "pointer",
            pointerEvents: revealing ? "none" : "auto",
          }}
        >
          <div style={{ width: "100%", height: "100%", position: "relative", animation: hlFrames && !hidden[i] ? `l475-hint-soft 1.2s ease-in-out ${hintPulse}` : undefined }}>
            <FrameArt />
            {/* faint mirrored mini copy of the character inside the frame */}
            <div
              className="absolute"
              aria-hidden
              style={{
                left: "50%",
                bottom: "12%",
                height: "44%",
                aspectRatio: "100 / 140",
                transform: "translateX(-50%) scaleX(-1)",
                opacity: 0.5,
              }}
            >
              <CharacterArt />
            </div>
          </div>
        </div>
      ))}

      {/* the real amber door, fading in behind the mirror */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(760)}%`,
          top: `${pctY(240)}%`,
          width: "12.5%",
          minWidth: 96,
          aspectRatio: "130 / 220",
          transform: "translate(-50%, -50%)",
          zIndex: 15,
          opacity: doorShown ? 1 : 0,
          transition: "opacity .7s ease",
          pointerEvents: "none",
        }}
      >
        <DoorArt />
      </div>

      {/* the big facing mirror (tap to reveal) */}
      <div
        className="absolute"
        role={revealing ? undefined : "button"}
        aria-label={fa ? "آینهٔ بزرگ" : "the big mirror"}
        onClick={tapMirror}
        style={{
          left: `${pctX(760)}%`,
          top: `${pctY(240)}%`,
          width: "13.5%",
          minWidth: 100,
          aspectRatio: "130 / 220",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          opacity: doorShown ? 0.14 : 1,
          transition: "opacity .6s ease",
          cursor: revealing ? "default" : "pointer",
          pointerEvents: revealing ? "none" : "auto",
          filter: doorShown ? undefined : "drop-shadow(0 6px 10px rgba(0,0,0,.16))",
        }}
      >
        <div style={{ width: "100%", height: "100%", position: "relative", animation: hlMirror ? `l475-hint${hlMirrorStrong ? "-strong" : ""} 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <MirrorArt />
          {flash && <CracksArt />}
          {flash && !solved && (
            <div
              className="pointer-events-none absolute"
              style={{
                inset: "-12%",
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.35) 55%, rgba(255,255,255,0) 75%)",
                animation: "l475-flash .7s ease-out forwards",
              }}
            />
          )}
          {/* hint 3 sparkle ring around the mirror */}
          {hlMirrorStrong &&
            [0, 1, 2, 3, 4, 5].map((k) => (
              <svg
                key={`hx${k}`}
                viewBox="0 0 16 16"
                className="pointer-events-none absolute"
                style={{
                  width: "13%",
                  left: `${k % 2 === 0 ? -14 : 100}%`,
                  top: `${8 + Math.floor(k / 2) * 30}%`,
                  animation: `l475-twinkle ${0.9 + k * 0.12}s ease-in-out ${k * 0.1}s infinite alternate`,
                }}
                aria-hidden
              >
                <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill="#FFD154" stroke="#E8A832" strokeWidth="1" />
              </svg>
            ))}
        </div>
      </div>

      {/* the real character, walking right through the revealed door */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(charX)}%`,
          top: `${pctY(290)}%`,
          width: "10%",
          minWidth: 72,
          aspectRatio: "100 / 140",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          opacity: charGone ? 0 : 1,
          transition: "left .7s ease-in-out, opacity .45s ease",
          animation: revealing && !charGone ? "l475-hop .7s ease-in-out infinite" : undefined,
        }}
      >
        <CharacterArt />
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "25%", top: "92%", width: "50%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5B4B7A]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "آینهٔ روبه‌رو را لمس کردم؛ در واقعی پشت بازتاب‌ها آشکار شد و شخصیت عبور کرد."
              : "I touched the facing mirror; the real door appeared behind the reflections and the character walked through."
            : fa
              ? "شخصیت در یک اتاق بی‌انتها گرفتار شده است."
              : "The character is trapped in an endless room."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "راه واقعی پیدا شد!" : "The real way out revealed!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6A1B9A" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
