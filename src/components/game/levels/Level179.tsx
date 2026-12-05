"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 179 — The Ink Stain. DOCX: روی برگه امتحان لکه جوهر افتاده     */
/* است / پاک‌کن مخصوص جوهر را روی لکه بکش. An exam paper has a big     */
/* navy ink blot hiding the grade. Two erasers rest on the desk: a    */
/* regular pink one (useless on ink — mistake if rubbed on the blot)  */
/* and the special teal ink eraser. Drag the teal eraser back and     */
/* forth over the blot: it shrinks with every pass and the red 20     */
/* grade appears. Fully clean the stain to win.                       */
/* ------------------------------------------------------------------ */

function InkBlot({ scale }: { scale: number }) {
  return (
    <svg viewBox="0 0 120 110" className="block h-full w-full" style={{ transform: `scale(${scale})`, transition: "transform .18s ease" }} aria-hidden>
      <path
        d="M60 8 Q84 2 96 20 Q116 26 110 48 Q118 68 98 78 Q92 100 66 96 Q44 108 30 92 Q6 90 10 66 Q0 48 18 36 Q20 12 44 12 Q50 4 60 8 Z"
        fill="#3B2E5A"
        opacity="0.92"
      />
      <circle cx="24" cy="18" r="6" fill="#3B2E5A" opacity="0.85" />
      <circle cx="102" cy="30" r="4" fill="#3B2E5A" opacity="0.8" />
      <circle cx="108" cy="88" r="5" fill="#3B2E5A" opacity="0.8" />
    </svg>
  );
}

function EraserSvg({ ink }: { ink: boolean }) {
  return (
    <svg viewBox="0 0 64 44" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" aria-hidden>
      <rect x="4" y="8" width="56" height="30" rx="8" fill={ink ? "#1EC8CF" : "#FFB3C1"} stroke="#3B2E5A" strokeWidth="3" />
      <rect x="4" y="28" width="56" height="10" rx="5" fill={ink ? "#12869C" : "#E88A9C"} stroke="#3B2E5A" strokeWidth="2.6" />
      {ink ? (
        <text x="32" y="23" textAnchor="middle" fontSize="11" fontWeight="900" fill="#3B2E5A">
          جوهر
        </text>
      ) : (
        <path d="M16 20 h32" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function Level179({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [scrub, setScrub] = useState(0);
  const [clean, setClean] = useState(false);
  const [drag, setDrag] = useState<{ which: "ink" | "plain"; dx: number; dy: number } | null>(null);
  const [shakePlain, setShakePlain] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const eraserRef = useRef<HTMLDivElement | null>(null);
  const blotRef = useRef<HTMLDivElement | null>(null);
  const last = useRef({ x: 0, y: 0 });
  const scrubRef = useRef(0);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const fa = lang === "fa";

  const onDown = (e: React.PointerEvent, which: "ink" | "plain") => {
    if (solved || doneRef.current || clean) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    last.current = { x: e.clientX, y: e.clientY };
    setDrag({ which, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - start.current.px;
    const dy = e.clientY - start.current.py;
    setDrag({ which: drag.which, dx, dy });

    const er = eraserRef.current?.getBoundingClientRect();
    const bl = blotRef.current?.getBoundingClientRect();
    if (!er || !bl || clean) return;
    const ex = er.left + er.width / 2;
    const ey = er.top + er.height / 2;
    const cx = bl.left + bl.width / 2;
    const cy = bl.top + bl.height / 2;
    const inside = Math.abs(ex - cx) < bl.width * 0.55 && Math.abs(ey - cy) < bl.height * 0.55;
    if (!inside) return;

    const moved = Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y);
    last.current = { x: e.clientX, y: e.clientY };
    if (drag.which === "ink") {
      const next = Math.min(1, scrubRef.current + moved * 0.0035);
      scrubRef.current = next;
      setScrub(next);
      onProgress(next * 0.9);
      if (next >= 1 && !doneRef.current) {
        doneRef.current = true;
        setClean(true);
        sfx.sparkle();
        timers.current.push(setTimeout(() => sfx.fanfare(), 600));
        timers.current.push(
          setTimeout(() => {
            onProgress(1);
            setDone(true);
            onSolved();
          }, 1500)
        );
      }
    } else {
      /* the regular eraser smears ink instead of removing it */
      sfx.fail();
      setShakePlain(true);
      timers.current.push(setTimeout(() => setShakePlain(false), 450));
      setDrag(null);
      onMistake(fa ? { fa: "این پاک‌کن جوهر را پاک نمی‌کند!", en: "The regular eraser cannot remove ink!" } : undefined);
    }
  };
  const onUp = () => {
    setDrag(null);
  };

  const blotScale = clean ? 0 : Math.max(0.12, 1 - scrub * 0.92);

  return (
    <Scene bg="linear-gradient(180deg,#F6E9D8 0%,#EFD9BE 100%)">
      {/* exam paper */}
      <div className="absolute card-chunky bg-white" style={{ left: "50%", top: "6%", width: "78%", height: "66%", transform: "translateX(-50%) rotate(-1.5deg)" }}>
        <svg viewBox="0 0 300 210" preserveAspectRatio="none" className="absolute inset-0 block h-full w-full" aria-hidden>
          {/* header */}
          <text x="150" y="30" textAnchor="middle" fontSize="17" fontWeight="900" fill="#3B2E5A">
            {fa ? "برگهٔ امتحان" : "Exam Paper"}
          </text>
          <path d="M40 42 h220" stroke="#C9C3D8" strokeWidth="2" strokeDasharray="5 5" />
          {/* name row */}
          <text x="52" y="66" fontSize="12" fontWeight="700" fill="#6B6584">
            {fa ? "نام: آرمان" : "Name: Arman"}
          </text>
          {/* question lines */}
          {[92, 118, 144, 170, 196].map((y) => (
            <path key={y} d={`M40 ${y} h220`} stroke="#E4E1EE" strokeWidth="2.4" />
          ))}
          <text x="150" y="110" textAnchor="middle" fontSize="14" fontWeight="800" fill="#3B2E5A">
            {fa ? "۲ + ۳ = ۵" : "2 + 3 = 5"}
          </text>
          <text x="150" y="140" textAnchor="middle" fontSize="14" fontWeight="800" fill="#3B2E5A">
            {fa ? "۱۰ − ۴ = ۶" : "10 − 4 = 6"}
          </text>
        </svg>

        {/* hidden grade under the blot */}
        <div className="absolute" style={{ left: "54%", top: "42%", width: "34%", opacity: clean ? 1 : 0, transition: "opacity .5s ease", transform: "rotate(-6deg)" }} aria-hidden>
          <span className="text-4xl font-black text-[#E02B4E]" dir="ltr">
            {fa ? "۲۰" : "20"}
          </span>
          <svg viewBox="0 0 20 20" className="inline-block w-6 align-middle" aria-hidden>
            <path d="M10 1 L13 7 L19 8 L14 12 L16 19 L10 15 L4 19 L6 12 L1 8 L7 7 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" />
          </svg>
        </div>

        {/* the ink blot */}
        {!clean && (
          <div
            ref={blotRef}
            className="absolute"
            style={{ left: "44%", top: "30%", width: "44%", height: "52%", pointerEvents: "none" }}
          >
            <InkBlot scale={blotScale} />
          </div>
        )}
      </div>

      {/* desk strip with the two erasers */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "12%" }} aria-hidden>
        <rect width="400" height="40" fill="#B57748" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.5" />
      </svg>

      {/* regular pink eraser (a decoy tool) */}
      <div
        ref={drag?.which === "plain" ? eraserRef : undefined}
        role="button"
        aria-label={fa ? "پاک‌کن معمولی" : "regular eraser"}
        onPointerDown={(e) => onDown(e, "plain")}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute cursor-grab"
        style={{
          left: "18%",
          bottom: "3%",
          width: "17%",
          touchAction: "none",
          zIndex: drag?.which === "plain" ? 50 : 40,
          transform: drag?.which === "plain" ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
          transition: drag?.which === "plain" ? "none" : "transform .25s ease",
          animation: shakePlain ? "shake-hard .4s ease-in-out" : undefined,
        }}
      >
        <EraserSvg ink={false} />
      </div>

      {/* the special teal ink eraser — the right tool */}
      <div
        ref={drag?.which === "ink" ? eraserRef : undefined}
        role="button"
        aria-label={fa ? "پاک‌کن جوهر" : "ink eraser"}
        onPointerDown={(e) => onDown(e, "ink")}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute cursor-grab"
        style={{
          left: "58%",
          bottom: "3%",
          width: "20%",
          touchAction: "none",
          zIndex: drag?.which === "ink" ? 50 : 40,
          transform: drag?.which === "ink" ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
          transition: drag?.which === "ink" ? "none" : "transform .25s ease",
          animation: drag?.which === "ink" ? undefined : "breathe 2s ease-in-out infinite",
          filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <EraserSvg ink={true} />
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{fa ? "برگه تمیز شد؛ نمرهٔ ۲۰!" : "Paper is clean — full marks!"}</span>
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
