"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 530 — Mirror or Turn? («چرخش یا آینه؟»). DOCX:                */
/* «کدام شکل را نمی‌توان با چرخاندن به شکل نمونه تبدیل کرد؟»           */
/* Mechanic: Chirality Fit Trial (special). Mind Lab.                 */
/* SCENE: a sample flag-shape on a pedestal at center (450,230) with  */
/* a dashed outline. Four candidate chips: (180,110), (180,330),      */
/* (720,110) and the MIRROR image at (720,330).                       */
/* INTERACTION: drag a candidate onto the sample outline. Rotation    */
/* candidates snap-lock into the outline (green ✓). The mirror one    */
/* REFUSES: red shake + «آینه‌ای!» tag (drop it anywhere to expose).  */
/* Then TAP the exposed mirror candidate to declare → win. Tapping a  */
/* fitted/rotation candidate → mistake once exposed.                  */
/* hintPulse: candidates until exposed, then the mirror one.          */
/* KEY LAYOUT: sample (450,230) w 26%; candidates w 15%.              */
/* DIFFERS from L502 (odd-one-out box) and L507 (fragment fit): trial */
/* fit against ONE outline with auto-rotation — new mechanism.        */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const FLAG_D = "M 8 8 L 62 8 L 62 30 L 34 30 L 34 62 L 66 62 L 66 92 L 8 92 Z";
const CAND_XY: [number, number][] = [
  [180, 110],
  [180, 330],
  [720, 110],
  [720, 330],
];
const MIRROR_IDX = 3;
const COLORS = ["#7A8B3F", "#C77B3B", "#9C4A5A", "#9C6B8E"];

function FlagShape({ color, mirrored }: { color: string; mirrored?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="block h-full w-full" aria-hidden>
      <g transform={mirrored ? "translate(100 0) scale(-1 1)" : undefined}>
        <path d={FLAG_D} fill={color} stroke="#5D4037" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="20" cy="80" r="7" fill="#FFFDF5" stroke="#5D4037" strokeWidth="3" />
      </g>
    </svg>
  );
}

function Candidate({
  idx,
  exposed,
  frozen,
  fa,
  hl,
  hintPulse,
  onFit,
  onExpose,
  onTap,
}: {
  idx: number;
  exposed: boolean;
  frozen: boolean;
  fa: boolean;
  hl: boolean;
  hintPulse: number;
  onFit: (idx: number) => void;
  onExpose: () => void;
  onTap: (idx: number) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [home, setHome] = useState<[number, number]>([CAND_XY[idx][0], CAND_XY[idx][1]]);
  const [kick, setKick] = useState(0);
  const drag = useDragMove((d, api) => {
    if (frozen || !d.everMoved) {
      if (frozen) api.reset();
      return;
    }
    const box = ref.current?.parentElement?.getBoundingClientRect();
    const bx = box ? box.x + ((home[0] / 900) * 0.96 + 0.02) * box.width + d.x : 0;
    const by = box ? box.y + ((home[1] / 460) * 0.82 + 0.02) * box.height + d.y : 0;
    const outline = ref.current?.parentElement?.querySelector("[data-sample]")?.getBoundingClientRect();
    const ok = !!outline && bx >= outline.left - 16 && bx <= outline.right + 16 && by >= outline.top - 16 && by <= outline.bottom + 16;
    api.reset();
    if (ok && idx !== MIRROR_IDX) {
      onFit(idx);
    } else if (idx === MIRROR_IDX) {
      if (!exposed) {
        setHome([CAND_XY[idx][0], CAND_XY[idx][1]]);
        setKick((k) => k + 1);
      }
      onExpose();
    }
  });
  return (
    <div
      ref={(el) => {
        ref.current = el;
      }}
      role="button"
      aria-label={fa ? `نامزد ${num(idx + 1, "fa")}` : `candidate ${idx + 1}`}
      {...(frozen ? {} : drag.bind)}
      onClickCapture={() => {
        if (frozen) return;
        onTap(idx);
      }}
      className="absolute"
      style={{
        touchAction: "none",
        left: `${pctX(home[0])}%`,
        top: `${pctY(home[1])}%`,
        width: "15%",
        minWidth: 56,
        aspectRatio: "1 / 1",
        transform: `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`,
        zIndex: 24,
        cursor: frozen ? "default" : drag.dragging ? "grabbing" : "grab",
        transition: drag.dragging ? "none" : "transform .35s ease, left .5s ease, top .5s ease",
        animation: kick % 2 === 1 ? "l530-shake .45s ease" : hl ? `l530-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        filter: exposed && idx === MIRROR_IDX ? "drop-shadow(0 0 10px #E57373)" : "drop-shadow(0 3px 5px rgba(0,0,0,.16))",
      }}
    >
      <FlagShape color={COLORS[idx]} mirrored={idx === MIRROR_IDX} />
      {exposed && idx === MIRROR_IDX && (
        <span className="absolute" style={{ left: "50%", top: "-22%", transform: "translateX(-50%)", background: "#FDE7E7", border: "2.5px solid #E57373", borderRadius: 999, padding: "0 8px", whiteSpace: "nowrap" }} aria-hidden>
          <span className="text-[11px] font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            آینه‌ای!
          </span>
        </span>
      )}
    </div>
  );
}

export default function Level530({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [fitted, setFitted] = useState<number[]>(() => (solved ? [0, 1, 2] : []));
  const [exposed, setExposed] = useState(() => solved);
  const [rejectN, setRejectN] = useState(0);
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

  function win() {
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  function onFit(idx: number) {
    if (celebrate || fitted.includes(idx)) return;
    setFitted((f) => (f.includes(idx) ? f : [...f, idx]));
    setRejectN((n) => n + 1);
    sfx.sparkle();
    if (!solved && fitted.length === 0) onProgress(0.5);
  }

  function onExpose() {
    if (celebrate || exposed) return;
    setExposed(true);
    setRejectN((n) => n + 1);
    sfx.fail();
    onProgress(0.5);
    setToast({ fa: "این یکی آینه‌ای است؛ فقط با چرخش جور نمی‌شود! رویش بزن.", en: "This one is mirrored; turning alone can never match! Tap it." });
    timers.current.push(window.setTimeout(() => setToast(null), 2600));
  }

  function onTap(idx: number) {
    if (celebrate || fitted.includes(idx)) return;
    if (idx === MIRROR_IDX) {
      if (!exposed) {
        onExpose();
        return;
      }
      win();
      return;
    }
    if (exposed) {
      wrong({ fa: "این جور می‌شود؛ همان که پس زده شد را بزن!", en: "This one fits; pick the one that was rejected!" });
    } else {
      setToast({ fa: "نامزد را بکش و روی شکل نمونه بگذار.", en: "Drag a candidate onto the sample outline." });
      timers.current.push(window.setTimeout(() => setToast(null), 1700));
    }
  }

  const frozen = solved || celebrate;
  const allFit = fitted.length === 3;
  const hlCands = hintPulse > 0 && !frozen && !exposed;
  const hlMirror = hintPulse > 0 && !frozen && exposed;

  return (
    <Scene bg="#F5EDF3">
      <style>{`
        @keyframes l530-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l530-shake { 0%,100% { transform: translate(-50%, -50%); } 30% { transform: translate(calc(-50% - 7px), -50%); } 70% { transform: translate(calc(-50% + 7px), -50%); } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#F5EDF3" stroke="#B9A3B4" strokeWidth="7" />
          <circle cx="450" cy="230" r="130" fill="#E7D5E2" opacity="0.5" />
        </svg>
      </div>

      {/* fitted badges */}
      {fitted.map((idx) => (
        <div key={`fit${idx}`} className="pointer-events-none absolute" style={{ left: `${pctX(415 + idx * 36)}%`, top: `${pctY(148)}%`, width: "5.6%", minWidth: 26, aspectRatio: "1 / 1", transform: "translate(-50%, -50%)", zIndex: 18 }} aria-hidden>
          <svg viewBox="0 0 30 30" className="block h-full w-full">
            <circle cx="15" cy="15" r="13" fill="#7CB56B" stroke="#2E7D32" strokeWidth="3" />
            <text x="15" y="20" textAnchor="middle" fontSize="14" fontWeight={900} fill="#FFFDF5">
              ✓
            </text>
          </svg>
        </div>
      ))}

      {/* sample outline */}
      <div
        data-sample="1"
        className="absolute"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(230)}%`,
          width: "26%",
          minWidth: 96,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 14,
        }}
        aria-hidden
      >
        <svg viewBox="0 0 100 100" className="block h-full w-full">
          <path d={FLAG_D} fill={allFit || celebrate ? "#FFD154" : "#FFFDF5"} stroke={allFit || celebrate ? "#C9A227" : "#9C6B8E"} strokeWidth="4" strokeDasharray={allFit || celebrate ? undefined : "9 7"} strokeLinejoin="round" />
        </svg>
      </div>

      {/* candidates */}
      {CAND_XY.map(([cx, cy], idx) =>
        fitted.includes(idx) ? null : (
          <Candidate key={idx} idx={idx} exposed={exposed} frozen={frozen} fa={fa} hl={idx === MIRROR_IDX ? hlMirror : hlCands} hintPulse={hintPulse} onFit={onFit} onExpose={onExpose} onTap={onTap} />
        )
      )}

      {/* question chip */}
      <div className="pointer-events-none absolute" style={{ left: 0, right: 0, top: "7%", margin: "0 auto", width: "fit-content", zIndex: 16, whiteSpace: "nowrap" }} role="status">
        <span className="block rounded-full px-4 py-1.5 text-xs font-black" style={{ background: "#FFF8E1", border: "3px solid #9C6B8E", color: "#5D4037" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "کدام نامزد با چرخش به نمونه تبدیل نمی‌شود؟" : "Which candidate cannot match the sample by turning?"}
        </span>
      </div>

      {/* toast bubble */}
      {toast && (
        <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "60%", margin: "0 auto", width: "fit-content", background: "#FFF8E1", border: "3px solid #E57373", borderRadius: 999, animation: "pop-in .35s ease both", whiteSpace: "nowrap" }} role="status">
          <span className="text-xs font-black text-[#BF360C]" dir={fa ? "rtl" : "ltr"}>
            {fa ? toast.fa : toast.en}
          </span>
        </div>
      )}

      {/* caption */}
      <div className="absolute" style={{ left: "24%", top: "94.5%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "سه نامزد با چرخش جور شدند؛ آینه‌ای را اعلام کردم!"
              : "Three candidates fit by turning; I declared the mirrored one!"
            : fa
              ? "نامزدها را روی نمونه بکش تا امتحان شوند."
              : "Drag candidates onto the sample to test them."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "فقط آینه‌ای جور نمی‌شد!" : "Only the mirrored one couldn't fit!"}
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
