"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 163 — The Locked Classroom Door. DOCX: دانش‌آموز می‌خواهد از  */
/* کلاس بیرون برود؛ در قفل شده! / کلید را از روی میز معلم بردار و روی  */
/* قفل بکش. Drag the golden key from the teacher's desk onto the      */
/* padlock: the shackle pops open, the door swings and the student     */
/* runs out. Dropping elsewhere returns the key; tapping the door or   */
/* lock without the key shakes it (mistake).                           */
/* ------------------------------------------------------------------ */

export default function Level163({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [hasKey, setHasKey] = useState(false);
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number } | null>(null);
  const [doorShake, setDoorShake] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const keyRef = useRef<HTMLDivElement | null>(null);
  const lockRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const shakeDoor = () => {
    sfx.pop();
    setDoorShake(true);
    timers.current.push(setTimeout(() => setDoorShake(false), 480));
  };

  /* tapping the door/lock without holding the key is a clear wrong attempt */
  const tapDoor = () => {
    if (solved || doneRef.current || unlocked) return;
    if (!hasKey && !dragDelta) {
      shakeDoor();
      onMistake(lang === "fa" ? { fa: "در قفل است؛ اول کلید را بردار!", en: "The door is locked; grab the key first!" } : undefined);
    }
  };

  const onKeyDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || unlocked) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDragDelta({ dx: 0, dy: 0 });
    if (!hasKey) {
      setHasKey(true);
      sfx.pop();
      onProgress(0.35);
    }
  };
  const onKeyMove = (e: React.PointerEvent) => {
    if (!dragDelta) return;
    setDragDelta({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onKeyUp = () => {
    if (!dragDelta) return;
    /* rects include the live CSS transform, so the visual position is tested */
    const k = keyRef.current?.getBoundingClientRect();
    const l = lockRef.current?.getBoundingClientRect();
    const hit =
      k && l && k.left + k.width / 2 >= l.left - 16 && k.left + k.width / 2 <= l.right + 16 && k.top + k.height / 2 >= l.top - 16 && k.top + k.height / 2 <= l.bottom + 16;
    setDragDelta(null);
    if (hit) {
      unlockDoor();
    } else {
      /* key returns to the desk — gentle, no penalty */
      sfx.whoosh();
    }
  };

  const unlockDoor = () => {
    if (doneRef.current) return;
    setUnlocked(true);
    sfx.unlock();
    onProgress(0.75);
    timers.current.push(
      setTimeout(() => {
        setDoorOpen(true);
        sfx.whoosh();
      }, 420)
    );
    timers.current.push(setTimeout(() => sfx.sparkle(), 900));
    timers.current.push(setTimeout(() => sfx.fanfare(), 1150));
    timers.current.push(
      setTimeout(() => {
        doneRef.current = true;
        setDone(true);
        onProgress(1);
        onSolved();
      }, 1900)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#FBE3DC 0%,#F6D9CF 100%)">
      {/* classroom floor */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "13%" }} aria-hidden>
        <rect x="0" y="0" width="400" height="60" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3.4" opacity="0.45" />
      </svg>

      {/* door frame + door */}
      <div className="absolute" style={{ right: "6%", top: "8%", width: "36%", bottom: "11%", animation: doorShake ? "shake-hard .45s ease-in-out" : undefined }}>
        <div className="absolute inset-0 rounded-t-[26px] border-[6px] border-b-0 border-[#8C5A2B] bg-[#A97142]" />
        {/* doorway behind (sunny hallway) */}
        <div
          className="absolute inset-x-[12%] bottom-0 top-[7%] overflow-hidden rounded-t-[18px] bg-[#FFF3D6]"
          style={{ opacity: doorOpen ? 1 : 0, transition: "opacity .5s ease" }}
        >
          <svg viewBox="0 0 120 220" className="absolute inset-0 block h-full w-full" aria-hidden>
            <rect x="0" y="0" width="120" height="220" fill="#FFEFC9" />
            <rect x="0" y="170" width="120" height="50" fill="#9FE3B0" />
            <circle cx="90" cy="40" r="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            {/* happy student running out */}
            <g style={{ animation: doorOpen ? "slide-up .6s .15s ease-out both" : undefined }}>
              <circle cx="58" cy="130" r="17" fill="#FFD9B3" stroke="#3B2E5A" strokeWidth="3" />
              <path d="M43 126 Q46 110 58 110 Q70 110 73 126 Q64 118 58 119 Q52 118 43 126 Z" fill="#8C5A2B" />
              <circle cx="53" cy="130" r="2.6" fill="#3B2E5A" />
              <circle cx="63" cy="130" r="2.6" fill="#3B2E5A" />
              <path d="M52 137 Q58 142 64 137" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="45" y="147" width="26" height="28" rx="10" fill="#1EC8CF" stroke="#3B2E5A" strokeWidth="3" />
            </g>
          </svg>
        </div>
        {/* door panel */}
        <div
          className="absolute inset-x-[12%] bottom-0 top-[7%] overflow-hidden rounded-t-[18px] border-[5px] border-[#3B2E5A]"
          role="button"
          aria-label={lang === "fa" ? "در کلاس" : "classroom door"}
          onClick={tapDoor}
          style={{
            background: "linear-gradient(180deg,#C98A5B 0%,#B57748 100%)",
            transform: doorOpen ? "translateX(88%)" : "translateX(0)",
            transformOrigin: "left center",
            transition: "transform .8s cubic-bezier(.5,0,.3,1.1)",
            zIndex: 10,
          }}
        >
          <svg viewBox="0 0 120 220" className="absolute inset-0 block h-full w-full" aria-hidden>
            <rect x="14" y="16" width="92" height="72" rx="10" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
            <rect x="14" y="104" width="92" height="72" rx="10" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          </svg>
          {/* padlock (drop target) */}
          <div ref={lockRef} className="absolute" style={{ left: "18%", top: "44%", width: "34%", zIndex: 15 }} onClick={tapDoor}>
            <svg viewBox="0 0 60 74" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]">
              {/* shackle */}
              <path
                d={unlocked ? "M16 34 v-14 a14 14 0 0 1 28 0 v4" : "M16 34 v-14 a14 14 0 0 1 28 0 v14"}
                fill="none"
                stroke="#8B84A3"
                strokeWidth="7"
                strokeLinecap="round"
                style={{ transition: "all .3s ease" }}
              />
              <rect x="8" y="32" width="44" height="36" rx="9" fill={unlocked ? "#FFD154" : "#E8A81C"} stroke="#3B2E5A" strokeWidth="3.6" style={{ transition: "fill .3s ease" }} />
              <circle cx="30" cy="46" r="4.6" fill="#3B2E5A" />
              <path d={unlocked ? "M30 50 l6 9" : "M30 50 v10"} stroke="#3B2E5A" strokeWidth="4" strokeLinecap="round" style={{ transition: "all .3s ease" }} />
            </svg>
          </div>
        </div>
      </div>

      {/* teacher's desk with the golden key */}
      <div className="absolute" style={{ left: "4%", top: "52%", width: "44%" }}>
        <svg viewBox="0 0 200 110" className="block w-full" aria-hidden>
          <rect x="8" y="38" width="184" height="14" rx="7" fill="#A97142" stroke="#3B2E5A" strokeWidth="3.4" />
          <rect x="26" y="52" width="42" height="42" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          <rect x="132" y="52" width="42" height="42" rx="6" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="47" cy="72" r="3" fill="#3B2E5A" />
          <circle cx="153" cy="72" r="3" fill="#3B2E5A" />
          {/* apple decoration */}
          <circle cx="168" cy="26" r="13" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M168 13 q2 -6 7 -8" fill="none" stroke="#8C5A2B" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {/* draggable golden key */}
        <div
          ref={keyRef}
          role="button"
          aria-label={lang === "fa" ? "کلید طلایی" : "golden key"}
          onPointerDown={onKeyDown}
          onPointerMove={onKeyMove}
          onPointerUp={onKeyUp}
          onPointerCancel={onKeyUp}
          className="absolute cursor-grab"
          style={{
            left: "26%",
            top: "-16%",
            width: "30%",
            touchAction: "none",
            zIndex: dragDelta ? 50 : 40,
            filter: hintPulse > 0 && !solved && !unlocked ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            transform: dragDelta ? `translate(${dragDelta.dx}px, ${dragDelta.dy}px)` : undefined,
            transition: dragDelta ? "none" : "transform .25s ease",
            animation: !hasKey && !dragDelta ? "bob 2.4s ease-in-out infinite" : undefined,
          }}
        >
          <svg viewBox="0 0 70 40" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]">
            <circle cx="16" cy="20" r="12" fill="none" stroke="#FFD154" strokeWidth="7" />
            <circle cx="16" cy="20" r="12" fill="none" stroke="#3B2E5A" strokeWidth="2.4" opacity="0.35" />
            <path d="M28 20 h32" stroke="#FFD154" strokeWidth="7" strokeLinecap="round" />
            <path d="M28 20 h32" stroke="#3B2E5A" strokeWidth="1.6" strokeLinecap="round" opacity="0.3" />
            <path d="M52 20 v8 M60 20 v10" stroke="#FFD154" strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "5%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "در باز شد! فرار موفق" : "The door is open! Free at last"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${20 + i * 18}%`, top: "24%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FF6B81", "#FFD154", "#1EC8CF", "#8BC34A"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
