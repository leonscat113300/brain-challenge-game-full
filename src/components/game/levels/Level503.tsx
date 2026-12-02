"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 503 — The Midnight Bridge («پل نیمه‌شب»). World 53: a dark     */
/* night scene with a rope bridge across a ravine. Four cute characters */
/* wear time badges (۱، ۲، ۵، ۸ minutes) and wait on the left cliff;    */
/* a lantern battery budget of 15 minutes sits top-center and drains    */
/* with every crossing. Drag up to two characters onto the bridge pad,  */
/* then press GO: the pair crosses together over slowestMember × 0.45s  */
/* while the lantern travels with them, and the battery pays the        */
/* slowest member's time. A third character on the pad → shake +        */
/* mistake; tapping a waiting character sends it back to its cliff.     */
/* GO with the lantern on the wrong side → mistake; a crossing that     */
/* would drain the battery below 0 makes the bridge flicker red and     */
/* soft-resets everyone to the left cliff with a fresh battery.         */
/* When all four reach the right cliff they hop happily, sfx.cheer,     */
/* and winSequence fires 700ms later.                                   */
/* Mechanic: Lantern-Battery Pair Planning (special).                   */
/* SCENE: bg #262233 (dark scene, light text #F4E6EB); left cliff slots */
/* (130/215 × 180/300), right cliff slots (685/770 × 180/300); waiting  */
/* pad (450,258) w22%; battery bar (450,50) w40%; GO pill (450,398)     */
/* w15%; stars + crescent moon; rope bridge deck y≈260, x 300..600.     */
/* hintPulse: 1→glow all 4 characters + GO; 2→glow the two fast ones    */
/* (۱،۲) + GO strong; 3→strong glow GO + battery bar.                   */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#CE93D8", "#7CB56B", "#90CAF9"];

const TIMES = [1, 2, 5, 8];
const CHAR_COLORS = ["#F48FB1", "#90CAF9", "#FFD154", "#7CB56B"];
const LEFT_SLOTS: { x: number; y: number }[] = [
  { x: 130, y: 180 },
  { x: 215, y: 180 },
  { x: 130, y: 300 },
  { x: 215, y: 300 },
];
const RIGHT_SLOTS: { x: number; y: number }[] = [
  { x: 685, y: 180 },
  { x: 770, y: 180 },
  { x: 685, y: 300 },
  { x: 770, y: 300 },
];
const PAD_SPOTS: { x: number; y: number }[] = [
  { x: 415, y: 246 },
  { x: 485, y: 246 },
];

/* cute flat night traveler with a round time badge */
function CharArt({ c, badge }: { c: number; badge: string }) {
  return (
    <svg viewBox="0 0 100 130" className="block h-full w-full" aria-hidden>
      <rect x="36" y="102" width="10" height="22" rx="5" fill="#3B3550" />
      <rect x="54" y="102" width="10" height="22" rx="5" fill="#3B3550" />
      <rect x="26" y="54" width="48" height="56" rx="22" fill={CHAR_COLORS[c]} stroke="#211A2E" strokeWidth="5" />
      <circle cx="22" cy="78" r="7" fill="#FFE3C2" stroke="#211A2E" strokeWidth="4" />
      <circle cx="78" cy="78" r="7" fill="#FFE3C2" stroke="#211A2E" strokeWidth="4" />
      <circle cx="50" cy="32" r="22" fill="#FFE3C2" stroke="#211A2E" strokeWidth="5" />
      <circle cx="43" cy="30" r="3" fill="#211A2E" />
      <circle cx="57" cy="30" r="3" fill="#211A2E" />
      <path d="M 44 39 Q 50 44 56 39" stroke="#211A2E" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="82" cy="20" r="15" fill="#FFFDF4" stroke="#6D1A36" strokeWidth="3.5" />
      <text x="82" y="21" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight={900} fill="#6D1A36">
        {badge}
      </text>
    </svg>
  );
}

export default function Level503({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const num = (n: number | string) => (fa ? String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]) : String(n));
  const [pad, setPad] = useState<{ c: number; from: "left" | "right" }[]>([]);
  const [rightOrder, setRightOrder] = useState<number[]>(() => (solved ? [0, 1, 2, 3] : []));
  const [lampSide, setLampSide] = useState<"left" | "right">(() => (solved ? "right" : "left"));
  const [battery, setBattery] = useState(() => (solved ? 0 : 15));
  const [crossed, setCrossed] = useState(() => (solved ? 5 : 0));
  const [crossing, setCrossing] = useState<{ pair: number[]; dir: "toRight" | "toLeft"; dur: number } | null>(null);
  const [flicker, setFlicker] = useState(false);
  const [padShake, setPadShake] = useState(false);
  const [goShake, setGoShake] = useState(false);
  const [hop, setHop] = useState(false);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const winRef = useRef(false);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);
  const padRef = useRef<HTMLDivElement | null>(null);
  const charRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frozen = solved || celebrate;
  const busy = frozen || crossing !== null || hop || flicker;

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

  /* current scene position of a character (state-driven, CSS transitioned) */
  function charPos(c: number): { x: number; y: number } {
    if (crossing && crossing.pair.includes(c)) {
      if (crossing.dir === "toRight") return RIGHT_SLOTS[Math.min(3, crossing.pair.indexOf(c) + rightOrder.length)];
      return LEFT_SLOTS[c];
    }
    const pi = pad.findIndex((p) => p.c === c);
    if (pi >= 0) return PAD_SPOTS[Math.min(1, pi)];
    const ri = rightOrder.indexOf(c);
    if (ri >= 0) return RIGHT_SLOTS[Math.min(3, ri)];
    return LEFT_SLOTS[c];
  }

  /* drop resolution: cliff → pad, or tap a waiting character to send it back */
  function handleDrop(c: number, d: { everMoved: boolean }) {
    if (winRef.current || busy) return;
    const onPad = pad.some((p) => p.c === c);
    if (!d.everMoved) {
      if (onPad) {
        sfx.click();
        setPad((p) => p.filter((x) => x.c !== c));
      }
      return;
    }
    if (onPad) return; /* pad characters do not wander */
    if (overElement(charRefs.current[c], padRef, 40)) {
      if (pad.length >= 2) {
        setPadShake(true);
        timers.current.push(window.setTimeout(() => setPadShake(false), 520));
        wrong({ fa: "روی پل بیشتر از دو نفر جا نمی‌شود!", en: "Only two people fit on the bridge at once!" });
        return;
      }
      const from: "left" | "right" = rightOrder.includes(c) ? "right" : "left";
      if (from === "right") setRightOrder((ro) => ro.filter((x) => x !== c));
      setPad((p) => [...p, { c, from }]);
      sfx.click();
    }
    /* dropped elsewhere → simply ease back to the current slot */
  }

  /* GO: validate lantern side + battery, then animate the crossing */
  function go() {
    if (winRef.current || busy) return;
    if (pad.length === 0) {
      setGoShake(true);
      timers.current.push(window.setTimeout(() => setGoShake(false), 500));
      return;
    }
    if (pad.some((p) => p.from !== lampSide)) {
      setPad([]);
      wrong({ fa: "چراغ آن‌طرف پل است!", en: "The lantern is on the other side!" });
      return;
    }
    const slowest = Math.max(...pad.map((p) => TIMES[p.c]));
    const nb = battery - slowest;
    if (nb < 0) {
      setFlicker(true);
      wrong({ fa: "باتری چراغ تمام شد! دوباره فکر کن", en: "The lantern battery ran out! Think again." });
      timers.current.push(
        window.setTimeout(() => {
          setFlicker(false);
          setPad([]);
          setRightOrder([]);
          setBattery(15);
          setLampSide("left");
          setCrossed(0);
        }, 1000)
      );
      return;
    }
    const pair = pad.map((p) => p.c);
    const dir: "toRight" | "toLeft" = lampSide === "left" ? "toRight" : "toLeft";
    const dur = slowest * 0.45;
    const n = crossed + 1;
    const baseRight = rightOrder.length;
    setBattery(nb);
    setLampSide(dir === "toRight" ? "right" : "left");
    setCrossing({ pair, dir, dur });
    setPad([]);
    setCrossed(n);
    onProgress(Math.min(1, n / 5));
    sfx.whoosh();
    timers.current.push(
      window.setTimeout(() => {
        setCrossing(null);
        if (dir !== "toRight") return;
        setRightOrder((ro) => [...ro, ...pair]);
        if (baseRight + pair.length === 4) {
          setHop(true);
          sfx.cheer();
          timers.current.push(window.setTimeout(() => winSequence(), 700));
        }
      }, Math.round(dur * 1000))
    );
  }

  const drag0 = useDragMove((d, api) => {
    api.reset();
    handleDrop(0, d);
  });
  const drag1 = useDragMove((d, api) => {
    api.reset();
    handleDrop(1, d);
  });
  const drag2 = useDragMove((d, api) => {
    api.reset();
    handleDrop(2, d);
  });
  const drag3 = useDragMove((d, api) => {
    api.reset();
    handleDrop(3, d);
  });
  const drags = [drag0, drag1, drag2, drag3];

  function charHintAnim(c: number): string | undefined {
    if (busy) return undefined;
    if (hintPulse === 1) return `l503-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse === 2) return c === 0 || c === 1 ? `l503-hint 1.1s ease-in-out ${hintPulse}` : undefined;
    return undefined;
  }

  function goHintAnim(): string | undefined {
    if (frozen) return undefined;
    if (hintPulse === 1) return `l503-hint 1.1s ease-in-out ${hintPulse}`;
    if (hintPulse >= 2) return "l503-hintstrong 1.1s ease-in-out infinite";
    return undefined;
  }

  const hlBattery = hintPulse >= 3 && !frozen;
  const lampX = lampSide === "left" ? 310 : 590;

  return (
    <Scene bg="#262233">
      <style>{`
        @keyframes l503-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(109,26,54,.4)); } 50% { filter: drop-shadow(0 0 12px #FFD154); } }
        @keyframes l503-hintstrong { 0%,100% { filter: drop-shadow(0 0 5px rgba(109,26,54,.6)); } 50% { filter: drop-shadow(0 0 20px #FFD154); } }
        @keyframes l503-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-7px) rotate(-2deg); } 75% { transform: translateX(7px) rotate(2deg); } }
        @keyframes l503-hop { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-14px); } 70% { transform: translateY(0); } }
        @keyframes l503-flicker { 0%,100% { opacity: .12; } 20%,60% { opacity: .75; } 40%,80% { opacity: .3; } }
        @keyframes l503-lampflick { 0%,100% { filter: drop-shadow(0 0 10px rgba(255,209,84,.75)); } 25%,75% { filter: drop-shadow(0 0 4px rgba(229,115,115,.9)); } 50% { filter: drop-shadow(0 0 2px rgba(120,40,40,.4)); } }
      `}</style>

      {/* night scenery: stars, crescent moon, ravine cliffs, rope bridge */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#262233" stroke="#17131F" strokeWidth="7" />
          {/* stars */}
          {[
            [90, 60, 3.4],
            [180, 118, 2.6],
            [320, 88, 3],
            [420, 56, 2.4],
            [560, 108, 3.2],
            [640, 68, 2.6],
            [720, 150, 2.8],
            [120, 380, 2.6],
            [846, 300, 3],
            [480, 42, 2.2],
          ].map(([sx, sy, sr], i) => (
            <circle key={`st${i}`} cx={sx} cy={sy} r={sr} fill="#F4E6EB" opacity={i % 3 === 0 ? 0.95 : 0.6} />
          ))}
          {/* crescent moon */}
          <circle cx="800" cy="78" r="26" fill="#F4E6EB" />
          <circle cx="810" cy="70" r="22" fill="#262233" />
          {/* ravine cliffs */}
          <path d="M 6 454 L 6 282 Q 6 236 52 236 L 300 236 L 300 454 Z" fill="#332C44" stroke="#17131F" strokeWidth="6" />
          <path d="M 894 454 L 894 282 Q 894 236 848 236 L 600 236 L 600 454 Z" fill="#332C44" stroke="#17131F" strokeWidth="6" />
          <ellipse cx="450" cy="428" rx="148" ry="22" fill="#1B1726" />
          {/* bridge posts + ropes */}
          <rect x="292" y="202" width="12" height="58" rx="5" fill="#6B5433" stroke="#3E3122" strokeWidth="3" />
          <rect x="596" y="202" width="12" height="58" rx="5" fill="#6B5433" stroke="#3E3122" strokeWidth="3" />
          <path d="M 298 208 Q 450 240 602 208" stroke="#B99A6B" strokeWidth="5" fill="none" strokeLinecap="round" />
          {[350, 410, 450, 490, 550].map((rx, i) => (
            <path key={`vr${i}`} d={`M ${rx} ${rx === 450 ? 236 : 230} L ${rx} 254`} stroke="#B99A6B" strokeWidth="3" strokeLinecap="round" />
          ))}
          {/* deck planks */}
          {Array.from({ length: 13 }).map((_, i) => (
            <rect key={`pl${i}`} x={306 + i * 23} y="252" width="19" height="12" rx="3" fill="#8A6E4B" stroke="#4A3A28" strokeWidth="2" />
          ))}
        </svg>
      </div>

      {/* red flicker overlay when the battery would run dry */}
      {flicker && (
        <div
          className="pointer-events-none absolute"
          aria-hidden
          style={{
            left: "34%",
            width: "32%",
            top: `${pctY(205)}%`,
            height: `${(105 / 460) * 82}%`,
            zIndex: 14,
            borderRadius: 14,
            background: "rgba(229,115,115,.28)",
            border: "3px solid rgba(229,115,115,.7)",
            animation: "l503-flicker .9s linear",
          }}
        />
      )}

      {/* the waiting pad on the bridge */}
      <div
        ref={(el) => {
          padRef.current = el;
        }}
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(258)}%`,
          width: "22%",
          minWidth: 170,
          aspectRatio: "240 / 70",
          transform: "translate(-50%, -50%)",
          zIndex: 12,
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            borderRadius: 18,
            border: "3px dashed rgba(244,230,235,.55)",
            background: "rgba(244,230,235,.07)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            animation: padShake ? "l503-shake .5s ease" : undefined,
          }}
        >
          <span className="text-[10px] font-black" style={{ color: "rgba(244,230,235,.75)" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "ایستگاه پل — حداکثر ۲ نفر" : "bridge pad — max 2"}
          </span>
        </div>
      </div>

      {/* battery budget bar */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(50)}%`,
          width: "40%",
          minWidth: 260,
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          background: "rgba(20,15,28,.78)",
          border: "3px solid #B96A85",
          borderRadius: 18,
          padding: "6px 14px 8px",
          animation: hlBattery ? "l503-hintstrong 1.1s ease-in-out infinite" : undefined,
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-black" style={{ color: "#F4E6EB" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? "باتری چراغ" : "Lantern battery"}
          </span>
          <span className="text-xs font-black" style={{ color: "#FFD154" }} dir={fa ? "rtl" : "ltr"}>
            {fa ? `${num(battery)} دقیقه` : `${battery} min`}
          </span>
        </div>
        <div style={{ height: 10, borderRadius: 999, background: "#0F0C17", marginTop: 4, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${(battery / 15) * 100}%`,
              background: battery <= 4 ? "#E57373" : "#FFD154",
              borderRadius: 999,
              transition: "width .5s ease, background .4s ease",
            }}
          />
        </div>
      </div>

      {/* the traveling lantern */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          left: `${pctX(lampX)}%`,
          top: `${pctY(214)}%`,
          width: "6.5%",
          minWidth: 46,
          aspectRatio: "70 / 110",
          transform: "translate(-50%, -50%)",
          zIndex: 26,
          transition: crossing ? `left ${crossing.dur}s ease-in-out, top ${crossing.dur}s ease-in-out` : "left .5s ease, top .5s ease",
          filter: flicker ? undefined : "drop-shadow(0 0 10px rgba(255,209,84,.75))",
          animation: flicker ? "l503-lampflick .9s linear" : undefined,
        }}
      >
        <svg viewBox="0 0 70 110" className="block h-full w-full">
          <path d="M 35 4 Q 35 14 35 20" stroke="#6D1A36" strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="12" y="20" width="46" height="8" rx="4" fill="#6D1A36" />
          <rect x="18" y="28" width="34" height="44" rx="12" fill="#FFD154" stroke="#6D1A36" strokeWidth="5" />
          <circle cx="35" cy="50" r="9" fill="#E57373" />
          <rect x="26" y="72" width="18" height="10" rx="4" fill="#6D1A36" />
        </svg>
      </div>

      {/* the four travelers */}
      {[0, 1, 2, 3].map((c) => {
        const dg = drags[c];
        const isDrag = dg.dragging && !busy;
        const pos = charPos(c);
        const crossingMe = crossing !== null && crossing.pair.includes(c);
        const onPad = pad.some((p) => p.c === c);
        return (
          <div
            key={`ch${c}`}
            ref={(el) => {
              charRefs.current[c] = el;
            }}
            role="button"
            aria-label={fa ? `مسافر با زمان ${num(TIMES[c])} دقیقه` : `traveler with ${TIMES[c]} minutes`}
            {...(busy ? {} : dg.bind)}
            style={{
              position: "absolute",
              left: `${pctX(pos.x)}%`,
              top: `${pctY(pos.y)}%`,
              width: "11%",
              minWidth: 76,
              aspectRatio: "100 / 130",
              transform: isDrag ? `translate(calc(-50% + ${dg.x}px), calc(-50% + ${dg.y}px))` : "translate(-50%, -50%)",
              zIndex: isDrag ? 30 : crossingMe ? 24 : onPad ? 22 : 20,
              cursor: busy ? "default" : isDrag ? "grabbing" : "grab",
              transition: isDrag
                ? "none"
                : crossing && crossingMe
                  ? `left ${crossing.dur}s ease-in-out, top ${crossing.dur}s ease-in-out`
                  : "left .5s cubic-bezier(.5,1.6,.4,1), top .5s cubic-bezier(.5,1.6,.4,1)",
              filter: "drop-shadow(0 4px 8px rgba(0,0,0,.45))",
              animation: charHintAnim(c),
            }}
          >
            <div style={{ width: "100%", height: "100%", animation: hop ? `l503-hop .55s ease ${(c * 0.12).toFixed(2)}s 3` : undefined }}>
              <CharArt c={c} badge={num(TIMES[c])} />
            </div>
          </div>
        );
      })}

      {/* big GO pill */}
      <div
        role="button"
        aria-label={fa ? "عبور" : "go"}
        onClick={() => go()}
        style={{
          position: "absolute",
          left: `${pctX(450)}%`,
          top: `${pctY(398)}%`,
          width: "15%",
          minWidth: 112,
          aspectRatio: "200 / 64",
          transform: "translate(-50%, -50%)",
          zIndex: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: busy ? "#5A4A62" : "#FFD154",
          border: "4px solid #6D1A36",
          borderRadius: 999,
          cursor: busy ? "default" : "pointer",
          boxShadow: "0 4px 0 rgba(0,0,0,.35)",
          animation: goShake ? "l503-shake .5s ease" : goHintAnim(),
        }}
      >
        <span className="text-lg font-black" style={{ color: "#6D1A36" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "برو!" : "GO!"}
        </span>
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
        <p className="text-center text-xs font-black text-[#F4E6EB]" style={{ textShadow: "0 1px 0 rgba(0,0,0,.7)" }} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "همه با یک چراغ و ۱۵ دقیقه از پل گذشتند!"
              : "Everyone crossed with one lantern in just 15 minutes!"
            : fa
              ? "چهار نفر باید از پل عبور کنند و فقط دو نفر هم‌زمان می‌توانند عبور کنند."
              : "Four friends must cross the bridge; only two can cross at a time."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5C4636", border: "3px solid #6D1A36", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "همه از پل گذشتند!" : "Everyone made it across!"}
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
