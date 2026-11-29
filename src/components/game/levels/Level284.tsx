"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 284 — Watering the Park. DOCX: گلدان‌های پارک باید آب داده     */
/* شوند / شلنگ را به شیر آب وصل کن و آن را به سمت گلدان‌ها بکش. (Drag)  */
/* Step 1: drag the metal hose connector onto the tap → it snaps on    */
/* and the hose line is drawn. Step 2: drag the nozzle onto each of    */
/* three wilted planters → water sprays, the flower blooms. Bloom all  */
/* three → win. Dragging the nozzle before connecting = mistake.       */
/* Differs from L283 (uncover) and L289 (hidden search + gift): a      */
/* connect-then-route hose with per-planter watering.                  */
/* ------------------------------------------------------------------ */

const POTS = [
  { x: 16, y: 74, petal: "#EC407A" },
  { x: 48, y: 74, petal: "#AB47BC" },
  { x: 80, y: 74, petal: "#FF7043" },
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

export default function Level284({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [connected, setConnected] = useState(false);
  const [bloomed, setBloomed] = useState<boolean[]>([false, false, false]);
  const [spraying, setSpraying] = useState(-1);
  const [hosePath, setHosePath] = useState("M 14 36 Q 40 64 57 62");
  const [done, setDone] = useState(false);
  const tapRef = useRef<HTMLDivElement | null>(null);
  const connRef = useRef<HTMLDivElement | null>(null);
  const nozRef = useRef<HTMLDivElement | null>(null);
  const potRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const bloomedRef = useRef<boolean[]>([false, false, false]);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const waterPot = (i: number) => {
    setSpraying(i);
    sfx.whoosh();
    timers.current.push(
      setTimeout(() => {
        setSpraying(-1);
        bloomedRef.current = bloomedRef.current.map((b, k) => (k === i ? true : b));
        setBloomed(bloomedRef.current);
        sfx.chime();
        const n = bloomedRef.current.filter(Boolean).length;
        onProgress(0.3 + (n / 3) * 0.68);
        if (n === 3 && !doneRef.current) {
          doneRef.current = true;
          timers.current.push(setTimeout(() => sfx.sparkle(), 500));
          timers.current.push(setTimeout(() => sfx.fanfare(), 950));
          timers.current.push(
            setTimeout(() => {
              onProgress(1);
              setDone(true);
              onSolved();
            }, 1800)
          );
        }
      }, 1000)
    );
  };

  const connDrag = useDragMove((d, api) => {
    if (connected || solved || doneRef.current) return;
    if (overElement(connRef, tapRef, 26)) {
      api.reset();
      setConnected(true);
      sfx.unlock();
      onProgress(0.3);
      timers.current.push(setTimeout(() => sfx.tick(), 350));
    } else {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "سرِ فلزی شلنگ باید روی شیر آب برود.",
        en: "The metal hose end must go onto the water tap.",
      });
    }
  });

  const nozDrag = useDragMove((d, api) => {
    if (solved || doneRef.current) return;
    if (!connected) {
      api.reset();
      sfx.fail();
      onMistake({
        fa: "اول شلنگ را به شیر آب وصل کن.",
        en: "First connect the hose to the water tap.",
      });
      return;
    }
    if (spraying >= 0) return;
    for (let i = 0; i < 3; i++) {
      if (!bloomedRef.current[i] && overElement(nozRef, { current: potRefs.current[i] }, 24)) {
        api.reset();
        waterPot(i);
        return;
      }
    }
    /* dropped on grass: fine, stays where it is */
  });

  /* keep the hose curve glued to the tap and the live nozzle position */
  useEffect(() => {
    if (!connected) return;
    const t = tapRef.current;
    const n = nozRef.current;
    if (!t || !n) return;
    const s = n.parentElement?.getBoundingClientRect();
    if (!s || s.width === 0 || s.height === 0) return;
    const tr = t.getBoundingClientRect();
    const nr = n.getBoundingClientRect();
    const tx = ((tr.left + tr.width / 2 - s.left) / s.width) * 100;
    const ty = ((tr.top + tr.height / 2 - s.top) / s.height) * 100;
    const nx = ((nr.left + nr.width / 2 - s.left) / s.width) * 100;
    const ny = ((nr.top + nr.height / 2 - s.top) / s.height) * 100;
    const mx = (tx + nx) / 2;
    const my = Math.max(ty, ny) + 12;
    setHosePath(`M ${tx} ${ty} Q ${mx} ${my} ${nx} ${ny}`);
  }, [connected, nozDrag.x, nozDrag.y, nozDrag.dragging]);

  const hlConn = hintPulse > 0 && !solved && !connected;
  const hlNoz = hintPulse > 0 && !solved && connected && spraying < 0;
  const bloomCount = bloomed.filter(Boolean).length;

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E3 0%,#F2FBEA 45%,#B5D99C 100%)">
      {/* fence */}
      <svg viewBox="0 0 400 60" className="absolute inset-x-0" style={{ top: "2%", width: "100%" }} aria-hidden>
        {[20, 80, 140, 200, 260, 320, 380].map((x) => (
          <rect key={x} x={x} y="10" width="10" height="42" rx="4" fill="#C9A06B" stroke="#9A7444" strokeWidth="3" />
        ))}
        <rect x="8" y="20" width="384" height="7" rx="3" fill="#9A7444" />
        <rect x="8" y="38" width="384" height="7" rx="3" fill="#9A7444" />
      </svg>

      {/* tap */}
      <div ref={tapRef} className="absolute" style={{ left: "6%", top: "24%", width: "16%" }} aria-hidden>
        <svg viewBox="0 0 100 120" className="block w-full">
          <rect x="40" y="30" width="20" height="80" rx="6" fill="#78909C" stroke="#37474F" strokeWidth="4" />
          <rect x="24" y="104" width="52" height="12" rx="5" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
          <path d="M50 34 q0 -16 20 -16 h12" fill="none" stroke="#546E7A" strokeWidth="10" strokeLinecap="round" />
          <rect x="74" y="8" width="16" height="16" rx="4" fill="#546E7A" stroke="#37474F" strokeWidth="4" />
          <circle cx="40" cy="34" r="10" fill="#EC407A" stroke="#96405D" strokeWidth="3" />
          <circle cx="40" cy="34" r="3" fill="#96405D" />
        </svg>
      </div>

      {/* hose line (drawn once connected) */}
      {connected && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path d={hosePath} fill="none" stroke="#4E9E58" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.9" />
        </svg>
      )}

      {/* three planters */}
      {POTS.map((p, i) => (
        <div
          key={i}
          ref={(el) => {
            potRefs.current[i] = el;
          }}
          className="absolute"
          style={{ left: `${p.x - 8}%`, top: `${p.y - 10}%`, width: "16%" }}
          aria-hidden
        >
          <svg viewBox="0 0 100 120" className="block w-full">
            {/* stem + flower */}
            <path d="M50 62 q-2 -18 0 -30" fill="none" stroke="#4E9E58" strokeWidth="5" strokeLinecap="round" />
            <g transform={bloomed[i] ? "translate(50 24)" : "translate(50 40)"} style={{ transition: "transform .6s ease" }}>
              <g style={{ transform: bloomed[i] ? "scale(1)" : "scale(0.55)", transition: "transform .6s ease", transformOrigin: "center" }}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy="-9" rx="7" ry="11" fill={bloomed[i] ? p.petal : "#A7BFA0"} stroke="#4E5A32" strokeWidth="2.5" transform={`rotate(${a})`} />
                ))}
                <circle cx="0" cy="0" r="6.5" fill={bloomed[i] ? "#FFD154" : "#8FA383"} stroke="#4E5A32" strokeWidth="2.5" />
              </g>
            </g>
            {/* leaves */}
            <ellipse cx="42" cy="52" rx="8" ry="4" fill="#4E9E58" transform="rotate(-30 42 52)" />
            <ellipse cx="58" cy="52" rx="8" ry="4" fill="#4E9E58" transform="rotate(30 58 52)" />
            {/* pot */}
            <path d="M28 66 h44 l-6 40 q-1 6 -8 6 h-16 q-7 0 -8 -6 z" fill="#C97B4A" stroke="#8A4B23" strokeWidth="4" />
            <rect x="26" y="62" width="48" height="10" rx="4" fill="#B06A3C" stroke="#8A4B23" strokeWidth="4" />
            {spraying === i && (
              <>
                {[18, 34, 50, 66, 82].map((dx, k) => (
                  <circle key={k} cx={dx} cy="10" r="3.4" fill="#7FD4F0" stroke="#3E92B5" strokeWidth="1.4" style={{ animation: `confetti-fall .7s ${k * 0.08}s linear forwards` }} />
                ))}
              </>
            )}
          </svg>
        </div>
      ))}

      {/* hose connector (draggable until connected) */}
      {!connected && (
        <div
          ref={connRef}
          {...connDrag.bind}
          className="absolute cursor-grab touch-none"
          style={{
            left: "30%",
            top: "44%",
            width: "11%",
            transform: `translate(${connDrag.x}px, ${connDrag.y}px)`,
            filter: hlConn ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            zIndex: 6,
          }}
          aria-label={fa ? "سر شلنگ" : "hose end"}
        >
          <svg viewBox="0 0 70 46" className="block w-full">
            <path d="M4 30 q14 8 26 4" fill="none" stroke="#4E9E58" strokeWidth="9" strokeLinecap="round" />
            <rect x="30" y="14" width="26" height="18" rx="6" fill="#9E9E9E" stroke="#546E7A" strokeWidth="4" />
            <line x1="36" y1="18" x2="36" y2="28" stroke="#546E7A" strokeWidth="3" />
            <line x1="43" y1="18" x2="43" y2="28" stroke="#546E7A" strokeWidth="3" />
            <line x1="50" y1="18" x2="50" y2="28" stroke="#546E7A" strokeWidth="3" />
          </svg>
        </div>
      )}
      {connected && (
        <div className="absolute" style={{ left: "9%", top: "24%", width: "11%" }} aria-hidden>
          <svg viewBox="0 0 70 46" className="block w-full">
            <rect x="30" y="14" width="26" height="18" rx="6" fill="#9E9E9E" stroke="#546E7A" strokeWidth="4" />
            <line x1="36" y1="18" x2="36" y2="28" stroke="#546E7A" strokeWidth="3" />
            <line x1="43" y1="18" x2="43" y2="28" stroke="#546E7A" strokeWidth="3" />
            <line x1="50" y1="18" x2="50" y2="28" stroke="#546E7A" strokeWidth="3" />
          </svg>
        </div>
      )}

      {/* nozzle (draggable after connect) */}
      <div
        ref={nozRef}
        {...nozDrag.bind}
        className="absolute cursor-grab touch-none"
        style={{
          left: connected ? "52%" : "46%",
          top: connected ? "56%" : "62%",
          width: "11%",
          transform: `translate(${nozDrag.x}px, ${nozDrag.y}px)`,
          filter: hlNoz ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          zIndex: 7,
        }}
        aria-label={fa ? "نازل شلنگ" : "hose nozzle"}
      >
        <svg viewBox="0 0 70 50" className="block w-full">
          <path d="M4 26 q10 -6 20 -2" fill="none" stroke="#4E9E58" strokeWidth="9" strokeLinecap="round" />
          <path d="M24 18 h14 l12 6 q4 3 0 8 l-12 6 h-14 z" fill="#EC407A" stroke="#96405D" strokeWidth="4" />
          <circle cx="52" cy="26" r="4" fill="#96405D" />
        </svg>
      </div>

      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[10%]" style={{ background: "#8BC34A", borderTop: "6px solid #689F38" }} aria-hidden />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#3E5A32]">
          {done
            ? fa
              ? "همهٔ گل‌ها آب خوردند!"
              : "Every flower got its water!"
            : spraying >= 0
              ? fa
                ? "داریم آب می‌دهیم..."
                : "Watering..."
            : !connected
              ? fa
                ? "سر شلنگ را به شیر آب وصل کن."
                : "Connect the hose end to the tap."
            : bloomCount < 3
              ? fa
                ? `نازل را روی گلدان‌ها بکش؛ ${toFa(3 - bloomCount)} گلدان مانده.`
                : `Carry the nozzle to the planters; ${3 - bloomCount} to go.`
              : ""}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#4E9E58", color: "#fff", border: "3px solid #2E6B34", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "پارک سرسبز شد!" : "The park is blooming!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#4E9E58", "#FFD54F", "#EC407A", "#AB47BC"][i]} stroke="#2E6B34" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
