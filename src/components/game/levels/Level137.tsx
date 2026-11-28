"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 137 — Awake at Midnight. A chunky sun/moon switch changes the */
/* scene to night: cat, rabbit and hedgehog fall asleep (closed eyes   */
/* + Zzz) while the owl stays awake with big glowing eyes. Tap the owl */
/* at night to solve. Tapping a sleeper costs a life; tapping the owl  */
/* by day is only a gentle boing (the question is not answerable yet). */
/* ------------------------------------------------------------------ */

function ToggleSvg({ night }: { night: boolean }) {
  return (
    <svg viewBox="0 0 120 64" className="block h-full w-full" aria-hidden>
      <rect x="4" y="14" width="112" height="36" rx="18" fill={night ? "#33205E" : "#FFD154"} stroke="#3B2E5A" strokeWidth="4" />
      {night ? (
        <g style={{ transition: "transform .4s ease" }}>
          <circle cx="86" cy="32" r="13" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="80" cy="28" r="3" fill="#E8D2B8" />
          <circle cx="90" cy="36" r="2.4" fill="#E8D2B8" />
        </g>
      ) : (
        <g style={{ transition: "transform .4s ease" }}>
          <circle cx="36" cy="32" r="13" fill="#FF9E5E" stroke="#3B2E5A" strokeWidth="3" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="36" y1="14" x2="36" y2="10" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${a} 36 32)`} />
          ))}
        </g>
      )}
      {/* knob slide hint dots */}
      <circle cx={night ? 36 : 86} cy="32" r="4" fill="#FAFAFA" opacity="0.5" />
    </svg>
  );
}

function OwlSvg({ night, happy }: { night: boolean; happy: boolean }) {
  return (
    <svg viewBox="0 0 110 110" className="block h-full w-full" aria-hidden>
      <ellipse cx="55" cy="62" rx="34" ry="38" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="4.5" />
      <ellipse cx="55" cy="72" rx="24" ry="26" fill="#B9A6E8" stroke="#3B2E5A" strokeWidth="3.4" />
      {/* ear tufts */}
      <path d="M28 34 L24 14 L40 24 Z" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M82 34 L86 14 L70 24 Z" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {happy ? (
        <>
          <path d="M38 46 Q44 41 50 46" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M60 46 Q66 41 72 46" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="44" cy="46" r={night ? 9 : 7} fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="66" cy="46" r={night ? 9 : 7} fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="44" cy="47" r={night ? 4 : 3} fill="#3B2E5A" />
          <circle cx="66" cy="47" r={night ? 4 : 3} fill="#3B2E5A" />
        </>
      )}
      <path d="M50 56 L60 56 L55 66 Z" fill="#FFB84D" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      {/* belly feather marks */}
      <path d="M46 76 Q55 82 64 76 M48 86 Q55 91 62 86" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function SleeperSvg({
  kind,
  sleeping,
  shake,
}: {
  kind: "cat" | "rabbit" | "hedgehog";
  sleeping: boolean;
  shake: boolean;
}) {
  const face = null;
  return (
    <svg viewBox="0 0 110 100" className="block h-full w-full" aria-hidden style={{ animation: shake ? "shake-hard .45s ease-in-out" : undefined }}>
      {kind === "cat" && (
        <g>
          <ellipse cx="55" cy="68" rx="32" ry="26" fill="#FFB27A" stroke="#3B2E5A" strokeWidth="4.5" />
          <circle cx="55" cy="38" r="22" fill="#FFC494" stroke="#3B2E5A" strokeWidth="4.5" />
          <path d="M38 24 L42 8 L52 20 Z M72 20 L82 8 L86 24 Z" fill="#FFC494" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          {sleeping ? (
            <>
              <path d="M44 36 Q49 41 54 36" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M60 36 Q65 41 70 36" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="47" cy="36" r="3.4" fill="#3B2E5A" />
              <circle cx="65" cy="36" r="3.4" fill="#3B2E5A" />
            </>
          )}
          <path d="M50 46 Q55 50 60 46" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M88 78 Q102 72 98 58" fill="none" stroke="#3B2E5A" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
      {kind === "rabbit" && (
        <g>
          <ellipse cx="44" cy="24" rx="9" ry="24" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-8 44 24)" />
          <ellipse cx="64" cy="24" rx="9" ry="24" fill="#FFE9EF" stroke="#3B2E5A" strokeWidth="4" transform="rotate(10 64 24)" />
          <circle cx="54" cy="56" r="24" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="4.5" />
          {sleeping ? (
            <>
              <path d="M44 52 Q49 57 54 52" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
              <path d="M58 52 Q63 57 68 52" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="46" cy="52" r="3.4" fill="#3B2E5A" />
              <circle cx="62" cy="52" r="3.4" fill="#3B2E5A" />
            </>
          )}
          <path d="M50 64 Q54 68 58 64" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {kind === "hedgehog" && (
        <g>
          <path d="M22 70 Q28 34 62 32 Q92 32 96 66 Q96 74 88 76 L30 76 Q22 76 22 70 Z" fill="#B98A5E" stroke="#3B2E5A" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M34 44 L44 38 M52 36 L58 30 M72 36 L78 32 M84 44 L92 42" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="84" cy="60" r="16" fill="#E8C9A0" stroke="#3B2E5A" strokeWidth="4" />
          {sleeping ? (
            <path d="M78 58 Q82 62 86 58" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <circle cx="82" cy="58" r="3.4" fill="#3B2E5A" />
          )}
          <circle cx="90" cy="58" r="3.4" fill="#3B2E5A" opacity={sleeping ? 0.25 : 1} />
          <circle cx="90" cy="66" r="3" fill="#3B2E5A" />
          {face}
        </g>
      )}
    </svg>
  );
}

function Zzz({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden>
      <text x="4" y="18" fontSize="16" fontWeight="800" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="1">Z</text>
      <text x="18" y="32" fontSize="12" fontWeight="800" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="1">z</text>
    </svg>
  );
}

export default function Level137({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [night, setNight] = useState(false);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [happy, setHappy] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toggleNight = useCallback(() => {
    if (solved || happy) return;
    sfx.whoosh();
    setNight((n) => {
      const next = !n;
      if (next) onProgress(0.5);
      return next;
    });
  }, [solved, happy, onProgress]);

  const tapOwl = useCallback(() => {
    if (solved || doneRef.current) return;
    if (!night) {
      sfx.boing();
      setShakeKey("owl");
      timers.current.push(setTimeout(() => setShakeKey(null), 480));
      return;
    }
    doneRef.current = true;
    sfx.fanfare();
    setHappy(true);
    onProgress(1);
    timers.current.push(setTimeout(() => onSolved(), 1300));
  }, [solved, night, onProgress, onSolved]);

  const tapSleeper = useCallback(
    (who: string) => {
      if (solved || happy) return;
      sfx.boing();
      setShakeKey(who);
      onMistake({
        fa: night ? "در شب خواب است؛ فقط یک حیوان بیدار مانده!" : "فعلاً همه بیدارند؛ اول شب را بساز!",
        en: night ? "It sleeps at night; only one animal stays awake!" : "Everyone is awake for now; make it night first!",
      });
      timers.current.push(setTimeout(() => setShakeKey(null), 480));
    },
    [solved, happy, night, onMistake]
  );

  return (
    <Scene bg={night ? "linear-gradient(180deg,#2E2547 0%,#3B2E5A 100%)" : "linear-gradient(180deg,#FFE9B8 0%,#DFF3E1 100%)"}>
      {/* sun / moon + stars crossfade */}
      <div className="pointer-events-none absolute left-[6%] top-[6%] w-[12%] transition-all duration-700" style={{ opacity: night ? 0 : 1, transform: night ? "translateY(30px)" : undefined }}>
        <svg viewBox="0 0 60 60" aria-hidden>
          <circle cx="30" cy="30" r="16" fill="#FF9E5E" stroke="#3B2E5A" strokeWidth="3.4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="30" y1="8" x2="30" y2="2" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 30 30)`} />
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[8%] top-[5%] w-[11%] transition-all duration-700" style={{ opacity: night ? 1 : 0, transform: night ? undefined : "translateY(30px)" }}>
        <svg viewBox="0 0 60 60" aria-hidden>
          <path d="M38 6 A24 24 0 1 0 52 40 A19 19 0 0 1 38 6 Z" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
        </svg>
      </div>
      {night &&
        [
          { l: "20%", t: "10%" },
          { l: "40%", t: "6%" },
          { l: "66%", t: "14%" },
          { l: "85%", t: "22%" },
          { l: "12%", t: "30%" },
        ].map((p, i) => (
          <svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute w-[3.4%]" style={{ left: p.l, top: p.t, animation: `glow 1.8s ${i * 0.3}s ease-in-out infinite` }} aria-hidden>
            <path d="M12 2 L14.6 8.6 L21.5 9.2 L16.2 13.8 L17.9 20.6 L12 17 L6.1 20.6 L7.8 13.8 L2.5 9.2 L9.4 8.6 Z" fill="#FFF3D6" />
          </svg>
        ))}

      {/* branch + owl */}
      <svg viewBox="0 0 200 60" className="absolute left-[8%] top-[26%] w-[46%]" aria-hidden>
        <path d="M0 30 Q100 44 200 26" fill="none" stroke="#8C5A2B" strokeWidth="12" strokeLinecap="round" />
        <path d="M0 30 Q100 44 200 26" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
      </svg>
      <div className="absolute left-[22%] top-[16%] w-[17%]">
        <Pulse active={hintPulse > 0 && !solved && !happy}>
          <button
            type="button"
            onClick={tapOwl}
            disabled={solved || happy}
            aria-label={lang === "fa" ? "جغد" : "owl"}
            className="block w-full"
            style={{
              animation: shakeKey === "owl" ? "shake-hard .45s ease-in-out" : night ? "breathe 1.6s ease-in-out infinite" : undefined,
              filter: night && !happy ? "drop-shadow(0 0 10px rgba(255,209,84,.85))" : undefined,
            }}
          >
            <OwlSvg night={night} happy={happy} />
          </button>
        </Pulse>
      </div>

      {/* sleepers */}
      <button type="button" onClick={() => tapSleeper("cat")} disabled={solved || happy} aria-label={lang === "fa" ? "گربه" : "cat"} className="absolute bottom-[8%] left-[4%] w-[24%]" style={{ animation: shakeKey === "cat" ? "shake-hard .45s ease-in-out" : undefined }}>
        <SleeperSvg kind="cat" sleeping={night} shake={false} />
      </button>
      <button type="button" onClick={() => tapSleeper("rabbit")} disabled={solved || happy} aria-label={lang === "fa" ? "خرگوش" : "rabbit"} className="absolute bottom-[8%] left-[36%] w-[22%]" style={{ animation: shakeKey === "rabbit" ? "shake-hard .45s ease-in-out" : undefined }}>
        <SleeperSvg kind="rabbit" sleeping={night} shake={false} />
      </button>
      <button type="button" onClick={() => tapSleeper("hedgehog")} disabled={solved || happy} aria-label={lang === "fa" ? "جوجه‌تیغی" : "hedgehog"} className="absolute bottom-[8%] left-[64%] w-[24%]" style={{ animation: shakeKey === "hedgehog" ? "shake-hard .45s ease-in-out" : undefined }}>
        <SleeperSvg kind="hedgehog" sleeping={night} shake={false} />
      </button>

      {/* Zzz floating over sleepers at night */}
      {night &&
        !happy &&
        [
          { l: "13%", t: "58%" },
          { l: "44%", t: "60%" },
          { l: "74%", t: "62%" },
        ].map((p, i) => (
          <Zzz key={i} className="pointer-events-none absolute w-[7%]" style={{ left: p.l, top: p.t, animation: `float-up 1.8s ${i * 0.4}s ease-out infinite` }} />
        ))}

      {/* chunky day/night switch */}
      <button
        type="button"
        onClick={toggleNight}
        disabled={solved || happy}
        aria-label={night ? (lang === "fa" ? "تبدیل به روز" : "switch to day") : lang === "fa" ? "تبدیل به شب" : "switch to night"}
        className="btn-chunky absolute right-[3%] top-[38%] w-[22%] border-[3px] border-[#3B2E5A] bg-white p-1"
      >
        <ToggleSvg night={night} />
      </button>
    </Scene>
  );
}
