"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 177 — Lights On! DOCX: همه چراغ‌های کلاس باید روشن شوند /      */
/* سیم قطع‌شده را وصل کن و کلید برق را بزن. A dark classroom: two wire  */
/* ends hang from the ceiling. Drag the red end onto the yellow end to */
/* fix the circuit, then press the green wall switch. Pressing the     */
/* switch before the wire is fixed makes the bulbs flicker once and    */
/* costs a mistake.                                                    */
/* ------------------------------------------------------------------ */

function Lamp({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 90 120" className="block w-full" aria-hidden>
      {/* cord from ceiling */}
      <line x1="45" y1="0" x2="45" y2="34" stroke="#3B2E5A" strokeWidth="4" />
      {/* shade */}
      <path d="M20 34 h50 L58 62 h-36 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
      {/* bulb */}
      <circle cx="45" cy="74" r="15" fill={lit ? "#FFD154" : "#D8D4E4"} stroke="#3B2E5A" strokeWidth="3.4" style={{ transition: "fill .4s ease" }} />
      <rect x="39" y="86" width="12" height="8" rx="3" fill="#B57748" stroke="#3B2E5A" strokeWidth="2.6" />
      {/* rays when lit */}
      {lit && (
        <g stroke="#E8A81C" strokeWidth="3" strokeLinecap="round">
          {[200, 240, 270, 300, 340].map((a) => (
            <line key={a} x1="45" y1="46" x2="45" y2="36" transform={`rotate(${a - 180 + 180} 45 74)`} />
          ))}
        </g>
      )}
      {lit && <circle cx="45" cy="74" r="20" fill="#FFD154" opacity="0.35" />}
    </svg>
  );
}

export default function Level177({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [connected, setConnected] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [lightsOn, setLightsOn] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const redRef = useRef<HTMLDivElement | null>(null);
  const yellowRef = useRef<HTMLDivElement | null>(null);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const onDown = (e: React.PointerEvent) => {
    if (solved || doneRef.current || connected || lightsOn) return;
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
    const a = redRef.current?.getBoundingClientRect();
    const b = yellowRef.current?.getBoundingClientRect();
    const hit =
      a && b && a.left + a.width / 2 >= b.left - 16 && a.left + a.width / 2 <= b.right + 16 && a.top + a.height / 2 >= b.top - 16 && a.top + a.height / 2 <= b.bottom + 16;
    setDrag(null);
    if (hit) {
      setConnected(true);
      sfx.unlock();
      onProgress(0.55);
    } else {
      sfx.fail();
      onMistake(lang === "fa" ? { fa: "سر سیم قرمز باید به سر زرد برسد!", en: "The red wire end must reach the yellow one!" } : undefined);
    }
  };

  const pressSwitch = () => {
    if (solved || doneRef.current || lightsOn) return;
    if (!connected) {
      sfx.fail();
      setFlicker(true);
      timers.current.push(setTimeout(() => setFlicker(false), 500));
      onMistake(lang === "fa" ? { fa: "برق وصل نیست! اول سیم را درست کن.", en: "No power yet! Fix the wire first." } : undefined);
      return;
    }
    doneRef.current = true;
    setLightsOn(true);
    sfx.chime();
    timers.current.push(setTimeout(() => sfx.sparkle(), 500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 850));
    timers.current.push(
      setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 1700)
    );
  };

  const dark = !lightsOn;

  return (
    <Scene bg={dark ? "linear-gradient(180deg,#5A5470 0%,#443E5C 100%)" : "linear-gradient(180deg,#FFF3D6 0%,#F6E3C9 100%)"} className="transition-all duration-700">
      {/* ceiling line */}
      <div className="absolute inset-x-0 top-0" style={{ height: "4%", background: dark ? "#3B3650" : "#B57748", transition: "background .7s ease" }} aria-hidden />

      {/* three lamps hanging from the ceiling */}
      {[14, 40, 66].map((left, i) => (
        <div key={left} className="absolute" style={{ left: `${left}%`, top: "4%", width: "16%", opacity: flicker ? 0.25 : 1, transition: "opacity .12s ease" }}>
          <Lamp lit={lightsOn || (flicker && i === 1)} />
        </div>
      ))}

      {/* broken wire: yellow socket end fixed on the ceiling cord of lamp 3 */}
      <div className="absolute" style={{ left: "64%", top: "30%", width: "16%" }}>
        <svg viewBox="0 0 60 90" className="block w-full" aria-hidden>
          <line x1="30" y1="0" x2="30" y2="30" stroke="#3B2E5A" strokeWidth="4" />
          <rect x="20" y="28" width="20" height="26" rx="6" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
          <circle cx="30" cy="41" r="4" fill="#3B2E5A" />
          <path d="M30 54 q8 12 0 24" fill="none" stroke="#3B2E5A" strokeWidth="3" />
        </svg>
        <div
          ref={yellowRef}
          className="absolute"
          style={{ left: "8%", top: "18%", width: "84%", height: "50%", borderRadius: 14 }}
          aria-hidden
        />
        {/* spark between the two ends until fixed */}
        {!connected && !drag && (
          <svg viewBox="0 0 40 40" className="absolute" style={{ left: "30%", top: "70%", width: "40%", animation: "breathe 1s ease-in-out infinite" }} aria-hidden>
            <path d="M20 4 L24 16 L34 14 L25 21 L34 30 L22 25 L20 36 L17 25 L6 30 L15 21 L6 15 L16 16 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="2" />
          </svg>
        )}
      </div>

      {/* draggable red wire end */}
      {!connected && (
        <div
          ref={redRef}
          role="button"
          aria-label={lang === "fa" ? "سر سیم قرمز" : "red wire end"}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className="absolute cursor-grab"
          style={{
            left: "34%",
            top: "42%",
            width: "13%",
            touchAction: "none",
            zIndex: drag ? 50 : 40,
            transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
            transition: drag ? "none" : "transform .25s ease",
            animation: drag ? undefined : "bob 2s ease-in-out infinite",
            filter: hintPulse > 0 && !solved ? "drop-shadow(0 0 12px #FFD154)" : undefined,
          }}
        >
          <svg viewBox="0 0 50 70" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.3)]" aria-hidden>
            <path d="M25 0 q-10 18 0 34" fill="none" stroke="#B02E44" strokeWidth="5" />
            <rect x="14" y="32" width="22" height="26" rx="7" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="3" />
            <path d="M20 44 h10 M25 40 v8" stroke="#FAFAFA" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M20 58 q-6 8 0 12 M30 58 q6 8 0 12" fill="none" stroke="#B02E44" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* wall power switch */}
      <button
        onClick={pressSwitch}
        disabled={solved}
        aria-label={lang === "fa" ? "کلید برق" : "power switch"}
        className="btn-chunky border-[3px] border-[#3B2E5A] bg-white px-3 py-3"
        style={{ position: "absolute", left: "8%", bottom: "10%", width: "20%" }}
      >
        <span className="flex items-center justify-center gap-1.5">
          <span className="grid h-10 w-10 place-items-center rounded-full border-[3px] border-[#3B2E5A]" style={{ background: lightsOn ? "#4CAF50" : "#C9C3D8", transition: "background .4s ease" }}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              <path d="M12 3 v8" stroke={lightsOn ? "#fff" : "#3B2E5A"} strokeWidth="3" strokeLinecap="round" />
              <path d="M7 8 a6.5 6.5 0 1 0 10 0" fill="none" stroke={lightsOn ? "#fff" : "#3B2E5A"} strokeWidth="3" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-[11px] font-black text-[#3B2E5A]">{lang === "fa" ? "کلید برق" : "POWER"}</span>
        </span>
      </button>

      {/* helper caption while dark */}
      {dark && !done && (
        <p className="absolute w-full text-center text-xs font-bold" style={{ bottom: "2.5%", color: "#C9C3D8" }} aria-hidden>
          {lang === "fa" ? "چراغ‌ها خاموش‌اند…" : "The lamps are off…"}
        </p>
      )}

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "3%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کلاس روشن شد!" : "The classroom lights up!"}</span>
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
