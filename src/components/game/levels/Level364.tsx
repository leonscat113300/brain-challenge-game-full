"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 364 — The Gate Key. DOCX: «کدام کلید دروازهٔ قلعه را باز       */
/* می‌کند؟» / راه‌حل: «کلیدی را انتخاب کن که شکل دندانه‌هایش با قفل     */
/* مطابقت دارد.» (تطبیق) Castle gate: a big wooden double door         */
/* center-right with a metal lock plate whose enlarged dark silhouette */
/* shows the keyhole tooth pattern (down, up, long, short). A wooden   */
/* bench at the bottom holds FOUR flat-vector keys side by side, each  */
/* with chunky distinct teeth: key1 = up,up,down,short; key2 =         */
/* down,up,long,short (CORRECT — matches the keyhole exactly);         */
/* key3 = up,down,short,long (the sneaky near-miss); key4 =            */
/* down,down,up,short. Click a key: a WRONG key flies to the lock,     */
/* bumps + shakes (sfx.fail + rate-limited onMistake) and bounces back */
/* to the bench. The CORRECT key flies to the keyhole (CSS transition  */
/* ~0.6s), slides in, rotates 90° (sfx.unlock), the plate glows, the   */
/* two door panels slide apart, warm light + sparkles flood out → win. */
/* Keys become non-interactive once the correct one is chosen.         */
/* hintPulse highlights the keyhole plate and the correct key.         */
/* Differs from every earlier level: silhouette tooth-pattern match    */
/* with an animated insert-and-turn payoff.                            */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

type Tooth = { dir: "up" | "down"; len: number };
type Teeth = Tooth[];

const KEY_TEETH: Teeth[] = [
  [
    { dir: "up", len: 15 },
    { dir: "up", len: 15 },
    { dir: "down", len: 15 },
    { dir: "down", len: 8 },
  ],
  [
    { dir: "down", len: 15 },
    { dir: "up", len: 15 },
    { dir: "down", len: 23 },
    { dir: "down", len: 8 },
  ], // CORRECT — matches the keyhole silhouette
  [
    { dir: "up", len: 15 },
    { dir: "down", len: 15 },
    { dir: "down", len: 8 },
    { dir: "down", len: 23 },
  ],
  [
    { dir: "down", len: 15 },
    { dir: "down", len: 15 },
    { dir: "up", len: 15 },
    { dir: "down", len: 8 },
  ],
];
const CORRECT = 1;
const KEY_LEFTS = ["10%", "21%", "32%", "43%"];
const FLY_LEFT = pctX(638).toFixed(1) + "%";
const FLY_TOP = pctY(258).toFixed(1) + "%";
const ORDINALS_FA = ["اول", "دوم", "سوم", "چهارم"];

export default function Level364({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [fly, setFly] = useState<number | null>(null);
  const [shakeDeg, setShakeDeg] = useState(0);
  const [chosen, setChosen] = useState(false);
  const [keyTurn, setKeyTurn] = useState(false);
  const [plateGlow, setPlateGlow] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlPlate = hintPulse > 0 && !chosen && !done && !solved;
  const hlKey = (i: number) => hintPulse > 0 && i === CORRECT && !chosen && !done && !solved;

  function correctSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    setChosen(true);
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setKeyTurn(true);
        sfx.unlock();
      }, 680)
    );
    timers.current.push(
      setTimeout(() => {
        setPlateGlow(true);
        sfx.sparkle();
      }, 1150)
    );
    timers.current.push(
      setTimeout(() => {
        setDoorsOpen(true);
        sfx.pop();
      }, 1450)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 1650));
    timers.current.push(setTimeout(() => sfx.fanfare(), 2050));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2400)
    );
  }

  function pickKey(i: number) {
    if (solved || doneRef.current || chosen || fly !== null) return;
    if (i !== CORRECT) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
    }
    sfx.click();
    setFly(i);
    if (i === CORRECT) {
      correctSeq();
      return;
    }
    setShakeDeg(0);
    timers.current.push(
      setTimeout(() => {
        setShakeDeg(-8);
        sfx.fail();
        onMistake({
          fa: "دندانه‌های این کلید با قفل جور نیست؛ قفل را خوب نگاه کن!",
          en: "This key's teeth don't match; look closely at the lock!",
        });
      }, 620)
    );
    timers.current.push(setTimeout(() => setShakeDeg(8), 720));
    timers.current.push(setTimeout(() => setShakeDeg(0), 820));
    timers.current.push(setTimeout(() => setFly(null), 1300)); // bounces back home with the springy transition
  }

  const lockGlow = plateGlow ? "drop-shadow(0 0 14px #FFD154)" : hlPlate ? "drop-shadow(0 0 12px #FFD154)" : undefined;

  return (
    <Scene bg="linear-gradient(180deg,#9C8C7C 0%,#B0A190 55%,#8A7A6C 100%)">
      {/* castle entrance scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* stone wall bricks */}
          <rect x="0" y="0" width="900" height="392" fill="#A99A8A" />
          <line x1="0" y1="70" x2="900" y2="70" stroke="#97897A" strokeWidth="4" opacity="0.7" />
          <line x1="0" y1="145" x2="900" y2="145" stroke="#97897A" strokeWidth="4" opacity="0.7" />
          <line x1="0" y1="220" x2="900" y2="220" stroke="#97897A" strokeWidth="4" opacity="0.7" />
          <line x1="0" y1="295" x2="900" y2="295" stroke="#97897A" strokeWidth="4" opacity="0.7" />
          {[110, 250, 390, 60, 200, 340, 830].map((x, i) => (
            <line key={i} x1={x} y1={i % 2 === 0 ? 0 : 70} x2={x} y2={i % 2 === 0 ? 70 : 145} stroke="#97897A" strokeWidth="4" opacity="0.55" />
          ))}
          {/* green castle banners */}
          {[152, 318].map((x, i) => (
            <g key={i}>
              <line x1={x} y1="60" x2={x} y2="106" stroke="#5D4037" strokeWidth="5" strokeLinecap="round" />
              <path d={`M ${x - 24} 106 h 48 v 74 l -24 -16 l -24 16 Z`} fill="#2E7D32" stroke="#1B5E20" strokeWidth="4" strokeLinejoin="round" />
              <circle cx={x} cy={140} r="8" fill="#FFD154" stroke="#C9A227" strokeWidth="2.6" />
            </g>
          ))}
          {/* ground */}
          <rect x="0" y="388" width="900" height="72" fill="#75655A" />
          <rect x="0" y="388" width="900" height="8" fill="#645548" />
          {[120, 300, 700, 830].map((x, i) => (
            <line key={i} x1={x - 26} y1={420 + i * 6} x2={x + 26} y2={420 + i * 6} stroke="#645548" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          ))}

          {/* ===== the gate ===== */}
          {/* warm light revealed behind the doors */}
          <g style={{ opacity: doorsOpen ? 1 : 0, transition: "opacity .8s ease" }}>
            <rect x="480" y="126" width="292" height="262" fill="#FFE082" />
            <rect x="520" y="150" width="212" height="238" fill="#FFF3C4" opacity="0.85" />
            <path d="M 626 258 L 540 126 L 570 126 Z" fill="#FFF3C4" opacity="0.6" />
            <path d="M 626 258 L 680 126 L 710 126 Z" fill="#FFF3C4" opacity="0.6" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${545 + i * 55} ${175 + (i % 2) * 45})`}>
                <path d="M 0 -8 L 2.2 -2.4 L 8 0 L 2.2 2.4 L 0 8 L -2.2 2.4 L -8 0 L -2.2 -2.4 Z" fill="#FFD154" style={{ animation: `float-up .9s ${i * 0.12}s ease-out both` }} />
              </g>
            ))}
          </g>
          {/* dark opening */}
          <rect x="480" y="126" width="292" height="262" fill="#2A1D14" />
          {/* door panels slide apart */}
          <g style={{ transform: doorsOpen ? "translateX(-92px)" : "translateX(0px)", transition: "transform .9s ease-in-out" }}>
            <rect x="483" y="129" width="142" height="256" rx="6" fill="#8B5E34" stroke="#5D4037" strokeWidth="6" />
            <line x1="530" y1="134" x2="530" y2="382" stroke="#6D4C2F" strokeWidth="4" />
            <line x1="578" y1="134" x2="578" y2="382" stroke="#6D4C2F" strokeWidth="4" />
            <rect x="487" y="168" width="134" height="12" rx="4" fill="#4E342E" />
            <rect x="487" y="336" width="134" height="12" rx="4" fill="#4E342E" />
            <circle cx="614" cy="252" r="6.5" fill="#4E342E" />
          </g>
          <g style={{ transform: doorsOpen ? "translateX(92px)" : "translateX(0px)", transition: "transform .9s ease-in-out" }}>
            <rect x="630" y="129" width="142" height="256" rx="6" fill="#8B5E34" stroke="#5D4037" strokeWidth="6" />
            <line x1="677" y1="134" x2="677" y2="382" stroke="#6D4C2F" strokeWidth="4" />
            <line x1="725" y1="134" x2="725" y2="382" stroke="#6D4C2F" strokeWidth="4" />
            <rect x="634" y="168" width="134" height="12" rx="4" fill="#4E342E" />
            <rect x="634" y="336" width="134" height="12" rx="4" fill="#4E342E" />
            <circle cx="641" cy="252" r="6.5" fill="#4E342E" />
          </g>

          {/* metal lock plate with the enlarged keyhole silhouette */}
          <g style={{ filter: lockGlow, transition: "filter .4s ease, opacity .5s ease", opacity: doorsOpen ? 0 : 1 }}>
            <rect x="573" y="193" width="130" height="130" rx="18" fill="#B7C4CC" stroke="#546E7A" strokeWidth="6" />
            <rect x="583" y="203" width="110" height="110" rx="12" fill="#90A4AE" />
            <circle cx="586" cy="206" r="3.5" fill="#546E7A" />
            <circle cx="690" cy="206" r="3.5" fill="#546E7A" />
            <circle cx="586" cy="310" r="3.5" fill="#546E7A" />
            <circle cx="690" cy="310" r="3.5" fill="#546E7A" />
            <g transform="translate(582 234) scale(0.75)">
              <g stroke="#263238" strokeWidth={0} fill="#263238">
                <circle cx="27" cy="32" r="19" />
                <rect x="44" y="27.5" width="100" height="9" rx="3" />
                {KEY_TEETH[CORRECT].map((t, i) => {
                  const x = 93 + i * 13;
                  return <rect key={i} x={x} y={t.dir === "up" ? 27.5 - t.len : 36.5} width="11" height={t.len} rx="2" />;
                })}
              </g>
              <g fill="none" stroke="#FFD154" strokeWidth="1.6" opacity="0.55">
                <circle cx="27" cy="32" r="19" />
                <rect x="44" y="27.5" width="100" height="9" rx="3" />
                {KEY_TEETH[CORRECT].map((t, i) => {
                  const x = 93 + i * 13;
                  return <rect key={i} x={x} y={t.dir === "up" ? 27.5 - t.len : 36.5} width="11" height={t.len} rx="2" />;
                })}
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* wooden bench under the keys */}
      <div className="absolute" style={{ left: "3%", width: "45%", bottom: "12.5%", height: "3.4%", background: "#8A6D3B", border: "4px solid #5D4037", borderRadius: 10, zIndex: 10 }} aria-hidden />

      {/* the four keys */}
      {KEY_TEETH.map((teeth, i) => {
        const flying = fly === i;
        const locked = chosen || done || solved;
        const rot = flying ? (keyTurn && i === CORRECT ? 90 : shakeDeg) : 0;
        return (
          <div
            key={i}
            className="absolute"
            style={{
              left: flying ? FLY_LEFT : KEY_LEFTS[i],
              top: flying ? FLY_TOP : "81%",
              width: flying ? "12.5%" : "11%",
              minWidth: 74,
              zIndex: flying ? 30 : 20,
              transform: `translate(-50%, -50%) rotate(${rot}deg)`,
              transition: `left .6s cubic-bezier(.3,1.15,.5,1), top .6s cubic-bezier(.3,1.15,.5,1), width .6s ease, transform ${keyTurn && flying ? ".55s cubic-bezier(.3,1.2,.4,1)" : ".12s ease"}`,
              filter: hlKey(i) ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              opacity: doorsOpen && flying ? 0 : 1,
            }}
          >
            <button
              type="button"
              aria-label={fa ? `کلید ${ORDINALS_FA[i]}` : `Key ${i + 1}`}
              disabled={fly !== null || locked}
              onClick={() => pickKey(i)}
              className="block w-full rounded-full border-none bg-transparent p-0"
              style={{ cursor: fly !== null || locked ? "default" : "pointer" }}
            >
              <KeyArt teeth={teeth} />
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa
              ? "دروازه باز شد! 🗝️✨"
              : "The gate is open! 🗝️✨"
            : fa
              ? "کدام کلید دروازهٔ قلعه را باز می‌کند؟ دندانه‌ها را با قفل مقایسه کن!"
              : "Which key opens the castle gate? Compare the teeth with the lock!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "دروازه باز شد! 🗝️✨" : "The gate is open! 🗝️✨"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#F48FB1", "#4DD0E1", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* flat-vector key: round bow + shaft + chunky teeth */
function KeyArt({ teeth }: { teeth: Teeth }) {
  return (
    <svg viewBox="0 0 150 64" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
      <g stroke="#B8860B" strokeWidth="3.4" fill="#E7B84F">
        <circle cx="27" cy="32" r="19" />
        <rect x="44" y="27.5" width="100" height="9" rx="3" />
        {teeth.map((t, i) => {
          const x = 93 + i * 13;
          return <rect key={i} x={x} y={t.dir === "up" ? 27.5 - t.len : 36.5} width="11" height={t.len} rx="2" />;
        })}
      </g>
      <circle cx="27" cy="32" r="8" fill="#B8860B" />
      <circle cx="27" cy="32" r="3.4" fill="#E7B84F" />
      <path d="M 52 30 h 30" stroke="#F7DE9C" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
