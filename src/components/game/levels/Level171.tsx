"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 171 — Fix the Broken Pencil. DOCX: مداد شکسته را درست کن. /   */
/* دو تکه مداد را به هم وصل کن و سپس با تراش آن را تیز کن. Two-phase   */
/* combine: (1) drag the pointed piece onto the pencil body — they     */
/* click together; (2) drag the joined pencil into the sharpener —     */
/* it wiggles, sparkles and comes out sharp. Dragging a piece to the   */
/* sharpener before joining is a mistake.                              */
/* ------------------------------------------------------------------ */

export default function Level171({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [dragging, setDragging] = useState<"tip" | "pencil" | null>(null);
  const [dragDelta, setDragDelta] = useState({ dx: 0, dy: 0 });
  const [joined, setJoined] = useState(false);
  const [sharpening, setSharpening] = useState(false);
  const [sharp, setSharp] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const sharpRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const centerOf = (el: HTMLElement | null, other: HTMLElement | null, pad = 24) => {
    if (!el || !other) return false;
    const a = el.getBoundingClientRect();
    const b = other.getBoundingClientRect();
    const cx = a.left + a.width / 2;
    const cy = a.top + a.height / 2;
    return cx >= b.left - pad && cx <= b.right + pad && cy >= b.top - pad && cy <= b.bottom + pad;
  };

  const onDown = (which: "tip" | "pencil") => (e: React.PointerEvent) => {
    if (solved || doneRef.current || sharpening || sharp) return;
    if (which === "tip" && joined) return;
    if (which === "pencil" && !joined) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragging(which);
    setDragDelta({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!dragging) return;
    const which = dragging;
    setDragging(null);
    /* rects include the live transform, so the visual position is tested */
    const moving = which === "tip" ? tipRef.current : bodyRef.current;
    if (centerOf(moving, sharpRef.current)) {
      if (!joined) {
        /* pieces must be joined before sharpening */
        sfx.fail();
        onMistake(lang === "fa" ? { fa: "اول تکه‌ها را به هم وصل کن!", en: "Join the pieces first!" } : undefined);
        return;
      }
      sharpen();
      return;
    }
    if (which === "tip" && centerOf(tipRef.current, bodyRef.current)) {
      join();
      return;
    }
    sfx.whoosh(); /* dropped somewhere neutral — no penalty */
  };

  const join = () => {
    setJoined(true);
    sfx.unlock();
    onProgress(0.5);
  };

  const sharpen = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setSharpening(true);
    sfx.boing();
    onProgress(0.85);
    timers.current.push(setTimeout(() => sfx.sparkle(), 800));
    timers.current.push(
      setTimeout(() => {
        setSharp(true);
        setSharpening(false);
        sfx.chime();
      }, 1200)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 1600));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onProgress(1);
        onSolved();
      }, 2300)
    );
  };

  /* pencil body (with attached tip once joined) */
  const bodyStyle: React.CSSProperties = {
    left: "14%",
    top: "62%",
    width: "44%",
    touchAction: "none",
    zIndex: dragging === "pencil" ? 50 : 30,
    cursor: "grab",
    filter: hintPulse > 0 && !solved && joined && !sharp ? "drop-shadow(0 0 12px #FFD154)" : undefined,
    transform: dragging === "pencil" ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
    transition: dragging === "pencil" ? "none" : "transform .25s ease",
    animation: sharpening ? "shake-hard .35s ease-in-out 3" : undefined,
  };
  const tipStyle: React.CSSProperties = {
    left: "66%",
    top: "80%",
    width: "22%",
    touchAction: "none",
    zIndex: dragging === "tip" ? 50 : 25,
    cursor: "grab",
    filter: hintPulse > 0 && !solved && !joined ? "drop-shadow(0 0 12px #FFD154)" : undefined,
    transform: dragging === "tip" ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
    transition: dragging === "tip" ? "none" : "transform .25s ease",
  };

  return (
    <Scene bg="linear-gradient(180deg,#FFF3D6 0%,#FBE3DC 100%)">
      {/* desk surface */}
      <svg viewBox="0 0 400 50" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "12%" }} aria-hidden>
        <rect width="400" height="50" fill="#D9CFC4" />
        <path d="M0 3 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* pencil body piece */}
      <div
        ref={bodyRef}
        role="button"
        aria-label={lang === "fa" ? "بدنهٔ مداد" : "pencil body"}
        onPointerDown={onDown("pencil")}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="absolute"
        style={bodyStyle}
      >
        <svg viewBox="0 0 220 44" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
          <rect x="2" y="8" width={joined ? 172 : 216} height="28" rx="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.2" style={{ transition: "all .3s ease" }} />
          <path d="M30 8 v28 M60 8 v28 M90 8 v28" stroke="#E8A81C" strokeWidth="2.4" />
          {joined && (
            <g>
              {/* wooden collar + graphite tip, drawn attached */}
              <path d="M174 8 L212 22 L174 36 Z" fill="#E8C99B" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
              <path d={sharp ? "M204 22 L216 22" : "M196 22 L212 22"} stroke="#3B2E5A" strokeWidth={sharp ? 5 : 6} strokeLinecap="round" style={{ transition: "all .3s ease" }} />
            </g>
          )}
        </svg>
      </div>

      {/* loose broken tip (until joined) */}
      {!joined && (
        <div
          ref={tipRef}
          role="button"
          aria-label={lang === "fa" ? "تکهٔ نوک مداد" : "pencil tip piece"}
          onPointerDown={onDown("tip")}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute"
          style={{ ...tipStyle, animation: dragging === "tip" ? undefined : "breathe 1.8s ease-in-out infinite" }}
        >
          <svg viewBox="0 0 90 44" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]">
            <rect x="2" y="8" width="44" height="28" rx="8" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.2" />
            <path d="M46 8 L84 22 L46 36 Z" fill="#E8C99B" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
            <path d="M78 22 L88 22" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
            {/* crack zigzag */}
            <path d="M46 8 l-4 7 l5 6 l-4 7 l3 8" fill="none" stroke="#3B2E5A" strokeWidth="2" opacity="0.5" />
          </svg>
        </div>
      )}

      {/* sharpener */}
      <div ref={sharpRef} className="absolute" style={{ right: "6%", top: "34%", width: "24%" }}>
        <svg viewBox="0 0 80 84" className="block w-full" style={{ filter: hintPulse > 0 && !solved && joined && !sharp ? "drop-shadow(0 0 12px #FFD154)" : undefined }}>
          <rect x="8" y="18" width="64" height="58" rx="14" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="8" y="18" width="64" height="16" rx="8" fill="#E86A80" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="40" cy="52" rx="14" ry="10" fill="#4A2E88" stroke="#3B2E5A" strokeWidth="3" />
          <ellipse cx="40" cy="50" rx="8" ry="5" fill="#33205E" />
          <path d="M40 46 l4 4 l-4 4 l-4 -4 Z" fill="#FAFAFA" opacity="0.7" />
        </svg>
      </div>

      {/* sparkles while sharpening */}
      {sharpening && (
        <svg viewBox="0 0 60 60" className="pointer-events-none absolute" style={{ right: "8%", top: "26%", width: "10%", zIndex: 35, animation: "pop-in .3s ease 2 both" }} aria-hidden>
          <path d="M30 6 L34 22 L50 18 L38 30 L50 42 L34 38 L30 54 L26 38 L10 42 L22 30 L10 18 L26 22 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
        </svg>
      )}

      {/* wood shavings after sharpening */}
      {sharp && (
        <svg viewBox="0 0 120 40" className="pointer-events-none absolute" style={{ right: "4%", bottom: "14%", width: "22%", zIndex: 20, animation: "pop-in .4s ease both" }} aria-hidden>
          <path d="M10 30 q8 -14 18 -2 q8 -12 18 -2 q8 -10 18 0 q10 -8 20 2" fill="#E8C99B" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )}

      {/* step chip */}
      {!done && (
        <div className="absolute left-1/2 z-30" style={{ top: "3%", transform: "translateX(-50%)" }}>
          <div className="rounded-full border-[3px] border-[#3B2E5A] bg-[#FAFAFA] px-4 py-1 text-sm font-black text-[#3B2E5A]" style={{ whiteSpace: "nowrap" }} role="status" aria-live="polite">
            {sharp
              ? lang === "fa"
                ? "مداد تیز شد!"
                : "Sharp and ready!"
              : joined
                ? lang === "fa"
                  ? "حالا داخل تراش بگذار"
                  : "Now put it in the sharpener"
                : lang === "fa"
                  ? "تکه‌ها را به هم وصل کن"
                  : "Join the two pieces"}
          </div>
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "10%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "مداد مثل نو شد!" : "Good as new!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 20}%`, top: "28%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
