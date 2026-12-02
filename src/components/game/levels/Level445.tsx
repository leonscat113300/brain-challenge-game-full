"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level — The Real Voice («صدای واقعی»). DOCX:                        */
/* «کارآگاه باید صدای واقعی را از صدای ضبط‌شده تشخیص دهد؛ کدام‌یک       */
/* واقعی است؟» Answer: the floor radio — its voice FOLLOWS the walking */
/* character, so it is live; the wall speakers play from a fixed spot  */
/* (a recording). Mechanic: Voice-Sync Check (medium).                 */
/* SCENE: cute room; a small cap-wearing character WALKS back and      */
/* forth on the floor (setInterval ~80ms ping-pong x 180..720 by ±10,  */
/* cleaned up on unmount, paused when frozen); two wall speakers       */
/* (90,200)/(810,200) + one portable floor radio (450,400).            */
/* INTERACTION (two-phase tap): first tap on a speaker plays a 2s      */
/* observation — a voice bubble with sound arcs appears; for the real  */
/* radio the bubble is rendered at the character's CURRENT x each tick */
/* (it follows him); for fake speakers it stays at the fixed speaker   */
/* and a tag «صدای ضبط‌شده؟» fades in (sfx.tick, sfx.pop on the radio, */
/* onProgress(n/3)). Second tap on an observed speaker COMMITS: radio  */
/* → golden ring + badge «صدا زنده است! ...» + confetti → onSolved;    */
/* wall speaker → rate-limited mistake «این صدا از جای ثابت پخش        */
/* می‌شود؛ ضبط‌شده است!».                                              */
/* hintPulse: unobserved speakers pulse; once all observed, the radio  */
/* pulses.                                                             */
/* KEY LAYOUT: speakers (90,200)/(810,200) w 12%; radio (450,400)      */
/* w 13%; character walks on floor y 345; bubbles y 130/288.           */
/* DIFFERS from L444 (static suspects): here motion itself is the clue */
/* and a running interval must be cleaned up + frozen on solve.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const SPEAKERS = [
  { x: 90, y: 200 },
  { x: 810, y: 200 },
];
const RADIO = { x: 450, y: 400 };
const WALK_MIN = 180;
const WALK_MAX = 720;

function SoundArcs() {
  return (
    <svg viewBox="0 0 40 26" className="h-5 w-7 shrink-0" aria-hidden>
      <g fill="none" stroke="#E57373" strokeWidth="2.6" strokeLinecap="round" style={{ animation: "l445-arc .8s ease-in-out infinite" }}>
        <path d="M 10 8 A 9 9 0 0 1 10 18" />
        <path d="M 16 5 A 14 14 0 0 1 16 21" />
        <path d="M 22 2 A 19 19 0 0 1 22 24" />
      </g>
    </svg>
  );
}

function SpeakerArt({ picked }: { picked: boolean }) {
  return (
    <svg viewBox="0 0 100 125" className="block h-full w-full" aria-hidden>
      {picked && <circle cx="50" cy="62" r="56" fill="none" stroke="#FFD154" strokeWidth="6" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />}
      <rect x="8" y="10" width="84" height="100" rx="16" fill="#8D6E63" stroke="#5D4637" strokeWidth="5" />
      <circle cx="50" cy="44" r="17" fill="#5D4637" />
      <circle cx="50" cy="44" r="9" fill="#3E3226" />
      <circle cx="50" cy="82" r="13" fill="#5D4637" />
      <circle cx="50" cy="82" r="6" fill="#3E3226" />
      <rect x="34" y="112" width="32" height="8" rx="4" fill="#5D4637" />
    </svg>
  );
}

function RadioArt({ picked }: { picked: boolean }) {
  return (
    <svg viewBox="0 0 130 95" className="block h-full w-full" aria-hidden>
      {picked && <circle cx="65" cy="52" r="58" fill="none" stroke="#FFD154" strokeWidth="6" style={{ filter: "drop-shadow(0 0 10px #FFD154)" }} />}
      <line x1="98" y1="24" x2="122" y2="4" stroke="#5D4637" strokeWidth="4" strokeLinecap="round" />
      <rect x="8" y="24" width="114" height="58" rx="14" fill="#B97755" stroke="#6D4C41" strokeWidth="5" />
      <rect x="18" y="34" width="40" height="38" rx="8" fill="#5D4637" />
      <g stroke="#8A6B54" strokeWidth="3" strokeLinecap="round">
        <line x1="24" y1="40" x2="24" y2="66" />
        <line x1="32" y1="40" x2="32" y2="66" />
        <line x1="40" y1="40" x2="40" y2="66" />
      </g>
      <circle cx="88" cy="46" r="14" fill="#FFF3DC" stroke="#6D4C41" strokeWidth="3.5" />
      <line x1="88" y1="46" x2="97" y2="38" stroke="#E57373" strokeWidth="3" strokeLinecap="round" />
      <rect x="76" y="66" width="24" height="9" rx="4.5" fill="#6D4C41" />
      <rect x="18" y="82" width="20" height="8" rx="4" fill="#6D4C41" />
      <rect x="92" y="82" width="20" height="8" rx="4" fill="#6D4C41" />
    </svg>
  );
}

function WalkerArt() {
  return (
    <svg viewBox="0 0 90 120" className="block h-full w-full" aria-hidden>
      <g style={{ animation: "l445-step .38s ease-in-out infinite alternate" }}>
        <rect x="28" y="94" width="11" height="22" rx="5.5" fill="#8D6E63" />
        <rect x="51" y="94" width="11" height="22" rx="5.5" fill="#6D4C41" />
      </g>
      <rect x="25" y="52" width="40" height="48" rx="18" fill="#7CB56B" stroke="#5E9150" strokeWidth="4" />
      <circle cx="45" cy="34" r="23" fill="#FFDCAF" stroke="#C8A27A" strokeWidth="3.5" />
      <path d="M 24 28 A 23 23 0 0 1 66 28 Z" fill="#E57373" stroke="#C04872" strokeWidth="3" />
      <ellipse cx="45" cy="29" rx="26" ry="5" fill="#E57373" stroke="#C04872" strokeWidth="2.5" />
      <circle cx="38" cy="38" r="3" fill="#4E342E" />
      <circle cx="52" cy="38" r="3" fill="#4E342E" />
      <path d="M 40 46 Q 45 50 50 46" stroke="#4E342E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level445({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [observed, setObserved] = useState<boolean[]>(() => [solved, solved, solved]);
  const [observing, setObserving] = useState<number | null>(null);
  const [picked, setPicked] = useState<boolean>(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [walk, setWalk] = useState<{ x: number; dir: 1 | -1 }>(() => ({ x: solved ? 450 : 250, dir: 1 }));
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const intervals = useRef<number[]>([]);
  const obsTimerRef = useRef<number | null>(null);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      intervals.current.forEach(clearInterval);
      intervals.current = [];
      if (obsTimerRef.current !== null) clearTimeout(obsTimerRef.current);
    };
  }, []);

  /* walking loop: ping-pong x between WALK_MIN and WALK_MAX, paused when frozen */
  useEffect(() => {
    if (frozen) return;
    const id = window.setInterval(() => {
      setWalk((w) => {
        let nx = w.x + w.dir * 10;
        let nd = w.dir;
        if (nx >= WALK_MAX) {
          nx = WALK_MAX;
          nd = -1;
        }
        if (nx <= WALK_MIN) {
          nx = WALK_MIN;
          nd = 1;
        }
        return { x: nx, dir: nd };
      });
    }, 80);
    intervals.current.push(id);
    return () => {
      window.clearInterval(id);
      intervals.current = intervals.current.filter((v) => v !== id);
    };
  }, [frozen]);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function tapSpeaker(i: number) {
    if (frozen) return;
    if (!observed[i]) {
      /* first tap: listen for 2s */
      const next = [...observed];
      next[i] = true;
      setObserved(next);
      setObserving(i);
      if (obsTimerRef.current !== null) clearTimeout(obsTimerRef.current);
      obsTimerRef.current = window.setTimeout(() => {
        setObserving(null);
        obsTimerRef.current = null;
      }, 2000);
      if (i === 2) sfx.pop();
      else sfx.tick();
      onProgress(next.filter(Boolean).length / 3);
      return;
    }
    /* second tap: commit the answer */
    if (i === 2) {
      setPicked(true);
      setCelebrate(true);
      setObserving(null);
      onProgress(1);
      sfx.sparkle();
      timers.current.push(window.setTimeout(() => sfx.chime(), 350));
      timers.current.push(window.setTimeout(() => sfx.fanfare(), 700));
      timers.current.push(window.setTimeout(() => onSolved(), 1900));
    } else {
      wrong({
        fa: "این صدا از جای ثابت پخش می‌شود؛ ضبط‌شده است!",
        en: "This sound plays from a fixed spot — it's a recording!",
      });
    }
  }

  const allObserved = observed.every(Boolean);
  const hlSpeaker = (i: number) => hintPulse > 0 && !frozen && (allObserved ? i === 2 : !observed[i]);

  return (
    <Scene bg="#F4E8D2">
      <style>{`
        @keyframes l445-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l445-step { from { transform: translateY(0); } to { transform: translateY(-4px); } }
        @keyframes l445-bob { from { transform: translateY(0); } to { transform: translateY(-3px); } }
        @keyframes l445-arc { 0%,100% { opacity: .4; } 50% { opacity: 1; } }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAF0DC" stroke="#D8C6A4" strokeWidth="7" />
          <rect x="14" y="376" width="872" height="70" rx="14" fill="#E3D0A9" stroke="#D3BE90" strokeWidth="4" />
          <ellipse cx="450" cy="412" rx="150" ry="16" fill="#E7B9A0" opacity="0.55" />
          {/* picture frames */}
          <rect x="300" y="70" width="80" height="62" rx="9" fill="#FFFDF5" stroke="#C9B896" strokeWidth="4" />
          <circle cx="336" cy="100" r="14" fill="#E0A25C" />
        </svg>
      </div>

      {/* wall speakers */}
      {SPEAKERS.map((S, i) => (
        <div key={`sp${i}`} className="absolute" style={{ left: `${pctX(S.x)}%`, top: `${pctY(S.y)}%`, width: "12%", minWidth: 92, aspectRatio: "100 / 125", transform: "translate(-50%, -50%)", zIndex: 12 }}>
          <button
            type="button"
            aria-label={fa ? `بلندگو دیواری ${num(i + 1, lang)}` : `wall speaker ${i + 1}`}
            aria-pressed={observed[i]}
            onClick={() => tapSpeaker(i)}
            disabled={frozen}
            className="block h-full w-full border-0 bg-transparent p-0"
            style={{ cursor: frozen ? "default" : "pointer", animation: hlSpeaker(i) ? `l445-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
          >
            <SpeakerArt picked={picked} />
          </button>
        </div>
      ))}

      {/* walking character */}
      <div className="absolute" style={{ left: `${pctX(walk.x)}%`, top: `${pctY(345)}%`, width: "11%", minWidth: 78, aspectRatio: "90 / 120", transform: `translate(-50%, -50%) scaleX(${walk.dir})`, zIndex: 14 }} role="img" aria-label={fa ? "شخصیت در حال قدم زدن" : "walking character"}>
        <div className="h-full w-full" style={{ animation: frozen ? undefined : "l445-bob .35s ease-in-out infinite alternate" }}>
          <WalkerArt />
        </div>
      </div>

      {/* floor radio */}
      <div className="absolute" style={{ left: `${pctX(RADIO.x)}%`, top: `${pctY(RADIO.y)}%`, width: "13%", minWidth: 104, aspectRatio: "130 / 95", transform: "translate(-50%, -50%)", zIndex: 13 }}>
        <button
          type="button"
          aria-label={fa ? "رادیوی کف" : "floor radio"}
          aria-pressed={picked}
          onClick={() => tapSpeaker(2)}
          disabled={frozen}
          className="block h-full w-full border-0 bg-transparent p-0"
          style={{ cursor: frozen ? "default" : "pointer", animation: hlSpeaker(2) ? `l445-hint 1.1s ease-in-out ${hintPulse}` : undefined }}
        >
          <RadioArt picked={picked} />
        </button>
      </div>

      {/* voice bubble: follows the character for the real radio, stays at the speaker otherwise */}
      {observing !== null && (
        observing === 2 ? (
          <div className="pointer-events-none absolute flex items-center" style={{ left: `${pctX(walk.x)}%`, top: `${pctY(288)}%`, transform: "translate(-50%, -50%)", gap: 5, background: "#FFFDF5", border: "3px solid #E57373", borderRadius: 999, padding: "3px 10px", animation: "pop-in .3s ease both", whiteSpace: "nowrap", zIndex: 16 }} role="status">
            <SoundArcs />
          </div>
        ) : (
          <>
            <div className="pointer-events-none absolute flex items-center" style={{ left: `${pctX(SPEAKERS[observing].x)}%`, top: `${pctY(128)}%`, transform: "translate(-50%, -50%)", gap: 5, background: "#FFFDF5", border: "3px solid #A1887B", borderRadius: 999, padding: "3px 10px", animation: "pop-in .3s ease both", whiteSpace: "nowrap", zIndex: 16 }} role="status">
              <SoundArcs />
            </div>
            <div className="pointer-events-none absolute" style={{ left: `${pctX(SPEAKERS[observing].x)}%`, top: `${pctY(94)}%`, transform: "translate(-50%, -50%)", background: "#F1E7D2", border: "2.5px solid #A1887B", borderRadius: 999, padding: "2px 10px", animation: "pop-in .45s ease both", whiteSpace: "nowrap", zIndex: 16 }} role="status">
              <span className="text-[11px] font-black text-[#6D4C41]" dir={fa ? "rtl" : "ltr"}>
                {fa ? "صدای ضبط‌شده؟" : "recording?"}
              </span>
            </div>
          </>
        )
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "17%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "92%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "رادیو همراه شخصیت حرکت می‌کرد؛ صدا زنده بود! 📻"
              : "The radio moved with him — the voice was live! 📻"
            : fa
              ? "کارآگاه باید صدای واقعی را از صدای ضبط‌شده تشخیص دهد؛ کدام‌یک واقعی است؟"
              : "The detective must tell the real voice from a recording; which one is real?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "11%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "صدا زنده است! از رادیوی کف همراه شخصیت می‌آید. 📻✨" : "A live voice! It comes from the floor radio with the character. 📻✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
