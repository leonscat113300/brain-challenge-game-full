"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 185 — The Mixed-Up Exam Papers. DOCX: برگه‌های امتحان با هم    */
/* قاطی شده‌اند / هر برگه را با نام دانش‌آموز بالای آن تطبیق بده.      */
/* Three papers (آرمان / سارا / رضا) lie on the desk; three students   */
/* with name tags sit below. Drag each paper onto the matching         */
/* student. Wrong student = bounce back + mistake. All matched = win.  */
/* ------------------------------------------------------------------ */

type Name = "آرمان" | "سارا" | "رضا";

const STUDENTS: { name: Name; shirt: string; hair: string; skin: string; girl: boolean; pos: { left: string; bottom: string } }[] = [
  { name: "آرمان", shirt: "#FF8C42", hair: "#4A2E88", skin: "#FFD9B3", girl: false, pos: { left: "8%", bottom: "6%" } },
  { name: "سارا", shirt: "#1EC8CF", hair: "#8C5A2B", skin: "#FFD9B3", girl: true, pos: { left: "40%", bottom: "4%" } },
  { name: "رضا", shirt: "#4CAF50", hair: "#3B2E5A", skin: "#F2C094", girl: false, pos: { left: "72%", bottom: "6%" } },
];

const PAPERS: { name: Name; home: { left: string; top: string }; rot: number }[] = [
  { name: "آرمان", home: { left: "12%", top: "6%" }, rot: -6 },
  { name: "سارا", home: { left: "40%", top: "10%" }, rot: 4 },
  { name: "رضا", home: { left: "66%", top: "4%" }, rot: -3 },
];

function StudentSvg({ st }: { st: (typeof STUDENTS)[number] }) {
  return (
    <svg viewBox="0 0 80 100" className="block w-full" aria-hidden>
      {/* sitting body */}
      <rect x="22" y="38" width="36" height="34" rx="14" fill={st.shirt} stroke="#3B2E5A" strokeWidth="3" />
      {/* name tag */}
      <rect x="26" y="48" width="28" height="12" rx="4" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" />
      <text x="40" y="58" textAnchor="middle" fontSize="8" fontWeight="900" fill="#3B2E5A">
        {st.name}
      </text>
      <circle cx="40" cy="20" r="14" fill={st.skin} stroke="#3B2E5A" strokeWidth="3" />
      <path d="M26 16 Q28 4 40 4 Q52 4 54 16 Q46 9 40 9 Q34 9 26 16 Z" fill={st.hair} />
      {st.girl && (
        <>
          <circle cx="26" cy="19" r="4.5" fill={st.hair} />
          <circle cx="54" cy="19" r="4.5" fill={st.hair} />
        </>
      )}
      <circle cx="35" cy="21" r="2.2" fill="#3B2E5A" />
      <circle cx="45" cy="21" r="2.2" fill="#3B2E5A" />
      <path d="M35 27 Q40 31 45 27" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      {/* legs folded */}
      <rect x="24" y="72" width="32" height="10" rx="5" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="2.6" />
    </svg>
  );
}

function PaperSvg({ name, rot }: { name: Name; rot: number }) {
  return (
    <svg viewBox="0 0 70 84" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
      <rect x="4" y="4" width="62" height="76" rx="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <rect x="10" y="10" width="50" height="14" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
      <text x="35" y="21" textAnchor="middle" fontSize="10" fontWeight="900" fill="#3B2E5A">
        {name}
      </text>
      <path d="M12 34 h46 M12 44 h46 M12 54 h30" stroke="#C9C3D8" strokeWidth="2.4" strokeLinecap="round" />
      <text x="35" y="72" textAnchor="middle" fontSize="12" fontWeight="900" fill="#E02B4E">
        ۲۰
      </text>
    </svg>
  );
}

export default function Level185({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [delivered, setDelivered] = useState<Name[]>([]);
  const [drag, setDrag] = useState<{ name: Name; dx: number; dy: number } | null>(null);
  const [shakePaper, setShakePaper] = useState<Name | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const studentRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDown = (e: React.PointerEvent, name: Name) => {
    if (solved || doneRef.current || delivered.includes(name)) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ name, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ name: drag.name, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const p = paperRef.current?.getBoundingClientRect();
    let hit = -1;
    studentRefs.current.forEach((el, i) => {
      const r = el?.getBoundingClientRect();
      if (p && r && p.left + p.width / 2 >= r.left - 10 && p.left + p.width / 2 <= r.right + 10 && p.top + p.height / 2 >= r.top - 10 && p.top + p.height / 2 <= r.bottom + 10) {
        hit = i;
      }
    });
    const name = drag.name;
    setDrag(null);
    if (hit >= 0 && STUDENTS[hit].name === name) {
      const next = [...delivered, name];
      setDelivered(next);
      sfx.unlock();
      onProgress(next.length / PAPERS.length);
      if (next.length === PAPERS.length) {
        timers.current.push(setTimeout(() => sfx.sparkle(), 500));
        timers.current.push(setTimeout(() => sfx.fanfare(), 850));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1700)
        );
      }
    } else if (hit >= 0) {
      sfx.fail();
      setShakePaper(name);
      timers.current.push(setTimeout(() => setShakePaper(null), 450));
      onMistake(lang === "fa" ? { fa: "این برگه مال او نیست!", en: "That paper is not his!" } : undefined);
    }
  };

  /* pulse the next undelivered paper */
  const nextPaper = PAPERS.find((p) => !delivered.includes(p.name))?.name ?? null;

  return (
    <Scene bg="linear-gradient(180deg,#E4DEF2 0%,#D6CDE8 100%)">
      {/* desk strip */}
      <svg viewBox="0 0 400 30" preserveAspectRatio="none" className="absolute inset-x-0 w-full" style={{ top: "2%", height: "8%" }} aria-hidden>
        <rect width="400" height="30" fill="#B57748" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.5" />
      </svg>

      {/* students sitting at the bottom, each with a drop zone */}
      {STUDENTS.map((st, i) => {
        const got = delivered.includes(st.name);
        return (
          <div
            key={st.name}
            ref={(el) => {
              studentRefs.current[i] = el;
            }}
            className="absolute"
            style={{ left: st.pos.left, bottom: st.pos.bottom, width: "22%" }}
          >
            {got && (
              <div className="absolute z-30" style={{ left: "12%", top: "-64%", width: "72%", animation: "pop-in .35s ease both" }} aria-hidden>
                <PaperSvg name={st.name} rot={0} />
              </div>
            )}
            <StudentSvg st={st} />
          </div>
        );
      })}

      {/* draggable papers on the top desk */}
      {PAPERS.map((paper) => {
        const sent = delivered.includes(paper.name);
        const dragging = drag?.name === paper.name;
        return (
          <div
            key={paper.name}
            ref={dragging ? paperRef : undefined}
            role="button"
            aria-label={lang === "fa" ? `برگهٔ ${paper.name}` : `paper ${paper.name}`}
            onPointerDown={(e) => onDown(e, paper.name)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: paper.home.left,
              top: paper.home.top,
              width: "19%",
              touchAction: "none",
              zIndex: dragging ? 50 : 40,
              opacity: sent ? 0 : 1,
              pointerEvents: sent ? "none" : "auto",
              transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              transition: dragging ? "none" : "transform .25s ease",
              animation: shakePaper === paper.name ? "shake-hard .4s ease-in-out" : dragging ? undefined : "bob 2.6s ease-in-out infinite",
              filter: hintPulse > 0 && !solved && nextPaper === paper.name ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            }}
          >
            <PaperSvg name={paper.name} rot={paper.rot} />
          </div>
        );
      })}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "همهٔ برگه‌ها به صاحبانشان رسید!" : "Every paper found its owner!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "20%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
