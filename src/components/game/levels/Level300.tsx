"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 300 — The City Gate. DOCX: دروازه خروج از شهر را باز کن! /      */
/* بلیت، کلید و نقشه را پیدا کن؛ هرکدام را در محل مخصوص دروازه قرار     */
/* بده. (Hidden Object و ترکیب) A grand gate has three dashed slots:    */
/* ticket, key, map. The ticket hides under the bench, the key inside   */
/* the bush, the map behind the barrel. Tap each → it flies into its    */
/* matching slot. All three placed → doors swing open → win.            */
/* Tapping the doors before completion = mistake.                       */
/* Differs from L289 (single hidden leash) and L246: three hidden       */
/* objects each with a matching gate slot + an opening finale.          */
/* ------------------------------------------------------------------ */

type ItemKey = "ticket" | "key" | "map";

export default function Level300({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<Record<ItemKey, boolean>>({ ticket: false, key: false, map: false });
  const [flying, setFlying] = useState<ItemKey | null>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  const ticketSlotRef = useRef<HTMLDivElement>(null);
  const keySlotRef = useRef<HTMLDivElement>(null);
  const mapSlotRef = useRef<HTMLDivElement>(null);
  const ticketItemRef = useRef<HTMLDivElement>(null);
  const keyItemRef = useRef<HTMLDivElement>(null);
  const mapItemRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pickItem = (k: ItemKey) => {
    if (found[k] || flying || solved || doneRef.current) return;
    const ir = (k === "ticket" ? ticketItemRef : k === "key" ? keyItemRef : mapItemRef).current;
    const sr = (k === "ticket" ? ticketSlotRef : k === "key" ? keySlotRef : mapSlotRef).current;
    if (!ir || !sr) return;
    setFlying(k);
    sfx.pop();
    // fly to the slot: translate the item to the slot's center
    const irr = ir.getBoundingClientRect();
    const srr = sr.getBoundingClientRect();
    const dx = srr.left + srr.width / 2 - (irr.left + irr.width / 2);
    const dy = srr.top + srr.height / 2 - (irr.top + irr.height / 2);
    ir.style.transition = "transform .8s ease-in-out";
    ir.style.transform = `translate(${dx}px, ${dy}px) scale(0.72)`;
    timers.current.push(
      setTimeout(() => {
        setFound((f) => ({ ...f, [k]: true }));
        setFlying(null);
        sfx.chime();
        const count = Object.values({ ...found, [k]: true }).filter(Boolean).length;
        onProgress(count === 1 ? 0.3 : count === 2 ? 0.6 : 0.85);
        if (count === 3) {
          timers.current.push(setTimeout(() => {
            setOpen(true);
            sfx.unlock();
            onProgress(0.95);
          }, 500));
          timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 2300)
          );
        }
      }, 850)
    );
  };

  const tapDoors = () => {
    if (open || solved || doneRef.current) return;
    sfx.fail();
    onMistake({
      fa: "دروازه هنوز قفل است؛ هر سه چیز را پیدا کن.",
      en: "The gate is still locked; find all three items.",
    });
  };

  const hlSpots = hintPulse > 0 && !solved && !open;

  return (
    <Scene bg="linear-gradient(180deg,#EFD9B8 0%,#E3C49B 55%,#B99B72 100%)">
      {/* road leading to the gate */}
      <div className="absolute" style={{ left: "30%", right: "30%", bottom: 0, top: "58%", background: "#C2A883" }} aria-hidden />

      {/* gate wall */}
      <div className="absolute inset-x-0" style={{ top: "6%", height: "58%" }} aria-hidden>
        <svg viewBox="0 0 400 160" className="block h-full w-full">
          <rect x="0" y="0" width="400" height="160" fill="#B0A18C" />
          {/* crenellation */}
          {[0, 44, 88, 132, 176, 220, 264, 308, 352].map((x) => (
            <rect key={x} x={x} y="0" width="30" height="22" fill="#9C8D77" />
          ))}
          {/* towers */}
          <rect x="8" y="22" width="56" height="138" rx="8" fill="#A2947E" stroke="#7A6E58" strokeWidth="4" />
          <rect x="336" y="22" width="56" height="138" rx="8" fill="#A2947E" stroke="#7A6E58" strokeWidth="4" />
          {/* arch + doors */}
          <path d="M108 160 L108 76 Q200 8 292 76 L292 160 Z" fill="#8A7A5C" />
          {/* doors (swing open) */}
          <g style={{ transform: open ? "translateX(-34px)" : undefined, transformOrigin: "left center", transition: "transform 1.2s ease-in-out" }}>
            <path d="M112 160 L112 80 Q158 28 200 24 L200 160 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          </g>
          <g style={{ transform: open ? "translateX(34px)" : undefined, transformOrigin: "right center", transition: "transform 1.2s ease-in-out" }}>
            <path d="M288 160 L288 80 Q242 28 200 24 L200 160 Z" fill="#8D6E63" stroke="#5D4037" strokeWidth="5" />
          </g>
          {/* beyond: light when open */}
          {open && (
            <path d="M118 160 L118 84 Q200 30 282 84 L282 160 Z" fill="#FFF3D6" style={{ animation: "pop-in .9s .3s ease both" }} />
          )}
        </svg>
        {open && (
          <div className="absolute inset-0 flex items-end justify-center" aria-hidden>
            <svg viewBox="0 0 120 60" style={{ width: "22%", marginBottom: "6%", animation: "pop-in .8s .6s ease both" }}>
              <circle cx="38" cy="26" r="10" fill="#FFCC80" stroke="#B07B3F" strokeWidth="3" />
              <rect x="28" y="34" width="20" height="22" rx="7" fill="#66BB6A" stroke="#3E8E41" strokeWidth="3" />
              <circle cx="80" cy="22" r="9" fill="#FFCC80" stroke="#B07B3F" strokeWidth="3" />
              <rect x="72" y="30" width="17" height="20" rx="6" fill="#BA68C8" stroke="#8E24AA" strokeWidth="3" />
              <path d="M50 14 q6 -8 12 0 q6 8 12 0" fill="none" stroke="#8D6E63" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        )}
        {/* three slots on the doors */}
        <div className="absolute" style={{ left: "33%", top: "30%", width: "34%", height: "52%" }}>
          <div className="absolute" style={{ left: 0, top: "8%", width: "30%", height: "34%" }}>
            <SlotSvg kind="ticket" filled={found.ticket} highlighted={hlSpots && !found.ticket} />
          </div>
          <div className="absolute" style={{ left: "35%", top: "8%", width: "30%", height: "34%" }}>
            <SlotSvg kind="key" filled={found.key} highlighted={hlSpots && !found.key} />
          </div>
          <div className="absolute" style={{ left: "70%", top: "8%", width: "30%", height: "34%" }}>
            <SlotSvg kind="map" filled={found.map} highlighted={hlSpots && !found.map} />
          </div>
          {/* hidden drop targets aligned with slots */}
          <div ref={ticketSlotRef} className="absolute" style={{ left: 0, top: "8%", width: "30%", height: "34%" }} aria-hidden />
          <div ref={keySlotRef} className="absolute" style={{ left: "35%", top: "8%", width: "30%", height: "34%" }} aria-hidden />
          <div ref={mapSlotRef} className="absolute" style={{ left: "70%", top: "8%", width: "30%", height: "34%" }} aria-hidden />
        </div>
        {/* door tap layer (before open) */}
        {!open && (
          <button onClick={tapDoors} disabled={solved} aria-label={fa ? "دروازهٔ شهر" : "city gate"} className="absolute cursor-pointer" style={{ left: "26%", top: "12%", width: "48%", height: "88%", background: "transparent", border: "none" }} />
        )}
      </div>

      {/* hidden items */}
      {/* ticket under the bench (bottom-left) */}
      {!found.ticket && (
        <div ref={ticketItemRef} className="absolute" style={{ left: "6%", bottom: "12%", width: "13%", zIndex: 20 }}>
          <button onClick={() => pickItem("ticket")} disabled={!!flying || solved} aria-label={fa ? "بلیت" : "ticket"} className="block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hlSpots ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <TicketSvg />
          </button>
        </div>
      )}
      <div className="pointer-events-none absolute" style={{ left: "3%", bottom: "5%", width: "20%" }} aria-hidden>
        <svg viewBox="0 0 110 50" className="block w-full">
          <rect x="8" y="12" width="94" height="10" rx="5" fill="#A1887F" />
          <rect x="14" y="22" width="10" height="24" fill="#8D6E63" />
          <rect x="86" y="22" width="10" height="24" fill="#8D6E63" />
        </svg>
      </div>

      {/* key inside the bush (bottom-center-right) */}
      {!found.key && (
        <div ref={keyItemRef} className="absolute" style={{ left: "56%", bottom: "8%", width: "11%", zIndex: 20 }}>
          <button onClick={() => pickItem("key")} disabled={!!flying || solved} aria-label={fa ? "کلید" : "key"} className="block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hlSpots ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <KeySvg />
          </button>
        </div>
      )}
      <div className="pointer-events-none absolute" style={{ left: "50%", bottom: "4%", width: "24%" }} aria-hidden>
        <svg viewBox="0 0 130 60" className="block w-full">
          <circle cx="38" cy="34" r="22" fill="#66BB6A" stroke="#3E8E41" strokeWidth="4" />
          <circle cx="66" cy="28" r="24" fill="#81C784" stroke="#3E8E41" strokeWidth="4" />
          <circle cx="94" cy="36" r="20" fill="#66BB6A" stroke="#3E8E41" strokeWidth="4" />
        </svg>
      </div>

      {/* map behind the barrel (bottom-right) */}
      {!found.map && (
        <div ref={mapItemRef} className="absolute" style={{ right: "6%", bottom: "10%", width: "12%", zIndex: 20 }}>
          <button onClick={() => pickItem("map")} disabled={!!flying || solved} aria-label={fa ? "نقشه" : "map"} className="block w-full cursor-pointer border-none bg-transparent p-0" style={{ filter: hlSpots ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
            <ScrollSvg />
          </button>
        </div>
      )}
      <div className="pointer-events-none absolute" style={{ right: "3%", bottom: "5%", width: "18%" }} aria-hidden>
        <svg viewBox="0 0 90 70" className="block w-full">
          <ellipse cx="45" cy="14" rx="38" ry="9" fill="#8D6E63" stroke="#5D4037" strokeWidth="3.5" />
          <path d="M7 14 L13 60 Q45 72 77 60 L83 14" fill="#A1887F" stroke="#5D4037" strokeWidth="4" />
          <path d="M26 18 L30 64 M64 18 L60 64" stroke="#8D6E63" strokeWidth="4" />
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#5D4E38]">
          {done
            ? fa ? "دروازه باز شد؛ سفر آغاز می‌شود!" : "The gate is open; the journey begins!"
            : open
              ? fa ? "دروازه باز می‌شود..." : "The gate is opening..."
              : fa ? "بلیت، کلید و نقشه را پیدا کن." : "Find the ticket, the key and the map."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#8D6E63", color: "#fff", border: "3px solid #5D4037", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "خداحافظ شهر!" : "Farewell, city!"}</span>
          </div>
          {[0, 1, 2, 3, 4].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${10 + i * 18}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD54F", "#FFF59D", "#FFB74D", "#66BB6A", "#BA68C8"][i]} stroke="#5D4037" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function SlotSvg({ kind, filled, highlighted }: { kind: ItemKey; filled: boolean; highlighted: boolean }) {
  return (
    <svg viewBox="0 0 60 60" className="block w-full">
      <rect x="4" y="4" width="52" height="52" rx="10" fill={filled ? "#FFF8E1" : "rgba(0,0,0,0.14)"} stroke={filled ? "#B07B00" : "#F3E4D0"} strokeWidth="3" strokeDasharray={filled ? undefined : "8 6"} />
      {kind === "ticket" && (filled ? <TicketSvg mini /> : <path d="M14 24 h32 v14 h-32 z M20 24 v14 M40 24 v14" fill="none" stroke="#F3E4D0" strokeWidth="3" strokeDasharray="5 4" />)}
      {kind === "key" && (filled ? <KeySvg mini /> : <circle cx="30" cy="30" r="10" fill="none" stroke="#F3E4D0" strokeWidth="3" strokeDasharray="5 4" />)}
      {kind === "map" && (filled ? <ScrollSvg mini /> : <path d="M18 20 l8 6 8 -6 8 6 v18 l-8 -6 -8 6 -8 -6 z" fill="none" stroke="#F3E4D0" strokeWidth="3" strokeDasharray="5 4" />)}
      {highlighted && <rect x="0" y="0" width="60" height="60" rx="12" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="9 7" />}
    </svg>
  );
}

function TicketSvg({ mini }: { mini?: boolean }) {
  return (
    <svg viewBox="0 0 60 60" className="block w-full">
      <rect x="6" y="18" width="48" height="26" rx="6" fill="#FFB74D" stroke="#B07B3F" strokeWidth={mini ? 4 : 3.5} />
      <path d="M20 18 v26 M40 18 v26" stroke="#B07B3F" strokeWidth="3" strokeDasharray="4 3" />
      <circle cx="30" cy="31" r="5" fill="#FFF3D6" stroke="#B07B3F" strokeWidth="2.5" />
    </svg>
  );
}

function KeySvg({ mini }: { mini?: boolean }) {
  return (
    <svg viewBox="0 0 60 60" className="block w-full">
      <circle cx="22" cy="22" r="10" fill="none" stroke="#C9A227" strokeWidth={mini ? 6 : 5} />
      <path d="M28 28 L44 44 M38 38 l6 -3 M33 33 l5 -2" stroke="#C9A227" strokeWidth={mini ? 6 : 5} strokeLinecap="round" />
    </svg>
  );
}

function ScrollSvg({ mini }: { mini?: boolean }) {
  return (
    <svg viewBox="0 0 60 60" className="block w-full">
      <rect x="14" y="16" width="32" height="30" rx="5" fill="#FFF8E1" stroke="#B0A895" strokeWidth={mini ? 4 : 3.5} />
      <path d="M20 26 h20 M20 33 h20 M20 40 h12" stroke="#8A8065" strokeWidth="3" strokeLinecap="round" />
      <path d="M14 20 q-6 3 0 6 M46 20 q6 3 0 6" fill="none" stroke="#B0A895" strokeWidth="3" />
    </svg>
  );
}
