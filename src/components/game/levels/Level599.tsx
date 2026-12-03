"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 599 — The Four Relics («یادگارهای چهارگانه»). DOCX (599):      */
/* «استاد آخرین قفل را نشان می‌دهد؛ چهار قطعه از جهان‌های قبلی را در    */
/* جای خود قرار بده.» solution: «قطعه جنگل، کلید قلعه، کریستال فضایی    */
/* و نماد مغز را در جایگاه‌های هم‌شکل قرار بده.»                        */
/* Mechanic: Relic Shape-Slot Matching (medium).                        */
/* SCENE: a stone altar with FOUR carved pedestal silhouettes (tree,    */
/* key, crystal, brain) under a subtle arch gate that lights gold when  */
/* the altar is complete. Four draggable relics lie on the ground in a  */
/* shuffled order (key, brain, tree, crystal) so they never align under */
/* their own slots.                                                     */
/* INTERACTION: drag a relic (useDragMove, scene-px conversion via the  */
/* backdrop rect); on release the SINGLE NEAREST slot within 95px is    */
/* chosen. Matching shape → snaps in (scale .9 + sparkle) + progress    */
/* .25/.5/.75 per placement. Wrong shape → relic springs back, slot     */
/* shakes + mistake. No target → silent spring back. All four → the     */
/* arch floods gold → win. hintPulse: first unplaced relic + its slot.  */
/* DIFFERS from L513 numbered tile drop and L286 rotate+map slot:       */
/* named-relic silhouette matching without rotation.                    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#43AA8B", "#E0A62B", "#7FD8CF", "#E0708C"];

type RelicId = "tree" | "key" | "crystal" | "brain";

const RELICS: Array<{ id: RelicId; slot: number; x: number; y: number; fa: string; en: string }> = [
  { id: "key", slot: 1, x: 110, y: 400, fa: "کلید قلعه", en: "castle key" },
  { id: "brain", slot: 3, x: 320, y: 412, fa: "نماد مغز", en: "brain emblem" },
  { id: "tree", slot: 0, x: 540, y: 398, fa: "قطعهٔ جنگل", en: "forest piece" },
  { id: "crystal", slot: 2, x: 760, y: 416, fa: "کریستال فضایی", en: "space crystal" },
];
const SLOT_X = [250, 400, 550, 700];
const SLOT_CY = 330;
const SNAP = 95;
const SIL = "rgba(0,0,0,0.55)";

function RelicArt({ id }: { id: RelicId }) {
  if (id === "tree") {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
        <circle cx="32" cy="32" r="29" fill="rgba(255,248,225,0.07)" stroke="#E0A62B" strokeWidth="3" />
        <circle cx="32" cy="25" r="15" fill="#43AA8B" stroke="#2E7D5B" strokeWidth="2.5" />
        <circle cx="24" cy="31" r="7.5" fill="#4FBF9F" stroke="#2E7D5B" strokeWidth="2" />
        <rect x="27" y="37" width="10" height="14" rx="3" fill="#7A4A36" stroke="#5E3A1C" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "key") {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
        <circle cx="19" cy="26" r="10" fill="none" stroke="#E0A62B" strokeWidth="6.5" />
        <circle cx="19" cy="26" r="10" fill="none" stroke="#B26A00" strokeWidth="1.5" strokeDasharray="3 4" />
        <rect x="30" y="22" width="26" height="8" rx="4" fill="#E0A62B" stroke="#B26A00" strokeWidth="2" />
        <rect x="44" y="30" width="6" height="10" rx="2" fill="#E0A62B" stroke="#B26A00" strokeWidth="2" />
        <rect x="52" y="30" width="6" height="8" rx="2" fill="#E0A62B" stroke="#B26A00" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "crystal") {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
        <polygon points="32,5 51,32 32,59 13,32" fill="#7FD8CF" stroke="#2FA898" strokeWidth="3" strokeLinejoin="round" />
        <line x1="32" y1="5" x2="32" y2="59" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
        <line x1="13" y1="32" x2="51" y2="32" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
        <path d="M44,13 L45.5,17.5 L50,19 L45.5,20.5 L44,25 L42.5,20.5 L38,19 L42.5,17.5 Z" fill="#FFFDF5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
      <path d="M13,38 C8,34 9,26 15,23 C15,15 24,11 30,15 C34,9 45,10 48,17 C55,18 58,26 53,31 C57,37 52,45 45,45 C42,51 32,52 28,47 C20,51 13,45 13,38 Z" fill="#E0708C" stroke="#B23A5C" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="32" y1="15" x2="32" y2="49" stroke="#B23A5C" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M22,26 Q28,30 24,36" fill="none" stroke="#B23A5C" strokeWidth="2" strokeLinecap="round" />
      <path d="M42,26 Q36,30 40,36" fill="none" stroke="#B23A5C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SlotArt({ id }: { id: RelicId }) {
  if (id === "tree") {
    return (
      <g fill={SIL}>
        <circle cx="32" cy="25" r="15" />
        <rect x="27" y="37" width="10" height="14" rx="3" />
      </g>
    );
  }
  if (id === "key") {
    return (
      <g fill={SIL}>
        <circle cx="19" cy="26" r="10" fill="none" stroke={SIL} strokeWidth="6.5" />
        <rect x="30" y="22" width="26" height="8" rx="4" />
        <rect x="44" y="30" width="6" height="10" rx="2" />
        <rect x="52" y="30" width="6" height="8" rx="2" />
      </g>
    );
  }
  if (id === "crystal") {
    return <polygon points="32,5 51,32 32,59 13,32" fill={SIL} />;
  }
  return (
    <g>
      <path d="M13,38 C8,34 9,26 15,23 C15,15 24,11 30,15 C34,9 45,10 48,17 C55,18 58,26 53,31 C57,37 52,45 45,45 C42,51 32,52 28,47 C20,51 13,45 13,38 Z" fill={SIL} />
      <line x1="32" y1="15" x2="32" y2="49" stroke={SIL} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

export default function Level599({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [placed, setPlaced] = useState<boolean[]>(() => (solved ? [true, true, true, true] : [false, false, false, false]));
  const [archLit, setArchLit] = useState(() => solved);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const [rectSize, setRectSize] = useState<{ w: number; h: number } | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<number | null>(null);
  const placedRef = useRef<boolean[]>(solved ? [true, true, true, true] : [false, false, false, false]);
  const lastWrongRef = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  /* cache the scene rect so drag offsets convert to percentages */
  useEffect(() => {
    const measure = () => {
      const r = sceneRef.current?.getBoundingClientRect();
      if (r) setRectSize({ w: r.width, h: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  function wrong(msg: { fa: string; en: string }, slot: number) {
    const now = Date.now();
    if (now - lastWrongRef.current < 600) return;
    lastWrongRef.current = now;
    sfx.fail();
    setToast(msg);
    setShakeSlot(slot);
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    timers.current.push(window.setTimeout(() => setShakeSlot(null), 500));
    onMistake(msg);
  }

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  const drag = useDragMove((d, api) => {
    const i = activeRef.current;
    activeRef.current = null;
    setDraggingIdx(null);
    if (i == null || solved || celebrate) {
      api.reset();
      return;
    }
    if (!d.everMoved) return;
    const relic = RELICS[i];
    const r = sceneRef.current?.getBoundingClientRect();
    const sx = r ? (d.x / r.width) * 900 : 0;
    const sy = r ? (d.y / r.height) * 460 : 0;
    const cx = relic.x + sx;
    const cy = relic.y + sy;
    /* pick the SINGLE nearest slot by center distance — never first-hit */
    let best = -1;
    let bd = SNAP + 1;
    SLOT_X.forEach((sxp, si) => {
      const dist = Math.hypot(sxp - cx, SLOT_CY - cy);
      if (dist < bd) {
        bd = dist;
        best = si;
      }
    });
    if (best < 0 || bd > SNAP) {
      api.reset();
      return;
    }
    if (placedRef.current[best]) {
      sfx.tick();
      api.reset();
      return;
    }
    if (best !== relic.slot) {
      wrong({ fa: "این جایگاه شکل دیگری دارد!", en: "That slot has a different shape!" }, best);
      api.reset();
      return;
    }
    const next = [...placedRef.current];
    next[best] = true;
    placedRef.current = next;
    setPlaced(next);
    api.reset();
    sfx.pop();
    sfx.sparkle();
    onProgress(0.25 * next.filter(Boolean).length);
    if (next.every(Boolean)) {
      setArchLit(true);
      sfx.whoosh();
      timers.current.push(window.setTimeout(() => win(), 800));
    }
  });

  function pressRelic(i: number, e: React.PointerEvent) {
    if (solved || celebrate || placed[RELICS[i].slot]) return;
    sfx.tick();
    activeRef.current = i;
    setDraggingIdx(i);
    drag.bind.onPointerDown(e);
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;
  const placedCount = placed.filter(Boolean).length;
  const dl = rectSize ? (drag.x / rectSize.w) * 96 : 0;
  const dt = rectSize ? (drag.y / rectSize.h) * 82 : 0;

  /* hint: first unplaced slot (fixed order tree,key,crystal,brain) + its relic */
  let hintSlot = -1;
  if (!frozen) {
    for (let s = 0; s < 4; s++) {
      if (!placed[s]) {
        hintSlot = s;
        break;
      }
    }
  }
  const hintRelicIdx = hintSlot >= 0 ? RELICS.findIndex((rc) => rc.slot === hintSlot) : -1;

  return (
    <Scene bg="#20182B">
      <style>{`
        @keyframes l599-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l599-shake { 0%,100% { transform: translate(-50%, -50%); } 20% { transform: translate(calc(-50% - 6px), -50%); } 40% { transform: translate(calc(-50% + 6px), -50%); } 60% { transform: translate(calc(-50% - 4px), -50%); } 80% { transform: translate(calc(-50% + 4px), -50%); } }
        @keyframes l599-glow { 0%,100% { opacity: .55; filter: drop-shadow(0 0 4px rgba(255,209,84,.5)); } 50% { opacity: 1; filter: drop-shadow(0 0 14px #FFD154); } }
        @keyframes l599-sparkle { 0%,100% { filter: drop-shadow(0 0 2px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 10px #FFD154); } }
        @keyframes l599-spark { 0%,100% { opacity: .2; transform: scale(1); } 50% { opacity: .95; transform: scale(1.3); } }
      `}</style>

      {/* altar-room backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }} ref={sceneRef}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#261C30" stroke="#140D1E" strokeWidth="7" />
          {/* faint stone blocks */}
          {Array.from({ length: 3 }, (_, r) =>
            Array.from({ length: 7 }, (_, c) => (
              <rect key={`st${r}-${c}`} x={40 + c * 118 + (r % 2 ? 28 : 0)} y={34 + r * 24} width="104" height="18" rx="5" fill="#2E2240" opacity="0.55" />
            ))
          )}
          {/* ground band */}
          <rect x="20" y="386" width="860" height="60" rx="10" fill="#2E2138" />
          <rect x="20" y="386" width="860" height="8" rx="4" fill="#44314E" />
          {/* subtle arch gate above the altar (lights gold when done) */}
          {archLit && <path d="M300,296 L300,170 Q485,64 670,170 L670,296 Z" fill="rgba(255,209,84,0.12)" />}
          <g style={archLit ? { animation: "l599-glow 1.5s ease-in-out infinite" } : undefined}>
            <path d="M300,296 L300,170 Q485,64 670,170 L670,296" fill="none" stroke={archLit ? "#FFD154" : "rgba(255,248,225,0.22)"} strokeWidth="6" strokeLinecap="round" />
            <circle cx="485" cy="120" r="13" fill={archLit ? "rgba(255,209,84,0.3)" : "none"} stroke={archLit ? "#FFD154" : "rgba(255,248,225,0.22)"} strokeWidth="5" />
          </g>
          {/* stone altar platform */}
          <rect x="170" y="296" width="630" height="72" rx="14" fill="#4E3B33" stroke="#3A2B26" strokeWidth="4" />
          <rect x="170" y="296" width="630" height="13" rx="6.5" fill="#6B5347" />
          <rect x="210" y="368" width="550" height="14" rx="7" fill="#443229" />
          <rect x="250" y="382" width="470" height="10" rx="5" fill="#3A2B26" />
          {/* ground shadows under the resting relics */}
          {RELICS.map((rc) => (
            <ellipse key={`sh${rc.id}`} cx={rc.x} cy={rc.y + 26} rx="32" ry="6" fill="rgba(0,0,0,0.35)" />
          ))}
        </svg>
      </div>

      {/* placed counter */}
      <div className="pointer-events-none absolute" style={{ left: "3.5%", top: "3.2%", zIndex: 16 }} role="status">
        <span className="block rounded-full px-3 py-1 text-[11px] font-black" style={{ background: "#261C30", border: "2.5px solid #6B5347", color: "#E7CFB2" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? `یادگارها: ${num(placedCount, "fa")} از ${num(4, "fa")}` : `Relics: ${placedCount} of 4`}
        </span>
      </div>

      {/* the four pedestal slots (carved silhouettes) */}
      {SLOT_X.map((sxp, s) => {
        const filled = placed[s];
        return (
          <div
            key={`sl${s}`}
            className="absolute"
            style={{
              left: `${pctX(sxp)}%`,
              top: `${pctY(SLOT_CY)}%`,
              width: "8.6%",
              minWidth: 62,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              borderRadius: 12,
              background: filled ? "rgba(0,0,0,0.12)" : "rgba(0,0,0,0.32)",
              border: filled ? "2.5px solid rgba(255,209,84,.5)" : "2.5px dashed rgba(255,248,225,0.35)",
              zIndex: 12,
              animation: shakeSlot === s ? "l599-shake .5s ease" : hl && s === hintSlot ? "l599-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            {!filled && (
              <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden>
                <SlotArt id={s === 0 ? "tree" : s === 1 ? "key" : s === 2 ? "crystal" : "brain"} />
              </svg>
            )}
            {filled && (
              <div className="h-full w-full" style={{ transform: "scale(0.9)", animation: "l599-sparkle 1.3s ease-in-out infinite" }}>
                <RelicArt id={s === 0 ? "tree" : s === 1 ? "key" : s === 2 ? "crystal" : "brain"} />
              </div>
            )}
          </div>
        );
      })}

      {/* sparkles around the lit arch */}
      {archLit &&
        [0, 1, 2].map((k) => (
          <svg
            key={`sp${k}`}
            viewBox="0 0 20 20"
            className="pointer-events-none absolute"
            style={{ left: `${pctX(360 + k * 125)}%`, top: `${pctY(96 + (k % 2) * 26)}%`, width: "2.6%", zIndex: 16, animation: `l599-spark .9s ${k * 0.2}s ease-in-out infinite` }}
            aria-hidden
          >
            <path d="M10,1 L12,8 L19,10 L12,12 L10,19 L8,12 L1,10 L8,8 Z" fill="#FFD154" />
          </svg>
        ))}

      {/* draggable relics resting on the ground (shuffled display order) */}
      {RELICS.map((rc, i) => {
        if (placed[rc.slot]) return null;
        const isDragging = draggingIdx === i;
        return (
          <button
            key={`rc${rc.id}`}
            type="button"
            {...drag.bind}
            onPointerDown={(e) => pressRelic(i, e)}
            disabled={frozen}
            aria-label={fa ? `یادگار ${rc.fa}` : `${rc.en} relic`}
            className="absolute block border-0 bg-transparent p-0"
            style={{
              left: `${pctX(rc.x) + (isDragging ? dl : 0)}%`,
              top: `${pctY(rc.y) + (isDragging ? dt : 0)}%`,
              width: "8.8%",
              minWidth: 62,
              aspectRatio: "1 / 1",
              transform: "translate(-50%, -50%)",
              zIndex: isDragging ? 34 : 22,
              cursor: frozen ? "default" : isDragging ? "grabbing" : "grab",
              touchAction: "none",
              filter: "drop-shadow(0 4px 4px rgba(0,0,0,.4))",
              animation: hl && i === hintRelicIdx ? "l599-hint 1.1s ease-in-out infinite" : undefined,
            }}
          >
            <RelicArt id={rc.id} />
          </button>
        );
      })}

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", top: "94.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#D9C7A6]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "چهار یادگار جهان‌ها روی محراب نشستند!"
              : "All four relics now rest on the altar!"
            : fa
              ? "یادگارها را بکش و روی سیلوئت هم‌شکل رها کن؛ جنگل، کلید، کریستال و مغز."
              : "Drag each relic onto its matching silhouette: tree, key, crystal and brain."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E2440", border: "3px solid #9A2C69", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "محراب یادگارها کامل شد!" : "The relic altar is complete!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E2440" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
