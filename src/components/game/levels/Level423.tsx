"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 423 — The UV Lamp («چراغ فرابنفش»). DOCX:                      */
/* «دزد مجروح شده! رد خون پنهان به کجا می‌رسد؟» — «چراغ فرابنفش رد      */
/* خون را آشکار کرد؛ مسیر تا دریچهٔ کف اتاق می‌رسد.»                     */
/* Mechanic: UV Sweep Trail Reveal (easy). Dark room: DOOR (150,190) + */
/* half-open WINDOW (450,140) on the wall, small table right with a    */
/* draggable UV FLASHLIGHT (start 700,138; body #546E7A, violet lens   */
/* #B388FF). Six hidden blood-drop zones on the floor (300,380) →      */
/* (602,330) are invisible (opacity 0) until the lamp sweeps over them:*/
/* while dragging, an effect runs overElement(lampRef,                 */
/* zoneRefs.current[k], 30) for EACH of the 6 zones (refs.current[k]!) */
/* — first hit fades in a violet glow + teardrop with sfx.tick; a soft */
/* violet light disc glows under the lamp while dragging. onProgress   */
/* (.5) once at the first reveal; ALL 6 revealed → dashed violet trail */
/* line + sparkle. DOOR/WINDOW taps → rate-limited mistakes; HATCH     */
/* (650,332) before the full trail → mistake; HATCH after → lid flips  */
/* open, green check, sparkle burst, success sfx → onSolved ~1.4s      */
/* (onProgress 1). hintPulse: lamp pulses (0 found) → unrevealed zones */
/* pulse (1..5 found) → hatch pulses (all found). Lamp stays where     */
/* dropped (no snap-back).                                             */
/* KEY SVG COORDS: drops (300,380)(372,360)(450,340)(512,366)(562,354) */
/* (602,330); hatch (650,332); door (150,190); window (450,140); table */
/* top (610,150)-(790,170); lamp start (700,138).                      */
/* DIFFERS from L418 (heat brush on one paper): here the lamp reveals  */
/* MULTIPLE persistent floor zones forming a trail whose END POINT is  */
/* the answer among three exits.                                       */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(0,0,0,.55)" };

const DROPS = [
  { x: 300, y: 380 },
  { x: 372, y: 360 },
  { x: 450, y: 340 },
  { x: 512, y: 366 },
  { x: 562, y: 354 },
  { x: 602, y: 330 },
];
const HATCH = { x: 650, y: 332 };
const LAMP_START = { x: 700, y: 138 };
const WIN_SPARKS = [
  { x: 596, y: 292, d: 0 },
  { x: 702, y: 298, d: 0.12 },
  { x: 618, y: 368, d: 0.24 },
  { x: 688, y: 356, d: 0.36 },
  { x: 652, y: 272, d: 0.48 },
];
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const dropPath = (x: number, y: number) =>
  `M ${x} ${y - 10} C ${x + 6.5} ${y - 1} ${x + 5.5} ${y + 7} ${x} ${y + 9} C ${x - 5.5} ${y + 7} ${x - 6.5} ${y - 1} ${x} ${y - 10} Z`;

function LampArt() {
  return (
    <svg viewBox="0 0 110 62" className="block w-full" aria-hidden>
      <ellipse cx="17" cy="31" rx="11" ry="14" fill="#B388FF" opacity="0.3" />
      <path d="M 34 17 L 15 10 Q 7 10 7 18 L 7 44 Q 7 52 15 52 L 34 45 Z" fill="#546E7A" stroke="#37474F" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="18" cy="31" rx="8.5" ry="11" fill="#B388FF" stroke="#7E57C2" strokeWidth="3" />
      <circle cx="15.5" cy="27" r="2.2" fill="#E1BEE7" />
      <rect x="34" y="19" width="62" height="24" rx="10" fill="#546E7A" stroke="#37474F" strokeWidth="3" />
      <line x1="44" y1="23" x2="44" y2="39" stroke="#455A64" strokeWidth="3" strokeLinecap="round" />
      <circle cx="57" cy="28" r="2" fill="#263238" />
      <circle cx="67" cy="28" r="2" fill="#263238" />
      <path d="M 57 34 Q 62 38 67 34" stroke="#263238" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="79" cy="31" r="4.5" fill="#B388FF" stroke="#7E57C2" strokeWidth="2" />
    </svg>
  );
}

function DoorArt() {
  return (
    <svg viewBox="0 0 110 240" className="block h-full w-full" aria-hidden>
      <rect x="2" y="2" width="106" height="236" rx="12" fill="#4E342E" stroke="#3E2723" strokeWidth="4" />
      <rect x="12" y="14" width="86" height="216" rx="9" fill="#6D4C41" stroke="#3E2723" strokeWidth="3" />
      <rect x="24" y="32" width="62" height="84" rx="8" fill="none" stroke="#5D4037" strokeWidth="3" opacity="0.85" />
      <rect x="24" y="136" width="62" height="80" rx="8" fill="none" stroke="#5D4037" strokeWidth="3" opacity="0.85" />
      <circle cx="20" cy="126" r="5" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
    </svg>
  );
}

function WindowArt() {
  return (
    <svg viewBox="0 0 150 120" className="block h-full w-full" aria-hidden>
      <rect x="2" y="2" width="146" height="116" rx="10" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <rect x="12" y="12" width="126" height="96" rx="6" fill="#1C2431" />
      <circle cx="116" cy="34" r="12" fill="#FFF3C9" />
      <circle cx="111" cy="30" r="2.5" fill="#F1E0A0" />
      <circle cx="70" cy="26" r="1.6" fill="#FFF8E1" />
      <circle cx="92" cy="52" r="1.4" fill="#FFF8E1" />
      <circle cx="62" cy="72" r="1.6" fill="#FFF8E1" />
      {/* half-open sliding pane */}
      <rect x="12" y="12" width="60" height="96" rx="4" fill="#A1887F" stroke="#6D4C41" strokeWidth="3" />
      <circle cx="34" cy="52" r="2" fill="#4E342E" />
      <circle cx="48" cy="52" r="2" fill="#4E342E" />
      <path d="M 35 60 Q 41 65 47 60" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <rect x="66" y="12" width="4" height="96" fill="#5D4037" />
    </svg>
  );
}

function HatchLidArt() {
  return (
    <svg viewBox="0 0 100 92" className="block h-full w-full" aria-hidden>
      <rect x="4" y="4" width="92" height="84" rx="10" fill="#4E342E" stroke="#3E2723" strokeWidth="4" />
      <rect x="12" y="12" width="76" height="68" rx="8" fill="#5D4037" stroke="#3E2723" strokeWidth="2.5" />
      <circle cx="50" cy="46" r="15" fill="none" stroke="#90A4AE" strokeWidth="5" />
      <rect x="42" y="42" width="16" height="8" rx="4" fill="#90A4AE" />
      <rect x="24" y="2" width="14" height="6" rx="3" fill="#78909C" />
      <rect x="62" y="2" width="14" height="6" rx="3" fill="#78909C" />
    </svg>
  );
}

export default function Level423({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [revealed, setRevealed] = useState<boolean[]>(() => DROPS.map(() => false));
  const [hatchOpen, setHatchOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [winShake, setWinShake] = useState(false);
  const [hatchShake, setHatchShake] = useState(false);
  const lampRef = useRef<HTMLButtonElement | null>(null);
  const zoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const revealedRef = useRef<boolean[]>(DROPS.map(() => false));
  const progressRef = useRef(false);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const fa = lang === "fa";

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
      timers.current = [];
    };
  }, []);

  const lampDrag = useDragMove((d, api) => {
    if (solved || doneRef.current) {
      api.reset();
      return;
    }
    if (!d.everMoved) sfx.click(); /* plain tap: no penalty, lamp stays put */
  });

  /* while dragging: sweep-check every hidden drop zone (refs.current[k]) */
  useEffect(() => {
    if (!lampDrag.dragging || solved || doneRef.current) return;
    for (let k = 0; k < DROPS.length; k++) {
      if (revealedRef.current[k]) continue;
      const zone = zoneRefs.current[k];
      if (zone && lampRef.current && overElement(lampRef, zone, 30)) {
        revealedRef.current[k] = true;
        const next = [...revealedRef.current];
        setRevealed(next);
        sfx.tick();
        if (!progressRef.current) {
          progressRef.current = true;
          onProgress(0.5);
        }
        if (next.every(Boolean)) {
          timers.current.push(window.setTimeout(() => sfx.sparkle(), 160));
        }
      }
    }
  }, [lampDrag.x, lampDrag.y, lampDrag.dragging, solved, onProgress]);

  function wrongTap(setShake: (v: boolean) => void, msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1400) return;
    lastWrongRef.current = now;
    sfx.fail();
    setShake(true);
    timers.current.push(window.setTimeout(() => setShake(false), 700));
    onMistake(msg);
  }

  function tapDoor() {
    if (solved || doneRef.current) return;
    wrongTap(setDoorShake, {
      fa: "مسیر خونی به در نمی‌رسد؛ رد را با چراغ دنبال کن.",
      en: "The trail doesn't reach the door; follow it with the lamp.",
    });
  }

  function tapWindow() {
    if (solved || doneRef.current) return;
    wrongTap(setWinShake, {
      fa: "پنجره انتهای رد نیست؛ مسیر پایینِ اتاق را ببین.",
      en: "The window is not the trail's end; look at the lower path.",
    });
  }

  function tapHatch() {
    if (solved || doneRef.current) return;
    if (!revealed.every(Boolean)) {
      wrongTap(setHatchShake, {
        fa: "هنوز ردی دیده نمی‌شود؛ چراغ را روی زمین بکش.",
        en: "No trail visible yet; sweep the lamp over the floor.",
      });
      return;
    }
    doneRef.current = true;
    setHatchOpen(true);
    onProgress(1);
    sfx.sparkle();
    timers.current.push(window.setTimeout(() => sfx.chime(), 350));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 800));
    timers.current.push(
      window.setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1400)
    );
  }

  const revealedCount = revealed.filter(Boolean).length;
  const allRevealed = revealedCount === DROPS.length;
  const hlLamp = hintPulse > 0 && revealedCount === 0 && !done && !solved;
  const hlZones = hintPulse > 0 && revealedCount > 0 && !allRevealed && !done && !solved;
  const hlHatch = hintPulse > 0 && allRevealed && !done && !solved;

  return (
    <Scene bg="#1B2130">
      <style>{`
        @keyframes l423-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(179,136,255,.35)); } 50% { filter: drop-shadow(0 0 14px #B388FF); } }
        @keyframes l423-hintg { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.35)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l423-hintz { 0%,100% { opacity: .18; filter: drop-shadow(0 0 2px rgba(179,136,255,.3)); } 50% { opacity: .75; filter: drop-shadow(0 0 10px #CE93D8); } }
        @keyframes l423-no { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-6deg); } 60% { transform: rotate(6deg); } }
        @keyframes l423-star { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 30% { transform: scale(1.25) translateY(0); opacity: 1; } 100% { transform: scale(1) translateY(-18px); opacity: 0; } }
      `}</style>

      {/* night room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#232B3D" stroke="#10151F" strokeWidth="5" />
          {/* poster on the wall */}
          <rect x="286" y="88" width="74" height="94" rx="8" fill="#2E3A52" stroke="#1C2431" strokeWidth="4" />
          <circle cx="323" cy="120" r="14" fill="#37474F" />
          <path d="M 303 164 L 323 138 L 343 164 Z" fill="#37474F" />
          {/* wooden floor */}
          <rect x="25" y="296" width="850" height="139" rx="20" fill="#3B2E24" />
          <rect x="25" y="292" width="850" height="12" fill="#2E231C" />
          {[130, 300, 470, 640, 810].map((x) => (
            <line key={x} x1={x} y1="304" x2={x} y2="430" stroke="#2E231C" strokeWidth="3" opacity="0.8" />
          ))}
          {/* small table holding the UV lamp */}
          <rect x="628" y="168" width="16" height="136" rx="5" fill="#4E342E" stroke="#3E2723" strokeWidth="3" />
          <rect x="746" y="168" width="16" height="136" rx="5" fill="#4E342E" stroke="#3E2723" strokeWidth="3" />
          <rect x="610" y="150" width="180" height="20" rx="9" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
          <rect x="616" y="164" width="168" height="4" fill="#5D4037" opacity="0.7" />
          {/* the hidden trail line (dashed violet) — appears when all drops found */}
          <path
            d="M 300 380 L 372 360 L 450 340 L 512 366 L 562 354 L 602 330 L 650 332"
            fill="none"
            stroke="#CE93D8"
            strokeWidth="5"
            strokeDasharray="12 9"
            strokeLinecap="round"
            style={{ opacity: allRevealed ? 0.9 : 0, transition: "opacity .6s ease", filter: "drop-shadow(0 0 6px rgba(206,147,216,.8))" }}
          />
          {/* revealed / pulsing blood drops */}
          {DROPS.map((p, k) => (
            <g
              key={`dp${k}`}
              style={{
                opacity: revealed[k] ? 1 : 0,
                transition: "opacity .45s ease",
                animation: hlZones && !revealed[k] ? `l423-hintz 1.1s ease-in-out ${hintPulse}` : undefined,
              }}
            >
              <ellipse cx={p.x} cy={p.y + 2} rx="24" ry="12" fill="#CE93D8" opacity="0.22" />
              <ellipse cx={p.x} cy={p.y + 2} rx="13" ry="6.5" fill="#B388FF" opacity="0.38" />
              <path d={dropPath(p.x, p.y)} fill="#AD1457" stroke="#880E4F" strokeWidth="1.6" />
            </g>
          ))}
        </svg>
      </div>

      {/* invisible drag-target zones over the hidden drops */}
      {DROPS.map((p, k) => (
        <div
          key={`zn${k}`}
          ref={(el) => {
            zoneRefs.current[k] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "8%", minWidth: 52, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 5 }}
          aria-hidden
        />
      ))}

      {/* wooden door (wrong exit) */}
      <button
        type="button"
        aria-label={fa ? "در چوبی" : "the wooden door"}
        onClick={tapDoor}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(150)}%`, top: `${pctY(190)}%`, width: "12%", minWidth: 92, aspectRatio: "110 / 240", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer", animation: doorShake ? "l423-no .55s ease both" : undefined }}
      >
        <DoorArt />
      </button>

      {/* half-open window (wrong exit) */}
      <button
        type="button"
        aria-label={fa ? "پنجرهٔ نیمه‌باز" : "the half-open window"}
        onClick={tapWindow}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(140)}%`, width: "15%", minWidth: 110, aspectRatio: "150 / 120", transform: "translate(-50%, -50%)", zIndex: 12, cursor: solved || done ? "default" : "pointer", animation: winShake ? "l423-no .55s ease both" : undefined, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))" }}
      >
        <WindowArt />
      </button>

      {/* floor hatch (correct exit) */}
      <button
        type="button"
        aria-label={fa ? "دریچهٔ کف اتاق" : "the floor hatch"}
        onClick={tapHatch}
        disabled={solved || done}
        className="block absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(HATCH.x)}%`, top: `${pctY(HATCH.y)}%`, width: "11.5%", minWidth: 84, aspectRatio: "100 / 92", transform: "translate(-50%, -50%)", zIndex: 16, cursor: solved || done ? "default" : "pointer", animation: hatchShake ? "l423-no .55s ease both" : hlHatch ? `l423-hintg 1.1s ease-in-out ${hintPulse}` : undefined }}
      >
        <div className="relative h-full w-full" style={{ filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }}>
          <div className="absolute inset-0" style={{ borderRadius: 12, background: "#0B0F17", opacity: hatchOpen ? 1 : 0, transition: "opacity .6s ease .3s" }} aria-hidden />
          <div
            className="absolute inset-0"
            style={{
              transformOrigin: "center top",
              transform: hatchOpen ? "perspective(420px) rotateX(-104deg)" : undefined,
              transition: "transform .8s ease",
            }}
          >
            <HatchLidArt />
          </div>
        </div>
      </button>

      {/* draggable UV lamp */}
      <div
        className="absolute"
        style={{ left: `${pctX(LAMP_START.x)}%`, top: `${pctY(LAMP_START.y)}%`, width: "14%", minWidth: 100, aspectRatio: "110 / 62", transform: "translate(-50%, -50%)", zIndex: lampDrag.dragging ? 50 : 30 }}
      >
        <div
          className="pointer-events-none absolute"
          style={{
            left: "42%",
            top: "55%",
            width: "330%",
            aspectRatio: "1 / 1",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(179,136,255,.4) 0%, rgba(179,136,255,.14) 45%, rgba(179,136,255,0) 72%)",
            opacity: lampDrag.dragging ? 1 : 0,
            transition: "opacity .3s ease",
          }}
          aria-hidden
        />
        <button
          type="button"
          ref={(el) => {
            lampRef.current = el;
          }}
          {...(solved || done ? {} : lampDrag.bind)}
          aria-label={fa ? "چراغ فرابنفش (بگیر و روی زمین بکش)" : "UV lamp (drag it over the floor)"}
          disabled={solved || done}
          className="block w-full border-none bg-transparent p-0"
          style={{
            transform: `translate(${lampDrag.x}px, ${lampDrag.y}px)`,
            transition: lampDrag.dragging ? "none" : "transform .3s ease",
            touchAction: "none",
            cursor: lampDrag.dragging ? "grabbing" : solved || done ? "default" : "grab",
          }}
        >
          <div style={{ animation: hlLamp ? `l423-hint 1.1s ease-in-out ${hintPulse}` : undefined, filter: hlLamp ? undefined : "drop-shadow(0 4px 6px rgba(0,0,0,.4))" }}>
            <LampArt />
          </div>
        </button>
      </div>

      {/* green check over the opened hatch */}
      {hatchOpen && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(HATCH.x)}%`, top: `${pctY(272)}%`, width: "7%", minWidth: 42, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 30, animation: "pop-in .45s ease both" }} aria-hidden>
          <svg viewBox="0 0 40 40" className="block w-full">
            <circle cx="20" cy="20" r="17" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
            <path d="M 12 21 L 18 27 L 29 14" fill="none" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      {/* sparkle burst */}
      {hatchOpen &&
        WIN_SPARKS.map((p, k) => (
          <svg key={`sp${k}`} viewBox="0 0 20 20" className="pointer-events-none absolute z-30 w-[2.2%]" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, animation: `l423-star 1s ${p.d}s ease both` }} aria-hidden>
            <path d="M 10 1 L 12 7 L 18 7.5 L 13.5 11.5 L 15 17.5 L 10 14 L 5 17.5 L 6.5 11.5 L 2 7.5 L 8 7 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.4" />
          </svg>
        ))}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#FFF8E1]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "رد خون تا دریچهٔ کف می‌آمد! 🔦"
              : "The blood trail led to the floor hatch! 🔦"
            : allRevealed
              ? fa
                ? "رد پدیدار شد! حالا خروجیِ انتهای مسیر را بزن."
                : "The trail appeared! Tap the exit where it ends."
              : revealedCount > 0
                ? fa
                  ? "قطره‌ها درخشیدند! بقیهٔ رد را با چراغ پیدا کن."
                  : "Drops are glowing! Find the rest of the trail with the lamp."
                : fa
                  ? "زمین تمیز به نظر می‌رسد؛ چراغ فرابنفش را بگیر و روی کف اتاق بکش."
                  : "The floor looks clean; grab the UV lamp and sweep it over the floor."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#263238", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "دریچهٔ کف پیدا شد! 🕳️✨" : "The floor hatch found! 🕳️✨"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
