"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 483 — The Memory Bank («حافظهٔ ماشین زمان»). World 51:          */
/* «ماشین زمان فقط با خاطره کار می‌کند.» — a cozy bronze time-lab.      */
/* A faded old photo lies on the wooden desk; the time machine waits    */
/* with a dashed memory slot under its sleepy viewport. Tap the photo   */
/* to develop it (color pops in), then drag it into the memory slot:    */
/* the slot turns green, the machine's face wakes up happy, the body    */
/* glows → win. Mechanic: Photo-Develop Memory Slot (easy).             */
/* SCENE: bg #33241C; time machine body centered (600,230) w24% with    */
/* dial, antenna, sleepy viewport face; memory slot (600,318) w9%       */
/* dashed border + faint photo silhouette; wooden desk (170,335) w27%;  */
/* faded photo on desk (170,292) w10% grayscale opacity .45 rot -6°;    */
/* wall clock (150,110); window (830,105).                              */
/* INTERACTION: tap photo → developed=true (sparkle sfx, onProgress     */
/* .5). Dragging before developing → toast «اول عکس را ظاهر کن!» +      */
/* mistake, spring back. After developing, drag (useDragMove, live      */
/* follow); drop with overElement(photo,slot,26) → snap into slot,      */
/* slot border #66BB6A, face happy, glow → winSequence badge            */
/* «ماشین به یاد می‌آورد!»; drop elsewhere → spring back + mistake.     */
/* Tap machine → mistake «ماشین منتظر یک خاطره است...».                 */
/* hintPulse: 1→glow photo; 2→glow photo+slot; 3→glow slot strongly.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const DESK = { x: 170, y: 335 };
const PHOTO = { x: 170, y: 292 };
const MACHINE = { x: 600, y: 230 };
const SLOT = { x: 600, y: 318 };

/* cozy time machine: copper body, dial, antenna, viewport face */
function MachineArt({ happy }: { happy: boolean }) {
  return (
    <svg viewBox="0 0 260 210" className="block h-full w-full" aria-hidden>
      {/* antenna */}
      <line x1="130" y1="34" x2="130" y2="10" stroke="#8B5A2B" strokeWidth="6" strokeLinecap="round" />
      <circle cx="130" cy="10" r="9" fill="#FFD154" stroke="#B8860B" strokeWidth="4" />
      {/* body */}
      <rect x="14" y="34" width="232" height="150" rx="26" fill="#B87333" stroke="#8B5A2B" strokeWidth="6" />
      <rect x="26" y="46" width="208" height="126" rx="18" fill="#CD9058" opacity="0.55" />
      {/* copper rivets */}
      <circle cx="34" cy="54" r="4" fill="#8B5A2B" />
      <circle cx="226" cy="54" r="4" fill="#8B5A2B" />
      <circle cx="34" cy="166" r="4" fill="#8B5A2B" />
      <circle cx="226" cy="166" r="4" fill="#8B5A2B" />
      {/* dial */}
      <circle cx="62" cy="110" r="26" fill="#FFF3DC" stroke="#8B5A2B" strokeWidth="5" />
      <line x1="62" y1="110" x2="62" y2="92" stroke="#8B5A2B" strokeWidth="4" strokeLinecap="round" />
      <line x1="62" y1="110" x2="76" y2="118" stroke="#C25E5E" strokeWidth="4" strokeLinecap="round" />
      <circle cx="62" cy="110" r="3" fill="#8B5A2B" />
      {/* viewport with face */}
      <circle cx="160" cy="110" r="38" fill="#3A2B20" stroke="#8B5A2B" strokeWidth="6" />
      <circle cx="160" cy="110" r="30" fill={happy ? "#FFE9B8" : "#5C4636"} style={{ transition: "fill .6s ease" }} />
      {happy ? (
        <g>
          <circle cx="150" cy="104" r="4.5" fill="#4E342E" />
          <circle cx="170" cy="104" r="4.5" fill="#4E342E" />
          <path d="M 148 118 Q 160 128 172 118" fill="none" stroke="#4E342E" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ) : (
        <g opacity="0.8">
          <path d="M 144 104 Q 150 109 156 104" fill="none" stroke="#C9B295" strokeWidth="3" strokeLinecap="round" />
          <path d="M 164 104 Q 170 109 176 104" fill="none" stroke="#C9B295" strokeWidth="3" strokeLinecap="round" />
          <circle cx="160" cy="120" r="2.5" fill="#C9B295" />
        </g>
      )}
      {/* side pipes */}
      <rect x="6" y="86" width="12" height="26" rx="5" fill="#8B5A2B" />
      <rect x="242" y="86" width="12" height="26" rx="5" fill="#8B5A2B" />
      {/* feet */}
      <rect x="40" y="182" width="34" height="16" rx="7" fill="#8B5A2B" />
      <rect x="186" y="182" width="34" height="16" rx="7" fill="#8B5A2B" />
    </svg>
  );
}

/* the old photograph: sepia scene; grayscale until developed */
function PhotoArt({ developed }: { developed: boolean }) {
  return (
    <svg viewBox="0 0 110 92" className="block h-full w-full" aria-hidden>
      <rect x="3" y="3" width="104" height="86" rx="8" fill="#FFFDF5" stroke="#C9B295" strokeWidth="4" />
      <rect x="12" y="12" width="86" height="60" rx="5" fill={developed ? "#FFE9A8" : "#D8D2C6"} style={{ transition: "fill .8s ease" }} />
      <circle cx="30" cy="28" r="9" fill={developed ? "#FFB74D" : "#B9B2A4"} style={{ transition: "fill .8s ease" }} />
      <path d="M 14 70 L 40 42 L 56 58 L 70 46 L 96 70 Z" fill={developed ? "#7CB56B" : "#A8A093"} style={{ transition: "fill .8s ease" }} />
      <path d="M 52 70 L 72 52 L 96 70 Z" fill={developed ? "#4E7E43" : "#8F887B"} style={{ transition: "fill .8s ease" }} />
      <rect x="12" y="74" width="86" height="8" rx="3" fill={developed ? "#E8D9B0" : "#C4BDAF"} opacity="0.7" />
    </svg>
  );
}

/* wooden desk */
function DeskArt() {
  return (
    <svg viewBox="0 0 250 110" className="block h-full w-full" aria-hidden>
      <rect x="8" y="18" width="234" height="22" rx="10" fill="#8B5A2B" stroke="#6B4423" strokeWidth="5" />
      <path d="M 20 29 L 230 29" stroke="#A9743C" strokeWidth="3" opacity="0.7" />
      <rect x="26" y="40" width="16" height="58" rx="6" fill="#7A4E28" />
      <rect x="208" y="40" width="16" height="58" rx="6" fill="#7A4E28" />
      <rect x="60" y="40" width="130" height="10" rx="4" fill="#6B4423" opacity="0.55" />
    </svg>
  );
}

/* small wall clock */
function WallClockArt() {
  return (
    <svg viewBox="0 0 80 80" className="block h-full w-full" aria-hidden>
      <circle cx="40" cy="40" r="34" fill="#8B5A2B" />
      <circle cx="40" cy="40" r="26" fill="#FFF3DC" stroke="#6B4423" strokeWidth="3" />
      <line x1="40" y1="40" x2="40" y2="24" stroke="#4E342E" strokeWidth="4" strokeLinecap="round" />
      <line x1="40" y1="40" x2="52" y2="46" stroke="#4E342E" strokeWidth="3" strokeLinecap="round" />
      <circle cx="40" cy="40" r="3" fill="#4E342E" />
    </svg>
  );
}

/* arched window with warm light */
function WindowArt() {
  return (
    <svg viewBox="0 0 90 110" className="block h-full w-full" aria-hidden>
      <path d="M 10 100 L 10 42 Q 10 10 45 10 Q 80 10 80 42 L 80 100 Z" fill="#FFE9B8" stroke="#8B5A2B" strokeWidth="7" />
      <line x1="45" y1="12" x2="45" y2="98" stroke="#8B5A2B" strokeWidth="4" />
      <line x1="12" y1="56" x2="78" y2="56" stroke="#8B5A2B" strokeWidth="4" />
    </svg>
  );
}

export default function Level483({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [developed, setDeveloped] = useState(() => solved);
  const [photoIn, setPhotoIn] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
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
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  /* tap the faded photo → develop it */
  function developPhoto() {
    if (winRef.current || solved || celebrate || developed) return;
    setDeveloped(true);
    onProgress(0.5);
    sfx.sparkle();
  }

  /* photo drag: needs developing first; then drag into the memory slot */
  const photoDrag = useDragMove((d, api) => {
    api.reset();
    if (winRef.current || solved || celebrate) return;
    if (!developed) {
      if (d.everMoved) wrong({ fa: "اول عکس را ظاهر کن!", en: "Develop the photo first!" });
      else developPhoto();
      return;
    }
    if (!d.everMoved) return;
    if (overElement(photoRef, slotRef, 26)) {
      setPhotoIn(true);
      sfx.click();
      timers.current.push(window.setTimeout(() => winSequence(), 420));
    } else {
      wrong({ fa: "جایگاه حافظه جای دیگری است!", en: "The memory slot is somewhere else!" });
    }
  });

  function tapMachine() {
    if (winRef.current || solved || celebrate) return;
    wrong({ fa: "ماشین منتظر یک خاطره است...", en: "The machine is waiting for a memory..." });
  }

  const frozen = solved || celebrate;
  const machineHappy = photoIn || frozen;
  const hlPhoto = (hintPulse === 1 || hintPulse === 2) && !frozen;
  const hlSlot = (hintPulse === 2 || hintPulse >= 3) && !frozen;
  const slotStrong = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#33241C">
      <style>{`
        @keyframes l483-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l483-slotglow { 0%,100% { filter: drop-shadow(0 0 4px rgba(102,187,106,.5)); } 50% { filter: drop-shadow(0 0 16px #FFD154); } }
        @keyframes l483-machineglow { 0%,100% { filter: drop-shadow(0 0 8px rgba(255,209,84,.55)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l483-pop { 0% { transform: translate(-50%, -50%) scale(.6) rotate(-6deg); } 70% { transform: translate(-50%, -50%) scale(1.12) rotate(2deg); } 100% { transform: translate(-50%, -50%) scale(1) rotate(-3deg); } }
        @keyframes l483-twinkle { 0% { opacity: .25; } 100% { opacity: .85; } }
      `}</style>

      {/* scenery: warm bronze time-lab */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#33241C" stroke="#5C4636" strokeWidth="7" />
          {/* floor band */}
          <rect x="6" y="368" width="888" height="86" fill="#402E24" opacity="0.9" />
          <path d="M 6 372 L 894 372" stroke="#5C4636" strokeWidth="4" opacity="0.8" />
          {/* gear decorations */}
          <circle cx="320" cy="96" r="34" fill="none" stroke="#5C4636" strokeWidth="6" strokeDasharray="9 8" opacity="0.7" />
          <circle cx="320" cy="96" r="12" fill="none" stroke="#5C4636" strokeWidth="5" opacity="0.7" />
          <circle cx="712" cy="330" r="26" fill="none" stroke="#5C4636" strokeWidth="5" strokeDasharray="8 7" opacity="0.6" />
          {/* floating dust */}
          {(
            [
              [250, 180, 4],
              [420, 120, 3],
              [740, 210, 4],
              [520, 70, 3],
              [80, 250, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`dm${si}`} cx={sx} cy={sy} r={sr} fill="#C9A876" style={{ animation: `l483-twinkle ${1.7 + (si % 3) * 0.6}s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* wall clock */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(150)}%`, top: `${pctY(110)}%`, width: "7%", minWidth: 46, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 8, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }}>
        <WallClockArt />
      </div>

      {/* window */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(830)}%`, top: `${pctY(105)}%`, width: "7%", minWidth: 50, aspectRatio: "90 / 110", transform: "translate(-50%, -50%)", zIndex: 8, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.35))" }}>
        <WindowArt />
      </div>

      {/* the time machine (tap → waiting-for-memory mistake) */}
      <div
        role="button"
        aria-label={fa ? "ماشین زمان" : "time machine"}
        onClick={tapMachine}
        style={{
          position: "absolute",
          left: `${pctX(MACHINE.x)}%`,
          top: `${pctY(MACHINE.y)}%`,
          width: "24%",
          minWidth: 170,
          aspectRatio: "260 / 210",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
          animation: machineHappy ? "l483-machineglow 1.6s ease-in-out infinite" : undefined,
          filter: machineHappy ? undefined : "drop-shadow(0 5px 7px rgba(0,0,0,.35))",
        }}
      >
        <MachineArt happy={machineHappy} />
      </div>

      {/* memory slot (dashed) with faint photo silhouette */}
      <div
        ref={(el) => {
          slotRef.current = el;
        }}
        role="img"
        aria-label={fa ? "جایگاه حافظهٔ ماشین زمان" : "machine memory slot"}
        style={{
          position: "absolute",
          left: `${pctX(SLOT.x)}%`,
          top: `${pctY(SLOT.y)}%`,
          width: "9%",
          minWidth: 62,
          aspectRatio: "86 / 60",
          transform: "translate(-50%, -50%)",
          zIndex: photoIn ? 18 : 16,
          borderRadius: 12,
          border: `3px dashed ${photoIn ? "#66BB6A" : "#C9A876"}`,
          background: photoIn ? "rgba(102,187,106,.14)" : "rgba(255,243,220,.08)",
          boxShadow: photoIn ? "0 0 12px rgba(102,187,106,.6)" : "none",
          transition: "border-color .5s ease, background .5s ease, box-shadow .5s ease",
          animation: photoIn ? undefined : slotStrong ? "l483-slotglow 1.1s ease-in-out infinite" : hlSlot ? `l483-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        {!photoIn && (
          <svg viewBox="0 0 86 60" className="block h-full w-full" aria-hidden>
            <rect x="20" y="12" width="46" height="36" rx="5" fill="#C9A876" opacity="0.28" />
            <circle cx="34" cy="24" r="6" fill="#C9A876" opacity="0.3" />
            <path d="M 22 44 L 38 28 L 48 38 L 56 32 L 64 44 Z" fill="#C9A876" opacity="0.3" />
          </svg>
        )}
      </div>

      {/* wooden desk */}
      <div className="absolute" aria-hidden style={{ left: `${pctX(DESK.x)}%`, top: `${pctY(DESK.y)}%`, width: "27%", minWidth: 180, aspectRatio: "250 / 110", transform: "translate(-50%, -50%)", zIndex: 12, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.3))" }}>
        <DeskArt />
      </div>

      {/* the old photo: tap to develop, then drag into the slot */}
      <div
        ref={(el) => {
          photoRef.current = el;
        }}
        role="button"
        aria-label={fa ? (developed ? "عکس ظاهرشده" : "عکس قدیمی محو") : developed ? "developed photo" : "faded old photo"}
        {...(frozen || photoIn ? {} : photoDrag.bind)}
        style={{
          position: "absolute",
          left: `${pctX(photoIn ? SLOT.x : PHOTO.x)}%`,
          top: `${pctY(photoIn ? SLOT.y : PHOTO.y)}%`,
          width: "10%",
          minWidth: 66,
          aspectRatio: "110 / 92",
          transform: photoIn
            ? "translate(-50%, -50%) rotate(-3deg)"
            : `translate(calc(-50% + ${photoDrag.x}px), calc(-50% + ${photoDrag.y}px)) rotate(-6deg)`,
          zIndex: photoIn ? 18 : photoDrag.dragging ? 30 : 20,
          cursor: frozen || photoIn ? "default" : developed ? (photoDrag.dragging ? "grabbing" : "grab") : "pointer",
          transition: photoDrag.dragging ? "none" : "left .45s cubic-bezier(.5,1.6,.4,1), top .45s cubic-bezier(.5,1.6,.4,1), transform .45s ease",
          filter: developed ? "drop-shadow(0 4px 6px rgba(0,0,0,.3))" : "grayscale(1) opacity(.45) drop-shadow(0 3px 5px rgba(0,0,0,.3))",
          animation: photoIn ? "l483-pop .5s ease both" : developed ? undefined : hlPhoto ? `l483-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <PhotoArt developed={developed} />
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E3C9A2]" style={{ textShadow: "0 1px 3px rgba(10,5,10,.85)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "عکس قدیمی را ظاهر کردم و در جایگاه حافظه گذاشتم؛ ماشین زمان با خاطره‌ها روشن شد."
              : "I developed the old photo and placed it in the memory slot; the machine lit up with memories."
            : fa
              ? "ماشین زمان فقط با خاطره کار می‌کند."
              : "The time machine runs only on memories."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #8B5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ماشین به یاد می‌آورد!" : "The machine remembers!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#8B5A2B" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
