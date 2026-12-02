"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 327 — The Alien Translator. DOCX: موجود فضایی نمی‌تواند صدای  */
/* زمین را بشنود. / دستگاه مترجم را به بلندگوی سفینه وصل کن. (ترکیب    */
/* اشیا) One cable with TWO independent plugs. Drag plug A and plug B  */
/* freely; release near the translator's OUT socket and the ship       */
/* speaker's IN socket to complete the circuit. The alien antenna orb  */
/* is a decoy socket — plugging into it = mistake (static burst). Both */
/* real sockets occupied → notes flow, the alien hears Earth → win.    */
/* Differs from L259/L261/L270/L284/L301 (single-connector drags): two */
/* endpoints of ONE cable must each find their own home, with a trap.  */
/* ------------------------------------------------------------------ */

const VW = 900;
const VH = 560;
const SOCK_T = { x: 210, y: 402 }; // translator OUT
const SOCK_S = { x: 690, y: 352 }; // speaker IN
const SOCK_D = { x: 450, y: 208 }; // decoy orb
const START_A = { x: 380, y: 470 };
const START_B = { x: 520, y: 470 };

type Plug = "A" | "B";

export default function Level327({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [pos, setPos] = useState<Record<Plug, { x: number; y: number }>>({ A: START_A, B: START_B });
  const [plugged, setPlugged] = useState<Record<Plug, string | null>>({ A: null, B: null });
  const [dragging, setDragging] = useState<Plug | null>(null);
  const [badFlash, setBadFlash] = useState(false);
  const [done, setDone] = useState(false);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef(pos);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toLocal = (e: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: ((e.clientX - rect.left) / rect.width) * VW, y: ((e.clientY - rect.top) / rect.height) * VH };
  };

  const bothDone = (state: Record<Plug, string | null>) => state.A === "T" && state.B === "S" || state.A === "S" && state.B === "T";

  const finishIf = (state: Record<Plug, string | null>) => {
    if (bothDone(state) && !doneRef.current) {
      doneRef.current = true;
      sfx.unlock();
      timers.current.push(setTimeout(() => sfx.sparkle(), 400));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1000));
      timers.current.push(
        setTimeout(() => {
          onProgress(1);
          setDone(true);
          onSolved();
        }, 1700)
      );
    }
  };

  const onDown = (e: React.PointerEvent, plug: Plug) => {
    if (solved || doneRef.current || plugged[plug]) return;
    setDragging(plug);
    sfx.tick();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragging || solved || doneRef.current) return;
    const p = toLocal(e);
    if (!p) return;
    setPos((s) => ({ ...s, [dragging]: p }));
    const st = { ...plugged, [dragging]: null };
    const n = Object.values(st).filter(Boolean).length;
    onProgress(Math.min(0.9, n / 2 + 0.1));
  };

  const onUp = () => {
    if (!dragging || solved || doneRef.current) return;
    const plug = dragging;
    const p = posRef.current[plug];
    const otherKey = plug === "A" ? "B" : "A";
    const near = (s: { x: number; y: number }, r = 52) => Math.hypot(p.x - s.x, p.y - s.y) < r;
    const takenBy = (k: string) => plugged[otherKey] === k;

    if (near(SOCK_T) && !takenBy("T")) {
      const st = { ...plugged, [plug]: "T" };
      setPlugged(st);
      setPos((s) => ({ ...s, [plug]: SOCK_T }));
      sfx.pop();
      finishIf(st);
    } else if (near(SOCK_S) && !takenBy("S")) {
      const st = { ...plugged, [plug]: "S" };
      setPlugged(st);
      setPos((s) => ({ ...s, [plug]: SOCK_S }));
      sfx.pop();
      finishIf(st);
    } else if (near(SOCK_D)) {
      sfx.fail();
      onMistake({
        fa: "گوی بیگانه‌ها سیگنال را قفل می‌کند؛ وصلش نکن!",
        en: "The alien orb hijacks the signal; don't plug it!",
      });
      setBadFlash(true);
      timers.current.push(setTimeout(() => setBadFlash(false), 460));
      setPos((s) => ({ ...s, [plug]: plug === "A" ? START_A : START_B }));
    } else {
      sfx.whoosh();
      setPos((s) => ({ ...s, [plug]: plug === "A" ? START_A : START_B }));
    }
    setDragging(null);
  };

  const plugPos = (plug: Plug) => (plugged[plug] === "T" ? SOCK_T : plugged[plug] === "S" ? SOCK_S : pos[plug]);
  const pa = plugPos("A");
  const pb = plugPos("B");
  const hl = hintPulse > 0 && !solved && !done;
  const circuit = (plugged.A === "T" && plugged.B === "S") || (plugged.A === "S" && plugged.B === "T");

  return (
    <Scene bg="linear-gradient(180deg,#12101E 0%,#241F38 55%,#151226 100%)">
      {/* ambient stars */}
      {[
        { l: "6%", t: "6%" }, { l: "25%", t: "4%" }, { l: "60%", t: "5%" }, { l: "88%", t: "9%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.4%", opacity: 0.6, animation: `breathe ${1.3 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      <div
        ref={fieldRef}
        className="absolute"
        style={{ left: "2%", right: "2%", top: "3%", bottom: "12%", touchAction: "none" }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {/* alien in helmet watching */}
          <g transform="translate(120 130)">
            <circle cx="0" cy="0" r="44" fill="#B7E4F0" opacity="0.28" stroke="#8BC6D6" strokeWidth="4" />
            <path d="M -22 8 Q -26 -26 0 -30 Q 26 -26 22 8 Q 12 22 0 22 Q -12 22 -22 8 Z" fill="#7FCB8F" stroke="#4E9E60" strokeWidth="4" />
            <circle cx="-9" cy="-4" r="6" fill="#1B3A1E" />
            <circle cx="9" cy="-4" r="6" fill="#1B3A1E" />
            <path d="M -6 8 q 6 6 12 0" fill="none" stroke="#1B3A1E" strokeWidth="4" strokeLinecap="round" />
            {/* ear that wants to hear */}
            <path d="M 22 -6 q 16 -4 12 10" fill="none" stroke="#4E9E60" strokeWidth="5" strokeLinecap="round" style={{ filter: circuit ? "drop-shadow(0 0 8px #A5D6A7)" : undefined }} />
          </g>

          {/* decoy orb + trap socket */}
          <g>
            <circle cx="450" cy="130" r="46" fill="#7E57C2" stroke="#5E3F9E" strokeWidth="5" opacity="0.9" style={{ animation: "breathe 1.6s ease-in-out infinite" }} />
            <circle cx="436" cy="118" r="10" fill="#B39DDB" />
            <circle cx="462" cy="142" r="6" fill="#B39DDB" />
            <line x1="450" y1="176" x2="450" y2="196" stroke="#5E3F9E" strokeWidth="5" />
            <circle cx={SOCK_D.x} cy={SOCK_D.y} r="17" fill="#3A2E52" stroke="#B39DDB" strokeWidth="4" strokeDasharray="5 4" />
            <text x="450" y="256" textAnchor="middle" fontSize="17" fontWeight="900" fill="#B39DDB">{fa ? "آنتن بیگانه‌ها" : "alien antenna"}</text>
          </g>

          {/* translator device */}
          <g>
            <rect x="120" y="270" width="180" height="104" rx="16" fill="#4A5A6A" stroke="#32414E" strokeWidth="5" />
            <rect x="140" y="288" width="70" height="34" rx="8" fill="#18202B" />
            <text x="175" y="312" textAnchor="middle" fontSize="17" fontWeight="900" fill="#7FCB8F">Earth→❯</text>
            <circle cx="266" cy="306" r="12" fill="#FFB74D" stroke="#C9A227" strokeWidth="3" style={{ animation: "breathe 1.4s ease-in-out infinite" }} />
            <line x1={SOCK_T.x} y1="374" x2={SOCK_T.x} y2={SOCK_T.y - 16} stroke="#32414E" strokeWidth="6" />
            <circle cx={SOCK_T.x} cy={SOCK_T.y} r="17" fill="#1E2833" stroke={hl ? "#FFD154" : "#7FCB8F"} strokeWidth="5" strokeDasharray={plugged.A !== "T" && plugged.B !== "T" ? "6 4" : undefined} />
            <text x="210" y="446" textAnchor="middle" fontSize="17" fontWeight="900" fill="#B0BEC5">{fa ? "مترجم" : "translator"}</text>
          </g>

          {/* speaker */}
          <g>
            <rect x="630" y="240" width="130" height="90" rx="14" fill="#6D5B44" stroke="#4E4132" strokeWidth="5" />
            <circle cx="665" cy="285" r="20" fill="#3E3123" stroke="#8A7458" strokeWidth="4" />
            <circle cx="712" cy="285" r="12" fill="#3E3123" stroke="#8A7458" strokeWidth="4" />
            <line x1={SOCK_S.x} y1="330" x2={SOCK_S.x} y2={SOCK_S.y - 16} stroke="#4E4132" strokeWidth="6" />
            <circle cx={SOCK_S.x} cy={SOCK_S.y} r="17" fill="#2B2118" stroke={hl ? "#FFD154" : "#FFD154"} strokeWidth="5" strokeDasharray={plugged.A !== "S" && plugged.B !== "S" ? "6 4" : undefined} />
            <text x="695" y="396" textAnchor="middle" fontSize="17" fontWeight="900" fill="#E8DCCE">{fa ? "بلندگوی سفینه" : "ship speaker"}</text>
          </g>

          {/* the cable (drawn between plugs) */}
          <path
            d={`M ${pa.x} ${pa.y} Q ${(pa.x + pb.x) / 2} ${Math.max(pa.y, pb.y) + 60} ${pb.x} ${pb.y}`}
            fill="none"
            stroke={circuit ? "#7FCB8F" : "#B08D57"}
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.95"
          />

          {/* music notes when complete */}
          {circuit && !done && (
            <g>
              {[
                { x: 700, y: 220, d: "0s" }, { x: 660, y: 190, d: ".3s" }, { x: 730, y: 170, d: ".6s" },
              ].map((n, i) => (
                <text key={i} x={n.x} y={n.y} fontSize="26" fill="#FFD154" fontWeight="900" style={{ animation: `float-up 1.6s ${n.d} ease-out infinite` }}>
                  ♪
                </text>
              ))}
            </g>
          )}

          {/* plugs */}
          {(["A", "B"] as Plug[]).map((plug) => {
            const p = plugPos(plug);
            const locked = plugged[plug] !== null;
            return (
              <g
                key={plug}
                onPointerDown={(e) => onDown(e, plug)}
                style={{ cursor: locked ? "default" : "grab", filter: dragging === plug || (!locked && hl) ? "drop-shadow(0 0 12px #FFD154)" : undefined }}
              >
                <rect x={p.x - 20} y={p.y - 14} width="40" height="28" rx="8" fill={plug === "A" ? "#EF9A9A" : "#90CAF9"} stroke="#37474F" strokeWidth="4" />
                <rect x={p.x - 6} y={p.y + 12} width="12" height="14" rx="3" fill="#B0BEC5" />
                <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize="15" fontWeight="900" fill="#37474F">{plug}</text>
              </g>
            );
          })}

          {badFlash && <rect x="0" y="0" width={VW} height={VH} fill="#EF5350" opacity="0.18" />}
        </svg>
      </div>

      {/* caption */}
      <div className="absolute" style={{ left: "10%", bottom: "2.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "موجود فضایی صدای زمین را شنید!" : "The alien hears Earth now!"
            : fa ? "دوشاخه‌ها را به مترجم و بلندگو بزن؛ گوی بنفش تله است!" : "Plug both ends: translator + speaker; the purple orb is a trap!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "ترجمه پخش شد!" : "Translation on air!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#B3E5FC", "#7FCB8F", "#F7B2CC"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
