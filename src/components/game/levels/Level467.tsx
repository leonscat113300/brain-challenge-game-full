"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Visitor from the Future («مسافر آینده»). META:           */
/* «کدام شخصیت از آینده آمده است؟»                                      */
/* Inspect four cute townsfolk and spot the anachronism. Mechanic:     */
/* Gadget-Anachronism Spot (easy).                                     */
/* SCENE: pastel town square. FOUR cute flat characters in a row at    */
/* (250/400/550/700, y 260, each w ~13%): c0 elderly man with golden   */
/* pocket watch, c1 explorer with rolled paper map, c2 kid with        */
/* FLOATING glowing hologram phone (hovering flat screen with light    */
/* beams, gentle float CSS) = CORRECT, c3 photographer with vintage    */
/* film camera. Caption chips at y≈345: «ساعت جیبی»/«نقشهٔ کاغذی»/     */
/* «گوشی هولوگرام»/«دوربین قدیمی» — "Pocket watch"/"Paper map"/        */
/* "Hologram phone"/"Old camera".                                      */
/* INTERACTION: tap a character → magnify bubble above him with the    */
/* gadget bigger + name; c0/c1/c3 → bubble shows 1.2s then closes,     */
/* toast «این وسیله همین حالا هم وجود دارد!», onMistake (rate-limited),*/
/* bubble char shakes. c2 → beams intensify, badge                     */
/* «مسافر آینده پیدا شد! 🛸», win sequence.                             */
/* hintPulse: 1→glow all captions; 2→glow all characters; 3→glow ONLY  */
/* c2.                                                                 */
/* KEY LAYOUT: chars (250/400/550/700, 260), captions y 345.           */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ACCENT = "#6A1B9A";

const CHAR_X = [250, 400, 550, 700];
const CHAR_Y = 260;
const CHIP_Y = 345;

const CHIP_TEXT: { fa: string; en: string }[] = [
  { fa: "ساعت جیبی", en: "Pocket watch" },
  { fa: "نقشهٔ کاغذی", en: "Paper map" },
  { fa: "گوشی هولوگرام", en: "Hologram phone" },
  { fa: "دوربین قدیمی", en: "Old camera" },
];

/* ---- gadget arts (shared by character hands + magnify bubble) ---- */

function WatchArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path d="M -4 -34 Q 0 -42 4 -34" fill="none" stroke="#C9A86A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="0" cy="0" r="26" fill="#FFD154" stroke="#C9A86A" strokeWidth="5" />
      <circle cx="0" cy="0" r="17" fill="#FFFDF5" stroke="#C9A86A" strokeWidth="2.5" />
      <line x1="0" y1="0" x2="0" y2="-10" stroke="#6D4C41" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="0" y1="0" x2="7" y2="4" stroke="#6D4C41" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="0" cy="0" r="2.2" fill="#6D4C41" />
      <circle cx="0" cy="-26" r="4" fill="#C9A86A" />
    </g>
  );
}

function MapArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <rect x="-30" y="-9" width="60" height="18" rx="9" fill="#FFF8E1" stroke="#C9A86A" strokeWidth="3" />
      <ellipse cx="-30" cy="0" rx="6" ry="9" fill="#FFE082" stroke="#C9A86A" strokeWidth="2.5" />
      <ellipse cx="30" cy="0" rx="6" ry="9" fill="#FFE082" stroke="#C9A86A" strokeWidth="2.5" />
      <line x1="-16" y1="-4" x2="14" y2="-4" stroke="#CE93D8" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <line x1="-10" y1="3" x2="18" y2="3" stroke="#90CAF9" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      <circle cx="8" cy="-1" r="3" fill="#EF5350" opacity="0.85" />
    </g>
  );
}

function HoloArt({ beams, scale = 1 }: { beams: boolean; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* light beams under the floating screen */}
      <g opacity={beams ? 1 : 0.65} style={{ transition: "opacity .4s ease" }}>
        <polygon points="-16,2 16,2 6,26 -6,26" fill="#B388FF" opacity={beams ? 0.5 : 0.3} />
        <polygon points="-9,4 9,4 4,22 -4,22" fill="#EDE7F6" opacity={beams ? 0.75 : 0.45} />
      </g>
      {/* glow halo */}
      <ellipse cx="0" cy="0" rx="30" ry="20" fill="#B388FF" opacity={beams ? 0.35 : 0.18} style={{ transition: "opacity .4s ease" }} />
      {/* hovering flat screen */}
      <g transform="rotate(-8)">
        <rect x="-15" y="-24" width="30" height="48" rx="7" fill="#EDE7F6" stroke="#9575CD" strokeWidth="3.5" />
        <rect x="-11" y="-19" width="22" height="34" rx="4" fill="#B388FF" opacity="0.55" />
        <line x1="-8" y1="-12" x2="8" y2="-12" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
        <line x1="-8" y1="-5" x2="5" y2="-5" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <line x1="-8" y1="2" x2="7" y2="2" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <circle cx="0" cy="19" r="2.5" fill="#9575CD" />
      </g>
    </g>
  );
}

function CameraArt({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <rect x="-27" y="-14" width="54" height="30" rx="7" fill="#78909C" stroke="#455A64" strokeWidth="3.5" />
      <rect x="-14" y="-22" width="20" height="10" rx="4" fill="#90A4AE" stroke="#455A64" strokeWidth="3" />
      <circle cx="6" cy="1" r="10" fill="#37474F" stroke="#B0BEC5" strokeWidth="3" />
      <circle cx="6" cy="1" r="4.5" fill="#90CAF9" opacity="0.85" />
      <circle cx="-18" cy="1" r="4" fill="#FFF176" stroke="#F9A825" strokeWidth="2" />
      <rect x="18" y="-10" width="8" height="7" rx="2" fill="#FFD154" stroke="#F9A825" strokeWidth="2" />
    </g>
  );
}

/* ---- the four cute townsfolk (gadget held in hand) ---- */

function ElderArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <rect x="38" y="118" width="12" height="26" rx="5" fill="#5D4037" />
      <rect x="60" y="118" width="12" height="26" rx="5" fill="#5D4037" />
      <rect x="30" y="66" width="50" height="58" rx="18" fill="#B39DDB" stroke="#7E57C2" strokeWidth="3.5" />
      <line x1="55" y1="74" x2="55" y2="118" stroke="#9575CD" strokeWidth="3" />
      {/* cane */}
      <line x1="88" y1="84" x2="88" y2="138" stroke="#8D6E63" strokeWidth="6" strokeLinecap="round" />
      <circle cx="88" cy="80" r="6" fill="#8D6E63" />
      {/* head */}
      <circle cx="55" cy="36" r="25" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="3" />
      {/* white hair sides */}
      <path d="M 30 34 Q 28 18 42 14 Q 34 24 36 36 Z" fill="#ECEFF1" />
      <path d="M 80 34 Q 82 18 68 14 Q 76 24 74 36 Z" fill="#ECEFF1" />
      {/* glasses + eyes */}
      <circle cx="45" cy="36" r="8" fill="none" stroke="#5D4037" strokeWidth="2.5" />
      <circle cx="65" cy="36" r="8" fill="none" stroke="#5D4037" strokeWidth="2.5" />
      <line x1="53" y1="36" x2="57" y2="36" stroke="#5D4037" strokeWidth="2.5" />
      <circle cx="45" cy="36" r="3" fill="#4E342E" />
      <circle cx="65" cy="36" r="3" fill="#4E342E" />
      {/* mustache + smile */}
      <path d="M 46 48 Q 55 44 64 48 Q 55 52 46 48 Z" fill="#ECEFF1" />
      <path d="M 50 53 Q 55 58 60 53" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="36" cy="44" r="4" fill="#F8BBD0" opacity="0.8" />
      <circle cx="74" cy="44" r="4" fill="#F8BBD0" opacity="0.8" />
      {/* arm holding the golden watch */}
      <path d="M 34 84 C 26 92 26 100 30 106" fill="none" stroke="#B39DDB" strokeWidth="8" strokeLinecap="round" />
      <circle cx="31" cy="108" r="6" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="2" />
      <g transform="translate(31 130) scale(0.62)">
        <path d="M -4 -34 Q 0 -42 4 -34" fill="none" stroke="#C9A86A" strokeWidth="4" strokeLinecap="round" />
        <circle cx="0" cy="0" r="26" fill="#FFD154" stroke="#C9A86A" strokeWidth="5" />
        <circle cx="0" cy="0" r="17" fill="#FFFDF5" stroke="#C9A86A" strokeWidth="2.5" />
        <line x1="0" y1="0" x2="0" y2="-10" stroke="#6D4C41" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="0" y1="0" x2="7" y2="4" stroke="#6D4C41" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="0" cy="0" r="2.2" fill="#6D4C41" />
        <circle cx="0" cy="-26" r="4" fill="#C9A86A" />
      </g>
    </svg>
  );
}

function ExplorerArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <rect x="36" y="118" width="13" height="26" rx="5" fill="#8D6E63" />
      <rect x="61" y="118" width="13" height="26" rx="5" fill="#8D6E63" />
      {/* backpack */}
      <rect x="20" y="74" width="14" height="34" rx="6" fill="#C9A86A" stroke="#A1887F" strokeWidth="3" />
      <rect x="35" y="66" width="40" height="56" rx="16" fill="#A5D6A7" stroke="#66BB6A" strokeWidth="3.5" />
      {/* head */}
      <circle cx="55" cy="38" r="24" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="3" />
      {/* explorer hat */}
      <ellipse cx="55" cy="22" rx="34" ry="9" fill="#FFB74D" stroke="#E89B3C" strokeWidth="3" />
      <path d="M 36 20 Q 36 2 55 2 Q 74 2 74 20 Z" fill="#FFCC80" stroke="#E89B3C" strokeWidth="3" />
      {/* freckled face */}
      <circle cx="46" cy="40" r="3.5" fill="#4E342E" />
      <circle cx="64" cy="40" r="3.5" fill="#4E342E" />
      <circle cx="47" cy="39" r="1.2" fill="#FFFDF5" />
      <circle cx="65" cy="39" r="1.2" fill="#FFFDF5" />
      <path d="M 50 50 Q 55 55 60 50" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="41" cy="46" r="2" fill="#E8B87E" />
      <circle cx="69" cy="46" r="2" fill="#E8B87E" />
      {/* arm holding the rolled map */}
      <path d="M 72 84 C 82 90 84 98 80 106" fill="none" stroke="#A5D6A7" strokeWidth="8" strokeLinecap="round" />
      <circle cx="80" cy="108" r="6" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="2" />
      <g transform="translate(80 132) scale(0.68)">
        <rect x="-30" y="-9" width="60" height="18" rx="9" fill="#FFF8E1" stroke="#C9A86A" strokeWidth="3" />
        <ellipse cx="-30" cy="0" rx="6" ry="9" fill="#FFE082" stroke="#C9A86A" strokeWidth="2.5" />
        <ellipse cx="30" cy="0" rx="6" ry="9" fill="#FFE082" stroke="#C9A86A" strokeWidth="2.5" />
        <line x1="-16" y1="-4" x2="14" y2="-4" stroke="#CE93D8" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <line x1="-10" y1="3" x2="18" y2="3" stroke="#90CAF9" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      </g>
    </svg>
  );
}

function KidHoloArt({ beams, frozen }: { beams: boolean; frozen: boolean }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full overflow-visible" aria-hidden>
      <rect x="36" y="120" width="13" height="26" rx="5" fill="#37474F" />
      <rect x="61" y="120" width="13" height="26" rx="5" fill="#37474F" />
      <rect x="33" y="68" width="44" height="56" rx="16" fill="#F48FB1" stroke="#EC6A9C" strokeWidth="3.5" />
      {/* hood */}
      <circle cx="55" cy="40" r="25" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="3" />
      <path d="M 30 40 Q 28 12 55 10 Q 82 12 80 40 Q 80 22 55 20 Q 30 22 30 40 Z" fill="#F8BBD0" stroke="#EC6A9C" strokeWidth="3" />
      {/* face */}
      <circle cx="46" cy="42" r="3.5" fill="#4E342E" />
      <circle cx="64" cy="42" r="3.5" fill="#4E342E" />
      <circle cx="47" cy="41" r="1.2" fill="#FFFDF5" />
      <circle cx="65" cy="41" r="1.2" fill="#FFFDF5" />
      <path d="M 49 52 Q 55 58 61 52" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="40" cy="48" r="3.5" fill="#F8BBD0" opacity="0.85" />
      <circle cx="70" cy="48" r="3.5" fill="#F8BBD0" opacity="0.85" />
      {/* palm up under the hologram */}
      <path d="M 40 92 C 34 98 34 106 40 110" fill="none" stroke="#F48FB1" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="112" r="6" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="2" />
      {/* floating glowing hologram phone */}
      <g style={{ animation: frozen ? undefined : "l467-float 2.6s ease-in-out infinite" }}>
        <g transform="translate(62 66)">
          <g opacity={beams ? 1 : 0.65} style={{ transition: "opacity .4s ease" }}>
            <polygon points="-12,0 12,0 5,34 -5,34" fill="#B388FF" opacity={beams ? 0.5 : 0.28} />
            <polygon points="-6,2 6,2 3,30 -3,30" fill="#EDE7F6" opacity={beams ? 0.7 : 0.4} />
          </g>
          <ellipse cx="0" cy="-2" rx="24" ry="17" fill="#B388FF" opacity={beams ? 0.35 : 0.18} style={{ transition: "opacity .4s ease" }} />
          <g transform="rotate(-8)">
            <rect x="-12" y="-20" width="24" height="40" rx="6" fill="#EDE7F6" stroke="#9575CD" strokeWidth="3" />
            <rect x="-9" y="-16" width="18" height="28" rx="3.5" fill="#B388FF" opacity="0.55" />
            <line x1="-6" y1="-10" x2="6" y2="-10" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
            <line x1="-6" y1="-4" x2="4" y2="-4" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
            <circle cx="0" cy="15" r="2" fill="#9575CD" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function PhotographerArt() {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      <rect x="36" y="118" width="13" height="26" rx="5" fill="#455A64" />
      <rect x="61" y="118" width="13" height="26" rx="5" fill="#455A64" />
      <rect x="33" y="66" width="44" height="56" rx="16" fill="#FFF59D" stroke="#F9A825" strokeWidth="3.5" />
      {/* head */}
      <circle cx="55" cy="38" r="24" fill="#FFCC9C" stroke="#E8A25E" strokeWidth="3" />
      {/* cap */}
      <path d="M 32 30 Q 32 12 55 12 Q 78 12 78 30 Z" fill="#90CAF9" stroke="#547AA3" strokeWidth="3" />
      <rect x="30" y="28" width="52" height="8" rx="4" fill="#64B5F6" stroke="#547AA3" strokeWidth="2.5" />
      <rect x="72" y="26" width="16" height="6" rx="3" fill="#64B5F6" stroke="#547AA3" strokeWidth="2.5" />
      {/* face */}
      <circle cx="46" cy="42" r="3.5" fill="#37474F" />
      <circle cx="64" cy="42" r="3.5" fill="#37474F" />
      <circle cx="47" cy="41" r="1.2" fill="#FFFDF5" />
      <circle cx="65" cy="41" r="1.2" fill="#FFFDF5" />
      <path d="M 50 51 Q 55 56 60 51" fill="none" stroke="#37474F" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="40" cy="47" r="3.5" fill="#F8BBD0" opacity="0.8" />
      <circle cx="70" cy="47" r="3.5" fill="#F8BBD0" opacity="0.8" />
      {/* arms + vintage camera */}
      <path d="M 36 88 C 30 96 30 102 34 108" fill="none" stroke="#FFF59D" strokeWidth="8" strokeLinecap="round" />
      <path d="M 74 88 C 80 96 80 102 76 108" fill="none" stroke="#FFF59D" strokeWidth="8" strokeLinecap="round" />
      <g transform="translate(55 104)">
        <rect x="-26" y="-13" width="52" height="28" rx="7" fill="#78909C" stroke="#455A64" strokeWidth="3" />
        <rect x="-13" y="-20" width="18" height="9" rx="4" fill="#90A4AE" stroke="#455A64" strokeWidth="2.5" />
        <circle cx="6" cy="1" r="9" fill="#37474F" stroke="#B0BEC5" strokeWidth="2.5" />
        <circle cx="6" cy="1" r="4" fill="#90CAF9" opacity="0.85" />
        <circle cx="-16" cy="1" r="3.5" fill="#FFF176" stroke="#F9A825" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

export default function Level467({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [beamsUp, setBeamsUp] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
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
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 1200));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1700));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function tapChar(i: number) {
    if (solved || celebrate) return;
    setOpenIdx(i);
    if (i === 2) {
      setBeamsUp(true);
      winSequence();
      return;
    }
    setShakeIdx(i);
    timers.current.push(window.setTimeout(() => setShakeIdx(null), 700));
    wrong({ fa: "این وسیله همین حالا هم وجود دارد!", en: "This gadget already exists today!" });
    timers.current.push(
      window.setTimeout(() => {
        setOpenIdx((cur) => (cur === i ? null : cur));
      }, 1200),
    );
  }

  const frozen = solved || celebrate;
  const hlChips = hintPulse === 1 && !frozen;
  const hlChars = hintPulse === 2 && !frozen;
  const hlC2 = hintPulse >= 3 && !frozen;

  /* bubble gadget per opened character */
  function BubbleGadget({ i }: { i: number }) {
    if (i === 0) return <WatchArt scale={1.4} />;
    if (i === 1) return <MapArt scale={1.5} />;
    if (i === 2) return <HoloArt beams={beamsUp} scale={1.4} />;
    return <CameraArt scale={1.5} />;
  }

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l467-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l467-shake { 0%,100% { transform: translate(-50%, -50%) rotate(0deg); } 25% { transform: translate(-52%, -50%) rotate(-4deg); } 50% { transform: translate(-48%, -50%) rotate(4deg); } 75% { transform: translate(-51%, -50%) rotate(-3deg); } }
        @keyframes l467-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
      `}</style>

      {/* scenery: pastel town square */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F6F1FA" stroke="#D9C6EA" strokeWidth="7" />
          {/* pastel buildings */}
          <rect x="36" y="120" width="150" height="210" rx="20" fill="#E3D3F2" />
          <rect x="60" y="150" width="34" height="40" rx="8" fill="#F6F1FA" />
          <rect x="116" y="150" width="34" height="40" rx="8" fill="#F6F1FA" />
          <rect x="60" y="216" width="34" height="40" rx="8" fill="#F6F1FA" />
          <rect x="116" y="216" width="34" height="40" rx="8" fill="#F6F1FA" />
          <path d="M 30 120 L 111 78 L 192 120 Z" fill="#C7B3DD" />
          <rect x="248" y="150" width="120" height="180" rx="18" fill="#F3D9E4" />
          <rect x="268" y="176" width="30" height="36" rx="7" fill="#F6F1FA" />
          <rect x="316" y="176" width="30" height="36" rx="7" fill="#F6F1FA" />
          <path d="M 242 150 L 308 112 L 374 150 Z" fill="#EFB9CF" />
          <rect x="520" y="140" width="130" height="190" rx="18" fill="#D5E6F5" />
          <rect x="542" y="168" width="32" height="38" rx="7" fill="#F6F1FA" />
          <rect x="596" y="168" width="32" height="38" rx="7" fill="#F6F1FA" />
          <rect x="542" y="228" width="32" height="38" rx="7" fill="#F6F1FA" />
          <rect x="596" y="228" width="32" height="38" rx="7" fill="#F6F1FA" />
          <path d="M 514 140 L 585 102 L 656 140 Z" fill="#AECBE8" />
          <rect x="700" y="130" width="160" height="200" rx="20" fill="#F2E3D5" />
          <rect x="726" y="160" width="34" height="42" rx="8" fill="#F6F1FA" />
          <rect x="784" y="160" width="34" height="42" rx="8" fill="#F6F1FA" />
          <rect x="726" y="228" width="34" height="42" rx="8" fill="#F6F1FA" />
          <rect x="784" y="228" width="34" height="42" rx="8" fill="#F6F1FA" />
          <circle cx="780" cy="130" r="26" fill="#EFD9BF" />
          <path d="M 754 130 A 26 26 0 0 1 806 130 Z" fill="#C9A86A" opacity="0.5" />
          {/* bunting */}
          <path d="M 40 66 Q 450 108 860 66" fill="none" stroke="#B9AEE8" strokeWidth="4" />
          {[70, 160, 250, 340, 430, 520, 610, 700, 790].map((bx, bi) => (
            <polygon key={`bn${bi}`} points={`${bx - 11},72 ${bx + 11},72 ${bx},94`} fill={["#F48FB1", "#FFD154", "#CE93D8", "#90CAF9", "#7CB56B"][bi % 5]} opacity="0.9" />
          ))}
          {/* ground / plaza */}
          <rect x="6" y="356" width="888" height="98" rx="16" fill="#EDE4F4" />
          <line x1="30" y1="358" x2="870" y2="358" stroke="#D9C6EA" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="450" cy="416" rx="300" ry="26" fill="#E2D5EF" />
          {/* fountain puff center-back */}
          <ellipse cx="450" cy="330" rx="44" ry="14" fill="#C7B3DD" />
          <rect x="418" y="316" width="64" height="16" rx="8" fill="#B9AEE8" />
        </svg>
      </div>

      {/* four townsfolk */}
      {CHAR_X.map((cx, i) => (
        <div
          key={`ch${i}`}
          role="button"
          aria-label={fa ? CHIP_TEXT[i].fa : CHIP_TEXT[i].en}
          onClick={() => tapChar(i)}
          style={{
            left: `${pctX(cx)}%`,
            top: `${pctY(CHAR_Y)}%`,
            width: "13%",
            minWidth: 92,
            aspectRatio: "110 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 18 + i,
            position: "absolute",
            cursor: frozen ? "default" : "pointer",
            animation: shakeIdx === i ? "l467-shake .55s ease" : hlChars || (hlC2 && i === 2) ? `l467-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          {i === 0 && <ElderArt />}
          {i === 1 && <ExplorerArt />}
          {i === 2 && <KidHoloArt beams={beamsUp} frozen={frozen} />}
          {i === 3 && <PhotographerArt />}
        </div>
      ))}

      {/* caption chips */}
      {CHAR_X.map((cx, i) => (
        <div
          key={`cp${i}`}
          className="absolute"
          style={{
            left: `${pctX(cx)}%`,
            top: `${pctY(CHIP_Y)}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 16,
            background: "rgba(255,255,255,.85)",
            border: "3px solid #C7B3DD",
            borderRadius: 999,
            padding: "3px 12px",
            whiteSpace: "nowrap",
            animation: hlChips ? `l467-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          }}
        >
          <span className="text-[11px] font-black text-[#5D4A78]" dir={fa ? "rtl" : "ltr"}>
            {fa ? CHIP_TEXT[i].fa : CHIP_TEXT[i].en}
          </span>
        </div>
      ))}

      {/* magnify bubble */}
      {openIdx !== null && (
        <div
          className="absolute"
          style={{
            left: `${pctX(CHAR_X[openIdx])}%`,
            top: `${pctY(140)}%`,
            width: "24%",
            minWidth: 170,
            aspectRatio: "210 / 150",
            transform: "translate(-50%, -50%)",
            zIndex: 32,
            background: "#FFFDF5",
            border: `4px solid ${openIdx === 2 ? "#B388FF" : "#C7B3DD"}`,
            borderRadius: 24,
            animation: "pop-in .3s ease both",
            boxShadow: "0 8px 18px rgba(74,20,140,.18)",
          }}
          role="status"
        >
          {/* bubble tail */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: "50%",
              bottom: -12,
              width: 18,
              height: 18,
              background: "#FFFDF5",
              borderRight: `4px solid ${openIdx === 2 ? "#B388FF" : "#C7B3DD"}`,
              borderBottom: `4px solid ${openIdx === 2 ? "#B388FF" : "#C7B3DD"}`,
              transform: "translateX(-50%) rotate(45deg)",
            }}
          />
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 py-2">
            <svg viewBox="-50 -50 100 100" className="block h-[72%] w-full overflow-visible" aria-hidden>
              <BubbleGadget i={openIdx} />
            </svg>
            <span className="text-xs font-black text-[#5D4A78]" dir={fa ? "rtl" : "ltr"}>
              {fa ? CHIP_TEXT[openIdx].fa : CHIP_TEXT[openIdx].en}
            </span>
          </div>
        </div>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "8%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "وسیله‌ها را بازرسی کردم؛ گوشی هولوگرام فقط در دست شخصیت سوم بود؛ او مسافر آینده بود."
              : "I inspected the gadgets; only the third character held a hologram phone; he was the visitor."
            : fa
              ? "کدام شخصیت از آینده آمده است؟"
              : "Which character came from the future?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: `3px solid ${ACCENT}`, borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "مسافر آینده پیدا شد! 🛸" : "Future visitor found! 🛸"}
            </span>
          </div>
          {Array.from({ length: 14 }, (_, i) => CONFETTI_COLORS[i % CONFETTI_COLORS.length]).map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 6.3}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.13}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke={ACCENT} strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
