"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 519 — The Gold Medal («مدال طلایی»). DOCX:                    */
/* «سه نفر در مسابقه شرکت کرده‌اند؛ نفر دوم از نفر اول جلو می‌زند.      */
/* حالا چندم است؟» — the overtaker becomes first.                     */
/* Mechanic: Overtake-Watch Medal Drag (special).                     */
/* SCENE: running track y≈280 with lane stripes; three cute runners:  */
/* start x 650 (amber jersey), 520 (gray), 390 (brown); rank chips    */
/* above heads. Banner (450,80) with the question. A gold medal hangs */
/* from a balloon at (450,140) and is draggable.                      */
/* INTERACTION: button «مسابقه را ببین» (450,400) plays the overtake  */
/* (runner-2 sprints past runner-1, dust puffs, ~1.3s) and ranks      */
/* recompute. onProgress(.5). Then drag the medal onto the runner who */
/* is NOW first (the former second).                                  */
/* MISTAKE PATHS: wrong runner → medal flies back + mistake + «دوباره */
/* ببین…»; dropping before the race → gentle toast (no mistake).      */
/* WIN: medal snaps to the chest of the new leader, a podium rises    */
/* under them, confetti → onSolved.                                   */
/* hintPulse: the watch-race button until watched, then the medal.    */
/* KEY LAYOUT: runners (650/520/390, y≈270-300); medal (450,140);     */
/* button (450,400).                                                  */
/* DIFFERS from L510 photo-memory and L470 twin-rooms: animated state */
/* swap + award-by-drag — new mechanism.                              */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 2px rgba(255,255,255,.65)" };
const CONFETTI_COLORS = ["#FFD154", "#F48FB1", "#8D6E63", "#7CB56B"];

const RANK_FA = ["اول", "دوم", "سوم"];
const RANK_EN = ["1st", "2nd", "3rd"];

interface Runner {
  id: number;
  x: number;
  y: number;
  jersey: string;
  jerseyDark: string;
}

const START: Runner[] = [
  { id: 0, x: 650, y: 270, jersey: "#FFD154", jerseyDark: "#C9A227" },
  { id: 1, x: 520, y: 288, jersey: "#CFCFCF", jerseyDark: "#9E9E9E" },
  { id: 2, x: 390, y: 304, jersey: "#D98E4A", jerseyDark: "#A86430" },
];

function RunnerArt({ jersey, jerseyDark }: { jersey: string; jerseyDark: string }) {
  return (
    <svg viewBox="0 0 110 150" className="block h-full w-full" aria-hidden>
      {/* head */}
      <circle cx="55" cy="38" r="24" fill="#FFCC80" stroke="#C8A27A" strokeWidth="3" />
      <path d="M 32 34 Q 36 12 58 14 Q 76 16 78 32 Q 64 24 50 26 Q 40 28 32 34 Z" fill="#6D4C41" />
      <circle cx="47" cy="40" r="3" fill="#4E342E" />
      <circle cx="63" cy="40" r="3" fill="#4E342E" />
      <path d="M 48 50 Q 55 45 62 50" fill="none" stroke="#B0713C" strokeWidth="3" strokeLinecap="round" />
      {/* jersey body (mid-run lean) */}
      <g transform="rotate(-8 55 80)">
        <rect x="36" y="62" width="38" height="46" rx="13" fill={jersey} stroke={jerseyDark} strokeWidth="3" />
        {/* number bib */}
        <circle cx="55" cy="84" r="11" fill="#FFFDF5" stroke={jerseyDark} strokeWidth="2.4" />
      </g>
      {/* arms pumping */}
      <circle cx="30" cy="86" r="8" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      <circle cx="80" cy="70" r="8" fill="#FFCC80" stroke="#C8A27A" strokeWidth="2.5" />
      {/* legs running */}
      <rect x="34" y="106" width="13" height="26" rx="6" fill="#5D4037" transform="rotate(18 40 118)" />
      <rect x="62" y="104" width="13" height="26" rx="6" fill="#5D4037" transform="rotate(-22 68 116)" />
      <rect x="26" y="128" width="18" height="9" rx="4.5" fill="#3E2723" />
      <rect x="70" y="124" width="18" height="9" rx="4.5" fill="#3E2723" />
    </svg>
  );
}

function MedalArt() {
  return (
    <svg viewBox="0 0 80 96" className="block h-full w-full" aria-hidden>
      {/* ribbon */}
      <path d="M 22 4 L 34 34 L 46 34 L 58 4 L 46 4 L 40 18 L 34 4 Z" fill="#D95FA6" stroke="#B03D7E" strokeWidth="2.6" />
      {/* medal disc */}
      <circle cx="40" cy="62" r="28" fill="#FFD154" stroke="#C9A227" strokeWidth="5" />
      <circle cx="40" cy="62" r="18" fill="#FFE58A" stroke="#E6B84C" strokeWidth="2.4" />
      <path d="M 40 50 L 44 58 L 53 59 L 46.5 65 L 48.5 74 L 40 69.5 L 31.5 74 L 33.5 65 L 27 59 L 36 58 Z" fill="#C9A227" />
    </svg>
  );
}

export default function Level519({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const fa = lang === "fa";
  const [runners, setRunners] = useState<Runner[]>(() =>
    solved
      ? START.map((r) => (r.id === 0 ? { ...r, x: 540 } : r.id === 1 ? { ...r, x: 650 } : r))
      : START
  );
  const [racing, setRacing] = useState(false);
  const [watched, setWatched] = useState(() => solved);
  const [medalOn, setMedalOn] = useState<number | null>(() => (solved ? 1 : null));
  const [podium, setPodium] = useState(() => solved);
  const [celebrate, setCelebrate] = useState(() => solved);
  const [toast, setToast] = useState<{ fa: string; en: string } | null>(null);
  const runnerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const medalRef = useRef<HTMLDivElement | null>(null);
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
    timers.current.push(window.setTimeout(() => setToast(null), 2100));
    onMistake(msg);
  }

  function win() {
    setMedalOn(1);
    setCelebrate(true);
    onProgress(1);
    sfx.unlock();
    sfx.whoosh();
    timers.current.push(window.setTimeout(() => setPodium(true), 250));
    timers.current.push(window.setTimeout(() => sfx.chime(), 750));
    timers.current.push(window.setTimeout(() => sfx.fanfare(), 1100));
    timers.current.push(window.setTimeout(() => onSolved(), 2100));
  }

  /* watch the overtake animation */
  function watchRace() {
    if (solved || celebrate || racing || watched) return;
    setRacing(true);
    sfx.tick();
    timers.current.push(
      window.setTimeout(() => {
        sfx.whoosh();
        setRunners((rs) => rs.map((r) => (r.id === 0 ? { ...r, x: 540 } : r.id === 1 ? { ...r, x: 650 } : r)));
      }, 550)
    );
    timers.current.push(
      window.setTimeout(() => {
        setRacing(false);
        setWatched(true);
        onProgress(0.5);
        sfx.pop();
      }, 1900)
    );
  }

  /* ranks derived from x (rightmost = first) */
  const order = [...runners].sort((a, b) => b.x - a.x);
  const rankOf = (id: number) => order.findIndex((r) => r.id === id);

  /* medal drop: award the CURRENT leader */
  const drag = useDragMove((d, api) => {
    if (solved || celebrate || racing) {
      api.reset();
      return;
    }
    if (!d.everMoved) return;
    /* compute the medal's live center from the drag deltas — React has not
       re-rendered yet, so getBoundingClientRect would be one frame behind */
    const box = medalRef.current?.parentElement?.getBoundingClientRect();
    const mx = box ? box.x + 0.5 * box.width + d.x : 0;
    const my = box ? box.y + 0.302 * box.height + d.y : 0;
    let hit = -1;
    let bestD = Infinity;
    for (let i = 0; i < 3; i++) {
      const rr = runnerRefs.current[i]?.getBoundingClientRect();
      if (!rr) continue;
      const cx = rr.left + rr.width / 2;
      const cy = rr.top + rr.height / 2;
      const dist = Math.hypot(mx - cx, my - cy);
      if (dist < bestD) {
        bestD = dist;
        hit = i;
      }
    }
    if (hit === -1 || bestD > 95) {
      hit = -1;
    }
    if (hit === -1) {
      api.reset();
      return;
    }
    if (!watched) {
      api.reset();
      sfx.pop();
      setToast({ fa: "اول مسابقه را ببین!", en: "Watch the race first!" });
      timers.current.push(window.setTimeout(() => setToast(null), 1900));
      return;
    }
    if (hit === 1) {
      api.reset();
      win();
      return;
    }
    api.reset();
    wrong({ fa: "دوباره ببین: الان چه کسی جلوتر است؟", en: "Look again: who is ahead now?" });
  });

  const frozen = solved || celebrate;
  const hlButton = hintPulse > 0 && !frozen && !watched && !racing;
  const hlMedal = hintPulse > 0 && !frozen && watched && medalOn === null && !drag.dragging;

  return (
    <Scene bg="#FAF3E8">
      <style>{`
        @keyframes l519-hint { 0%,100% { filter: drop-shadow(0 0 3px rgba(255,209,84,.4)); } 50% { filter: drop-shadow(0 0 13px #FFD154); } }
        @keyframes l519-puff { 0% { opacity: .85; transform: translateX(0) scale(.7); } 100% { opacity: 0; transform: translateX(-26px) scale(1.5); } }
        @keyframes l519-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
      `}</style>

      {/* stadium backdrop */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "2%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="6" y="6" width="888" height="448" rx="30" fill="#FAF3E8" stroke="#C9B187" strokeWidth="7" />
          {/* crowd stand */}
          <rect x="22" y="24" width="856" height="86" rx="18" fill="#F0E4CB" stroke="#D8C49A" strokeWidth="4" />
          {Array.from({ length: 14 }).map((_, i) => (
            <circle key={`cr${i}`} cx={64 + i * 58} cy={54 + (i % 2) * 26} r="9" fill={["#F48FB1", "#8BC34A", "#FFB74D", "#B39DDB", "#4DD0E1"][i % 5]} opacity="0.75" />
          ))}
          {/* the track */}
          <rect x="22" y="230" width="856" height="150" rx="20" fill="#E8D9B8" stroke="#C9B187" strokeWidth="4" />
          {[0, 1, 2].map((i) => (
            <line key={`ln${i}`} x1="40" y1={262 + i * 36} x2="860" y2={262 + i * 36} stroke="#FFFDF5" strokeWidth="4" strokeDasharray="22 16" />
          ))}
          {/* finish line pole */}
          <rect x="836" y="196" width="7" height="184" rx="3" fill="#8C5A2B" />
          <rect x="843" y="196" width="34" height="24" rx="4" fill="#F48FB1" stroke="#B03D7E" strokeWidth="2.5" />
        </svg>
      </div>

      {/* runners */}
      {runners.map((r) => {
        const rank = rankOf(r.id);
        const isWinner = medalOn === r.id;
        return (
          <div key={r.id} className="absolute" style={{ left: 0, right: 0, top: 0, bottom: 0, pointerEvents: "none", zIndex: 20 }}>
            <div
              ref={(el) => {
                runnerRefs.current[r.id] = el;
              }}
              className="absolute"
              style={{
                left: `${pctX(r.x)}%`,
                top: `${pctY(r.y)}%`,
                width: "13%",
                minWidth: 60,
                aspectRatio: "110 / 150",
                transform: "translate(-50%, -50%)",
                transition: "left 1.25s ease-in-out",
                pointerEvents: "auto",
              }}
            >
              <div style={{ animation: r.id === 1 && racing ? "l519-bob .3s ease-in-out infinite" : undefined }}>
                <RunnerArt jersey={r.jersey} jerseyDark={r.jerseyDark} />
              </div>
              {/* rank chip */}
              <div className="absolute" style={{ left: "50%", top: "-26%", transform: "translateX(-50%)" }} aria-hidden>
                <span className="block rounded-full px-2 py-0.5 text-[11px] font-black" style={{ background: "#FFFDF5", border: "2.5px solid #8D6E63", color: "#5D4037", whiteSpace: "nowrap" }} dir={fa ? "rtl" : "ltr"}>
                  {fa ? RANK_FA[rank] : RANK_EN[rank]}
                </span>
              </div>
              {/* medal on chest after win */}
              {isWinner && celebrate && (
                <div className="absolute" style={{ left: "50%", top: "40%", width: "44%", aspectRatio: "80 / 96", transform: "translate(-50%, -30%)" }}>
                  <MedalArt />
                </div>
              )}
              {/* podium after win */}
              {isWinner && podium && (
                <div className="absolute" style={{ left: "50%", bottom: "-26%", width: "120%", height: "26%", transform: "translateX(-50%)", animation: "pop-in .5s ease both" }} aria-hidden>
                  <svg viewBox="0 0 140 40" className="block h-full w-full">
                    <rect x="10" y="6" width="120" height="30" rx="7" fill="#B98A55" stroke="#8C5A2B" strokeWidth="3.5" />
                    <text x="70" y="28" textAnchor="middle" fontSize="16" fontWeight={900} fill="#FFFDF5">
                      {num(1, lang)}
                    </text>
                  </svg>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* dust puffs during the overtake */}
      {racing && (
        <>
          {[0, 1, 2].map((i) => (
            <svg key={`puff${i}`} viewBox="0 0 24 24" className="pointer-events-none absolute z-20 w-[3%]" style={{ left: `${pctX(560 - i * 40)}%`, top: `${pctY(320)}%`, animation: `l519-puff .7s ${i * 0.22}s ease-out both` }} aria-hidden>
              <circle cx="12" cy="12" r="9" fill="#D8C49A" />
            </svg>
          ))}
        </>
      )}

      {/* balloon holding the medal */}
      {medalOn === null && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(450)}%`, top: `${pctY(96)}%`, width: "9%", minWidth: 40, aspectRatio: "1 / 1.15", transform: "translate(-50%, -50%)", zIndex: 22 }} aria-hidden>
          <svg viewBox="0 0 60 70" className="block h-full w-full">
            <ellipse cx="30" cy="24" rx="21" ry="24" fill="#F48FB1" stroke="#B03D7E" strokeWidth="3" />
            <path d="M 30 48 Q 26 56 30 66" fill="none" stroke="#8C5A2B" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* the draggable gold medal */}
      <div
        ref={(el) => {
          medalRef.current = el;
        }}
        role="img"
        aria-label={fa ? "مدال طلایی" : "gold medal"}
        {...(frozen || racing ? {} : drag.bind)}
        className="absolute"
        style={{
          touchAction: "none",
          left: medalOn === null ? `${pctX(450)}%` : `${pctX(runners[1].x)}%`,
          top: medalOn === null ? `${pctY(158)}%` : `${pctY(runners[1].y - 6)}%`,
          width: medalOn === null ? "9%" : "0%",
          minWidth: medalOn === null ? 40 : 0,
          aspectRatio: "80 / 96",
          transform: medalOn === null ? `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))` : "translate(-50%, -50%) scale(0)",
          zIndex: medalOn === null ? 26 : 10,
          cursor: frozen || racing ? "default" : drag.dragging ? "grabbing" : "grab",
          transition: drag.dragging ? "none" : "transform .4s ease, left .4s ease, top .4s ease",
          animation: hlMedal ? `l519-hint 1.1s ease-in-out ${hintPulse}` : undefined,
          filter: "drop-shadow(0 4px 7px rgba(0,0,0,.22))",
          opacity: medalOn === null ? 1 : 0,
        }}
      >
        <MedalArt />
      </div>

      {/* watch-the-race button */}
      <button
        type="button"
        onClick={watchRace}
        disabled={frozen || racing || watched}
        aria-label={fa ? "مسابقه را ببین" : "watch the race"}
        className="absolute block rounded-full border-0 p-0"
        style={{
          left: `${pctX(450)}%`,
          top: `${pctY(408)}%`,
          transform: "translate(-50%, -50%)",
          width: "22%",
          minWidth: 168,
          height: 44,
          background: watched ? "#D9CBB0" : "#FFD154",
          border: "3px solid #C9A227",
          color: "#4E342E",
          fontSize: 15,
          fontWeight: 900,
          cursor: watched || racing ? "default" : "pointer",
          zIndex: 24,
          animation: hlButton ? `l519-hint 1.1s ease-in-out ${hintPulse}` : undefined,
        }}
      >
        <span dir={fa ? "rtl" : "ltr"}>{watched ? (fa ? "سبقت انجام شد!" : "Overtake done!") : fa ? "مسابقه را ببین" : "Watch the race"}</span>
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
      <div className="absolute" style={{ left: "24%", top: "94%", width: "56%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {frozen
            ? fa
              ? "نفر دوم سبقت گرفت و خودش اول شد؛ مدال طلایی را روی او گذاشتم."
              : "The second runner overtook and became first; I dropped the gold medal on him."
            : fa
              ? "مسابقه را ببین، بعد مدال طلایی را روی دوندهٔ اولِ حالا بگذار."
              : "Watch the race, then drop the gold medal on whoever is first now."}
        </p>
      </div>

      {/* celebration */}
      {celebrate && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "3%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4E342E", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "سبقت یعنی اول شدن!" : "Overtaking means becoming first!"}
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
