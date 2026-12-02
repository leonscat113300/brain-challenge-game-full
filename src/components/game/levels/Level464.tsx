"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level — The Missing Battery («باتری گمشده»). META:                   */
/* «شخصیت باید به گذشته برگردد؛ اما ماشین زمان سوخت ندارد.»             */
/* Unplug the battery from the future device and power the time        */
/* machine. Mechanic: Battery-Transfer Power Combo (medium).           */
/* SCENE: time machine LEFT (170,280, w 22%): big ring portal machine  */
/* with empty battery slot = dashed rounded outline at (170,205);      */
/* future device RIGHT (700,250, w 20%): sleek pod with lid, battery   */
/* visible inside; cute character waiting (300,350, w 10%).            */
/* STEP 1: tap future device → lid opens, battery pops up to           */
/* (700,190), draggable, sfx.click, toast «باتری جدا شد؛ حالا بکشش!»,  */
/* onProgress(0.4). STEP 2: drag battery (useDragMove); release over   */
/* slot (overElement(batteryRef, slotRef, 16)) → snaps into (170,205), */
/* ring fills purple glow, sparks, portal ellipse opens, character     */
/* auto-walks 300→190 fading into portal, badge                        */
/* «ماشین زمان روشن شد! ⚡», onProgress(1), win sequence.              */
/* MISTAKE: drop on machine body but NOT slot → toast                  */
/* «جایش اینجاست؛ جای باتری بالای دستگاه است!» + onMistake;            */
/* elsewhere → silent snap back.                                       */
/* hintPulse: 1→glow future device; 2→glow battery; 3→glow empty slot. */
/* KEY LAYOUT: machine (170,280), slot (170,205), device (700,250),    */
/* battery (700,190 after unplug), character (300,350).                */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];
const ACCENT = "#6A1B9A";

/* cute waiting character */
function KidArt() {
  return (
    <svg viewBox="0 0 90 140" className="block h-full w-full" aria-hidden>
      {/* legs */}
      <rect x="30" y="112" width="11" height="24" rx="5" fill="#547AA3" />
      <rect x="49" y="112" width="11" height="24" rx="5" fill="#547AA3" />
      {/* body */}
      <rect x="24" y="66" width="42" height="52" rx="16" fill="#F48FB1" stroke="#EC6A9C" strokeWidth="3" />
      {/* scarf */}
      <rect x="28" y="62" width="34" height="10" rx="5" fill="#FFD154" />
      {/* head */}
      <circle cx="45" cy="38" r="24" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="3" />
      {/* hair tuft */}
      <path d="M 32 22 C 36 12 54 12 58 22 C 52 18 38 18 32 22 Z" fill="#6D4C41" />
      {/* face */}
      <circle cx="37" cy="38" r="4" fill="#4E342E" />
      <circle cx="53" cy="38" r="4" fill="#4E342E" />
      <circle cx="38.5" cy="36.5" r="1.4" fill="#FFFDF5" />
      <circle cx="54.5" cy="36.5" r="1.4" fill="#FFFDF5" />
      <path d="M 40 47 Q 45 51 50 47" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="31" cy="44" r="4" fill="#F8BBD0" opacity="0.85" />
      <circle cx="59" cy="44" r="4" fill="#F8BBD0" opacity="0.85" />
      {/* waving arm */}
      <path d="M 24 80 C 14 74 12 62 16 54" fill="none" stroke="#F48FB1" strokeWidth="8" strokeLinecap="round" />
      <circle cx="16" cy="52" r="6" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="2" />
      <path d="M 66 82 C 74 86 78 92 78 98" fill="none" stroke="#F48FB1" strokeWidth="8" strokeLinecap="round" />
      <circle cx="78" cy="100" r="6" fill="#FFE0B2" stroke="#E8B87E" strokeWidth="2" />
    </svg>
  );
}

/* time machine with portal ring */
function MachineArt({ powered, frozen }: { powered: boolean; frozen: boolean }) {
  return (
    <svg viewBox="0 0 220 260" className="block h-full w-full" aria-hidden>
      {/* legs */}
      <rect x="52" y="216" width="14" height="26" rx="6" fill="#78909C" />
      <rect x="154" y="216" width="14" height="26" rx="6" fill="#78909C" />
      {/* base */}
      <rect x="30" y="236" width="160" height="16" rx="8" fill="#90A4AE" stroke="#78909C" strokeWidth="3" />
      {/* body */}
      <rect x="40" y="58" width="140" height="164" rx="26" fill="#B39DDB" stroke="#7E57C2" strokeWidth="4" />
      {/* portal ring */}
      <circle cx="110" cy="122" r="54" fill="#311B92" stroke="#9575CD" strokeWidth="9" />
      {/* portal ellipse: opens when powered */}
      <ellipse
        cx="110"
        cy="122"
        rx="40"
        ry="47"
        fill="#CE93D8"
        opacity={powered ? 0.9 : 0.12}
        style={{ transition: "opacity .7s ease" }}
      />
      {powered && (
        <ellipse cx="110" cy="122" rx="26" ry="36" fill="#F3E5F5" opacity="0.5" style={{ animation: frozen ? undefined : "l464-swirl 2.2s ease-in-out infinite" }} />
      )}
      {/* dial + lights */}
      <circle cx="66" cy="192" r="10" fill="#FFF3E0" stroke="#7E57C2" strokeWidth="3" />
      <line x1="66" y1="192" x2="71" y2="186" stroke="#7E57C2" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="94" cy="194" r="5" fill={powered ? "#FFD154" : "#8B7BB8"} style={{ transition: "fill .4s ease" }} />
      <circle cx="112" cy="194" r="5" fill={powered ? "#CE93D8" : "#8B7BB8"} style={{ transition: "fill .4s ease" }} />
      <circle cx="130" cy="194" r="5" fill={powered ? "#FFD154" : "#8B7BB8"} style={{ transition: "fill .4s ease" }} />
      {/* cute machine face */}
      <circle cx="88" cy="216" r="3.5" fill="#4E342E" />
      <circle cx="132" cy="216" r="3.5" fill="#4E342E" />
      <path d="M 100 220 Q 110 227 120 220" fill="none" stroke="#4E342E" strokeWidth="2.5" strokeLinecap="round" />
      {/* sparks when powered */}
      {powered &&
        ([[38, 96], [182, 104], [34, 158], [186, 152]] as [number, number][]).map(([sx, sy], si) => (
          <path
            key={`sp${si}`}
            d={`M ${sx} ${sy - 6} L ${sx + 2} ${sy - 2} L ${sx + 6} ${sy} L ${sx + 2} ${sy + 2} L ${sx} ${sy + 6} L ${sx - 2} ${sy + 2} L ${sx - 6} ${sy} L ${sx - 2} ${sy - 2} Z`}
            fill="#FFD154"
            style={{ animation: frozen ? undefined : `l464-spark 1.1s ease-in-out ${si * 0.22}s infinite alternate` }}
          />
        ))}
    </svg>
  );
}

/* future device pod with hinged lid */
function DeviceArt({ open, frozen }: { open: boolean; frozen: boolean }) {
  return (
    <svg viewBox="0 0 200 240" className="block h-full w-full" aria-hidden>
      {/* base */}
      <rect x="42" y="204" width="116" height="14" rx="7" fill="#78909C" />
      {/* pod body */}
      <rect x="30" y="66" width="140" height="142" rx="26" fill="#90CAF9" stroke="#547AA3" strokeWidth="4" />
      {/* inner chamber */}
      <rect x="46" y="82" width="108" height="60" rx="16" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="3" />
      {/* battery docked inside */}
      {!open && (
        <g>
          <rect x="70" y="98" width="44" height="26" rx="7" fill="#66BB6A" stroke="#43A047" strokeWidth="3" />
          <rect x="114" y="105" width="9" height="12" rx="3" fill="#43A047" />
          <path d="M 94 102 L 88 112 L 93 112 L 90 121 L 98 110 L 93 110 Z" fill="#FFF59D" />
        </g>
      )}
      {/* panel lights */}
      <circle cx="70" cy="168" r="6" fill="#FFD154" />
      <circle cx="92" cy="168" r="6" fill="#EF9A9A" />
      <circle cx="114" cy="168" r="6" fill="#A5D6A7" />
      <rect x="60" y="182" width="80" height="10" rx="5" fill="#547AA3" opacity="0.4" />
      {/* cute pod face */}
      <circle cx="76" cy="142" r="4" fill="#37474F" />
      <circle cx="124" cy="142" r="4" fill="#37474F" />
      <path d="M 88 150 Q 100 158 112 150" fill="none" stroke="#37474F" strokeWidth="3" strokeLinecap="round" />
      {/* hinged lid */}
      <g
        style={{
          transformOrigin: "34px 70px",
          transform: open ? "rotate(-118deg)" : "rotate(0deg)",
          transition: frozen ? undefined : "transform .55s ease",
        }}
      >
        <rect x="30" y="38" width="140" height="34" rx="16" fill="#64B5F6" stroke="#3F7FBF" strokeWidth="4" />
        <circle cx="100" cy="55" r="7" fill="#E3F2FD" stroke="#3F7FBF" strokeWidth="3" />
      </g>
    </svg>
  );
}

/* battery art */
function BatteryArt() {
  return (
    <svg viewBox="0 0 90 52" className="block h-full w-full" aria-hidden>
      <rect x="6" y="10" width="64" height="36" rx="9" fill="#66BB6A" stroke="#2E7D32" strokeWidth="3.5" />
      <rect x="70" y="19" width="12" height="18" rx="3.5" fill="#2E7D32" />
      <path d="M 42 15 L 31 30 L 39 30 L 35 42 L 48 27 L 40 27 Z" fill="#FFF59D" stroke="#F9A825" strokeWidth="1.5" />
      <circle cx="18" cy="22" r="3" fill="#C8E6C9" opacity="0.9" />
      <circle cx="58" cy="34" r="3" fill="#C8E6C9" opacity="0.9" />
    </svg>
  );
}

/* dashed battery slot outline */
function SlotArt({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 130 52" className="block h-full w-full" aria-hidden>
      <rect x="10" y="9" width="110" height="34" rx="12" fill={filled ? "#7E57C2" : "#7E57C2"} opacity={filled ? 0.3 : 0.12} style={{ transition: "opacity .4s ease" }} />
      <rect
        x="10"
        y="9"
        width="110"
        height="34"
        rx="12"
        fill="none"
        stroke="#7E57C2"
        strokeWidth="3.5"
        strokeDasharray={filled ? undefined : "9 7"}
        opacity={filled ? 1 : 0.8}
        style={{ transition: "opacity .4s ease" }}
      />
      {!filled && (
        <path d="M 56 26 L 74 26 M 68 20 L 74 26 L 68 32" fill="none" stroke="#7E57C2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function Level464({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [unplugged, setUnplugged] = useState(() => solved);
  const [inserted, setInserted] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [charPos, setCharPos] = useState<[number, number]>(() => (solved ? [190, 300] : [300, 350]));
  const [charGone, setCharGone] = useState(() => solved);
  const [popKick, setPopKick] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const deviceRef = useRef<HTMLDivElement | null>(null);
  const machineRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const batteryRef = useRef<HTMLDivElement | null>(null);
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

  function info(msg: { fa: string; en: string }) {
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
  }

  function winSequence() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => {
      setCharPos([190, 300]);
      sfx.click();
    }, 700));
    timers.current.push(window.setTimeout(() => setCharGone(true), 1500));
    timers.current.push(window.setTimeout(() => sfx.chime(), 1250));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1750));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* step 1: tap the future device → lid opens, battery pops up */
  function tapDevice() {
    if (solved || celebrate || unplugged) return;
    setUnplugged(true);
    setPopKick(true);
    sfx.click();
    info({ fa: "باتری جدا شد؛ حالا بکشش!", en: "Battery unplugged; now drag it!" });
    onProgress(0.4);
    timers.current.push(window.setTimeout(() => setPopKick(false), 550));
  }

  /* step 2: battery drag resolution */
  function endDrag(d: { everMoved: boolean }, api: { reset: () => void }) {
    if (solved || celebrate || inserted || !unplugged) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      api.reset();
      return;
    }
    const el = batteryRef.current;
    if (el && overElement(el, slotRef.current, 16)) {
      /* snapped into the slot → power up */
      setInserted(true);
      sfx.click();
      winSequence();
      return;
    }
    if (el && overElement(el, machineRef.current, 16)) {
      api.reset();
      wrong({ fa: "جایش اینجاست؛ جای باتری بالای دستگاه است!", en: "Not there; the slot is on top of the machine!" });
      return;
    }
    api.reset(); /* anywhere else → silent snap back */
  }

  const drag = useDragMove((d, api) => endDrag(d, api));

  const frozen = solved || celebrate;
  const powered = inserted;
  const draggable = unplugged && !inserted && !frozen;
  const hlDevice = hintPulse === 1 && !frozen;
  const hlBattery = hintPulse === 2 && !frozen;
  const hlSlot = hintPulse >= 3 && !frozen;

  return (
    <Scene bg="#F0EAF5">
      <style>{`
        @keyframes l464-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 6px #FFD154); } }
        @keyframes l464-swirl { 0%,100% { transform: scaleX(1); opacity: .5; } 50% { transform: scaleX(.7); opacity: .8; } }
        @keyframes l464-spark { 0% { opacity: .2; transform: scale(.6); } 100% { opacity: 1; transform: scale(1.15); } }
        @keyframes l464-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes l464-pop { 0% { transform: translate(-50%, -50%) scale(.4); } 70% { transform: translate(-50%, -50%) scale(1.15); } 100% { transform: translate(-50%, -50%) scale(1); } }
      `}</style>

      {/* scenery: workshop wall + floor */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EFF9" stroke="#D9C6EA" strokeWidth="7" />
          {/* wall panels */}
          <rect x="30" y="30" width="380" height="240" rx="18" fill="#EDE4F5" />
          <rect x="490" y="30" width="380" height="240" rx="18" fill="#EDE4F5" />
          {/* floating clock doodles */}
          <circle cx="430" cy="70" r="16" fill="none" stroke="#C7B3DD" strokeWidth="4" />
          <line x1="430" y1="70" x2="430" y2="60" stroke="#C7B3DD" strokeWidth="3" strokeLinecap="round" />
          <line x1="430" y1="70" x2="438" y2="74" stroke="#C7B3DD" strokeWidth="3" strokeLinecap="round" />
          {/* floor */}
          <rect x="6" y="380" width="888" height="74" rx="16" fill="#E7DFF0" />
          <line x1="30" y1="382" x2="870" y2="382" stroke="#D3C4E6" strokeWidth="5" strokeLinecap="round" />
          {/* rug under the machine */}
          <ellipse cx="200" cy="416" rx="120" ry="20" fill="#DCCBEE" />
          <ellipse cx="200" cy="416" rx="86" ry="13" fill="#CDB9E5" />
        </svg>
      </div>

      {/* time machine */}
      <div
        ref={(el) => {
          machineRef.current = el; /* HARD RULE: .current */
        }}
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(170)}%`,
          top: `${pctY(280)}%`,
          width: "22%",
          minWidth: 130,
          aspectRatio: "220 / 260",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
        }}
      >
        <MachineArt powered={powered} frozen={frozen} />
      </div>

      {/* empty battery slot (on top of the machine) */}
      <div
        ref={(el) => {
          slotRef.current = el; /* HARD RULE: .current */
        }}
        className="absolute"
        aria-label={fa ? "جای باتری" : "battery slot"}
        style={{
          left: `${pctX(170)}%`,
          top: `${pctY(205)}%`,
          width: "13.5%",
          minWidth: 96,
          aspectRatio: "130 / 52",
          transform: "translate(-50%, -50%)",
          zIndex: 18,
          animation: hlSlot ? `l464-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <SlotArt filled={inserted} />
      </div>

      {/* battery: docked inside device → popped loose → dragged → slotted */}
      <div
        ref={(el) => {
          batteryRef.current = el; /* HARD RULE: .current */
        }}
        role={draggable ? "img" : undefined}
        aria-label={fa ? "باتری" : "battery"}
        {...(draggable ? drag.bind : {})}
        style={{
          touchAction: "none",
          left: `${pctX(inserted ? 170 : unplugged ? 700 : 700)}%`,
          top: `${pctY(inserted ? 205 : unplugged ? 190 : 244)}%`,
          width: inserted ? "11%" : "9%",
          minWidth: 64,
          aspectRatio: "90 / 52",
          transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
          zIndex: drag.dragging ? 30 : 22,
          cursor: draggable ? (drag.dragging ? "grabbing" : "grab") : "default",
          transition: drag.dragging ? "none" : "transform .35s ease, left .45s ease, top .45s ease, width .3s ease",
          animation: popKick ? "l464-pop .45s ease both" : hlBattery && !drag.dragging ? `l464-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: drag.dragging ? "drop-shadow(0 10px 12px rgba(0,0,0,.28))" : "drop-shadow(0 4px 6px rgba(0,0,0,.15))",
          pointerEvents: unplugged ? "auto" : "none",
        }}
      >
        <BatteryArt />
      </div>

      {/* future device */}
      <div
        ref={(el) => {
          deviceRef.current = el; /* HARD RULE: .current */
        }}
        role="button"
        aria-label={fa ? "دستگاه آینده" : "future device"}
        onClick={tapDevice}
        style={{
          left: `${pctX(700)}%`,
          top: `${pctY(250)}%`,
          width: "20%",
          minWidth: 120,
          aspectRatio: "200 / 240",
          transform: "translate(-50%, -50%)",
          zIndex: 16,
          cursor: unplugged || frozen ? "default" : "pointer",
          animation: hlDevice ? `l464-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <DeviceArt open={unplugged} frozen={frozen} />
      </div>

      {/* waiting character → walks into the portal */}
      <div
        className="absolute"
        aria-hidden
        style={{
          left: `${pctX(charPos[0])}%`,
          top: `${pctY(charPos[1])}%`,
          width: "10%",
          minWidth: 70,
          aspectRatio: "90 / 140",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          opacity: charGone ? 0 : 1,
          transition: "left 1s ease-in-out, top 1s ease-in-out, opacity .55s ease",
          animation: !frozen && !solved ? "l464-bob 2.2s ease-in-out infinite" : undefined,
        }}
      >
        <KidArt />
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
      <div className="absolute" style={{ left: "24%", top: "92%", width: "52%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "باتری را از دستگاه آینده جدا کردم و در ماشین زمان گذاشتم؛ دروازهٔ گذشته باز شد."
              : "I unplugged the battery from the future device and slotted it into the time machine; the past gate opened."
            : fa
              ? "شخصیت باید به گذشته برگردد؛ اما ماشین زمان سوخت ندارد."
              : "The character must return to the past, but the time machine has no fuel."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: `3px solid ${ACCENT}`, borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ماشین زمان روشن شد! ⚡" : "Time machine powered! ⚡"}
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
