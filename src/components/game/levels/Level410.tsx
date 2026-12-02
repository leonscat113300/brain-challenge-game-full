"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 410 — The Suspicious Bag. DOCX: «کیف مشکوک متعلق به چه کسی    */
/* است؟» / «وسایل داخل کیف را با نشانه‌های شخصی مظنون‌ها مقایسه کن.» /  */
/* "Who owns the suspicious bag?" / "Compare the items inside the bag  */
/* with the suspects' personal signs."                                 */
/* Mechanic: Bag Items Owner Drag (medium). Police-station lineup:     */
/* suspects stand on a wooden stage at (180,195), (450,195),           */
/* (720,195): a GARDENER (green hat + clothes, watering can), a BAKER  */
/* (chef hat + apron, rolling pin) and a PAINTER (paint-splattered     */
/* apron + red beret, hands free — the owner). BOTTOM-CENTER at        */
/* (450,370): an open satchel bag, draggable, with a PAINTBRUSH and a  */
/* PAINT TUBE peeking out (the clues). Drop the bag over the painter's */
/* zone (overElement pad 26, nearest-center match) → the painter       */
/* happily holds the bag (wiggle + hearts), sfx.chime → sparkle →      */
/* fanfare → pill + confetti → onSolved ≈2s. Drop on gardener/baker →  */
/* bag springs back + suspect shake + rate-limited mistake «این کیف    */
/* مال او نیست!…». Drop nowhere → silent whoosh return. hintPulse      */
/* pulses the bag (its clue contents) with gold glow.                  */
/* KEY COORDS: bag (450,370); suspects (180,195)/(450,195)/(720,195);  */
/* painter drop zone (720,190) w 15% h 34% pad 26; placed bag          */
/* (720,252).                                                          */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#7FCB8F", "#7EA8D8"];
const SUSPECTS = [
  { x: 180, y: 195, fa: "باغبان", en: "gardener" },
  { x: 450, y: 195, fa: "نانوا", en: "baker" },
  { x: 720, y: 195, fa: "نقاش", en: "painter" },
];
const ZONES = [
  { x: 180, y: 190 },
  { x: 450, y: 190 },
  { x: 720, y: 190 },
];
const PAINTER = 2;
const BAG_START = { x: 450, y: 370 };

function GardenerArt() {
  return (
    <svg viewBox="0 0 140 170" className="block w-full" aria-hidden>
      {/* watering can */}
      <path d="M 96 106 Q 118 104 120 90" stroke="#8FA6B5" strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="100" y="106" width="28" height="24" rx="6" fill="#A5B8C4" stroke="#6E8794" strokeWidth="3" />
      <path d="M 100 114 L 86 108" stroke="#6E8794" strokeWidth="5" strokeLinecap="round" />
      <path d="M 84 102 L 88 112" stroke="#6E8794" strokeWidth="3" strokeLinecap="round" />
      <path d="M 86 100 Q 96 103 102 110" stroke="#4E9455" strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* body */}
      <path d="M 46 84 Q 40 128 50 148 L 90 148 Q 100 128 94 84 Q 70 76 46 84 Z" fill="#66A15E" stroke="#4E9455" strokeWidth="3.5" />
      <rect x="58" y="102" width="24" height="30" rx="6" fill="#8FCB8F" opacity=".55" />
      <path d="M 58 148 L 58 158 M 82 148 L 82 158" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + hat */}
      <circle cx="70" cy="54" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <ellipse cx="70" cy="36" rx="36" ry="10" fill="#4E9455" stroke="#3E7A45" strokeWidth="3" />
      <path d="M 52 34 Q 54 16 70 16 Q 86 16 88 34 Z" fill="#66A15E" stroke="#3E7A45" strokeWidth="3" />
      <circle cx="63" cy="52" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="52" r="2.6" fill="#4E342E" />
      <path d="M 64 60 Q 70 65 76 60" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
    </svg>
  );
}

function BakerArt() {
  return (
    <svg viewBox="0 0 140 170" className="block w-full" aria-hidden>
      {/* rolling pin */}
      <g transform="rotate(-16 108 108)">
        <rect x="88" y="104" width="42" height="9" rx="4.5" fill="#C9A96E" stroke="#8D6E63" strokeWidth="2.5" />
        <rect x="82" y="105.5" width="8" height="6" rx="3" fill="#B98E5A" />
        <rect x="128" y="105.5" width="8" height="6" rx="3" fill="#B98E5A" />
      </g>
      <path d="M 84 100 Q 96 102 100 107" stroke="#C98A54" strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* body + apron */}
      <path d="M 46 84 Q 40 128 50 148 L 90 148 Q 100 128 94 84 Q 70 76 46 84 Z" fill="#E8A26B" stroke="#C98A54" strokeWidth="3.5" />
      <path d="M 52 96 L 88 96 L 92 146 L 48 146 Z" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="3" />
      <circle cx="70" cy="122" r="4" fill="#FFD154" opacity=".9" />
      <path d="M 58 148 L 58 158 M 82 148 L 82 158" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + chef hat */}
      <circle cx="70" cy="54" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <rect x="52" y="30" width="36" height="12" rx="5" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="2.5" />
      <circle cx="57" cy="21" r="10" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="2.5" />
      <circle cx="70" cy="15" r="11" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="2.5" />
      <circle cx="83" cy="21" r="10" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="2.5" />
      <circle cx="63" cy="52" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="52" r="2.6" fill="#4E342E" />
      <path d="M 64 60 Q 70 65 76 60" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
    </svg>
  );
}

function PainterArt() {
  return (
    <svg viewBox="0 0 140 170" className="block w-full" aria-hidden>
      {/* arms free (empty hands — a clue!) */}
      <path d="M 48 92 Q 38 106 42 120" stroke="#C9C4B8" strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M 48 92 Q 38 106 42 120" stroke="#FFFDF5" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M 92 92 Q 102 106 98 120" stroke="#C9C4B8" strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M 92 92 Q 102 106 98 120" stroke="#FFFDF5" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* paint-splattered smock */}
      <path d="M 46 84 Q 40 128 50 148 L 90 148 Q 100 128 94 84 Q 70 76 46 84 Z" fill="#FFFDF5" stroke="#C9C4B8" strokeWidth="3.5" />
      <circle cx="58" cy="102" r="5" fill="#F48FB1" />
      <circle cx="80" cy="112" r="4" fill="#7FCB8F" />
      <circle cx="66" cy="130" r="5" fill="#FFD154" />
      <circle cx="86" cy="96" r="3" fill="#7EA8D8" />
      <path d="M 58 148 L 58 158 M 82 148 L 82 158" stroke="#4E342E" strokeWidth="7" strokeLinecap="round" />
      {/* head + beret */}
      <circle cx="70" cy="54" r="20" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <ellipse cx="62" cy="32" rx="24" ry="11" fill="#D76A4A" stroke="#B05A3C" strokeWidth="3" transform="rotate(-8 62 32)" />
      <circle cx="62" cy="21" r="3" fill="#B05A3C" />
      <circle cx="63" cy="52" r="2.6" fill="#4E342E" />
      <circle cx="77" cy="52" r="2.6" fill="#4E342E" />
      <path d="M 64 60 Q 70 65 76 60" stroke="#4E342E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="56" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
      <circle cx="84" cy="58" r="3" fill="#F8BBD0" opacity=".85" />
    </svg>
  );
}

function BagArt() {
  return (
    <svg viewBox="0 0 150 122" className="block h-full w-full" aria-hidden>
      {/* strap */}
      <path d="M 40 46 Q 75 8 110 46" stroke="#5D4037" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* clue contents peeking out: paintbrush + paint tube */}
      <path d="M 58 40 L 66 22" stroke="#C9A227" strokeWidth="6" strokeLinecap="round" />
      <path d="M 63 26 L 57 13 L 70 18 Z" fill="#D76A4A" />
      <g transform="rotate(14 92 28)">
        <rect x="85" y="14" width="15" height="28" rx="5" fill="#FFFDF5" stroke="#B98E5A" strokeWidth="2.5" />
        <rect x="88" y="8" width="9" height="8" rx="2" fill="#D76A4A" />
      </g>
      {/* open satchel body */}
      <ellipse cx="75" cy="46" rx="48" ry="12" fill="#4E342E" />
      <path d="M 27 46 Q 25 104 42 110 L 108 110 Q 125 104 123 46 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="4" />
      <path d="M 27 46 Q 75 58 123 46" stroke="#5D4037" strokeWidth="3.5" fill="none" opacity=".55" />
      {/* kawaii face + gold buckle */}
      <circle cx="62" cy="76" r="2.8" fill="#4E342E" />
      <circle cx="88" cy="76" r="2.8" fill="#4E342E" />
      <path d="M 68 84 Q 75 89 82 84" stroke="#4E342E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <rect x="67" y="94" width="16" height="10" rx="4" fill="#FFD154" stroke="#C9A227" strokeWidth="2" />
    </svg>
  );
}

function Heart({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <svg
      viewBox="0 0 24 22"
      className="pointer-events-none absolute z-30 w-[2.6%]"
      style={{ left: `${pctX(x)}%`, top: `${pctY(y)}%`, animation: `l410-heart 1.3s ${delay}s ease both` }}
      aria-hidden
    >
      <path d="M 12 21 C 5 15 1 10.5 1 6.5 C 1 3 3.6 1 6.4 1 C 8.6 1 10.8 2.4 12 4.6 C 13.2 2.4 15.4 1 17.6 1 C 20.4 1 23 3 23 6.5 C 23 10.5 19 15 12 21 Z" fill="#F06292" stroke="#C2185B" strokeWidth="1.6" />
    </svg>
  );
}

export default function Level410({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const bagRef = useRef<HTMLButtonElement | null>(null);
  const zoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const hlBag = hintPulse > 0 && !placed && !done && !solved;

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    onProgress(1);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 350));
    timers.current.push(setTimeout(() => sfx.fanfare(), 900));
    timers.current.push(setTimeout(() => { setDone(true); onSolved(); }, 2000));
  }

  function dropBag(api: { reset: () => void }) {
    if (solved || doneRef.current || placed) {
      api.reset();
      return;
    }
    /* nearest-center match: pick the suspect whose zone the bag landed on */
    let hit = -1;
    let bestD = Infinity;
    for (let j = 0; j < 3; j++) {
      const bagEl = bagRef.current;
      const zoneEl = zoneRefs.current[j];
      if (!bagEl || !zoneEl || !overElement(bagEl, zoneEl, 26)) continue;
      const a = bagEl.getBoundingClientRect();
      const b = zoneEl.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        hit = j;
      }
    }
    api.reset();
    if (hit === PAINTER) {
      setPlaced(true);
      winSeq();
      return;
    }
    if (hit === 0 || hit === 1) {
      sfx.whoosh();
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      setShakeIdx(hit);
      timers.current.push(setTimeout(() => setShakeIdx(null), 700));
      onMistake({
        fa: "این کیف مال او نیست! وسایلش را با نشانه‌ها مقایسه کن",
        en: "This bag is not theirs! Compare its items with the clues",
      });
      return;
    }
    sfx.whoosh();
  }

  const drag = useDragMove((_d, api) => dropBag(api));

  return (
    <Scene bg="#F1E7DD">
      <style>{`
        @keyframes l410-hint { 0%,100% { filter: drop-shadow(0 0 4px rgba(255,209,84,.45)); } 50% { filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l410-no { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(-7deg); } 60% { transform: rotate(7deg); } }
        @keyframes l410-wiggle { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(7deg); } }
        @keyframes l410-heart { 0% { transform: scale(.2) translateY(8px); opacity: 0; } 25% { transform: scale(1.25) translateY(0); opacity: 1; } 60% { transform: scale(1) translateY(-10px); opacity: 1; } 100% { transform: scale(1) translateY(-20px); opacity: .85; } }
      `}</style>

      {/* police-station scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#FBF3E7" stroke="#5D4037" strokeWidth="6" />
          {/* wooden floor */}
          <rect x="25" y="300" width="850" height="135" rx="28" fill="#E3C9A0" />
          {[130, 250, 370, 490, 610, 730, 850].map((x) => (
            <line key={x} x1={x} y1="308" x2={x} y2="428" stroke="#CBA96E" strokeWidth="3" />
          ))}
          <line x1="25" y1="300" x2="875" y2="300" stroke="#B98E5A" strokeWidth="5" />
          {/* lineup height marks on the wall */}
          {[120, 160, 200, 240].map((y) => (
            <line key={y} x1="60" y1={y} x2="840" y2={y} stroke="#E8D5B5" strokeWidth="3" opacity=".85" />
          ))}
          {/* gold badge on the wall */}
          <path d="M 78 96 L 102 96 L 102 118 Q 102 130 90 136 Q 78 130 78 118 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <path d="M 90 102 L 92.6 108 L 99 108.4 L 94 112.6 L 95.8 119 L 90 115.4 L 84.2 119 L 86 112.6 L 81 108.4 L 87.4 108 Z" fill="#C9A227" />
          {/* wooden stage platform */}
          <rect x="70" y="286" width="760" height="22" rx="11" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
          <rect x="82" y="308" width="736" height="8" rx="4" fill="#6D4C41" opacity=".7" />
        </svg>
      </div>

      {/* invisible suspect drop zones */}
      {ZONES.map((z, j) => (
        <div
          key={`zn${j}`}
          ref={(el) => {
            zoneRefs.current[j] = el;
          }}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(z.x)}%`, top: `${pctY(z.y)}%`, width: "15%", minWidth: 112, height: "34%", transform: "translate(-50%, -50%)", zIndex: 6 }}
          aria-hidden
        />
      ))}

      {/* the three suspects */}
      {SUSPECTS.map((s, i) => (
        <div
          key={`sp${i}`}
          className="absolute"
          style={{ left: `${pctX(s.x)}%`, top: `${pctY(s.y)}%`, width: "16%", minWidth: 118, transform: "translate(-50%, -50%)", zIndex: 12 }}
        >
          <div
            style={{
              animation: placed && i === PAINTER ? "l410-wiggle .55s ease-in-out 3" : shakeIdx === i ? "l410-no .5s ease both" : undefined,
            }}
          >
            {i === 0 && <GardenerArt />}
            {i === 1 && <BakerArt />}
            {i === 2 && <PainterArt />}
          </div>
        </div>
      ))}

      {/* the bag happily held by the painter after a correct drop */}
      {placed && (
        <div
          className="pointer-events-none absolute"
          style={{ left: `${pctX(720)}%`, top: `${pctY(252)}%`, width: "11.5%", minWidth: 92, aspectRatio: "150 / 122", transform: "translate(-50%, -50%)", zIndex: 18, filter: "drop-shadow(0 0 12px rgba(255,209,84,.9))" }}
          aria-hidden
        >
          <div style={{ animation: "pop-in .4s ease both" }}>
            <BagArt />
          </div>
        </div>
      )}

      {/* celebration hearts around the painter */}
      {done && (
        <>
          <Heart x={688} y={112} delay={0} />
          <Heart x={752} y={96} delay={0.15} />
          <Heart x={716} y={70} delay={0.3} />
        </>
      )}

      {/* draggable satchel bag */}
      {!placed && (
        <div
          className="absolute"
          style={{
            left: `${pctX(BAG_START.x)}%`,
            top: `${pctY(BAG_START.y)}%`,
            width: "17%",
            minWidth: 132,
            aspectRatio: "150 / 122",
            transform: "translate(-50%, -50%)",
            zIndex: drag.dragging ? 50 : 14,
          }}
        >
          <button
            type="button"
            ref={(el) => {
              bagRef.current = el;
            }}
            {...(solved || done ? {} : drag.bind)}
            disabled={solved || done}
            aria-label={fa ? "کیف مشکوک با قلم‌مو و لولهٔ رنگ" : "suspicious bag with a paintbrush and paint tube"}
            className="block h-full w-full border-none bg-transparent p-0"
            style={{
              transform: `translate(${drag.x}px, ${drag.y}px)`,
              transition: drag.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
              touchAction: "none",
              cursor: drag.dragging ? "grabbing" : "grab",
              filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))",
            }}
          >
            <div style={{ animation: hlBag ? "l410-hint 1s ease-in-out infinite" : undefined, border: hlBag ? "4px dashed #FFD154" : undefined, borderRadius: 18 }}>
              <BagArt />
            </div>
          </button>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4037]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa ? "کیف مال نقاش بود؛ قلم‌مو و رنگش لو رفت! 🎨✨" : "The bag belongs to the painter; the brush and paint gave it away! 🎨✨"
            : placed
              ? fa ? "آفرین! کیف را به صاحبش رساندی." : "Great! You returned the bag to its owner."
              : fa
                ? "کیف مشکوک متعلق به چه کسی است؟ وسایلش را با نشانه‌ها مقایسه کن!"
                : "Who owns the suspicious bag? Compare its items with the suspects' clues!"}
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
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "کیف مال نقاش بود! 🎨✨" : "The bag belongs to the painter! 🎨✨"}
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
