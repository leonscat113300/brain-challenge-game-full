"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Twin Rooms («اتاق‌های دوقلو»). DOCX:                      */
/* «دو نسخه از یک اتاق وجود دارد؛ شیء گمشده را پیدا کن.» — two nearly    */
/* identical cozy bedrooms; tap the one object that exists in only one  */
/* of them: the desk alarm clock on the LEFT nightstand whose twin spot */
/* on the RIGHT nightstand is empty. Mechanic: Twin-Room Difference Tap */
/* (medium).                                                            */
/* SCENE: two room cards left x 80..430 and right x 470..820, y 90..380, */
/* center divider. Each room (roomX = 80 | 470): window (roomX+150,165),*/
/* painting (roomX+240,175), bed (roomX+95,300), rug (roomX+180,355),   */
/* plant (roomX+275,330), nightstand (roomX+185,300). The left room's   */
/* nightstand holds a cute alarm clock; the right one is empty — the    */
/* ONLY difference. Labels: «اتاق اول»/"Room 1" (255,75),                */
/* «اتاق دوم»/"Room 2" (645,75).                                         */
/* INTERACTION: tap the left clock zone OR the empty right nightstand   */
/* zone → magnifier flash ring, ghost clock materializes on the right   */
/* nightstand, badge «ساعت گم‌شده پیدا شد! 🔍» → win sequence.            */
/* Tap any other item (bed/window/plant/painting/rug/divider) → it      */
/* shakes + toast «این‌ها در هر دو اتاق یکی هستند!» + mistake            */
/* (rate-limited). Hit zones live on each item pair.                    */
/* MISTAKE PATHS: tapping any matching item (rate-limited).             */
/* hintPulse: 1→glow both nightstands; 2→glow nightstand zones only;    */
/* 3→strong pulse on the EMPTY right nightstand + ghost clock blinking. */
/* KEY LAYOUT: rooms (80-430)/(470-820) y90-380, nightstands            */
/* (roomX+185, 300), clock only on LEFT.                                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ROOM_X = [80, 470];

/* item pair config (offsets relative to roomX) — nightstand is the answer */
const ITEMS: { key: string; dx: number; dy: number; w: number; ar: string; labelFa: string; labelEn: string }[] = [
  { key: "window", dx: 150, dy: 165, w: 12, ar: "130 / 108", labelFa: "پنجره", labelEn: "window" },
  { key: "painting", dx: 240, dy: 175, w: 10, ar: "110 / 82", labelFa: "تابلو", labelEn: "painting" },
  { key: "bed", dx: 95, dy: 300, w: 14, ar: "160 / 92", labelFa: "تخت", labelEn: "bed" },
  { key: "rug", dx: 180, dy: 355, w: 14, ar: "140 / 44", labelFa: "قالیچه", labelEn: "rug" },
  { key: "plant", dx: 275, dy: 330, w: 9, ar: "90 / 112", labelFa: "گلدان", labelEn: "plant" },
  { key: "nightstand", dx: 185, dy: 300, w: 10, ar: "110 / 72", labelFa: "پاتوقی", labelEn: "nightstand" },
];

function WindowArt() {
  return (
    <svg viewBox="0 0 130 108" className="block h-full w-full" aria-hidden>
      <rect x="12" y="8" width="106" height="92" rx="12" fill="#CDEBF9" stroke="#8E76B8" strokeWidth="6" />
      <circle cx="96" cy="34" r="12" fill="#FFD154" stroke="#E8A832" strokeWidth="3" />
      <path d="M 30 78 Q 48 58 62 74 Q 74 62 96 76" fill="none" stroke="#7CB56B" strokeWidth="7" strokeLinecap="round" />
      <line x1="65" y1="8" x2="65" y2="100" stroke="#8E76B8" strokeWidth="5" />
      <line x1="12" y1="54" x2="118" y2="54" stroke="#8E76B8" strokeWidth="5" />
      <rect x="2" y="8" width="10" height="60" rx="5" fill="#CE93D8" stroke="#B56FA8" strokeWidth="2.5" />
      <rect x="118" y="8" width="10" height="60" rx="5" fill="#CE93D8" stroke="#B56FA8" strokeWidth="2.5" />
    </svg>
  );
}

function PaintingArt() {
  return (
    <svg viewBox="0 0 110 82" className="block h-full w-full" aria-hidden>
      <rect x="8" y="6" width="94" height="70" rx="8" fill="#FFFDF5" stroke="#8A6242" strokeWidth="6" />
      <rect x="20" y="18" width="70" height="46" rx="4" fill="#CDEBF9" />
      <circle cx="76" cy="30" r="8" fill="#FFD154" />
      <path d="M 20 64 L 42 42 L 56 56 L 68 44 L 90 64 Z" fill="#7CB56B" stroke="#4E7E43" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function BedArt() {
  return (
    <svg viewBox="0 0 160 92" className="block h-full w-full" aria-hidden>
      <rect x="10" y="20" width="18" height="56" rx="8" fill="#8E76B8" stroke="#6A5386" strokeWidth="3.5" />
      <rect x="26" y="44" width="122" height="30" rx="12" fill="#F48FB1" stroke="#C25E5E" strokeWidth="4" />
      <rect x="70" y="38" width="66" height="24" rx="10" fill="#CE93D8" stroke="#B56FA8" strokeWidth="3.5" />
      <ellipse cx="46" cy="44" rx="17" ry="10" fill="#FFFDF5" stroke="#C9AEE2" strokeWidth="3" />
      <circle cx="41" cy="43" r="2" fill="#4A3866" />
      <circle cx="50" cy="43" r="2" fill="#4A3866" />
      <path d="M 42 47 Q 46 50 50 47" fill="none" stroke="#4A3866" strokeWidth="2" strokeLinecap="round" />
      <rect x="30" y="74" width="10" height="12" rx="4" fill="#8A6242" />
      <rect x="128" y="74" width="10" height="12" rx="4" fill="#8A6242" />
    </svg>
  );
}

function RugArt() {
  return (
    <svg viewBox="0 0 140 44" className="block h-full w-full" aria-hidden>
      <ellipse cx="70" cy="22" rx="64" ry="17" fill="#CE93D8" stroke="#B56FA8" strokeWidth="4" />
      <ellipse cx="70" cy="22" rx="42" ry="10" fill="none" stroke="#FFFDF5" strokeWidth="3" strokeDasharray="8 6" opacity="0.85" />
    </svg>
  );
}

function PlantArt() {
  return (
    <svg viewBox="0 0 90 112" className="block h-full w-full" aria-hidden>
      <path d="M 45 72 Q 18 44 34 20 Q 50 36 45 72 Z" fill="#7CB56B" stroke="#4E7E43" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 45 72 Q 74 48 58 24 Q 40 40 45 72 Z" fill="#8FC97D" stroke="#4E7E43" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 45 74 L 45 40" stroke="#4E7E43" strokeWidth="4" strokeLinecap="round" />
      <path d="M 28 74 L 62 74 L 56 106 L 34 106 Z" fill="#E57373" stroke="#C25E5E" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="25" y="68" width="40" height="10" rx="5" fill="#F48FB1" stroke="#C25E5E" strokeWidth="3" />
      <circle cx="38" cy="86" r="2.5" fill="#7E2220" />
      <circle cx="50" cy="86" r="2.5" fill="#7E2220" />
      <path d="M 39 92 Q 44 96 49 92" fill="none" stroke="#7E2220" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function NightstandArt() {
  return (
    <svg viewBox="0 0 110 72" className="block h-full w-full" aria-hidden>
      <rect x="15" y="12" width="80" height="50" rx="10" fill="#B98A5F" stroke="#8A6242" strokeWidth="4" />
      <rect x="15" y="12" width="80" height="10" rx="5" fill="#D9A876" />
      <rect x="25" y="30" width="60" height="16" rx="6" fill="#D9A876" stroke="#8A6242" strokeWidth="3" />
      <circle cx="55" cy="38" r="4" fill="#8A6242" />
      <rect x="22" y="62" width="12" height="8" rx="3" fill="#8A6242" />
      <rect x="76" y="62" width="12" height="8" rx="3" fill="#8A6242" />
    </svg>
  );
}

/* cute alarm clock (ghost = the materialized missing twin) */
function ClockArt({ ghost }: { ghost?: boolean }) {
  const body = ghost ? "#EAF6FF" : "#FFFDF5";
  const rim = ghost ? "#8FB8D8" : "#E57373";
  const dark = ghost ? "#4A7BA6" : "#C25E5E";
  return (
    <svg viewBox="0 0 70 84" className="block h-full w-full" aria-hidden>
      <circle cx="20" cy="14" r="8" fill={ghost ? "#B7D9EF" : "#F48FB1"} stroke={dark} strokeWidth="3" />
      <circle cx="50" cy="14" r="8" fill={ghost ? "#B7D9EF" : "#F48FB1"} stroke={dark} strokeWidth="3" />
      <path d="M 18 72 L 12 80 M 52 72 L 58 80" stroke={dark} strokeWidth="4" strokeLinecap="round" />
      <circle cx="35" cy="44" r="26" fill={body} stroke={rim} strokeWidth="5" />
      <path d="M 35 44 L 35 30" stroke="#3A2B5F" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M 35 44 L 45 49" stroke="#3A2B5F" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="35" cy="44" r="3" fill="#3A2B5F" />
      <circle cx="28" cy="58" r="2.2" fill="#3A2B5F" />
      <circle cx="42" cy="58" r="2.2" fill="#3A2B5F" />
      <path d="M 30 63 Q 35 67 40 63" fill="none" stroke="#3A2B5F" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Level471({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [found, setFound] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [flash, setFlash] = useState<{ x: number; y: number } | null>(null);
  const [shake, setShake] = useState<{ key: string; n: number }>({ key: "", n: 0 });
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
    timers.current.push(window.setTimeout(() => sfx.chime(), 1000));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1500));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  /* correct tap: the clock zone (left) or its empty twin spot (right) */
  function tapCorrect(spotX: number, spotY: number) {
    if (solved || celebrate) return;
    sfx.click();
    setFlash({ x: spotX, y: spotY });
    setFound(true);
    timers.current.push(window.setTimeout(() => setFlash(null), 1200));
    winSequence();
  }

  /* wrong tap: a matching pair — shake it + guidance toast */
  function tapWrong(key: string) {
    if (solved || celebrate) return;
    setShake((s) => ({ key, n: s.n + 1 }));
    wrong({ fa: "این‌ها در هر دو اتاق یکی هستند!", en: "These match in both rooms!" });
  }

  const frozen = solved || celebrate;
  const hlNightstands = hintPulse === 1 && !frozen;
  const hlZones = hintPulse === 2 && !frozen;
  const hlEmpty = hintPulse >= 3 && !frozen;

  const shakeAnim = (key: string) => (shake.key === key ? `l471-shake .45s ease-in-out ${shake.n}` : undefined);

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l471-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l471-shake {
          0%,100% { transform: translate(-50%, -50%) rotate(0deg); }
          20% { transform: translate(-52%, -50%) rotate(-6deg); }
          40% { transform: translate(-48%, -50%) rotate(6deg); }
          60% { transform: translate(-52%, -50%) rotate(-4deg); }
          80% { transform: translate(-48%, -50%) rotate(4deg); }
        }
        @keyframes l471-flash { 0% { transform: translate(-50%, -50%) scale(.35); opacity: .95; } 100% { transform: translate(-50%, -50%) scale(1.4); opacity: 0; } }
        @keyframes l471-ghost { 0% { opacity: 0; transform: translate(-50%, -50%) scale(.5); } 100% { opacity: .95; transform: translate(-50%, -50%) scale(1); } }
        @keyframes l471-blink { 0%,100% { opacity: .12; } 50% { opacity: .8; } }
      `}</style>

      {/* scenery: two twin room cards + labels */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F7F2FB" stroke="#B58BD6" strokeWidth="7" />
          {/* left room */}
          <rect x="80" y="90" width="350" height="290" rx="22" fill="#F5EEFB" stroke="#B58BD6" strokeWidth="5" />
          <rect x="86" y="330" width="338" height="44" rx="14" fill="#E7D9F4" />
          {/* right room */}
          <rect x="470" y="90" width="350" height="290" rx="22" fill="#F5EEFB" stroke="#B58BD6" strokeWidth="5" />
          <rect x="476" y="330" width="338" height="44" rx="14" fill="#E7D9F4" />
        </svg>
      </div>

      {/* room labels */}
      {(
        [
          [255, "اتاق اول", "Room 1"],
          [645, "اتاق دوم", "Room 2"],
        ] as [number, string, string][]
      ).map(([lx, faT, enT], li) => (
        <div key={li} className="absolute" aria-hidden style={{ left: `${pctX(lx)}%`, top: `${pctY(75)}%`, transform: "translate(-50%, -50%)", zIndex: 16 }}>
          <span className="text-xs font-black text-[#6A1B9A]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
            {fa ? faT : enT}
          </span>
        </div>
      ))}

      {/* center divider (tap → it shakes like the other matched items) */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "دیوار بین دو اتاق" : "wall divider"}
        onClick={() => tapWrong("divider")}
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(235)}%`,
          width: "1.8%",
          minWidth: 9,
          height: "58%",
          transform: "translate(-50%, -50%)",
          background: "#D9C6EC",
          borderRadius: 10,
          zIndex: 6,
          cursor: frozen ? "default" : "pointer",
          animation: shakeAnim("divider"),
        }}
      />

      {/* both rooms' furniture — every item is a tap zone */}
      {ROOM_X.map((roomX, ri) =>
        ITEMS.map((it, ii) => {
          const isNightstand = it.key === "nightstand";
          const cx = roomX + it.dx;
          const cy = it.dy;
          return (
            <div
              key={`${ri}-${ii}`}
              className="absolute"
              role="button"
              aria-label={fa ? it.labelFa : it.labelEn}
              onClick={() => (isNightstand ? tapCorrect(cx, cy) : tapWrong(it.key))}
              style={{
                left: `${pctX(cx)}%`,
                top: `${pctY(cy)}%`,
                width: `${it.w}%`,
                minWidth: 44,
                aspectRatio: it.ar,
                transform: "translate(-50%, -50%)",
                zIndex: it.key === "rug" ? 7 : 10,
                cursor: frozen ? "default" : "pointer",
                animation: isNightstand && hlNightstands ? `l471-hint 1.1s ease-in-out ${hintPulse}` : shakeAnim(it.key),
              }}
            >
              {it.key === "window" && <WindowArt />}
              {it.key === "painting" && <PaintingArt />}
              {it.key === "bed" && <BedArt />}
              {it.key === "rug" && <RugArt />}
              {it.key === "plant" && <PlantArt />}
              {it.key === "nightstand" && <NightstandArt />}
            </div>
          );
        })
      )}

      {/* the ONLY difference: alarm clock on the LEFT nightstand */}
      <div
        className="absolute"
        role="button"
        aria-label={fa ? "ساعت رومیزی" : "desk clock"}
        onClick={() => tapCorrect(265, 255)}
        style={{
          left: `${pctX(265)}%`,
          top: `${pctY(255)}%`,
          width: "7%",
          minWidth: 46,
          aspectRatio: "70 / 84",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
          cursor: frozen ? "default" : "pointer",
          animation: hlNightstands ? `l471-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <ClockArt />
      </div>

      {/* ghost hint clock blinking on the right nightstand (hint level 3) */}
      {hlEmpty && !found && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(655)}%`, top: `${pctY(255)}%`, width: "7%", minWidth: 46, aspectRatio: "70 / 84", transform: "translate(-50%, -50%)", zIndex: 13, animation: "l471-blink 1s ease-in-out infinite" }}>
          <ClockArt ghost />
        </div>
      )}

      {/* ghost clock materializing on the empty right nightstand (win) */}
      {found && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(655)}%`, top: `${pctY(255)}%`, width: "7%", minWidth: 46, aspectRatio: "70 / 84", zIndex: 13, animation: "l471-ghost .8s ease-out both" }}>
          <ClockArt ghost />
        </div>
      )}

      {/* hint level 2: dashed outlines over the twin nightstand zones */}
      {hlZones &&
        ROOM_X.map((roomX, ri) => (
          <div key={`zn${ri}`} className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(roomX + 185)}%`, top: `${pctY(300)}%`, width: "11%", minWidth: 86, aspectRatio: "110 / 72", transform: "translate(-50%, -50%)", zIndex: 12, border: "3px dashed #FFD154", borderRadius: 14, animation: `l471-hint 1.1s ease-in-out ${hintPulse}` }} />
        ))}

      {/* hint level 3: strong pulse on the EMPTY right nightstand */}
      {hlEmpty && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(655)}%`, top: `${pctY(300)}%`, width: "11%", minWidth: 86, aspectRatio: "110 / 72", transform: "translate(-50%, -50%)", zIndex: 12, border: "3px dashed #FFD154", borderRadius: 14, background: "rgba(255,209,84,.14)", animation: `l471-hint 1.1s ease-in-out ${hintPulse}` }} />
      )}

      {/* magnifier flash ring over the found spot */}
      {flash && (
        <div className="pointer-events-none absolute" aria-hidden style={{ left: `${pctX(flash.x)}%`, top: `${pctY(flash.y)}%`, width: "11%", minWidth: 74, aspectRatio: "1 / 1", zIndex: 38, border: "5px solid #FFD154", borderRadius: "50%", boxShadow: "0 0 14px rgba(255,209,84,.8)", animation: "l471-flash .8s ease-out both" }} />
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
      <div className="absolute" style={{ left: "22%", top: "92%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5B4470]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "اتاق‌ها را مقایسه کردم؛ ساعت رومیزی در اتاق راست نبود و با لمسش پرده راز کنار رفت."
              : "I compared the rooms; the desk clock was missing on the right; tapping it lifted the mystery."
            : fa
              ? "دو نسخه از یک اتاق وجود دارد؛ شیء گمشده را پیدا کن."
              : "Two copies of one room exist; find the missing object."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #6A1B9A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ساعت گم‌شده پیدا شد! 🔍" : "Found the missing clock! 🔍"}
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
