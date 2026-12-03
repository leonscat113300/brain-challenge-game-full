"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 581 — One Entry Only («یک بار وارد شو»). DOCX source:         */
/* «سه چراغ با سه کلید وجود دارد؛ فقط یک بار می‌توانی وارد اتاق         */
/* چراغ‌ها شوی. ارتباط کلیدها را پیدا کن.» Solution: turn switch 1 on, */
/* wait for it to warm up, switch it off, turn switch 2 on, then use   */
/* the ONE permitted visit: lit bulb = switch 2, warm (off) bulb =     */
/* switch 1, cold bulb = switch 3.                                     */
/* Mechanic: "One-Visit Plan Replay" (special, unique).                */
/* SCENE: two-room house cutaway (#1B2B2A outer, #253D3B inner frame   */
/* stroke #7FC8C0). LEFT room = switch wall panel (#334E4C) at x≈150   */
/* with 3 lever buttons (y 150/230/310, plate labels ۱/۲/۳, lever up   */
/* = on with gold glow / down = off), master mini-avatar (teal robe)   */
/* beside it, floor line. RIGHT room = the dark lamp room behind a     */
/* closed wooden door (#8C5A2B, gold knob, «اتاق چراغ‌ها» plate) at    */
/* x≈700 y≈250; on entry the door swings (l581-door) revealing 3 bulb  */
/* sockets with ceiling wires at slots (620,150) (760,150) (690,300), */
/* fixed permutation ROOM_PERM=[1,2,0]: slot0↔switch2, slot1↔switch3,  */
/* slot2↔switch1.                                                      */
/* HEAT SIMULATION: while !frozen && !entered a 100ms interval adds    */
/* +100ms (cap 5000) to warmMs[i] for every switch held on; warmth     */
/* lingers after switching off (the master's trick). Bulb states: on → */
/* "lit" (#FFE08A + glow), !on && warmMs ≥ 2500 → "warm" (#F2B27D +    */
/* shimmer), else "cold" (#AEB9C6 + snow ticks).                       */
/* PLAN CHECKLIST (guidance, NOT enforcement): 5 chips top-center-left */
/* — switch1 on / wait for warmth / switch it off / switch2 on / enter */
/* — each latches done (gold ✓ + strikethrough), current step pulses   */
/* (l581-step). Switches stay free; entering early is allowed.         */
/* ENTER (one visit): press the door → entered=true, sfx.whoosh, door  */
/* swings, switches lock. Informative state = exactly one lit + one    */
/* warm + one cold → phase "identify", onProgress(0.75). Otherwise →   */
/* wrong() nudge + «سفر در زمان» rewind button under the door (resets  */
/* everything, door closes with l581-doorback).                        */
/* IDENTIFY: sequential master questions — q0 expects the WARM bulb    */
/* (switch 1), q1 the LIT bulb (switch 2), q2 the COLD bulb (switch 3).*/
/* Correct tap → gold link polyline lever→bulb (l581-link dash draw) + */
/* numbered gold badge + sfx.pop; after q2 → win(). Wrong bulb →       */
/* wrong("این چراغ آن کلید نیست!"). Correctness is by the fixed room   */
/* ownership (bulb slot whose switch is asked), which coincides with   */
/* the warm/lit/cold states exactly when the plan was followed.        */
/* DIFFERS from L511 (old switch/lamp level): L511 = free toggling +   */
/* drag-chip FULL 3-way assignment; L581 = prescribed plan REPLAY, one */
/* physical entry, sequential guided identification, warmth simulation.*/
/* onProgress: 0.4 first lever, 0.75 informative entry, 1 on win.      */
/* hintPulse: LEVER 1 (l581-hint).                                     */
/* QA PATH: lever 1 on → wait ~3s → off → lever 2 on → door → tap the  */
/* warm bottom bulb, the lit left bulb, the cold right bulb → win.     */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#2A5C5A", "#FFD154", "#F2B27D", "#7FC8C0"];

const WARM_MS = 2500;
const LEVER_X = 150;
const LEVER_Y = [150, 230, 310];
const SLOTS = [
  { x: 620, y: 150 },
  { x: 760, y: 150 },
  { x: 690, y: 300 },
];
/** Fixed room permutation: bulb slot s belongs to switch ROOM_PERM[s]. */
const ROOM_PERM = [1, 2, 0];

const NOT_CONCLUSIVE = {
  fa: "اوضاع گویا نیست! با «سفر در زمان» برگرد و طبق نقشه عمل کن.",
  en: "Not conclusive! Rewind and follow the plan.",
};
const WRONG_BULB = { fa: "این چراغ آن کلید نیست!", en: "That bulb isn't that switch's!" };

const QUESTIONS = [
  { fa: "چراغِ کلید ۱ کدام است؟ لمسش کن", en: "Which bulb is switch 1's? Tap it" },
  { fa: "و چراغ کلید ۲؟", en: "And switch 2's bulb?" },
  { fa: "و کلید ۳؟", en: "And switch 3?" },
];

const PLAN_STEPS = [
  { fa: "کلید ۱ را روشن کن", en: "Switch 1 on" },
  { fa: "صبر کن تا گرم شود", en: "Wait for warmth" },
  { fa: "خاموشش کن", en: "Switch it off" },
  { fa: "کلید ۲ را روشن کن", en: "Switch 2 on" },
  { fa: "وارد اتاق شو", en: "Enter the room" },
];

type BulbState = "lit" | "warm" | "cold";

export default function Level581({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [on, setOn] = useState<boolean[]>(() => (solved ? [false, true, false] : [false, false, false]));
  const [warmMs, setWarmMs] = useState<number[]>(() => (solved ? [3000, 0, 0] : [0, 0, 0]));
  const [entered, setEntered] = useState(() => solved);
  const [phase, setPhase] = useState<"plan" | "identify">(() => (solved ? "identify" : "plan"));
  const [qIndex, setQIndex] = useState<0 | 1 | 2>(() => (solved ? 2 : 0));
  const [linked, setLinked] = useState<boolean[]>(() => (solved ? [true, true, true] : [false, false, false]));
  const [doorAnim, setDoorAnim] = useState<"none" | "open" | "close">("none");
  const [rewindReady, setRewindReady] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const warmIntRef = useRef<number | null>(null);
  const onRef = useRef<boolean[]>(on);
  const warmRef = useRef<number[]>(warmMs);
  const enteredRef = useRef(entered);
  const wasWarm0Ref = useRef(solved);
  const done0Ref = useRef(solved);
  const done3Ref = useRef(solved);
  const firstToggleRef = useRef(false);

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
    };
  }, []);

  /* heat simulation: always ticking while outside the lamp room and unfrozen */
  useEffect(() => {
    if (frozen || entered) {
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
      return;
    }
    warmIntRef.current = window.setInterval(() => {
      const next = [...warmRef.current];
      let changed = false;
      for (let i = 0; i < 3; i++) {
        if (onRef.current[i]) {
          next[i] = Math.min(next[i] + 100, 5000);
          changed = true;
          if (i === 0 && next[0] >= WARM_MS) wasWarm0Ref.current = true;
        }
      }
      if (changed) {
        warmRef.current = next;
        setWarmMs(next);
      }
    }, 100);
    return () => {
      if (warmIntRef.current) {
        window.clearInterval(warmIntRef.current);
        warmIntRef.current = null;
      }
    };
  }, [frozen, entered]);

  function wrong(msg: { fa: string; en: string }) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function toggleLever(i: number) {
    if (frozen || entered) return;
    sfx.tick();
    const next = onRef.current.map((v, idx) => (idx === i ? !v : v));
    onRef.current = next;
    setOn(next);
    if (i === 0 && next[0]) done0Ref.current = true;
    if (i === 1 && next[1]) done3Ref.current = true;
    if (!firstToggleRef.current) {
      firstToggleRef.current = true;
      onProgress(0.4);
    }
  }

  function enterRoom() {
    if (frozen || entered) return;
    enteredRef.current = true;
    setEntered(true);
    setDoorAnim("open");
    sfx.whoosh();
    timers.current.push(
      window.setTimeout(() => {
        const states = ROOM_PERM.map((owner) => (onRef.current[owner] ? "lit" : warmRef.current[owner] >= WARM_MS ? "warm" : "cold"));
        const exactlyOne = (s: BulbState) => states.filter((x) => x === s).length === 1;
        if (exactlyOne("lit") && exactlyOne("warm") && exactlyOne("cold")) {
          setPhase("identify");
          onProgress(0.75);
        } else {
          setRewindReady(true);
          wrong(NOT_CONCLUSIVE);
        }
      }, 650)
    );
  }

  function rewind() {
    if (!rewindReady) return;
    sfx.whoosh();
    enteredRef.current = false;
    setRewindReady(false);
    setEntered(false);
    setPhase("plan");
    setQIndex(0);
    setLinked([false, false, false]);
    setDoorAnim("close");
    onRef.current = [false, false, false];
    setOn([false, false, false]);
    warmRef.current = [0, 0, 0];
    setWarmMs([0, 0, 0]);
    wasWarm0Ref.current = false;
    done0Ref.current = false;
    done3Ref.current = false;
    timers.current.push(
      window.setTimeout(() => {
        if (!enteredRef.current) setDoorAnim("none");
      }, 620)
    );
  }

  function tapBulb(slot: number) {
    if (frozen || phase !== "identify" || linked[qIndex]) return;
    const owner = ROOM_PERM[slot];
    if (owner === qIndex) {
      const next = [...linked];
      next[qIndex] = true;
      setLinked(next);
      sfx.pop();
      if (qIndex === 2) {
        win();
      } else {
        setQIndex((qIndex + 1) as 0 | 1 | 2);
      }
    } else {
      wrong(WRONG_BULB);
    }
  }

  const bulbState = (slot: number): BulbState => {
    const owner = ROOM_PERM[slot];
    if (on[owner]) return "lit";
    if (warmMs[owner] >= WARM_MS) return "warm";
    return "cold";
  };

  const stepOffDone = !on[0] && wasWarm0Ref.current;
  const planDone: boolean[] = frozen
    ? [true, true, true, true, true]
    : [done0Ref.current, stepOffDone, stepOffDone, done3Ref.current, entered && phase === "identify"];
  const currentStep = planDone.findIndex((d) => !d);

  const showQuestion = !frozen && phase === "identify" && !linked[qIndex];
  const identifyActive = !frozen && phase === "identify" && !linked[qIndex];
  const leverLocked = entered || frozen;

  return (
    <Scene bg="#1B2B2A">
      <style>{`
        @keyframes l581-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 14px #FFD154; } }
        @keyframes l581-step { 0%,100% { background: rgba(255,209,84,.1); box-shadow: 0 0 0 rgba(255,209,84,0); } 50% { background: rgba(255,209,84,.26); box-shadow: 0 0 8px rgba(255,209,84,.4); } }
        @keyframes l581-door { from { transform: perspective(700px) rotateY(0deg); } to { transform: perspective(700px) rotateY(-72deg); } }
        @keyframes l581-doorback { from { transform: perspective(700px) rotateY(-72deg); } to { transform: perspective(700px) rotateY(0deg); } }
        @keyframes l581-link { to { stroke-dashoffset: 0; } }
        @keyframes l581-glow { 0%,100% { opacity: .2; } 50% { opacity: .38; } }
        @keyframes l581-heat { 0%,100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes l581-tw { 0%,100% { opacity: .95; } 50% { opacity: .4; } }
      `}</style>

      {/* two-room house cutaway scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#253D3B" stroke="#7FC8C0" strokeWidth="7" />
          {/* left (switch) room + right (dark lamp) room interiors */}
          <rect x="16" y="14" width="436" height="428" rx="22" fill="#2C4745" />
          <rect x="470" y="14" width="414" height="428" rx="22" fill="#1E3230" />
          {/* faint dots in the dark lamp room */}
          <circle cx="520" cy="72" r="3.5" fill="#2A5C5A" opacity="0.9" />
          <circle cx="846" cy="88" r="4.5" fill="#2A5C5A" opacity="0.9" />
          <circle cx="508" cy="356" r="3" fill="#2A5C5A" opacity="0.8" />
          <path d="M826,352 L832,362 L826,372 L820,362 Z" fill="#2A5C5A" opacity="0.8" />
          {/* divider wall with doorframe gap */}
          <rect x="450" y="12" width="16" height="152" rx="7" fill="#2A5C5A" stroke="#7FC8C0" strokeWidth="2.5" />
          <rect x="450" y="318" width="16" height="124" rx="7" fill="#2A5C5A" stroke="#7FC8C0" strokeWidth="2.5" />
          {/* floors */}
          <line x1="26" y1="404" x2="440" y2="404" stroke="#3E5B58" strokeWidth="5" strokeLinecap="round" />
          <line x1="478" y1="404" x2="870" y2="404" stroke="#2A5C5A" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="300" cy="384" rx="58" ry="11" fill="none" stroke="#3E5B58" strokeWidth="3" strokeDasharray="9 7" />
          {/* switch wall panel */}
          <rect x="92" y="104" width="116" height="252" rx="16" fill="#334E4C" stroke="#2A5C5A" strokeWidth="3" />
          <circle cx="104" cy="116" r="3" fill="#54716D" />
          <circle cx="196" cy="116" r="3" fill="#54716D" />
          <circle cx="104" cy="344" r="3" fill="#54716D" />
          <circle cx="196" cy="344" r="3" fill="#54716D" />
          <rect x="118" y="362" width="64" height="20" rx="6" fill="#3E5B58" stroke="#2A5C5A" strokeWidth="2" />
          <text x="150" y="376" textAnchor="middle" fontSize="10" fontWeight="800" fill="#CFE8E4">
            {fa ? "کلیدها" : "Switches"}
          </text>
          {/* per-lever art (lives in the scene so it scales; buttons are pure hit zones) */}
          {LEVER_Y.map((ly, i) => (
            <g key={`leverArt${i}`}>
              <rect x="122" y={ly - 30} width="56" height="52" rx="10" fill="#3E5B58" stroke="#2A5C5A" strokeWidth="2.5" />
              <rect x="144" y={ly - 20} width="12" height="36" rx="6" fill="#2A5C5A" />
              <rect
                x="134"
                y={ly}
                width="32"
                height="16"
                rx="8"
                fill={on[i] ? "#FFD154" : "#C6D4DA"}
                stroke="#1F4442"
                strokeWidth="2.5"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  transform: on[i] ? "translateY(-20px)" : "translateY(0px)",
                  transition: "transform .18s ease",
                  filter: on[i] ? "drop-shadow(0 0 6px rgba(255,209,84,.85))" : undefined,
                }}
              />
              <rect x="136" y={ly + 20} width="28" height="15" rx="4" fill="#FFF3CD" stroke="#8C5A2B" strokeWidth="2" />
              <text x="150" y={ly + 31.5} textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4A2C1B">
                {num(i + 1, "fa")}
              </text>
            </g>
          ))}
          {/* master mini-avatar (round head, teal robe) near the panel */}
          <g>
            <path d="M38,254 Q52,220 66,254 Z" fill="#2A5C5A" stroke="#1F4442" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="52" cy="214" r="11" fill="#F7D3B0" stroke="#8C5A2B" strokeWidth="2.5" />
            <circle cx="48" cy="212" r="1.6" fill="#3B2E2A" />
            <circle cx="56" cy="212" r="1.6" fill="#3B2E2A" />
            <path d="M48,219 Q52,222 56,219" stroke="#3B2E2A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>
          {/* doorway opening behind the door leaf */}
          <rect x="632" y="168" width="150" height="184" rx="12" fill="#0C1817" stroke="#7FC8C0" strokeWidth="3" />
          {/* ceiling wires + bulbs (visible only after the one entry) */}
          {entered &&
            SLOTS.map((b, s) => {
              const owner = ROOM_PERM[s];
              const st = bulbState(s);
              return (
                <g key={`bulb${s}`} style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "center" }}>
                  <line x1={b.x} y1={14} x2={b.x} y2={b.y - 30} stroke="#3E5B58" strokeWidth="4" />
                  <rect x={b.x - 11} y={b.y - 34} width="22" height="14" rx="4" fill="#3E5B58" stroke="#2A5C5A" strokeWidth="2.5" />
                  {st === "lit" && (
                    <circle cx={b.x} cy={b.y} r="34" fill="#FFE08A" style={{ animation: "l581-glow 1.6s ease-in-out infinite" }} />
                  )}
                  <circle
                    cx={b.x}
                    cy={b.y}
                    r="24"
                    fill={st === "lit" ? "#FFE08A" : st === "warm" ? "#F2B27D" : "#AEB9C6"}
                    stroke={st === "cold" ? "#7C8B99" : "#8C5A2B"}
                    strokeWidth="4"
                    style={st === "lit" ? { filter: "drop-shadow(0 0 8px #FFD154)" } : undefined}
                  />
                  <path
                    d={`M${b.x - 9},${b.y - 6} Q${b.x},${b.y - 13} ${b.x + 9},${b.y - 6}`}
                    stroke={st === "lit" ? "#FFF6D0" : "rgba(255,255,255,.5)"}
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                  />
                  {st === "lit" && (
                    <g stroke="#FFD154" strokeWidth="3.5" strokeLinecap="round" style={{ animation: "l581-tw 1.1s ease-in-out infinite" }}>
                      <line x1={b.x - 30} y1={b.y} x2={b.x - 40} y2={b.y} />
                      <line x1={b.x + 30} y1={b.y} x2={b.x + 40} y2={b.y} />
                      <line x1={b.x - 22} y1={b.y + 20} x2={b.x - 29} y2={b.y + 27} />
                      <line x1={b.x + 22} y1={b.y + 20} x2={b.x + 29} y2={b.y + 27} />
                      <line x1={b.x} y1={b.y + 30} x2={b.x} y2={b.y + 40} />
                    </g>
                  )}
                  {st === "warm" && (
                    <g fill="none" stroke="#E06A1B" strokeWidth="3" strokeLinecap="round">
                      <path
                        d={`M${b.x - 32},${b.y - 8} Q${b.x - 36},${b.y} ${b.x - 32},${b.y + 8} Q${b.x - 28},${b.y + 16} ${b.x - 32},${b.y + 24}`}
                        style={{ animation: "l581-heat 1.2s ease-in-out infinite" }}
                      />
                      <path
                        d={`M${b.x + 32},${b.y - 8} Q${b.x + 28},${b.y} ${b.x + 32},${b.y + 8} Q${b.x + 36},${b.y + 16} ${b.x + 32},${b.y + 24}`}
                        style={{ animation: "l581-heat 1.2s ease-in-out .4s infinite" }}
                      />
                    </g>
                  )}
                  {st === "cold" && (
                    <g stroke="#7FA6C4" strokeWidth="2.5" strokeLinecap="round" style={{ animation: "l581-tw 1.4s ease-in-out infinite" }}>
                      <line x1={b.x + 30} y1={b.y - 16} x2={b.x + 30} y2={b.y - 6} />
                      <line x1={b.x + 25} y1={b.y - 13} x2={b.x + 35} y2={b.y - 9} />
                      <line x1={b.x + 25} y1={b.y - 9} x2={b.x + 35} y2={b.y - 13} />
                      <line x1={b.x - 34} y1={b.y + 10} x2={b.x - 34} y2={b.y + 20} />
                      <line x1={b.x - 39} y1={b.y + 13} x2={b.x - 29} y2={b.y + 17} />
                      <line x1={b.x - 39} y1={b.y + 17} x2={b.x - 29} y2={b.y + 13} />
                    </g>
                  )}
                  {linked[owner] && (
                    <g>
                      <circle cx={b.x + 28} cy={b.y - 30} r="12" fill="#FFD154" stroke="#8C5A2B" strokeWidth="3" />
                      <text x={b.x + 28} y={b.y - 25} textAnchor="middle" fontSize="13" fontWeight="900" fill="#4A2C1B">
                        {num(owner + 1, "fa")}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          {/* lamp-room plate above the door */}
          <rect x="657" y="144" width="100" height="20" rx="6" fill="#10302C" stroke="#7FC8C0" strokeWidth="2" />
          <text x="707" y="158" textAnchor="middle" fontSize="10" fontWeight="800" fill="#CFE8E4">
            {fa ? "اتاق چراغ‌ها" : "Lamp room"}
          </text>
          {/* the door leaf: swings open on the one permitted entry */}
          <g
            style={{
              transformBox: "fill-box",
              transformOrigin: "0% 50%",
              animation:
                doorAnim === "open"
                  ? "l581-door .7s ease-out forwards"
                  : doorAnim === "close"
                    ? "l581-doorback .55s ease-in forwards"
                    : undefined,
              transform: doorAnim === "none" && entered ? "perspective(700px) rotateY(-72deg)" : undefined,
            }}
          >
            <rect x="638" y="174" width="138" height="172" rx="10" fill="#8C5A2B" stroke="#6B4A2B" strokeWidth="4" />
            <rect x="652" y="188" width="110" height="144" rx="8" fill="none" stroke="#6B4A2B" strokeWidth="2.5" opacity="0.7" />
            <circle cx="762" cy="266" r="6" fill="#FFD154" stroke="#6B4A2B" strokeWidth="2" />
          </g>
          {/* link wires lever → bulb, drawn one per correct identification */}
          {LEVER_Y.map((ly, i) =>
            linked[i] ? (
              (() => {
                const b = SLOTS[ROOM_PERM.indexOf(i)];
                return (
                  <polyline
                    key={`link${i}`}
                    points={`${188},${ly} 445,${ly} 445,${b.y} ${b.x - 30},${b.y}`}
                    fill="none"
                    stroke="#FFD154"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.95"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset="1"
                    style={{ animation: "l581-link .5s ease-out forwards" }}
                  />
                );
              })()
            ) : null
          )}
        </svg>
      </div>

      {/* master's plan checklist (guidance, not enforcement) — floats over the lamp room, hidden after entry */}
      {!entered && (
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(722)}%`, top: `${pctY(118)}%`, transform: "translate(-50%, -50%)", zIndex: 16 }}
        aria-hidden
      >
        <div style={{ background: "#10302C", border: "3px solid #7FC8C0", borderRadius: 16, padding: "7px 10px", minWidth: 158 }}>
          <div className="mb-1 text-[10px] font-black text-[#FFD154]" dir={fa ? "rtl" : "ltr"}>
            {fa ? "نقشهٔ استاد" : "Master's plan"}
          </div>
          {PLAN_STEPS.map((step, i) => {
            const done = planDone[i];
            const isCurrent = i === currentStep;
            return (
              <div
                key={`step${i}`}
                className="flex items-center gap-1.5 rounded-lg px-1.5 py-[3px]"
                style={{ animation: isCurrent ? "l581-step 1.4s ease-in-out infinite" : undefined }}
                dir={fa ? "rtl" : "ltr"}
              >
                <span
                  className="flex shrink-0 items-center justify-center rounded-full text-[9px] font-black"
                  style={{
                    width: 15,
                    height: 15,
                    background: done ? "#FFD154" : "transparent",
                    border: done ? "2px solid #8C5A2B" : "2px solid #7FC8C0",
                    color: "#4A2C1B",
                  }}
                >
                  {done ? "✓" : ""}
                </span>
                <span
                  className="whitespace-nowrap text-[10.5px] font-extrabold"
                  style={{
                    color: isCurrent ? "#FFF3CD" : "#CFE8E4",
                    textDecoration: done ? "line-through" : "none",
                    opacity: done ? 0.72 : 1,
                  }}
                >
                  {fa ? step.fa : step.en}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* riddle chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "2.6%", margin: "0 auto", width: "fit-content", zIndex: 17, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #7FC8C0", color: "#1f4a46" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "فقط یک بار وارد شو؛ اول نقشهٔ استاد را اجرا کن" : "Enter only once; first replay the master's plan"}
        </span>
      </div>

      {/* sequential master question chip (identify phase) */}
      {showQuestion && (
        <div key={`q${qIndex}`} className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "8.4%", margin: "0 auto", width: "fit-content", zIndex: 18, whiteSpace: "nowrap", animation: "pop-in .3s ease both" }} role="status">
          <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#FFF3CD", border: "2.5px solid #F2B27D", color: "#1f4a46" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? QUESTIONS[qIndex].fa : QUESTIONS[qIndex].en}
          </span>
        </div>
      )}

      {/* the three lever buttons */}
      {LEVER_Y.map((ly, i) => (
        <button
          type="button"
          key={`lever${i}`}
          onClick={() => toggleLever(i)}
          disabled={leverLocked}
          aria-label={fa ? `کلید ${num(i + 1, "fa")}` : `Switch ${i + 1}`}
          aria-pressed={on[i]}
          className="absolute block border-0 bg-transparent p-0"
          style={{
            left: `${pctX(LEVER_X)}%`,
            top: `${pctY(ly)}%`,
            width: 72,
            height: "15%",
            transform: "translate(-50%, -50%)",
            zIndex: 22,
            borderRadius: 14,
            cursor: leverLocked ? "default" : "pointer",
            animation: hl && i === 0 ? "l581-hint 1.1s ease-in-out infinite" : undefined,
          }}
        >
          <span className="sr-only">{on[i] ? (fa ? "روشن" : "on") : (fa ? "خاموش" : "off")}</span>
        </button>
      ))}

      {/* enter door button (the ONE visit) */}
      {!entered && !frozen && (
        <button
          type="button"
          onClick={enterRoom}
          disabled={frozen}
          aria-label={fa ? "ورود به اتاق چراغ‌ها" : "Enter the lamp room"}
          className="absolute block bg-transparent p-0"
          style={{
            left: `${pctX(707)}%`,
            top: `${pctY(260)}%`,
            width: 116,
            height: 124,
            transform: "translate(-50%, -50%)",
            zIndex: 24,
            borderRadius: 18,
            border: "3px dashed rgba(255,209,84,.6)",
            cursor: "pointer",
          }}
        />
      )}

      {/* bulb tap targets (after entry) */}
      {entered &&
        SLOTS.map((b, s) => {
          const owner = ROOM_PERM[s];
          const answered = linked[owner];
          return (
            <button
              type="button"
              key={`btap${s}`}
              onClick={() => tapBulb(s)}
              disabled={frozen || !identifyActive || answered}
              aria-label={fa ? `چراغ ${num(s + 1, "fa")} اتاق` : `Room bulb ${s + 1}`}
              className="absolute block border-0 bg-transparent p-0"
              style={{
                left: `${pctX(b.x)}%`,
                top: `${pctY(b.y)}%`,
                width: 52,
                height: 52,
                transform: "translate(-50%, -50%)",
                zIndex: 23,
                borderRadius: "50%",
                border: identifyActive && !answered ? "2.5px dashed rgba(255,209,84,.4)" : "none",
                cursor: identifyActive && !answered ? "pointer" : "default",
              }}
            />
          );
        })}

      {/* time rewind button (after a non-informative entry) */}
      {rewindReady && (
        <button
          type="button"
          onClick={rewind}
          aria-label={fa ? "سفر در زمان" : "Time rewind"}
          className="absolute block"
          style={{
            left: `${pctX(707)}%`,
            top: `${pctY(392)}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 30,
            minHeight: 44,
            padding: "8px 18px",
            borderRadius: 999,
            background: "#FFD154",
            border: "3px solid #8C5A2B",
            color: "#4A2C1B",
            fontWeight: 900,
            fontSize: 12,
            cursor: "pointer",
            animation: "pop-in .3s ease both",
            whiteSpace: "nowrap",
          }}
        >
          <span dir={fa ? "rtl" : "ltr"}>{fa ? "سفر در زمان ↺" : "Time rewind ↺"}</span>
        </button>
      )}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "62%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "18%", top: "94.5%", width: "64%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#C9E4E8]" dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "گرما، حافظهٔ کلیدها بود."
              : "Warmth was the switches' memory."
            : entered && phase === "identify"
              ? fa
                ? QUESTIONS[qIndex].fa
                : QUESTIONS[qIndex].en
              : fa
                ? "کلید ۱ را روشن کن، صبر کن، خاموش کن؛ بعد کلید ۲ و وارد شو."
                : "Switch 1 on, wait, off; then switch 2 and enter."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A2C1B", border: "3px solid #8C5A2B", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "هر سه چراغ به کلیدهایش رسید!" : "All three bulbs found their switches!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#8C5A2B" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
