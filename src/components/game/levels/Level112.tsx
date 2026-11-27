"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 112 — The Lost Mother: tap the collar bell hanging on the     */
/* fence. It rings, the puppy perks up, and the mother dog steps out   */
/* from behind the bushes; the puppy runs to her and they nuzzle.      */
/* ------------------------------------------------------------------ */

function PuppySvg({ perked }: { perked: boolean }) {
  return (
    <svg viewBox="0 0 160 150" className="h-auto w-full" aria-hidden>
      {/* tail (still while worried, wagging once hopeful) */}
      <g
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          animation: perked ? "wobble .45s ease-in-out infinite" : undefined,
        }}
      >
        <path d="M30 96 Q14 92 10 78" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
        <path d="M30 96 Q14 92 10 78" fill="none" stroke="#E8B88A" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* legs */}
      <rect x="44" y="122" width="13" height="22" rx="6" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="86" y="122" width="13" height="22" rx="6" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3.6" />
      {/* body */}
      <ellipse cx="72" cy="100" rx="46" ry="32" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ears: down while worried, up when the bell rings */}
      <ellipse
        cx="94"
        cy="76"
        rx="10"
        ry="16"
        fill="#D9A276"
        stroke="#3B2E5A"
        strokeWidth="4"
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          transform: perked ? "rotate(-42deg) translate(-4px,-16px)" : "rotate(18deg)",
          transition: "transform .35s ease",
        }}
      />
      <ellipse
        cx="136"
        cy="72"
        rx="10"
        ry="16"
        fill="#D9A276"
        stroke="#3B2E5A"
        strokeWidth="4"
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          transform: perked ? "rotate(42deg) translate(4px,-16px)" : "rotate(-18deg)",
          transition: "transform .35s ease",
        }}
      />
      {/* head */}
      <circle cx="114" cy="56" r="32" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* muzzle */}
      <ellipse cx="122" cy="66" rx="13" ry="10" fill="#F6DDBE" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="128" cy="61" r="4" fill="#3B2E5A" />
      {/* mouth */}
      {perked ? (
        <path d="M114 74 Q121 80 128 73" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M114 74 Q120 70 126 74" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      )}
      {/* eyes: wide when hopeful */}
      {perked ? (
        <>
          <circle cx="104" cy="47" r="5" fill="#3B2E5A" />
          <circle cx="106" cy="45" r="1.8" fill="#FAFAFA" />
          <circle cx="128" cy="45" r="5" fill="#3B2E5A" />
          <circle cx="130" cy="43" r="1.8" fill="#FAFAFA" />
        </>
      ) : (
        <>
          <circle cx="104" cy="48" r="4" fill="#3B2E5A" />
          <circle cx="105.4" cy="46.6" r="1.4" fill="#FAFAFA" />
          <circle cx="128" cy="46" r="4" fill="#3B2E5A" />
          <circle cx="129.4" cy="44.6" r="1.4" fill="#FAFAFA" />
          {/* worried brows */}
          <path d="M98 40 L108 43 M124 43 L134 40" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
      {/* a small teardrop while lost */}
      {!perked && (
        <path
          d="M96 56 Q92 64 96 68 Q100 64 96 56 Z"
          fill="#7FC6DB"
          stroke="#3B2E5A"
          strokeWidth="2.2"
          style={{ transformBox: "fill-box", transformOrigin: "center", animation: "breathe 1.6s ease-in-out infinite" }}
        />
      )}
      {/* blush */}
      <circle cx="140" cy="66" r="4.5" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

function MotherSvg({ out }: { out: boolean }) {
  return (
    <svg viewBox="0 0 210 150" className="h-auto w-full" aria-hidden>
      {/* wagging tail (right side — she faces left toward the puppy) */}
      <g
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          animation: out ? "wobble .4s ease-in-out infinite" : undefined,
        }}
      >
        <path d="M182 88 Q198 82 196 66" fill="none" stroke="#3B2E5A" strokeWidth="9" strokeLinecap="round" />
        <path d="M182 88 Q198 82 196 66" fill="none" stroke="#E8B88A" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* legs */}
      <rect x="100" y="124" width="14" height="22" rx="6" fill="#D9A276" stroke="#3B2E5A" strokeWidth="3.6" />
      <rect x="150" y="124" width="14" height="22" rx="6" fill="#D9A276" stroke="#3B2E5A" strokeWidth="3.6" />
      {/* body */}
      <ellipse cx="130" cy="100" rx="54" ry="36" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* red collar around the neck */}
      <rect x="82" y="56" width="16" height="36" rx="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.5" transform="rotate(18 90 74)" />
      {/* head */}
      <circle cx="64" cy="52" r="34" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="4.5" />
      {/* ears: one up, one down */}
      <ellipse cx="44" cy="26" rx="11" ry="18" fill="#D9A276" stroke="#3B2E5A" strokeWidth="4" transform="rotate(-18 44 26)" />
      <ellipse cx="86" cy="74" rx="11" ry="16" fill="#D9A276" stroke="#3B2E5A" strokeWidth="4" transform="rotate(30 86 74)" />
      {/* golden tag */}
      <circle cx="92" cy="94" r="5.5" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      {/* muzzle */}
      <ellipse cx="52" cy="64" rx="14" ry="10" fill="#F6DDBE" stroke="#3B2E5A" strokeWidth="3.5" />
      <circle cx="44" cy="59" r="4" fill="#3B2E5A" />
      {/* kind smile */}
      <path d="M42 70 Q54 78 66 70" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
      {/* kind eyes */}
      <circle cx="58" cy="46" r="4.4" fill="#3B2E5A" />
      <circle cx="59.6" cy="44.4" r="1.6" fill="#FAFAFA" />
      <circle cx="80" cy="44" r="4.4" fill="#3B2E5A" />
      <circle cx="81.6" cy="42.4" r="1.6" fill="#FAFAFA" />
      {/* blush */}
      <circle cx="72" cy="60" r="5" fill="#FF9FB2" opacity="0.85" />
    </svg>
  );
}

function BellSvg() {
  return (
    <svg viewBox="0 0 60 84" className="h-auto w-full" aria-hidden>
      {/* collar strap */}
      <rect x="22" y="0" width="16" height="26" rx="8" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* golden bell */}
      <path
        d="M16 34 Q16 58 10 64 L50 64 Q44 58 44 34 Q44 20 30 20 Q16 20 16 34 Z"
        fill="#FFD154"
        stroke="#3B2E5A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M22 30 Q22 42 20 50" fill="none" stroke="#FAF3E0" strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="69" r="5" fill="#E89B2E" stroke="#3B2E5A" strokeWidth="3" />
    </svg>
  );
}

function NoteSvg({ delay, style }: { delay: string; style?: CSSProperties }) {
  return (
    <div
      className="pointer-events-none absolute w-[34%]"
      style={{ ...style, animation: `float-up 1.3s ${delay} ease-out infinite` }}
      aria-hidden
    >
      <svg viewBox="0 0 24 34">
        <circle cx="8" cy="27" r="6" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="2.8" />
        <path d="M13.5 26 L13.5 4" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
        <path d="M13.5 4 Q20 7 17 14" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function FenceSvg() {
  return (
    <svg viewBox="0 0 150 130" className="h-auto w-full" aria-hidden>
      <rect x="6" y="30" width="138" height="13" rx="6" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="6" y="68" width="138" height="13" rx="6" fill="#B97B3C" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="12" y="10" width="20" height="112" rx="7" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4" />
      <rect x="118" y="10" width="20" height="112" rx="7" fill="#C98A4B" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

function BushSvg() {
  return (
    <svg viewBox="0 0 220 150" className="h-auto w-full" aria-hidden>
      <ellipse cx="60" cy="95" rx="58" ry="48" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="5" />
      <ellipse cx="130" cy="80" rx="66" ry="56" fill="#57B257" stroke="#3B2E5A" strokeWidth="5" />
      <ellipse cx="185" cy="100" rx="48" ry="42" fill="#6BC36B" stroke="#3B2E5A" strokeWidth="5" />
      <ellipse cx="100" cy="112" rx="46" ry="28" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="4" />
    </svg>
  );
}

export default function Level112({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [busy, setBusy] = useState(false); // win animation in progress
  const [ringing, setRinging] = useState(false);
  const [perked, setPerked] = useState(false);
  const [motherOut, setMotherOut] = useState(false);
  const [puppyT, setPuppyT] = useState({ x: 0, y: 0 });
  const [nuzzle, setNuzzle] = useState(false);
  const [notesOn, setNotesOn] = useState(false);
  const [bushShake, setBushShake] = useState(false);
  const [whimper, setWhimper] = useState(false);
  const doneRef = useRef(false);
  const puppyRef = useRef<HTMLDivElement>(null);
  const motherRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const ringBell = useCallback(() => {
    if (solved || busy) return;
    setBusy(true);
    setRinging(true);
    setNotesOn(true);
    sfx.chime();
    sfx.sparkle();
    onProgress(0.5);
    /* the puppy's ears perk up */
    timers.current.push(setTimeout(() => setPerked(true), 250));
    /* the bell stops swinging, notes fade */
    timers.current.push(setTimeout(() => setRinging(false), 850));
    timers.current.push(setTimeout(() => setNotesOn(false), 2600));
    /* the mother steps out from behind the bush */
    timers.current.push(
      setTimeout(() => {
        setMotherOut(true);
        sfx.whoosh();
        onProgress(0.9);
      }, 900)
    );
    /* the puppy runs to her */
    timers.current.push(
      setTimeout(() => {
        const p = puppyRef.current?.getBoundingClientRect();
        const m = motherRef.current?.getBoundingClientRect();
        if (p && m) {
          const dx = m.left + m.width * 0.25 - (p.left + p.width / 2);
          const dy = m.top + m.height * 0.97 - p.height / 2 - (p.top + p.height / 2);
          setPuppyT({ x: dx, y: dy });
        } else {
          setPuppyT({ x: 160, y: 0 });
        }
      }, 2100)
    );
    /* nuzzle + cheer */
    timers.current.push(
      setTimeout(() => {
        setNuzzle(true);
        sfx.cheer();
      }, 3200)
    );
    timers.current.push(setTimeout(finish, 4300));
  }, [solved, busy, onProgress, finish]);

  const tapBush = useCallback(() => {
    if (solved || busy) return;
    setBushShake(true);
    timers.current.push(setTimeout(() => setBushShake(false), 550));
    sfx.boing();
    onMistake({
      fa: "بوته تکان خورد اما کسی بیرون نیامد؛ او را با زنگ صدا کن!",
      en: "The bush rustled but nobody came out; call her with the bell!",
    });
  }, [solved, busy, onMistake]);

  const tapPuppy = useCallback(() => {
    if (solved || busy) return;
    setWhimper(true);
    timers.current.push(setTimeout(() => setWhimper(false), 550));
    sfx.fail();
    onMistake({
      fa: "توله‌سگ نگران است؛ مادرش را صدا کن!",
      en: "The puppy is worried; call its mother!",
    });
  }, [solved, busy, onMistake]);

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF3E1 55%,#A8DF9C 56%,#8FCF84 100%)">
      {/* soft clouds + sun */}
      <div className="pointer-events-none absolute left-[38%] top-[7%] w-[16%]" aria-hidden>
        <svg viewBox="0 0 90 40">
          <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
      </div>
      <div className="pointer-events-none absolute right-[8%] top-[6%] w-[13%]" aria-hidden>
        <svg viewBox="0 0 100 100">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="50" y1="14" x2="50" y2="3" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="24" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="43" cy="46" r="2.4" fill="#3B2E5A" />
          <circle cx="57" cy="46" r="2.4" fill="#3B2E5A" />
          <path d="M44 55 Q50 61 56 55" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>

      {/* grass tufts + tiny flowers */}
      <div className="pointer-events-none absolute bottom-[3%] left-[45%] w-[9%]" aria-hidden>
        <svg viewBox="0 0 60 36">
          <path d="M12 34 Q16 20 12 10 M28 34 Q32 16 28 6 M44 34 Q48 20 44 12" fill="none" stroke="#57B257" strokeWidth="4.4" strokeLinecap="round" />
        </svg>
      </div>
      <div className="pointer-events-none absolute bottom-[6%] left-[60%] w-[5%]" aria-hidden>
        <svg viewBox="0 0 50 40">
          <circle cx="25" cy="16" r="7" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="25" cy="4" rx="4" ry="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" transform={`rotate(${a} 25 16)`} />
          ))}
        </svg>
      </div>

      {/* fence on the left */}
      <div className="absolute left-[2%] top-[24%] w-[16%]" aria-hidden>
        <FenceSvg />
      </div>

      {/* the collar bell — the key object */}
      <div className="absolute left-[6.5%] top-[26%] z-20 w-[9%]">
        <button
          type="button"
          onClick={ringBell}
          role="button"
          aria-label={lang === "fa" ? "زنگ قلاده" : "collar bell"}
          className="block w-full cursor-pointer"
        >
          <Pulse active={hintPulse > 0 && !busy && !solved}>
            <div style={{ animation: ringing ? "wobble .8s ease-in-out" : undefined, transformOrigin: "50% 8%" }}>
              <BellSvg />
            </div>
          </Pulse>
        </button>
        {/* music notes when the bell rings */}
        {notesOn && (
          <>
            <NoteSvg delay="0s" style={{ left: "-30%", top: "40%" }} />
            <NoteSvg delay=".22s" style={{ left: "60%", top: "30%" }} />
            <NoteSvg delay=".44s" style={{ left: "20%", top: "14%" }} />
          </>
        )}
      </div>

      {/* worried puppy (center-left) */}
      <div
        ref={puppyRef}
        className="absolute bottom-[16%] left-[20%] z-20 w-[24%]"
        style={{
          transform: `translate(${puppyT.x}px, ${puppyT.y}px)`,
          transition: busy ? "transform 1s cubic-bezier(0.45,0.05,0.55,1)" : undefined,
        }}
      >
        <button
          type="button"
          onClick={tapPuppy}
          aria-label={lang === "fa" ? "توله‌سگ" : "puppy"}
          className="block w-full cursor-pointer"
        >
          <div style={{ animation: whimper ? "wobble .5s ease-in-out" : !busy ? "breathe 2.8s ease-in-out infinite" : undefined }}>
            <PuppySvg perked={perked} />
          </div>
        </button>
      </div>

      {/* mother — hidden behind the bush until the bell rings */}
      <div
        ref={motherRef}
        className="absolute bottom-[4%] right-[20%] z-0 w-[28%]"
        style={{
          transform: motherOut ? "translateX(0)" : "translateX(58%)",
          transition: motherOut ? "transform 1.2s cubic-bezier(0.3,1.1,0.45,1)" : "none",
        }}
        aria-hidden
      >
        <MotherSvg out={motherOut} />
      </div>

      {/* peeking ear + tail tips before she is revealed */}
      {!motherOut && (
        <>
          <div className="pointer-events-none absolute left-[59%] top-[73%] z-[5] w-[4.5%]" aria-hidden>
            <svg viewBox="0 0 30 34">
              <path d="M8 32 Q6 14 14 4 Q24 10 22 32 Z" fill="#D9A276" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="pointer-events-none absolute left-[60%] top-[84%] z-[5] w-[3.5%]" aria-hidden>
            <svg viewBox="0 0 26 30">
              <path d="M4 28 Q2 14 10 4 Q20 8 20 28 Z" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3.2" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      )}

      {/* big bushes (in front of the mother) */}
      <button
        type="button"
        onClick={tapBush}
        aria-label={lang === "fa" ? "بوته" : "bush"}
        className="absolute bottom-[2%] right-0 z-10 block w-[38%] cursor-pointer"
      >
        <div style={{ animation: bushShake ? "shake-hard .5s ease-in-out" : undefined }}>
          <BushSvg />
        </div>
      </button>

      {/* nuzzle hearts */}
      {nuzzle &&
        [
          { l: "44%", b: "38%" },
          { l: "52%", b: "44%" },
          { l: "49%", b: "50%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, bottom: p.b, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" className="w-6">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}
    </Scene>
  );
}
