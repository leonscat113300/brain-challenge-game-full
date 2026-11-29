"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 175 — The Ball Behind the Wall. DOCX: توپ به پشت دیوار افتاده  */
/* / چوب بلند را از کنار زمین بردار و توپ را بیرون بکش. A ball is      */
/* stuck behind the yard wall. Drag the long stick and drop it on the  */
/* ball: the stick pokes over the wall, the ball arcs back into the    */
/* yard and Reza catches it. Dropping the stick anywhere else is a     */
/* mistake and the stick returns to the ground.                        */
/* ------------------------------------------------------------------ */

function StickSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 150 26" className={`block ${className}`} style={style} aria-hidden>
      <rect x="4" y="8" width="142" height="10" rx="5" fill="#B57748" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-4 75 13)" />
      <path d="M10 10 q6 -3 12 0 M26 12 q6 -3 12 0 M44 10 q6 -3 12 0" stroke="#8C5A2B" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function BallSvg({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={`block ${className}`} style={style} aria-hidden>
      <circle cx="20" cy="20" r="16" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" />
      <path d="M40 22 L45 35 L59 35 L48 44 L52 58 L40 49 L28 58 L32 44 L21 35 L35 35 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2" strokeLinejoin="round" transform="translate(-20 -18) scale(0.85)" />
    </svg>
  );
}

export default function Level175({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [poking, setPoking] = useState(false);
  const [ballBack, setBallBack] = useState(false);
  const [caught, setCaught] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const ballZoneRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || poking || ballBack) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const s = stickRef.current?.getBoundingClientRect();
    const z = ballZoneRef.current?.getBoundingClientRect();
    const hit =
      s && z && s.left + s.width / 2 >= z.left - 14 && s.left + s.width / 2 <= z.right + 14 && s.top + s.height / 2 >= z.top - 14 && s.top + s.height / 2 <= z.bottom + 14;
    setDrag(null);
    if (hit) {
      poke();
    } else {
      sfx.fail();
      onMistake(lang === "fa" ? { fa: "چوب باید به توپِ پشت دیوار برسد!", en: "The stick has to reach the ball behind the wall!" } : undefined);
    }
  };

  const poke = () => {
    if (doneRef.current) return;
    setPoking(true);
    sfx.unlock();
    onProgress(0.55);
    timers.current.push(
      setTimeout(() => {
        setBallBack(true);
        sfx.boing();
        onProgress(0.85);
      }, 700)
    );
    timers.current.push(
      setTimeout(() => {
        setCaught(true);
        sfx.chime();
      }, 1500)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 2000));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2600)
    );
  };

  return (
    <Scene bg="linear-gradient(180deg,#DFF3E1 0%,#CBEAD0 100%)">
      {/* sun */}
      <svg viewBox="0 0 40 40" className="absolute" style={{ left: "8%", top: "5%", width: "10%" }} aria-hidden>
        <circle cx="20" cy="20" r="10" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2.6" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="20" y1="6" x2="20" y2="2" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 20 20)`} />
        ))}
      </svg>

      {/* ground */}
      <svg viewBox="0 0 400 46" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "11%" }} aria-hidden>
        <rect width="400" height="46" fill="#8BC34A" />
        <path d="M0 5 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.4" />
      </svg>

      {/* yard wall (right): ball is stuck behind its top edge */}
      <div className="absolute" style={{ right: "4%", top: "12%", width: "30%", height: "74%" }}>
        <svg viewBox="0 0 120 220" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
          <rect x="6" y="0" width="108" height="220" rx="10" fill="#E07A5F" stroke="#3B2E5A" strokeWidth="4" />
          {[30, 70, 110, 150, 190].map((y) => (
            <path key={y} d={`M10 ${y} h100`} stroke="#B85C44" strokeWidth="3" opacity="0.6" />
          ))}
          {[52, 92, 132, 172].map((y) => (
            <path key={y} d="M60 0 v24 M40 40 v28 M80 40 v28" stroke="#B85C44" strokeWidth="3" opacity="0.5" />
          ))}
        </svg>
        {/* ball peeking behind the top-left corner of the wall */}
        {!ballBack && (
          <div className="absolute" style={{ left: "-16%", top: "-6%", width: "34%" }} aria-hidden>
            <BallSvg className="w-full" />
          </div>
        )}
        {/* drop zone over the ball spot */}
        <div
          ref={ballZoneRef}
          className="absolute"
          style={{ left: "-24%", top: "-14%", width: "44%", height: "24%", borderRadius: "50%" }}
          aria-hidden
        />
        {/* poking stick + arcing ball on success */}
        {poking && (
          <div className="absolute" style={{ left: "-30%", top: "2%", width: "60%", transform: "rotate(24deg)" }} aria-hidden>
            <StickSvg className="w-full" />
          </div>
        )}
        {ballBack && !caught && (
          <div
            className="absolute z-40"
            style={{ left: "-160%", top: "-10%", width: "30%", animation: "ball-arc .8s ease-out forwards" }}
            aria-hidden
          >
            <style>{`@keyframes ball-arc { 0% { transform: translate(0,0) rotate(0deg); } 50% { transform: translate(-160px,-90px) rotate(180deg); } 100% { transform: translate(-300px,40px) rotate(360deg); } }`}</style>
            <BallSvg className="w-full" />
          </div>
        )}
      </div>

      {/* Reza waiting on the left */}
      <div className="absolute" style={{ left: "6%", bottom: "9%", width: "20%" }}>
        <svg viewBox="0 0 60 96" className="block w-full" aria-hidden>
          <rect x="20" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="33" y="62" width="7" height="24" rx="3.5" fill="#F2C094" stroke="#3B2E5A" strokeWidth="2.6" />
          <rect x="15" y="30" width="30" height="36" rx="12" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="18" r="13" fill="#F2C094" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M17 14 Q19 3 30 3 Q41 3 43 14 Q36 8 30 8 Q24 8 17 14 Z" fill="#3B2E5A" />
          {!caught ? (
            <>
              <path d="M25 20 q2 -3 5 0 M35 20 q2 -3 5 0" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M26 26 Q30 23 34 26" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="25" cy="19" r="2.4" fill="#3B2E5A" />
              <circle cx="35" cy="19" r="2.4" fill="#3B2E5A" />
              <path d="M24 25 Q30 32 36 25" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}
        </svg>
        {caught && (
          <div className="absolute" style={{ left: "62%", bottom: "6%", width: "42%", animation: "pop-in .4s ease both" }} aria-hidden>
            <BallSvg className="w-full" />
          </div>
        )}
        {/* thought bubble: ball behind wall */}
        {!poking && !caught && (
          <div className="absolute" style={{ right: "-14%", top: "-64%", width: "78%", animation: "bob 2.4s ease-in-out infinite" }} aria-hidden>
            <svg viewBox="0 0 60 46" className="block w-full">
              <ellipse cx="30" cy="20" rx="26" ry="18" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2.6" />
              <circle cx="14" cy="40" r="3" fill="#FFFFFF" stroke="#3B2E5A" strokeWidth="2" />
              <g transform="translate(16 8) scale(0.75)">
                <circle cx="20" cy="20" r="14" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3" />
              </g>
              <path d="M44 14 l6 6 M50 14 l-6 6" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        )}
      </div>

      {/* draggable long stick on the ground */}
      {!poking && (
        <div
          ref={stickRef}
          role="button"
          aria-label={lang === "fa" ? "چوب بلند" : "long stick"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            left: "26%",
            bottom: "6%",
            width: "34%",
            touchAction: "none",
            zIndex: drag ? 50 : 40,
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "breathe 2.2s ease-in-out infinite",
          }}
        >
          <StickSvg className="w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" />
        </div>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "توپ برگشت، دست رضا درد نکند!" : "The ball is back — nice reach!"}</span>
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
