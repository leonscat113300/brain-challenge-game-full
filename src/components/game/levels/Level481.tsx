"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Lying Wall («دیوار دروغگو»). DOCX:                        */
/* «شخصیت باید از دیوار عبور کند.» — the character refuses to move:      */
/* dragging him only makes him wiggle back. The trick is to drag the     */
/* big brick WALL itself outward (rightward ≥110px): it slides aside,    */
/* revealing a hidden secret door that was fully covered behind its      */
/* right portion, the door creaks open and the character walks through.  */
/* Mechanic: Wall-Slide Secret Reveal (special).                         */
/* SCENE: warm room tint; hopeful character at (240,300); brick wall     */
/* panel spanning x 420..640, y 120..360 (smug face) with a subtle       */
/* outward arrow doodle near its right edge; hidden amber door behind    */
/* the wall's right portion at (588,280).                                */
/* INTERACTION: dragging the character → he wiggles back to origin +     */
/* throttled mistake «من از اینجا تکان نمی‌خورم؛ شاید خود دیوار را        */
/* بکشی؟». The wall is draggable (useDragMove): release dragged ≥110px   */
/* rightward → wall slides right (+250 logical px) revealing the door,   */
/* door creaks open (scaleX hinge swing), character walks through the    */
/* doorway, badge «در مخفی باز شد!» → win. Shorter drag → silent snap    */
/* back (no mistake).                                                    */
/* hintPulse: 1→glow character; 2→glow the wall; 3→glow wall + outward   */
/* arrow indicator.                                                      */
/* KEY LAYOUT: char (240,300) w9.5%; wall (530,240) w23.5%; door         */
/* (588,280) w9%; arrow (672,238) w7%.                                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const WALL_X = 530;
const WALL_X_OPEN = 780; /* +250 logical px → left edge clears the hidden door */
const DRAG_THRESHOLD = 110;

/* hopeful character: round head, small body, clasped hands */
function CharArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* hair tuft */}
      <path d="M 38 18 Q 55 2 72 18 Q 62 12 55 14 Q 46 12 38 18 Z" fill="#8F5A2E" />
      {/* head */}
      <circle cx="55" cy="42" r="30" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="4" />
      {/* raised hopeful brows + big eyes */}
      <path d="M 36 30 Q 43 25 50 30" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 60 30 Q 67 25 74 30" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="44" cy="40" r="5" fill="#4E342E" />
      <circle cx="66" cy="40" r="5" fill="#4E342E" />
      <circle cx="46" cy="38" r="1.8" fill="#FFFFFF" />
      <circle cx="68" cy="38" r="1.8" fill="#FFFFFF" />
      {/* big hopeful smile */}
      <path d="M 44 52 Q 55 64 66 52" fill="none" stroke="#4E342E" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="35" cy="50" r="4" fill="#F48FB1" opacity="0.5" />
      <circle cx="75" cy="50" r="4" fill="#F48FB1" opacity="0.5" />
      {/* body */}
      <rect x="36" y="74" width="38" height="44" rx="16" fill="#7CB56B" stroke="#4E7E43" strokeWidth="4" />
      <circle cx="55" cy="90" r="2.5" fill="#4E7E43" />
      <circle cx="55" cy="100" r="2.5" fill="#4E7E43" />
      {/* clasped hopeful hands */}
      <path d="M 37 86 Q 28 100 44 106" fill="none" stroke="#7CB56B" strokeWidth="9" strokeLinecap="round" />
      <path d="M 73 86 Q 82 100 66 106" fill="none" stroke="#7CB56B" strokeWidth="9" strokeLinecap="round" />
      <circle cx="46" cy="108" r="5.5" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="2.5" />
      <circle cx="64" cy="108" r="5.5" fill="#FFE3C2" stroke="#D9A05B" strokeWidth="2.5" />
      {/* legs + shoes */}
      <rect x="42" y="116" width="11" height="20" rx="4" fill="#6D4C41" />
      <rect x="57" y="116" width="11" height="20" rx="4" fill="#6D4C41" />
      <rect x="38" y="136" width="16" height="10" rx="4" fill="#4E342E" />
      <rect x="56" y="136" width="16" height="10" rx="4" fill="#4E342E" />
    </svg>
  );
}

/* big brick wall with a smug face */
function WallArt() {
  return (
    <svg viewBox="0 0 220 240" className="block h-full w-full" aria-hidden>
      <rect x="8" y="8" width="204" height="224" rx="18" fill="#C96F4A" stroke="#8F4A2E" strokeWidth="6" />
      {/* mortar lines */}
      <path d="M 8 46 L 212 46 M 8 82 L 212 82 M 8 118 L 212 118 M 8 154 L 212 154 M 8 190 L 212 190" stroke="#8F4A2E" strokeWidth="3" opacity="0.7" />
      {/* vertical joints, offset per row */}
      <path d="M 62 8 L 62 46 M 124 8 L 124 46 M 178 8 L 178 46" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      <path d="M 30 46 L 30 82 M 94 46 L 94 82 M 156 46 L 156 82" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      <path d="M 62 82 L 62 118 M 124 82 L 124 118 M 178 82 L 178 118" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      <path d="M 30 118 L 30 154 M 94 118 L 94 154 M 156 118 L 156 154" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      <path d="M 62 154 L 62 190 M 124 154 L 124 190 M 178 154 L 178 190" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      <path d="M 30 190 L 30 232 M 94 190 L 94 232 M 156 190 L 156 232" stroke="#8F4A2E" strokeWidth="3" opacity="0.55" />
      {/* smug face */}
      <path d="M 80 92 Q 88 85 96 92" fill="none" stroke="#5C2E1C" strokeWidth="4" strokeLinecap="round" />
      <path d="M 124 92 Q 132 85 140 92" fill="none" stroke="#5C2E1C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="88" cy="106" r="8" fill="#FFF3DC" stroke="#5C2E1C" strokeWidth="3" />
      <circle cx="132" cy="106" r="8" fill="#FFF3DC" stroke="#5C2E1C" strokeWidth="3" />
      <circle cx="90" cy="107" r="3.2" fill="#5C2E1C" />
      <circle cx="130" cy="107" r="3.2" fill="#5C2E1C" />
      <path d="M 92 128 Q 112 142 132 122" fill="none" stroke="#5C2E1C" strokeWidth="4.5" strokeLinecap="round" />
      {/* a few warm highlight bricks */}
      <rect x="14" y="14" width="40" height="26" rx="6" fill="#D97E56" opacity="0.6" />
      <rect x="166" y="196" width="40" height="30" rx="6" fill="#D97E56" opacity="0.5" />
    </svg>
  );
}

/* hidden secret door with swing-open panel + light rays */
function DoorArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 100 140" className="block h-full w-full" aria-hidden>
      {/* frame */}
      <rect x="8" y="6" width="84" height="130" rx="10" fill="#8F4A2E" />
      {/* doorway darkness + light revealed when open */}
      <rect x="16" y="14" width="68" height="116" rx="6" fill="#3A2213" />
      <g opacity={open ? 1 : 0} style={{ transition: "opacity .5s ease .2s" }}>
        <rect x="16" y="14" width="68" height="116" fill="#FFE9A8" />
        <g stroke="#FFF6D8" strokeWidth="4" strokeLinecap="round" opacity="0.85">
          <line x1="50" y1="72" x2="26" y2="30" />
          <line x1="50" y1="72" x2="74" y2="30" />
          <line x1="50" y1="72" x2="20" y2="96" />
          <line x1="50" y1="72" x2="80" y2="100" />
        </g>
        <circle cx="50" cy="72" r="13" fill="#FFFDF0" />
      </g>
      {/* door panel, swings open around the left hinge */}
      <g
        style={{
          transformBox: "fill-box",
          transformOrigin: "left center",
          transform: open ? "scaleX(0.12)" : "scaleX(1)",
          transition: "transform .9s cubic-bezier(.6,0,.4,1)",
        }}
      >
        <rect x="16" y="14" width="68" height="116" rx="6" fill="#E8A54B" stroke="#B97A2E" strokeWidth="4" />
        <path d="M 38 16 L 38 128 M 60 16 L 60 128" stroke="#B97A2E" strokeWidth="2.5" opacity="0.6" />
        <circle cx="74" cy="74" r="4.5" fill="#6B3E14" />
      </g>
    </svg>
  );
}

/* subtle hand-drawn outward arrow doodle */
function ArrowDoodle() {
  return (
    <svg viewBox="0 0 90 60" className="block h-full w-full" aria-hidden>
      <path d="M 12 34 Q 44 16 72 26" fill="none" stroke="#8F4A2E" strokeWidth="5" strokeLinecap="round" />
      <path d="M 60 12 L 80 26 L 58 40" fill="none" stroke="#8F4A2E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Level481({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [wallFinal, setWallFinal] = useState(() => solved);
  const [doorOpen, setDoorOpen] = useState(() => solved);
  const [walking, setWalking] = useState(() => solved);
  const [charPos, setCharPos] = useState<[number, number]>(() => (solved ? [588, 292] : [240, 300]));
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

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
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1300));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function startReveal() {
    if (winRef.current || solved || celebrate) return;
    sfx.whoosh();
    setWallFinal(true);
    onProgress(0.5);
    timers.current.push(
      window.setTimeout(() => {
        setDoorOpen(true);
        sfx.click();
      }, 650),
    );
    timers.current.push(
      window.setTimeout(() => {
        setWalking(true);
        setCharPos([588, 292]);
        sfx.pop();
      }, 1250),
    );
    timers.current.push(window.setTimeout(() => winSequence(), 2150));
  }

  /* character resists: any drag attempt wiggles him back home */
  const charDrag = useDragMove((d, api) => {
    api.reset();
    if (d.everMoved && !solved && !celebrate && !winRef.current) {
      wrong({ fa: "من از اینجا تکان نمی‌خورم؛ شاید خود دیوار را بکشی؟", en: "I won't budge; maybe drag the wall itself?" });
    }
  });

  /* the wall itself is the real draggable: ≥110px rightward reveals the door */
  const wallDrag = useDragMove((d, api) => {
    api.reset();
    if (!solved && !celebrate && !winRef.current && d.everMoved && d.x >= DRAG_THRESHOLD) {
      startReveal();
    }
    /* shorter drag → silent snap back (no mistake) */
  });

  const frozen = solved || celebrate;
  const hlChar = hintPulse === 1 && !frozen;
  const hlWall = hintPulse === 2 && !frozen;
  const hlWallArrow = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#FDF3E7">
      <style>{`
        @keyframes l481-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l481-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }
        @keyframes l481-resist {
          0%,100% { transform: translate(-50%, -50%) rotate(0deg); }
          25% { transform: translate(calc(-50% - 5px), -50%) rotate(-6deg); }
          75% { transform: translate(calc(-50% + 5px), -50%) rotate(6deg); }
        }
        @keyframes l481-walkbob { 0%,100% { transform: translate(-50%, -50%); } 50% { transform: translate(-50%, calc(-50% - 9px)) rotate(2deg); } }
        @keyframes l481-nudge { 0%,100% { transform: translateX(0); } 50% { transform: translateX(9px); } }
        @keyframes l481-twinkle { 0% { opacity: .3; } 100% { opacity: .9; } }
      `}</style>

      {/* scenery: warm room with wainscot, rug corner and window light */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FDF3E7" stroke="#E3C9A2" strokeWidth="7" />
          {/* wainscot band */}
          <rect x="6" y="250" width="888" height="10" fill="#F1E0C4" opacity="0.9" />
          {/* window with light shaft */}
          <rect x="660" y="60" width="150" height="110" rx="12" fill="#FFFDF5" stroke="#D9A05B" strokeWidth="6" />
          <path d="M 735 60 L 735 170 M 660 115 L 810 115" stroke="#D9A05B" strokeWidth="4" />
          <path d="M 680 180 L 590 330 L 760 330 L 800 180 Z" fill="#FFE9A8" opacity="0.22" />
          {/* tiny picture frame */}
          <rect x="90" y="80" width="70" height="56" rx="8" fill="#FFFDF5" stroke="#D9A05B" strokeWidth="5" />
          <path d="M 100 128 L 118 102 L 130 116 L 146 96 L 150 128 Z" fill="#CE93D8" opacity="0.6" />
          {/* dust motes */}
          {(
            [
              [180, 150, 4],
              [320, 90, 3],
              [740, 220, 4],
              [820, 300, 3],
              [60, 240, 3],
            ] as [number, number, number][]
          ).map(([sx, sy, sr], si) => (
            <circle key={`dm${si}`} cx={sx} cy={sy} r={sr} fill="#E3C9A2" style={{ animation: `l481-twinkle ${1.8 + (si % 3) * 0.5}s ease-in-out ${(si % 4) * 0.4}s infinite alternate` }} />
          ))}
        </svg>
      </div>

      {/* warm wooden floor */}
      <div className="absolute" aria-hidden style={{ left: "2%", right: "2%", top: `${pctY(372)}%`, bottom: "2%", background: "#EAD3AE", borderTop: "4px solid #D9B98B", borderRadius: "0 0 26px 26px", zIndex: 4 }}>
        <svg viewBox="0 0 860 90" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d="M 0 30 L 860 22 M 0 60 L 860 52" stroke="#D9B98B" strokeWidth="3" opacity="0.6" />
        </svg>
      </div>

      {/* hidden secret door behind the wall's right portion (revealed by sliding) */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "در مخفی" : "secret door"}
        style={{
          left: `${pctX(588)}%`,
          top: `${pctY(280)}%`,
          width: "9%",
          minWidth: 62,
          aspectRatio: "100 / 140",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
          filter: doorOpen ? "drop-shadow(0 0 12px rgba(255,209,84,.85))" : "none",
          transition: "filter .6s ease",
        }}
      >
        <DoorArt open={doorOpen} />
      </div>

      {/* the big lying wall (the real draggable) */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "دیوار آجری" : "brick wall"}
        {...(frozen ? {} : wallDrag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(wallFinal ? WALL_X_OPEN : WALL_X)}%`,
          top: `${pctY(240)}%`,
          width: "23.5%",
          minWidth: 168,
          aspectRatio: "220 / 240",
          transform: `translate(calc(-50% + ${wallDrag.x}px), calc(-50% + ${wallDrag.y}px))`,
          zIndex: wallDrag.dragging ? 30 : 24,
          cursor: frozen ? "default" : wallDrag.dragging ? "grabbing" : "grab",
          transition: wallDrag.dragging ? "none" : "left .8s cubic-bezier(.5,1.4,.4,1), transform .4s ease",
          animation: hlWall ? `l481-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: wallDrag.dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.3))" : "drop-shadow(0 4px 6px rgba(0,0,0,.18))",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: hlWall || hlWallArrow ? `l481-pulse 1.1s ease-in-out ${hintPulse}` : undefined }}>
          <WallArt />
        </div>
      </div>

      {/* outward arrow doodle near the wall edge */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(672)}%`,
          top: `${pctY(238)}%`,
          width: "7%",
          minWidth: 50,
          aspectRatio: "90 / 60",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          opacity: wallFinal ? 0 : 0.6,
          transition: "opacity .4s ease",
        }}
      >
        <div style={{ width: "100%", height: "100%", animation: !frozen ? "l481-nudge 1.6s ease-in-out infinite" : undefined, ...(hlWallArrow ? { animation: `l481-nudge 1.6s ease-in-out infinite, l481-hint 1.1s ease-in-out ${hintPulse}` } : {}) }}>
          <ArrowDoodle />
        </div>
      </div>

      {/* the hopeful (and very stubborn) character */}
      <div
        className="absolute"
        role="img"
        aria-label={fa ? "شخصیت امیدوار" : "hopeful character"}
        {...(frozen ? {} : charDrag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(charPos[0])}%`,
          top: `${pctY(charPos[1])}%`,
          width: "9.5%",
          minWidth: 72,
          aspectRatio: "110 / 150",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          cursor: frozen ? "default" : charDrag.dragging ? "grabbing" : "grab",
          transition: "left 1.4s ease-in-out, top 1.4s ease-in-out",
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            animation: charDrag.dragging ? "l481-resist .5s ease-in-out infinite" : walking && !solved ? "l481-walkbob .5s ease-in-out 3" : hlChar ? `l481-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <CharArt />
        </div>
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
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "به جای شخصیت، دیوار را به سمت بیرون کشیدم و در مخفی باز شد."
              : "Instead of the character, I dragged the wall outward and the secret door opened."
            : fa
              ? "شخصیت باید از دیوار عبور کند."
              : "The character must pass through the wall."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "در مخفی باز شد!" : "The secret door opened!"}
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
