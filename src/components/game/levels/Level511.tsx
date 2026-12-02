"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 511 — Switches & Lamps («کلیدها و لامپ‌ها»). World 53 «تالار  */
/* منطق» (wine #6D1A36, soft #F4E6EB). Two rooms split by a wall at    */
/* x 450 with a door (450,268): LEFT room (#EFE7DA) «اتاق کلیدها» has  */
/* three wall switches (130/240/350, y 250) w 10% viewBox 110x160     */
/* (lever up = on / down = off, labels کلید ۱/۲/۳); RIGHT room        */
/* (#E9DFD6) «اتاق لامپ‌ها» has three ceiling lamps (560/670/780,      */
/* y 205) w 13% each with a thermometer chip, plus a tray of draggable */
/* switch-tag chips (560/670/780, y 395) and the travel pill (450,410).*/
/* DIFFERS from L442 (tap-peek pick): here the player toggles switches,*/
/* travels through the door, and MAPS lamps to switches with drag      */
/* chips instead of peeking at lamps one by one.                       */
/* MECHANIC (Heat-Trace Switch-Lamp Mapping, special):                 */
/* - switchOn starts [false,false,false]; while a switch is ON a       */
/*   100ms interval accumulates warmMs[i] (+100 per tick, session      */
/*   heat that lingers after the switch goes off).                     */
/* - Only the active room is visible; the other side sits under a dark */
/*   overlay + «…» label. Travel swings the door (0.5s l511-door)      */
/*   then swaps the rooms; onProgress(0.3) on the first travel.        */
/* - Lamp state (lamp room): ON (bright + rays) if switchOn[i]; WARM   */
/*   (off + orange tint + heat squiggles + thermometer «گرم») if       */
/*   warmMs[i] ≥ 2500 and currently OFF; COLD (dark + snowflake +      */
/*   «سرد») otherwise. Toggling never updates the far room live.       */
/* - Drag a «کلید n» chip onto a lamp (overElement pad 26) → assign    */
/*   (reassign semantics: the chip is removed from any other lamp;     */
/*   dropping a chip on a lamp that already holds it bounces with a    */
/*   mistake «این کلید را قبلاً وصل کرده‌ای!»). When all three lamps   */
/*   are assigned: lamp i == switch i (L1←S1, L2←S2, L3←S3) → green    */
/*   rings + door swings wide, sfx.cheer, winSequence 800ms later;     */
/*   otherwise lamps shake + mistake.                                  */
/* Interval cleanup: on unmount AND in winSequence.                    */
/* hintPulse: 1→glow switches (switch room) or lamps (lamp room);      */
/* 2→glow travel button; 3→strong glow tray chips + lamps (infinite).  */
/* QA PATH: tap کلید ۱ on → wait ~3s → off → کلید ۲ on → travel →     */
/* drag «کلید ۱» onto the warm lamp, «کلید ۲» onto the bright lamp,    */
/* «کلید ۳» onto the dark lamp → win.                                  */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const SWITCH_X = [130, 240, 350];
const LAMP_X = [560, 670, 780];
const WARM_MS = 2500;

function LampArt({ state, ring }: { state: "on" | "warm" | "cold"; ring: boolean }) {
  const bulbFill = state === "on" ? "#FFE08A" : state === "warm" ? "#F2B27D" : "#AEB9C6";
  return (
    <svg viewBox="0 0 130 150" className="block h-full w-full" aria-hidden>
      {ring && <circle cx="65" cy="88" r="50" fill="none" stroke="#7CB56B" strokeWidth="6" />}
      <rect x="56" y="4" width="18" height="10" rx="5" fill="#8A6E4F" stroke="#6E523A" strokeWidth="3" />
      <line x1="65" y1="14" x2="65" y2="44" stroke="#5C4636" strokeWidth="5" />
      {state === "on" && <circle cx="65" cy="92" r="36" fill="#FFE08A" opacity="0.3" />}
      <path d="M 33 76 L 45 42 Q 65 33 85 42 L 97 76 Z" fill="#6D1A36" stroke="#4A1526" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="65" cy="92" r="26" fill={bulbFill} stroke="#4A3A2C" strokeWidth="4" />
      {state === "on" && (
        <>
          <g stroke="#FFD154" strokeWidth="4" strokeLinecap="round">
            <line x1="30" y1="88" x2="18" y2="88" />
            <line x1="100" y1="88" x2="112" y2="88" />
            <line x1="42" y1="112" x2="34" y2="120" />
            <line x1="88" y1="112" x2="96" y2="120" />
            <line x1="65" y1="124" x2="65" y2="134" />
          </g>
          <path d="M 55 84 Q 65 77 75 84" stroke="#FFF6D0" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      {state === "warm" && (
        <g fill="none" stroke="#E06A1B" strokeWidth="3.5" strokeLinecap="round">
          <path d="M 24 76 Q 20 84 24 92 Q 28 100 24 108" style={{ animation: "l511-heat 1.2s ease-in-out infinite" }} />
          <path d="M 106 76 Q 102 84 106 92 Q 110 100 106 108" style={{ animation: "l511-heat 1.2s ease-in-out .4s infinite" }} />
        </g>
      )}
      {state === "cold" && (
        <g stroke="#5290B0" strokeWidth="3" strokeLinecap="round">
          <line x1="104" y1="82" x2="104" y2="102" />
          <line x1="96" y1="87" x2="112" y2="97" />
          <line x1="96" y1="97" x2="112" y2="87" />
        </g>
      )}
    </svg>
  );
}

function ThermoIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 12 20" className="h-3 w-2.5 shrink-0" aria-hidden>
      <rect x="4" y="2" width="4" height="12" rx="2" fill={color} />
      <circle cx="6" cy="16" r="3.5" fill={color} />
    </svg>
  );
}

export default function Level511({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [room, setRoom] = useState<"switch" | "lamp">(() => (solved ? "lamp" : "switch"));
  const [switchOn, setSwitchOn] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [warmMs, setWarmMs] = useState<number[]>(() => (solved ? [3000, 0, 0] : [0, 0, 0]));
  const [assign, setAssign] = useState<(number | null)[]>(() => (solved ? [0, 1, 2] : [null, null, null]));
  const [traveling, setTraveling] = useState(false);
  const [doorSwing, setDoorSwing] = useState(false);
  const [doorOpen, setDoorOpen] = useState(() => solved);
  const [shakeLamps, setShakeLamps] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const warmIntRef = useRef<number | null>(null);
  const warmRef = useRef<number[]>(solved ? [3000, 0, 0] : [0, 0, 0]);
  const traveledRef = useRef(false);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lampRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;

  useEffect(() => {
    return () => {
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
      timers.current.forEach((id) => {
        window.clearTimeout(id);
        window.cancelAnimationFrame(id);
      });
      timers.current = [];
    };
  }, []);

  /* heat accumulation while any switch is ON (100ms ticks) */
  useEffect(() => {
    if (frozen || winRef.current || !switchOn.some(Boolean)) {
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
      return;
    }
    warmIntRef.current = window.setInterval(() => {
      const next = [...warmRef.current];
      let changed = false;
      switchOn.forEach((on, i) => {
        if (on) {
          next[i] += 100;
          changed = true;
        }
      });
      if (changed) {
        warmRef.current = next;
        setWarmMs(next);
      }
    }, 100);
    timers.current.push(warmIntRef.current);
    return () => {
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
    };
  }, [switchOn, frozen]);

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
    if (warmIntRef.current) {
      window.clearInterval(warmIntRef.current);
      warmIntRef.current = null;
    }
    onProgress(1);
    sfx.unlock();
    sfx.sparkle();
    setCelebrate(true);
    timers.current.push(window.setTimeout(() => sfx.chime(), 600));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(window.setTimeout(() => onSolved(), 1700));
  }

  function toggleSwitch(i: number) {
    if (frozen || traveling || room !== "switch") return;
    setSwitchOn((prev) => {
      const n = [...prev];
      n[i] = !n[i];
      return n;
    });
    sfx.click();
  }

  function travel() {
    if (frozen || traveling) return;
    setTraveling(true);
    setDoorSwing(true);
    sfx.pop();
    timers.current.push(
      window.setTimeout(() => {
        setRoom((r) => (r === "switch" ? "lamp" : "switch"));
        setDoorSwing(false);
        setTraveling(false);
        if (!traveledRef.current) {
          traveledRef.current = true;
          onProgress(0.3);
        }
      }, 520)
    );
  }

  function handleChipDrop(i: number, d: { everMoved: boolean }) {
    if (!d.everMoved) return;
    if (frozen || traveling || room !== "lamp") return;
    /* pick the NEAREST lamp under the chip (lamps sit close together) */
    let target: number | null = null;
    let bestD = Infinity;
    for (let j = 0; j < 3; j++) {
      if (!overElement(chipRefs.current[i], lampRefs.current[j], 26)) continue;
      const cr = chipRefs.current[i]?.getBoundingClientRect();
      const lr = lampRefs.current[j]?.getBoundingClientRect();
      if (!cr || !lr) continue;
      const dist = Math.hypot(cr.left + cr.width / 2 - (lr.left + lr.width / 2), cr.top + cr.height / 2 - (lr.top + lr.height / 2));
      if (dist < bestD) {
        bestD = dist;
        target = j;
      }
    }
    if (target === null) return;
    if (assign[target] === i) {
      /* chip already wired to this lamp — bounce back */
      wrong({ fa: "این کلید را قبلاً وصل کرده‌ای!", en: "You already wired this switch here!" });
      return;
    }
    /* reassign semantics: chip i moves to lamp target, removed elsewhere */
    const next: (number | null)[] = [assign[0], assign[1], assign[2]];
    for (let k = 0; k < 3; k++) {
      if (next[k] === i) next[k] = null;
    }
    next[target] = i;
    setAssign(next);
    sfx.click();
    if (next.every((v) => v !== null)) {
      const correct = next.every((v, k) => v === k);
      if (correct) {
        setDoorOpen(true);
        sfx.cheer();
        timers.current.push(window.setTimeout(() => winSequence(), 800));
      } else {
        setShakeLamps(true);
        timers.current.push(window.setTimeout(() => setShakeLamps(false), 550));
        wrong({ fa: "سیم‌ها درست وصل نشدند! از گرمی و خاموشی کمک بگیر.", en: "The wires are not right! Use warmth and darkness as clues." });
      }
    }
  }

  const chipDrag0 = useDragMove((d, api) => {
    api.reset();
    handleChipDrop(0, d);
  });
  const chipDrag1 = useDragMove((d, api) => {
    api.reset();
    handleChipDrop(1, d);
  });
  const chipDrag2 = useDragMove((d, api) => {
    api.reset();
    handleChipDrop(2, d);
  });
  const chipDrags = [chipDrag0, chipDrag1, chipDrag2];

  const lampState = (i: number): "on" | "warm" | "cold" => {
    if (switchOn[i]) return "on";
    if (warmMs[i] >= WARM_MS) return "warm";
    return "cold";
  };

  const hlSwitch = (i: number): string | undefined => {
    if (frozen || room !== "switch") return undefined;
    if (hintPulse === 1) return `l511-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3) return "l511-hintstrong 1.1s ease-in-out infinite";
    void i;
    return undefined;
  };
  const hlLamp = (i: number): string | undefined => {
    if (frozen || room !== "lamp") return undefined;
    if (hintPulse === 1) return `l511-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 3) return "l511-hintstrong 1.1s ease-in-out infinite";
    void i;
    return undefined;
  };
  const hlChip = (i: number): string | undefined => {
    if (frozen || room !== "lamp") return undefined;
    if (hintPulse >= 3) return "l511-hintstrong 1.1s ease-in-out infinite";
    void i;
    return undefined;
  };
  const hlTravel = !frozen ? (hintPulse === 2 ? `l511-hint 1.1s ease-in-out ${hintPulse}` : hintPulse >= 3 ? "l511-hintstrong 1.1s ease-in-out infinite" : undefined) : undefined;

  return (
    <Scene bg="#EFE7DA">
      <style>{`
        @keyframes l511-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l511-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l511-door { from { transform: rotateY(0deg); } to { transform: rotateY(-72deg); } }
        @keyframes l511-shake { 0%,100% { transform: translate(-50%, -50%) translateX(0); } 25% { transform: translate(-50%, -50%) translateX(-7px); } 75% { transform: translate(-50%, -50%) translateX(7px); } }
        @keyframes l511-heat { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
      `}</style>

      {/* scenery: two rooms, wall with door gap, floors, tray, rug */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#EFE7DA" stroke="#8A6E4F" strokeWidth="7" />
          <rect x="450" y="10" width="440" height="440" rx="26" fill="#E9DFD6" />
          {/* floors */}
          <rect x="24" y="386" width="404" height="8" rx="4" fill="#D8C7A8" />
          <rect x="472" y="386" width="404" height="8" rx="4" fill="#CFC0AC" />
          {/* wall segments around the door gap */}
          <rect x="444" y="10" width="12" height="196" rx="6" fill="#B99C6F" stroke="#8A6E4F" strokeWidth="3" />
          <rect x="444" y="330" width="12" height="112" rx="6" fill="#B99C6F" stroke="#8A6E4F" strokeWidth="3" />
          {/* chip tray in the lamp room */}
          <rect x="496" y="372" width="360" height="50" rx="14" fill="#C9B48E" stroke="#B49B72" strokeWidth="3" />
          {/* decorations: picture (left), rug (right) */}
          <rect x="84" y="118" width="64" height="48" rx="9" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="4" />
          <circle cx="116" cy="142" r="12" fill="#7CB56B" />
          <ellipse cx="668" cy="342" rx="86" ry="14" fill="none" stroke="#D9B8B0" strokeWidth="5" strokeDasharray="10 8" />
          <circle cx="846" cy="300" r="16" fill="#7CB56B" />
          <rect x="838" y="312" width="16" height="14" rx="4" fill="#C96F4A" />
        </svg>
      </div>

      {/* room labels */}
      <div className="absolute" style={{ left: `${pctX(150)}%`, top: `${pctY(74)}%`, transform: "translate(-50%, -50%)", zIndex: 21 }} aria-hidden>
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFFDF6", border: "3px solid #6D1A36", color: "#6D1A36", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "اتاق کلیدها" : "Switch room"}
        </span>
      </div>
      <div className="absolute" style={{ left: `${pctX(650)}%`, top: `${pctY(74)}%`, transform: "translate(-50%, -50%)", zIndex: 21 }} aria-hidden>
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFFDF6", border: "3px solid #6D1A36", color: "#6D1A36", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "اتاق لامپ‌ها" : "Lamp room"}
        </span>
      </div>

      {/* the three wall switches (left room) */}
      {SWITCH_X.map((sx, i) => (
        <div
          key={`sw${i}`}
          role="button"
          aria-label={fa ? `کلید ${num(i + 1)}` : `switch ${i + 1}`}
          aria-pressed={switchOn[i]}
          onClick={() => toggleSwitch(i)}
          className="absolute"
          style={{
            left: `${pctX(sx)}%`,
            top: `${pctY(250)}%`,
            width: "10%",
            minWidth: 72,
            aspectRatio: "110 / 160",
            transform: "translate(-50%, -50%)",
            zIndex: room === "switch" ? 20 : 12,
            cursor: room === "switch" && !frozen && !traveling ? "pointer" : "default",
            animation: hlSwitch(i),
          }}
        >
          <svg viewBox="0 0 110 160" className="block h-full w-full" aria-hidden>
            <rect x="8" y="8" width="94" height="144" rx="16" fill="#FFFDF6" stroke="#8A6E4F" strokeWidth="5" />
            <rect x="47" y="30" width="16" height="100" rx="8" fill="#DCD2C4" stroke="#B9A98F" strokeWidth="3" />
            <circle cx="22" cy="22" r="4" fill="#C4B8A6" />
            <circle cx="88" cy="22" r="4" fill="#C4B8A6" />
            <circle cx="22" cy="138" r="4" fill="#C4B8A6" />
            <circle cx="88" cy="138" r="4" fill="#C4B8A6" />
          </svg>
          {/* lever knob */}
          <div
            className="absolute"
            style={{
              left: "50%",
              top: switchOn[i] ? "19%" : "51%",
              width: "44%",
              aspectRatio: "1 / 1",
              transform: "translateX(-50%)",
              borderRadius: "50%",
              background: switchOn[i] ? "#7CB56B" : "#C96F4A",
              border: "4px solid #5C4636",
              boxShadow: switchOn[i] ? "0 0 12px rgba(124,181,107,.7)" : "none",
              transition: "top .22s ease, background .22s ease, box-shadow .22s ease",
            }}
            aria-hidden
          />
          <span className="absolute inset-x-0 text-center text-[11px] font-black text-[#6D1A36]" style={{ bottom: -26 }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `کلید ${num(i + 1)}` : `Switch ${i + 1}`}
          </span>
          {switchOn[i] && (
            <span className="absolute rounded-full px-2 text-[10px] font-black" style={{ top: -22, left: "50%", transform: "translateX(-50%)", background: "#E2F4EA", color: "#2E7D32", border: "2px solid #7CB56B", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "روشن" : "ON"}
            </span>
          )}
        </div>
      ))}

      {/* the three ceiling lamps (right room) */}
      {LAMP_X.map((lx, i) => {
        const st = lampState(i);
        return (
          <div
            key={`lp${i}`}
            ref={(el) => {
              lampRefs.current[i] = el;
            }}
            role="button"
            aria-label={fa ? `لامپ ${num(i + 1)}` : `lamp ${i + 1}`}
            className="absolute"
            style={{
              left: `${pctX(lx)}%`,
              top: `${pctY(205)}%`,
              width: "13%",
              minWidth: 96,
              aspectRatio: "130 / 150",
              transform: "translate(-50%, -50%)",
              zIndex: room === "lamp" ? 20 : 12,
              animation: shakeLamps ? "l511-shake .5s ease" : hlLamp(i),
            }}
          >
            <LampArt state={st} ring={frozen} />
            {/* assigned switch tag */}
            {assign[i] !== null && (
              <span className="absolute rounded-full px-2 py-0.5 text-[10px] font-black" style={{ top: -22, left: "50%", transform: "translateX(-50%)", background: "#6D1A36", color: "#F4E6EB", border: "2px solid #4A1526", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
                {fa ? `کلید ${num((assign[i] ?? 0) + 1)}` : `Switch ${(assign[i] ?? 0) + 1}`}
              </span>
            )}
            {/* thermometer chip */}
            <span
              className="absolute flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black"
              style={{
                bottom: -14,
                left: "50%",
                transform: "translateX(-50%)",
                background: st === "on" ? "#FFF8E1" : st === "warm" ? "#FDEBD7" : "#E8F1F8",
                color: st === "on" ? "#B98A1F" : st === "warm" ? "#E06A1B" : "#5290B0",
                border: `2px solid ${st === "on" ? "#E5A231" : st === "warm" ? "#E06A1B" : "#5290B0"}`,
                whiteSpace: "nowrap",
              }}
              dir={fa ? "rtl" : "ltr"}
            >
              <ThermoIcon color={st === "on" ? "#E5A231" : st === "warm" ? "#E06A1B" : "#5290B0"} />
              {st === "on" ? (fa ? "روشن" : "lit") : st === "warm" ? (fa ? "گرم" : "warm") : fa ? "سرد" : "cold"}
            </span>
          </div>
        );
      })}

      {/* draggable switch-tag chips (lamp room tray) */}
      {[0, 1, 2].map((i) => {
        const dg = chipDrags[i];
        const isDrag = dg.dragging && !frozen && room === "lamp" && !traveling;
        return (
          <div
            key={`ch${i}`}
            ref={(el) => {
              chipRefs.current[i] = el;
            }}
            role="button"
            aria-label={fa ? `برچسب کلید ${num(i + 1)}` : `switch ${i + 1} tag`}
            {...(frozen || room !== "lamp" || traveling ? {} : dg.bind)}
            className="absolute"
            style={{
              left: `${pctX(LAMP_X[i])}%`,
              top: `${pctY(395)}%`,
              width: "13%",
              minWidth: 92,
              aspectRatio: "130 / 58",
              transform: isDrag ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))` : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : 22,
              cursor: isDrag ? "grabbing" : frozen || room !== "lamp" ? "default" : "grab",
              animation: hlChip(i),
            }}
          >
            <div className="flex h-full w-full items-center justify-center gap-1 rounded-2xl" style={{ background: "#FFFDF6", border: "3px solid #6D1A36", boxShadow: "0 3px 0 rgba(74,21,38,.3)" }}>
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden>
                <circle cx="10" cy="12" r="6" fill="#FFD154" stroke="#B98A1F" strokeWidth="2" />
                <line x1="7" y1="4" x2="7" y2="8" stroke="#B98A1F" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="13" y1="4" x2="13" y2="8" stroke="#B98A1F" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <span className="text-[11px] font-black text-[#6D1A36]" dir={fa ? "rtl" : "ltr"}>
                {fa ? `کلید ${num(i + 1)}` : `Switch ${i + 1}`}
              </span>
            </div>
          </div>
        );
      })}

      {/* the connecting door */}
      <div className="absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(268)}%`, width: "8%", minWidth: 58, aspectRatio: "64 / 112", transform: "translate(-50%, -50%)", zIndex: 27, perspective: "500px" }} aria-hidden>
        <div
          className="h-full w-full"
          style={{
            transformOrigin: "left center",
            transform: doorSwing || doorOpen ? "rotateY(-72deg)" : "none",
            transition: "transform .5s ease-in-out",
            animation: doorSwing ? "l511-door .5s ease-in-out" : undefined,
          }}
        >
          <svg viewBox="0 0 64 112" className="block h-full w-full">
            <rect x="2" y="2" width="60" height="108" rx="10" fill="#8A6E4F" stroke="#5C4636" strokeWidth="4" />
            <rect x="10" y="10" width="44" height="92" rx="7" fill="#A9884F" stroke="#6E523A" strokeWidth="3" />
            <rect x="16" y="18" width="32" height="34" rx="5" fill="none" stroke="#6E523A" strokeWidth="2.5" />
            <rect x="16" y="58" width="32" height="38" rx="5" fill="none" stroke="#6E523A" strokeWidth="2.5" />
            <circle cx="48" cy="58" r="4" fill="#5C4636" />
          </svg>
        </div>
      </div>

      {/* dim overlay over the far room */}
      {room === "switch" && (
        <div className="absolute flex flex-col items-center justify-center" style={{ left: "52%", right: "1.5%", top: "2%", bottom: "2%", background: "rgba(30,18,16,.55)", borderRadius: 24, zIndex: 25, pointerEvents: "none" }} aria-hidden>
          <span className="text-3xl font-black text-[#F4E6EB]">…</span>
          <span className="mt-1 text-[11px] font-black text-[#F4E6EB]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "اتاق لامپ‌ها" : "Lamp room"}
          </span>
        </div>
      )}
      {room === "lamp" && (
        <div className="absolute flex flex-col items-center justify-center" style={{ left: "1.5%", right: "52%", top: "2%", bottom: "2%", background: "rgba(30,18,16,.55)", borderRadius: 24, zIndex: 25, pointerEvents: "none" }} aria-hidden>
          <span className="text-3xl font-black text-[#F4E6EB]">…</span>
          <span className="mt-1 text-[11px] font-black text-[#F4E6EB]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "اتاق کلیدها" : "Switch room"}
          </span>
        </div>
      )}

      {/* travel pill */}
      <button
        type="button"
        aria-label={room === "switch" ? (fa ? "برو به اتاق لامپ‌ها" : "go to the lamp room") : fa ? "برگرد به اتاق کلیدها" : "back to the switch room"}
        onClick={travel}
        disabled={frozen || traveling}
        className="absolute border-0 bg-transparent p-0"
        style={{ left: `${pctX(450)}%`, top: `${pctY(410)}%`, transform: "translate(-50%, -50%)", zIndex: 30, cursor: frozen || traveling ? "default" : "pointer", animation: hlTravel }}
      >
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFD154", color: "#4A1526", border: "3px solid #6D1A36", boxShadow: "0 3px 0 rgba(74,21,38,.4)", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
          {room === "switch" ? (fa ? "برو به اتاق لامپ‌ها" : "Go to the lamp room") : fa ? "برگرد به اتاق کلیدها" : "Back to the switch room"}
        </span>
      </button>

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
        <p className="text-center text-xs font-black text-[#6B573D]" style={{ textShadow: "0 1px 0 rgba(255,255,255,.8)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "با گرمیِ لامپ‌ها فهمیدم کدام کلید به کدام لامپ وصل است!"
              : "The lamps' warmth told me which switch feeds which lamp!"
            : fa
              ? "سه کلید و سه لامپ در اتاق‌های جدا هستند؛ چگونه ارتباط آن‌ها را پیدا می‌کنی؟"
              : "Three switches and three lamps live in separate rooms; how do you match them?"}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A1526", border: "3px solid #6D1A36", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همهٔ سیم‌ها پیدا شدند!" : "Every wire is matched!"}
            </span>
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${8 + i * 7}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.12}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]} stroke="#6D1A36" strokeWidth="1.2" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
