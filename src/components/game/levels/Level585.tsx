"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 585 — Robot Grid Command Programming. DOCX (585):             */
/* «یک ربات فقط با دستورهای جلو، عقب، چپ و راست حرکت می‌کند. او را به   */
/* مقصد برسان.» solution: «دستورات را با توجه به جهت فعلی ربات تنظیم   */
/* کن و مسیر کوتاه را بساز.» Mechanic: Robot Grid Command              */
/* Programming (medium).                                               */
/* SCENE: tiled factory floor — 5×4 grid on the left. Cute robot       */
/* starts bottom-left cell FACING EAST (arrow above head shows it),    */
/* flag+star goal on top-right cell. Right panel: four command         */
/* buttons «جلو» (step ahead), «عقب» (step back), «چرخش چپ» /          */
/* «چرخش راست» (rotate in place) + «اجرا» + «پاک‌کردن». Tapped          */
/* commands join a numbered queue. RUN animates robot cell-by-cell:    */
/* turn = arrow rotates 90°, step = glides one cell (tick sound).      */
/* Reaching the goal cell (even mid-run) → win. Stepping off the       */
/* grid → bump shake + toast «ربات به لبه رسید!» then robot resets.    */
/* Empty-queue run → wrong toast. hintPulse: the goal flag cell.       */
/* DIFFERS from L522 (tap-cell shortest path quiz) and L575 (freehand  */
/* trace): here the player PROGRAMS a sequence then watches it run.    */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#8E3B46", "#7CB56B", "#FFD154", "#E8A8B8"];

const COLS = 5;
const ROWS = 4;
const GX = 50;
const GY = 56;
const CW = 104;
const CH = 88;
const START = { c: 0, r: 3 };
const GOAL = { c: 4, r: 0 };
const DIRS = [
  { dx: 1, dy: 0, rot: 0 }, // east
  { dx: 0, dy: 1, rot: 90 }, // south
  { dx: -1, dy: 0, rot: 180 }, // west
  { dx: 0, dy: -1, rot: 270 }, // north
];

const cellCX = (c: number) => GX + c * CW + CW / 2;
const cellCY = (r: number) => GY + r * CH + CH / 2;

interface Cmd {
  key: "fwd" | "back" | "left" | "right";
  label: { fa: string; en: string };
  icon: React.ReactNode;
}

const CMDS: Cmd[] = [
  {
    key: "fwd",
    label: { fa: "جلو", en: "Forward" },
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
        <path d="M12,3 v14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M6,9 L12,2 L18,9 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "back",
    label: { fa: "عقب", en: "Back" },
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
        <path d="M12,21 v-14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M6,15 L12,22 L18,15 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "left",
    label: { fa: "چرخش چپ", en: "Turn left" },
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
        <path d="M19,13 a7,7 0 1 0 -4,6.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M19,11 L19,17 L13,15 Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "right",
    label: { fa: "چرخش راست", en: "Turn right" },
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
        <path d="M5,13 a7,7 0 1 1 4,6.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M5,11 L5,17 L11,15 Z" fill="currentColor" />
      </svg>
    ),
  },
];

const EDGE_TOAST = { fa: "ربات به لبهٔ زمین خورد!", en: "The robot bumped the edge!" };
const EMPTY_TOAST = { fa: "اول چند دستور انتخاب کن!", en: "Pick some commands first!" };

function RobotArt({ dir, bump }: { dir: number; bump: boolean }) {
  return (
    <div className="relative h-full w-full" style={{ animation: bump ? "l585-shake .5s ease both" : undefined }}>
      <div className="absolute" style={{ top: "-34%", left: "50%", transform: "translateX(-50%)", width: "46%", height: "40%" }}>
        <svg viewBox="0 0 40 40" width="100%" height="100%" style={{ display: "block", transition: "transform .35s ease", transform: `rotate(${DIRS[dir].rot}deg)` }} aria-hidden>
          <circle cx="20" cy="20" r="17" fill="#FFD154" stroke="#C9A227" strokeWidth="3" />
          <path d="M20,10 L20,4" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
          <path d="M12,13 L20,5 L28,13" fill="#C9A227" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
      <svg viewBox="0 0 100 110" width="100%" height="100%" style={{ display: "block" }} aria-hidden>
        <rect x="20" y="30" width="60" height="52" rx="14" fill="#B0BEC5" stroke="#546E7A" strokeWidth="4" />
        <rect x="30" y="42" width="40" height="22" rx="10" fill="#37474F" />
        <circle cx="42" cy="53" r="6" fill="#7CB56B" />
        <circle cx="58" cy="53" r="6" fill="#7CB56B" />
        <circle cx="42" cy="53" r="2.2" fill="#2E1A12" />
        <circle cx="58" cy="53" r="2.2" fill="#2E1A12" />
        <line x1="50" y1="30" x2="50" y2="16" stroke="#546E7A" strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="13" r="5" fill="#E57373" stroke="#C62828" strokeWidth="2.5" />
        <circle cx="32" cy="74" r="9" fill="#78909C" stroke="#546E7A" strokeWidth="3" />
        <circle cx="68" cy="74" r="9" fill="#78909C" stroke="#546E7A" strokeWidth="3" />
        <circle cx="32" cy="74" r="3" fill="#546E7A" />
        <circle cx="68" cy="74" r="3" fill="#546E7A" />
        <path d="M40,66 Q50,72 60,66" fill="none" stroke="#546E7A" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export default function Level585({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [celebrate, setCelebrate] = useState(() => solved);
  const [queue, setQueue] = useState<string[]>([]);
  const [pos, setPos] = useState({ ...START });
  const [dir, setDir] = useState(0);
  const [running, setRunning] = useState(false);
  const [runIdx, setRunIdx] = useState(-1);
  const [bump, setBump] = useState(false);
  const [won, setWon] = useState(false);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const everAddedRef = useRef(false);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2200));
    onMistake(msg);
  }

  function win() {
    setWon(true);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => sfx.chime(), 700));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1050));
    timers.current.push(window.setTimeout(() => onSolved(), 2000));
  }

  function addCmd(k: string) {
    if (solved || celebrate || running) return;
    if (!everAddedRef.current) {
      everAddedRef.current = true;
      onProgress(0.3);
    }
    sfx.pop();
    setQueue((q) => [...q, k]);
  }

  function clearQueue() {
    if (solved || celebrate || running) return;
    sfx.tick();
    setQueue([]);
  }

  function runQueue() {
    if (solved || celebrate || running) return;
    if (queue.length === 0) {
      setBump(true);
      timers.current.push(window.setTimeout(() => setBump(false), 550));
      wrong(EMPTY_TOAST);
      return;
    }
    setRunning(true);
    setRunIdx(-1);
    onProgress(0.6);
    let c = START.c;
    let r = START.r;
    let d = 0;
    queue.forEach((k, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setRunIdx(i);
          if (k === "left") {
            d = (d + 3) % 4;
            setDir(d);
            sfx.tick();
            return;
          }
          if (k === "right") {
            d = (d + 1) % 4;
            setDir(d);
            sfx.tick();
            return;
          }
          const step = k === "fwd" ? 1 : -1;
          const nc = c + DIRS[d].dx * step;
          const nr = r + DIRS[d].dy * step;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) {
            // bump!
            setBump(true);
            timers.current.push(window.setTimeout(() => setBump(false), 550));
            wrong(EDGE_TOAST);
            // clear remaining timers, reset robot
            timers.current.forEach(clearTimeout);
            timers.current = [];
            timers.current.push(
              window.setTimeout(() => {
                c = START.c;
                r = START.r;
                d = 0;
                setPos({ ...START });
                setDir(0);
                setRunIdx(-1);
                setRunning(false);
              }, 900)
            );
            return;
          }
          c = nc;
          r = nr;
          setPos({ c, r });
          sfx.tick();
          if (c === GOAL.c && r === GOAL.r && !won) {
            timers.current.forEach(clearTimeout);
            timers.current = [];
            setRunIdx(-1);
            setRunning(false);
            timers.current.push(window.setTimeout(() => win(), 500));
          }
        }, 560 * (i + 1))
      );
    });
    // finished all commands without reaching goal
    timers.current.push(
      window.setTimeout(() => {
        setRunIdx(-1);
        setRunning(false);
      }, 560 * (queue.length + 1))
    );
  }

  const frozen = solved || celebrate;
  const hl = hintPulse > 0 && !frozen;

  return (
    <Scene bg="#2E2A24">
      <style>{`
        @keyframes l585-hint { 0%,100% { box-shadow: 0 0 3px rgba(255,209,84,.4); } 50% { box-shadow: 0 0 18px #FFD154; } }
        @keyframes l585-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(7px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(4px); } }
        @keyframes l585-flag { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(8deg); } }
        @keyframes l585-spin { 0% { transform: rotate(0deg) scale(1); } 60% { transform: rotate(360deg) scale(1.15); } 100% { transform: rotate(360deg) scale(1); } }
        @keyframes l585-glow { 0%,100% { opacity: .3; } 50% { opacity: .8; } }
      `}</style>

      {/* backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#3B352D" stroke="#8E3B46" strokeWidth="7" />
        </svg>
      </div>

      {/* grid board */}
      <div className="absolute" style={{ left: `${pctX(GX)}%`, top: `${pctY(GY)}%`, width: `${(COLS * CW / 900) * 96}%`, height: `${(ROWS * CH / 460) * 82}%`, zIndex: 10 }}>
        <svg viewBox={`0 0 ${COLS * CW} ${ROWS * CH}`} width="100%" height="100%" className="absolute inset-0" aria-hidden>
          <rect x="0" y="0" width={COLS * CW} height={ROWS * CH} rx="16" fill="#55503F" stroke="#6B6350" strokeWidth="6" />
          {Array.from({ length: COLS }, (_, c) =>
            Array.from({ length: ROWS }, (_, r) => (
              <rect key={`cl${c}-${r}`} x={c * CW + 4} y={r * CH + 4} width={CW - 8} height={CH - 8} rx="10" fill="#615A48" stroke="#6B6350" strokeWidth="2" />
            ))
          )}
          {/* goal cell highlight */}
          <rect x={GOAL.c * CW + 4} y={GOAL.r * CH + 4} width={CW - 8} height={CH - 8} rx="10" fill={won ? "#7CB56B" : "#6E5A33"} stroke={won ? "#FFD154" : "#E0A62B"} strokeWidth="4" />
        </svg>
      </div>

      {/* goal flag */}
      <div className="pointer-events-none absolute flex flex-col items-center" style={{ left: `${pctX(cellCX(GOAL.c))}%`, top: `${pctY(cellCY(GOAL.r) - 8)}%`, transform: "translate(-50%, -50%)", zIndex: 12 }}>
        <svg viewBox="0 0 40 52" width="34" height="44" style={{ animation: "l585-flag 2.2s ease-in-out infinite" }} aria-hidden>
          <line x1="8" y1="6" x2="8" y2="46" stroke="#8C5A2B" strokeWidth="4" strokeLinecap="round" />
          <path d="M10,8 L34,14 L10,22 Z" fill={won ? "#FFD154" : "#E57373"} stroke={won ? "#C9A227" : "#C62828"} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        {hl && (
          <span className="absolute inset-0" style={{ boxShadow: "0 0 22px #FFD154", borderRadius: 12, animation: "l585-hint 1.1s ease-in-out infinite" }} aria-hidden />
        )}
      </div>

      {/* robot */}
      <div
        className="absolute"
        style={{
          left: `${pctX(cellCX(pos.c))}%`,
          top: `${pctY(cellCY(pos.r) + 6)}%`,
          width: "10.5%",
          height: "26%",
          transform: "translate(-50%, -50%)",
          zIndex: 20,
          transition: "left .42s ease, top .42s ease",
          animation: won ? "l585-spin .9s ease both" : undefined,
        }}
      >
        <RobotArt dir={dir} bump={bump} />
      </div>

      {/* entrance chip */}
      <div className="pointer-events-none absolute" style={{ left: `${pctX(cellCX(START.c))}%`, top: `${pctY(GY - 14)}%`, transform: "translateX(-50%)", zIndex: 12 }}>
        <span className="block rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: "#F6E9E5", border: "2px solid #8E3B46", color: "#5E3A1C" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "شروع ربات" : "robot start"}
        </span>
      </div>

      {/* command panel */}
      <div className="absolute flex flex-col" style={{ left: "60%", right: "3.5%", top: "7%", gap: 8, zIndex: 24 }}>
        <div className="rounded-2xl px-3 py-2 text-[11px] font-black text-center" style={{ background: "rgba(246,233,229,.94)", border: "3px solid #8E3B46", color: "#5E3A1C" }} dir={fa ? "rtl" : "ltr"}>
          {fa ? "دستورها را به‌ترتیب انتخاب کن و ربات را به پرچم برسان!" : "Pick commands in order and drive the robot to the flag!"}
        </div>
        <div className={`grid grid-cols-2 gap-2 ${fa ? "" : ""}`} dir={fa ? "rtl" : "ltr"}>
          {CMDS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => addCmd(c.key)}
              disabled={frozen || running}
              className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-black"
              style={{ background: "#F6E9E5", color: "#3A2E28", border: "3px solid #D8AFA2", boxShadow: "0 3px 0 rgba(0,0,0,.28)", minHeight: 44, cursor: frozen || running ? "default" : "pointer" }}
            >
              {c.icon}
              <span>{fa ? c.label.fa : c.label.en}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2" dir={fa ? "rtl" : "ltr"}>
          <button
            type="button"
            onClick={runQueue}
            disabled={frozen || running}
            className="flex-1 rounded-xl px-2 py-2 text-sm font-black"
            style={{ background: "#7CB56B", color: "#1F3813", border: "3px solid #4A6B3A", boxShadow: "0 3px 0 rgba(0,0,0,.3)", minHeight: 46, cursor: frozen || running ? "default" : "pointer" }}
          >
            {fa ? "▶ اجرا" : "▶ Run"}
          </button>
          <button
            type="button"
            onClick={clearQueue}
            disabled={frozen || running}
            className="rounded-xl px-3 py-2 text-xs font-black"
            style={{ background: "#F2C4D0", color: "#7A3026", border: "3px solid #B06A7E", boxShadow: "0 3px 0 rgba(0,0,0,.3)", minHeight: 46, cursor: frozen || running ? "default" : "pointer" }}
            dir={fa ? "rtl" : "ltr"}
          >
            {fa ? "پاک‌کردن" : "Clear"}
          </button>
        </div>
        {/* queue chips */}
        <div className="flex flex-wrap gap-1.5 rounded-xl p-2" style={{ background: "rgba(46,42,36,.75)", border: "2.5px dashed #D8AFA2", minHeight: 46, maxHeight: 92, overflowY: "auto" }} dir={fa ? "rtl" : "ltr"}>
          {queue.length === 0 && (
            <span className="text-[10px] font-black" style={{ color: "#D8AFA2" }} dir={fa ? "rtl" : "ltr"}>
              {fa ? "صف دستور خالی است…" : "command queue is empty…"}
            </span>
          )}
          {queue.map((k, i) => {
            const cmd = CMDS.find((x) => x.key === k)!;
            const active = running && runIdx === i;
            return (
              <span
                key={`${k}-${i}`}
                className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-black"
                style={{
                  background: active ? "#FFD154" : "#F6E9E5",
                  color: "#3A2E28",
                  border: `2px solid ${active ? "#E0A62B" : "#D8AFA2"}`,
                  animation: active ? "l585-glow .8s ease-in-out infinite" : undefined,
                }}
              >
                <b style={{ color: "#8E3B46" }}>{num(i + 1, fa ? "fa" : "en")}</b>
                {fa ? cmd.label.fa : cmd.label.en}
              </span>
            );
          })}
        </div>
      </div>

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
        <p className="text-center text-xs font-black text-[#F3DFBC]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "ربات کوچک با برنامهٔ تو به خانه رسید!"
              : "The little robot reached home with your program!"
            : fa
              ? "ربات فقط جهت خودش را می‌شناسد؛ اول بچرخانش، بعد قدم‌به‌قدم جلو ببرش."
              : "The robot only knows its own direction; turn it first, then step it forward cell by cell."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#5E3A1C", border: "3px solid #8E3B46", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "ماموریت ربات با موفقیت انجام شد!" : "Robot mission accomplished!"}
            </span>
          </div>
          {CONFETTI_COLORS.map((col, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={col} stroke="#5E3A1C" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
