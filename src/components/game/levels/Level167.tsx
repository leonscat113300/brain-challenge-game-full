"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 167 — Who Is the Tallest? DOCX: کدام دانش‌آموز قدبلندتر است؟  */
/* / دانش‌آموزان را روی یک سطح یکسان قرار بده و مقایسه کن. Three       */
/* students stand on a chair, a book stack and a box, hiding their    */
/* real heights. Drag each one onto the green mat (same level), then  */
/* tap the tallest — the green-shirt student.                         */
/* ------------------------------------------------------------------ */

type Stu = { id: 0 | 1 | 2; shirt: string; hair: string; h: number }; // h = visual height factor

/* real heights: 0 = short(pink), 1 = tall(green), 2 = middle(teal) */
const STUDENTS: Stu[] = [
  { id: 0, shirt: "#FF6B81", hair: "#4A2E88", h: 62 },
  { id: 1, shirt: "#4CAF50", hair: "#8C5A2B", h: 84 },
  { id: 2, shirt: "#1EC8CF", hair: "#3B2E5A", h: 72 },
];

function StudentSvg({ s, small }: { s: Stu; small?: boolean }) {
  const scale = small ? 0.82 : 1;
  return (
    <svg viewBox="0 0 60 110" className="block h-full w-full">
      <g transform={`translate(30 ${110}) scale(${scale}) translate(-30 -110)`}>
        <rect x="17" y="46" width="26" height="42" rx="12" fill={s.shirt} stroke="#3B2E5A" strokeWidth="3" />
        <circle cx="30" cy="30" r="15" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
        <path d="M16 27 Q19 12 30 12 Q41 12 44 27 Q35 19 30 20 Q25 19 16 27 Z" fill={s.hair} />
        <circle cx="25" cy="31" r="2.2" fill="#3B2E5A" />
        <circle cx="35" cy="31" r="2.2" fill="#3B2E5A" />
        <path d="M26 38 Q30 41 34 38" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
        <rect x="20" y="86" width="8" height="16" rx="3" fill="#4A4460" stroke="#3B2E5A" strokeWidth="2.4" />
        <rect x="32" y="86" width="8" height="16" rx="3" fill="#4A4460" stroke="#3B2E5A" strokeWidth="2.4" />
      </g>
    </svg>
  );
}

export default function Level167({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<boolean[]>([false, false, false]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [crowned, setCrowned] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const matRef = useRef<HTMLDivElement | null>(null);
  const stuRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const start = useRef({ px: 0, py: 0 });
  const movedRef = useRef(false); /* suppress the click that fires after a real drag */
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const placedCount = placed.filter(Boolean).length;
  const allPlaced = placedCount === 3;

  const onStuDown = (i: number) => (e: React.PointerEvent) => {
    if (solved || doneRef.current || placed[i]) return;
    movedRef.current = false;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragIdx(i);
    setDragDelta({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onStuMove = (e: React.PointerEvent) => {
    if (dragIdx === null) return;
    if (Math.abs(e.clientX - start.current.px) > 6 || Math.abs(e.clientY - start.current.py) > 6) movedRef.current = true;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onStuUp = () => {
    if (dragIdx === null) return;
    const i = dragIdx;
    setDragIdx(null);
    /* rects include the live transform, so the visual position is tested */
    const a = stuRefs.current[i]?.getBoundingClientRect();
    const m = matRef.current?.getBoundingClientRect();
    const hit = a && m && a.left + a.width / 2 >= m.left - 10 && a.left + a.width / 2 <= m.right + 10 && a.bottom >= m.top - 30 && a.bottom <= m.bottom + 60;
    if (!hit) {
      sfx.whoosh();
      return;
    }
    const next = placed.slice();
    next[i] = true;
    setPlaced(next);
    sfx.coin();
    onProgress(placedCount / 3 + 0.2);
    /* the click that trails a real drag fires within ~50ms; after that the
       flag must be cleared so the next genuine tap is never swallowed */
    timers.current.push(setTimeout(() => {
      movedRef.current = false;
    }, 400));
  };

  const tapStudent = (i: number) => {
    if (movedRef.current) {
      /* this click is the tail of a drag, not a tap */
      movedRef.current = false;
      return;
    }
    if (solved || doneRef.current) return;
    if (!allPlaced) {
      setShakeIdx(i);
      timers.current.push(setTimeout(() => setShakeIdx(null), 480));
      sfx.pop();
      onMistake(lang === "fa" ? { fa: "اول همه را روی فرش بیاور!", en: "First bring everyone onto the mat!" } : undefined);
      return;
    }
    if (i === 1) {
      doneRef.current = true;
      setCrowned(1);
      sfx.chime();
      onProgress(1);
      timers.current.push(setTimeout(() => sfx.fanfare(), 500));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 1500)
      );
    } else {
      setShakeIdx(i);
      timers.current.push(setTimeout(() => setShakeIdx(null), 480));
      sfx.pop();
      onMistake(lang === "fa" ? { fa: "این یکی قدبلندتر نیست!", en: "This one is not the tallest!" } : undefined);
    }
  };

  const matSlot = (i: number) => `${8 + i * 30}%`;

  return (
    <Scene bg="linear-gradient(180deg,#E2F2E6 0%,#D2EBD9 100%)">
      {/* floor */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "10%" }} aria-hidden>
        <rect width="400" height="50" fill="#C9BBA8" />
        <path d="M0 3 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* green mat (drop target) */}
      <div ref={matRef} className="absolute" style={{ left: "6%", right: "6%", bottom: "7%", height: "34%" }}>
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
          <rect x="4" y="14" width="392" height="96" rx="16" fill="#8BC34A" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M40 34 h70 M200 40 h90 M120 92 h160" stroke="#FFF3D6" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        </svg>
        {/* placed students on the mat, same baseline */}
        {placed.map((p, i) =>
          p ? (
            <div
              key={i}
              role="button"
              aria-label={`${lang === "fa" ? "دانش‌آموز روی فرش" : "student on mat"} ${i + 1}`}
              onClick={() => tapStudent(i)}
              className="absolute bottom-[8%] cursor-pointer"
              style={{
                left: matSlot(i),
                width: "20%",
                height: `${STUDENTS[i].h * 1.6}px`,
                maxHeight: "78%",
                zIndex: 10,
                animation: "pop-in .35s ease both",
                filter: crowned === i ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              }}
            >
              <StudentSvg s={STUDENTS[i]} />
              {crowned === i && (
                <svg viewBox="0 0 40 26" className="absolute" style={{ left: "22%", top: "-24%", width: "56%", animation: "star-pop .5s ease both" }} aria-hidden>
                  <path d="M4 24 L4 8 L13 15 L20 3 L27 15 L36 8 L36 24 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          ) : null
        )}
      </div>

      {/* pedestals: chair, book stack, box (with students standing on top) */}
      {STUDENTS.map((s, i) =>
        placed[i] ? null : (
          <div key={i} className="absolute" style={{ left: `${6 + i * 31}%`, bottom: "38%", width: "24%", height: "40%" }}>
            {/* pedestal */}
            {i === 0 && (
              <svg viewBox="0 0 80 90" className="absolute bottom-0 block w-full" aria-hidden>
                <rect x="10" y="44" width="60" height="10" rx="4" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
                <rect x="14" y="54" width="8" height="30" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
                <rect x="58" y="54" width="8" height="30" rx="3" fill="#8C5A2B" stroke="#3B2E5A" strokeWidth="2.6" />
                <rect x="10" y="12" width="60" height="34" rx="8" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
              </svg>
            )}
            {i === 1 && (
              <svg viewBox="0 0 80 90" className="absolute bottom-0 block w-full" aria-hidden>
                <rect x="8" y="62" width="64" height="12" rx="4" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
                <rect x="12" y="44" width="56" height="14" rx="4" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
                <rect x="16" y="26" width="48" height="14" rx="4" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
              </svg>
            )}
            {i === 2 && (
              <svg viewBox="0 0 80 90" className="absolute bottom-0 block w-full" aria-hidden>
                <rect x="10" y="46" width="60" height="34" rx="6" fill="#E8A81C" stroke="#3B2E5A" strokeWidth="3.4" />
                <path d="M10 58 h60" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.5" />
              </svg>
            )}
            {/* draggable student standing on the pedestal */}
            <div
              ref={(el) => {
                stuRefs.current[i] = el;
              }}
              role="button"
              aria-label={`${lang === "fa" ? "دانش‌آموز" : "student"} ${i + 1}`}
              onPointerDown={onStuDown(i)}
              onPointerMove={onStuMove}
              onPointerUp={onStuUp}
              onPointerCancel={onStuUp}
              onClick={() => tapStudent(i)}
              className="absolute cursor-grab"
              style={{
                width: "62%",
                height: `${s.h * 1.15}px`,
                left: "18%",
                bottom: "78%",
                touchAction: "none",
                zIndex: dragIdx === i ? 50 : 30,
                filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 10px #FFD154)" : undefined,
                transform: dragIdx === i ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
                transition: dragIdx === i ? "none" : "transform .25s ease",
                animation: shakeIdx === i ? "shake-hard .45s ease-in-out" : undefined,
              }}
            >
              <StudentSvg s={s} small />
            </div>
          </div>
        )
      )}

      {/* hint chip once everyone is on the mat */}
      {allPlaced && !done && (
        <div className="pointer-events-none absolute left-1/2 z-30" style={{ top: "3%", transform: "translateX(-50%)" }}>
          <div className="rounded-full border-[3px] border-[#3B2E5A] bg-[#FAFAFA] px-4 py-1.5 text-sm font-black text-[#3B2E5A]" style={{ animation: "breathe 1.6s ease-in-out infinite", whiteSpace: "nowrap" }} role="status">
            {lang === "fa" ? "حالا قدبلندتر را لمس کن!" : "Now tap the tallest!"}
          </div>
        </div>
      )}

      {/* celebration */}
      {done &&
        [0, 1, 2, 3].map((i) => (
          <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "22%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
            <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        ))}
    </Scene>
  );
}
