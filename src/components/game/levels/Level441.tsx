"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — Behind the Mirror («پشت آینه»). DOCX:                       */
/* «مجرم در اتاق قفل‌شده ناپدید شده است.» — slide the big mirror aside */
/* to uncover the hidden door. Mechanic: Mirror-Slide Hidden Door      */
/* (easy).                                                             */
/* SCENE: locked room — wallpaper wall, barred window top-right, wall  */
/* clock; center-left a BIG ornate gold mirror (sky-blue glass with a  */
/* cute plant reflection, small left edge hinting it can slide) that   */
/* COVERS a secret door (keyhole) drawn on a darker wall section.      */
/* INTERACTION: drag the mirror horizontally (useDragMove, x clamped   */
/* 0..260, tick sfx every ~80px). Release logic uses overElement:      */
/* while the mirror center is still over the door zone nothing happens */
/* (slight ease-back but it STAYS where dropped); once the mirror has  */
/* been dragged clear of the door zone (center outside door rect +     */
/* pad) it snaps fully aside (260), the door is revealed and the       */
/* keyhole glows → onProgress(.5). Tap the door → leaf swings open via */
/* scaleX revealing a dark passage → onProgress(1) → badge «در مخفی   */
/* پیدا شد!» + confetti → onSolved ~1.4s. Tapping the door while it is */
/* still covered → rate-limited onMistake.                             */
/* hintPulse: the mirror pulses until moved aside; then the door       */
/* pulses.                                                             */
/* KEY LAYOUT: door center (302,255) w 17.2% aspect 155/250; mirror    */
/* center (300,255) w 21% aspect 190/260; window (690,60)-(850,170);   */
/* clock (540,105) r 34.                                               */
/* NOTE: overElement(mirror, door) is TRUE at rest (mirror covers the */
/* door), so "revealed" = mirror center has LEFT the door zone         */
/* (!overElement) on release.                                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

function PlantArt() {
  return (
    <svg viewBox="0 0 60 70" className="block h-full w-full" aria-hidden>
      <g fill="#7CB56B" stroke="#5E9150" strokeWidth="2.5">
        <ellipse cx="30" cy="18" rx="11" ry="14" />
        <ellipse cx="15" cy="28" rx="8" ry="11" transform="rotate(-25 15 28)" />
        <ellipse cx="45" cy="28" rx="8" ry="11" transform="rotate(25 45 28)" />
      </g>
      <path d="M 18 44 L 42 44 L 38 66 L 22 66 Z" fill="#C98A65" stroke="#9C6B4A" strokeWidth="2.5" />
    </svg>
  );
}

export default function Level441({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [revealed, setRevealed] = useState(() => solved);
  const [opened, setOpened] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const doorRef = useRef<HTMLDivElement | null>(null);
  const lastWrongRef = useRef(0);
  const lastTickRef = useRef(0);
  const timers = useRef<number[]>([]);

  const drag = useDragMove((d, api) => {
    if (solved || celebrate) {
      api.reset();
      return;
    }
    const x = Math.max(0, Math.min(260, d.x));
    /* mirror center no longer over the door zone → snap aside + reveal */
    if (d.everMoved && !overElement(mirrorRef, doorRef, 30)) {
      api.setPos(260, 0);
      if (!revealed) {
        setRevealed(true);
        onProgress(0.5);
        sfx.unlock();
      }
    } else {
      /* released while still covering the door: ease back a touch but stay */
      api.setPos(Math.max(0, x - 24), 0);
    }
  });

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* sliding tick every ~80px */
  useEffect(() => {
    const x = Math.max(0, Math.min(260, drag.x));
    if (Math.abs(x - lastTickRef.current) >= 80) {
      lastTickRef.current = x;
      sfx.tick();
    }
  }, [drag.x]);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2000));
    onMistake(msg);
  }

  function tapDoor() {
    if (solved || celebrate) return;
    if (!revealed) {
      wrong({
        fa: "اول آینه را کنار بکش تا پشتش را ببینی!",
        en: "Slide the mirror aside first to see behind it!",
      });
      return;
    }
    if (opened) return;
    setOpened(true);
    setCelebrate(true);
    onProgress(1);
    sfx.whoosh();
    sfx.unlock();
    timers.current.push(window.setTimeout(() => sfx.chime(), 400));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 750));
    timers.current.push(window.setTimeout(() => onSolved(), 1900));
  }

  const mx = Math.max(0, Math.min(260, drag.x));
  const frozen = solved || celebrate;
  const hlMirror = hintPulse > 0 && !frozen && !revealed;
  const hlDoor = hintPulse > 0 && !frozen && revealed;

  return (
    <Scene bg="#F2E4CF">
      <style>{`
        @keyframes l441-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l441-key { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.5)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
      `}</style>

      {/* room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <pattern id="l441-wp" width="64" height="64" patternUnits="userSpaceOnUse">
              <rect width="64" height="64" fill="#F2E4CF" />
              <path d="M 32 14 L 40 24 L 32 34 L 24 24 Z" fill="#E8D5B8" />
              <circle cx="10" cy="52" r="3.5" fill="#EADBC2" />
              <circle cx="54" cy="52" r="3.5" fill="#EADBC2" />
            </pattern>
          </defs>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="url(#l441-wp)" stroke="#C9B187" strokeWidth="7" />
          <rect x="14" y="404" width="872" height="42" rx="12" fill="#E0CDA8" stroke="#C9B187" strokeWidth="4" />
          {/* darker wall section hiding the secret door */}
          <rect x="205" y="112" width="195" height="286" rx="10" fill="#E7D2AF" />
          {/* barred window */}
          <rect x="690" y="60" width="160" height="110" rx="12" fill="#CFE8F5" stroke="#8D6E63" strokeWidth="6" />
          <line x1="743" y1="60" x2="743" y2="170" stroke="#607D8B" strokeWidth="6" />
          <line x1="797" y1="60" x2="797" y2="170" stroke="#607D8B" strokeWidth="6" />
          <line x1="690" y1="115" x2="850" y2="115" stroke="#607D8B" strokeWidth="6" />
          {/* wall clock */}
          <circle cx="540" cy="105" r="34" fill="#FFFDF5" stroke="#8D6E63" strokeWidth="5" />
          <line x1="540" y1="105" x2="540" y2="83" stroke="#4E342E" strokeWidth="4" strokeLinecap="round" />
          <line x1="540" y1="105" x2="556" y2="112" stroke="#4E342E" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="540" cy="105" r="3.5" fill="#4E342E" />
          {/* potted plant (the one reflected in the mirror) */}
          <g transform="translate(620 336)">
            <PlantArt />
          </g>
        </svg>
      </div>

      {/* hidden door (behind the mirror) */}
      <div ref={doorRef} className="absolute" style={{ left: `${pctX(302)}%`, top: `${pctY(255)}%`, width: "17.2%", minWidth: 118, aspectRatio: "155 / 250", transform: "translate(-50%, -50%)", zIndex: 8, animation: hlDoor ? `l441-hint 1.1s ease-in-out ${hintPulse}` : undefined }}>
        <button
          type="button"
          aria-label={fa ? "در مخفی" : "hidden door"}
          onClick={tapDoor}
          disabled={frozen}
          className="relative block h-full w-full overflow-hidden border-0 bg-transparent p-0"
          style={{ cursor: frozen || opened ? "default" : "pointer", borderRadius: 12 }}
        >
          {/* dark passage behind the leaf */}
          <div className="absolute inset-0" style={{ background: "#2B2622", borderRadius: 12 }} aria-hidden>
            <div style={{ position: "absolute", left: "30%", bottom: "10%", width: "40%", height: "22%", background: "#1D1917", borderRadius: 6 }} />
          </div>
          {/* door leaf (swings open via scaleX) */}
          <div
            className="absolute inset-0"
            style={{ transform: opened ? "scaleX(0.14)" : "scaleX(1)", transformOrigin: "left center", transition: "transform .7s ease-in-out" }}
            aria-hidden
          >
            <svg viewBox="0 0 155 250" className="block h-full w-full">
              <rect x="2" y="2" width="151" height="246" rx="12" fill="#B08968" stroke="#6D4C41" strokeWidth="5" />
              <rect x="20" y="24" width="115" height="88" rx="9" fill="none" stroke="#8D6E63" strokeWidth="4" />
              <rect x="20" y="128" width="115" height="98" rx="9" fill="none" stroke="#8D6E63" strokeWidth="4" />
              <circle cx="130" cy="132" r="7" fill="#C9A227" stroke="#A8871F" strokeWidth="2" />
              {/* keyhole */}
              <g style={revealed && !opened ? { animation: "l441-key 1.1s ease-in-out infinite" } : undefined}>
                <circle cx="77" cy="200" r="9" fill={revealed ? "#FFD154" : "#C9A227"} stroke="#A8871F" strokeWidth="2.5" />
                <path d="M 74 206 L 80 206 L 82 220 L 72 220 Z" fill={revealed ? "#FFD154" : "#C9A227"} stroke="#A8871F" strokeWidth="2" />
              </g>
            </svg>
          </div>
        </button>
      </div>

      {/* the big ornate mirror (draggable) */}
      <div
        ref={mirrorRef}
        className="absolute"
        aria-label={fa ? "آینهٔ بزرگ (قابل کشیدن)" : "big mirror (draggable)"}
        role="img"
        {...(frozen ? {} : drag.bind)}
        style={{
          touchAction: "none",
          left: `${pctX(300)}%`,
          top: `${pctY(255)}%`,
          width: "21%",
          minWidth: 140,
          aspectRatio: "190 / 260",
          transform: `translate(calc(-50% + ${mx}px), -50%)`,
          zIndex: 14,
          cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
          animation: hlMirror ? `l441-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,.22))",
        }}
      >
        <svg viewBox="0 0 190 260" className="block h-full w-full" aria-hidden>
          {/* gold frame */}
          <rect x="2" y="2" width="186" height="256" rx="34" fill="#E6C15A" stroke="#B08930" strokeWidth="4" />
          {/* glass */}
          <rect x="18" y="18" width="154" height="224" rx="26" fill="#CFE8F5" stroke="#B08930" strokeWidth="3" />
          {/* cute plant reflection */}
          <g transform="translate(65 118) scale(1.0)" opacity="0.9">
            <PlantArt />
          </g>
          {/* glints */}
          <g fill="#FFFFFF" opacity="0.45">
            <path d="M 40 36 L 58 36 L 34 92 L 26 92 Z" />
            <path d="M 70 30 L 78 30 L 50 96 L 42 96 Z" />
          </g>
          {/* crown ornament */}
          <circle cx="95" cy="11" r="8" fill="#C9A227" stroke="#A8871F" strokeWidth="2.5" />
          {/* side edge suggesting it can slide */}
          <rect x="2" y="2" width="12" height="256" rx="6" fill="#B08930" opacity="0.85" />
        </svg>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "12%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "36%", top: "1.5%", width: "60%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#4E342E]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "راه فرار پشت آینه پیدا شد! 🚪"
              : "The escape route was behind the mirror! 🚪"
            : !revealed
              ? fa
                ? "اتاق قفل است... آینهٔ بزرگ را کنار بکش!"
                : "The room is locked... slide the big mirror aside!"
              : fa
                ? "یک در مخفی! کلیدش را بزن تا باز شود."
                : "A hidden door! Tap it to open."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "در مخفی پیدا شد! 🚪✨" : "The hidden door found! 🚪✨"}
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
