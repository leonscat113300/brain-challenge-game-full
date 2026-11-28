"use client";

import { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 173 — Line Up by Height. DOCX: سه دانش‌آموز باید در صف         */
/* بایستند / آن‌ها را از کوتاه‌ترین تا بلندترین مرتب کن. Three steps    */
/* form a line (small on the right, big on the left) and three kids    */
/* are scattered above. Drag each kid onto the step that matches       */
/* their height: red boy (short) → smallest step, teal girl (middle)   */
/* → middle step, green boy (tall) → tallest step. Dropping a kid on   */
/* a step that does not match their height is a mistake.               */
/* ------------------------------------------------------------------ */

type KidId = "red" | "teal" | "green";

/** which step (0 = smallest/right … 2 = tallest/left) each kid belongs to */
const STEP_OF: Record<KidId, number> = { red: 0, teal: 1, green: 2 };

const KIDS: { id: KidId; shirt: string; hair: string; skin: string; girl: boolean; w: number; home: { left: string; top: string } }[] = [
  { id: "red", shirt: "#FF6B81", hair: "#4A2E88", skin: "#FFD9B3", girl: false, w: 12, home: { left: "10%", top: "10%" } },
  { id: "teal", shirt: "#1EC8CF", hair: "#8C5A2B", skin: "#FFD9B3", girl: true, w: 14, home: { left: "43%", top: "6%" } },
  { id: "green", shirt: "#4CAF50", hair: "#3B2E5A", skin: "#F2C094", girl: false, w: 16, home: { left: "72%", top: "8%" } },
];

/** standing spot on each step: left % and bottom % inside the scene */
const STEP_SPOTS = [
  { left: "72%", bottom: "17%" },
  { left: "43%", bottom: "27%" },
  { left: "13%", bottom: "37%" },
];

function KidSvg({ kid }: { kid: (typeof KIDS)[number] }) {
  const stroke = "#3B2E5A";
  return (
    <svg viewBox="0 0 60 96" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.25)]" aria-hidden>
      {/* legs */}
      <rect x="20" y="62" width="7" height="24" rx="3.5" fill={kid.skin} stroke={stroke} strokeWidth="2.6" />
      <rect x="33" y="62" width="7" height="24" rx="3.5" fill={kid.skin} stroke={stroke} strokeWidth="2.6" />
      {/* shoes */}
      <rect x="16" y="84" width="14" height="8" rx="4" fill={stroke} stroke={stroke} strokeWidth="2" />
      <rect x="31" y="84" width="14" height="8" rx="4" fill={stroke} stroke={stroke} strokeWidth="2" />
      {/* body */}
      {kid.girl ? (
        <path d="M30 30 L46 68 Q30 74 14 68 Z" fill={kid.shirt} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <rect x="15" y="30" width="30" height="36" rx="12" fill={kid.shirt} stroke={stroke} strokeWidth="3" />
      )}
      {/* arms */}
      <rect x="7" y="34" width="7" height="24" rx="3.5" fill={kid.skin} stroke={stroke} strokeWidth="2.4" />
      <rect x="46" y="34" width="7" height="24" rx="3.5" fill={kid.skin} stroke={stroke} strokeWidth="2.4" />
      {/* head */}
      <circle cx="30" cy="18" r="13" fill={kid.skin} stroke={stroke} strokeWidth="3" />
      <path d="M17 14 Q19 3 30 3 Q41 3 43 14 Q36 8 30 8 Q24 8 17 14 Z" fill={kid.hair} />
      {kid.girl && <circle cx="17" cy="16" r="4.5" fill={kid.hair} />}
      {kid.girl && <circle cx="43" cy="16" r="4.5" fill={kid.hair} />}
      {/* happy face */}
      <circle cx="25" cy="18" r="2.4" fill={stroke} />
      <circle cx="35" cy="18" r="2.4" fill={stroke} />
      <path d="M25 24 Q30 28 35 24" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default function Level173({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [placed, setPlaced] = useState<Record<KidId, boolean>>({ red: false, teal: false, green: false });
  const [drag, setDrag] = useState<{ id: KidId; dx: number; dy: number } | null>(null);
  const [shakeStep, setShakeStep] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const dragRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const start = useRef({ px: 0, py: 0 });
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const kidOf = (id: KidId) => KIDS.find((k) => k.id === id)!;

  const onDown = (e: React.PointerEvent, id: KidId) => {
    if (solved || doneRef.current || placed[id]) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY };
    setDrag({ id, dx: 0, dy: 0 });
    sfx.pop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ id: drag.id, dx: e.clientX - start.current.px, dy: e.clientY - start.current.py });
  };
  const onUp = () => {
    if (!drag) return;
    const kid = kidOf(drag.id);
    const rect = dragRef.current?.getBoundingClientRect();
    let hitStep = -1;
    stepRefs.current.forEach((z, i) => {
      const r = z?.getBoundingClientRect();
      if (rect && r && rect.left + rect.width / 2 >= r.left && rect.left + rect.width / 2 <= r.right && rect.top + rect.height / 2 >= r.top && rect.top + rect.height / 2 <= r.bottom) {
        hitStep = i;
      }
    });
    setDrag(null);
    if (hitStep === STEP_OF[kid.id]) {
      const next = { ...placed, [kid.id]: true };
      setPlaced(next);
      sfx.unlock();
      const count = Object.values(next).filter(Boolean).length;
      onProgress(count / 3);
      if (count === 3) {
        timers.current.push(setTimeout(() => sfx.sparkle(), 500));
        timers.current.push(setTimeout(() => sfx.fanfare(), 800));
        timers.current.push(
          setTimeout(() => {
            setDone(true);
            onSolved();
          }, 1600)
        );
      }
    } else if (hitStep >= 0) {
      sfx.fail();
      setShakeStep(hitStep);
      timers.current.push(setTimeout(() => setShakeStep(null), 450));
      onMistake(lang === "fa" ? { fa: "قدش با این پله جور نیست!", en: "This step does not match the height!" } : undefined);
    }
  };

  /* pulse the kid who belongs on the lowest still-empty step */
  const nextStep = !placed.red ? 0 : !placed.teal ? 1 : 2;
  const pulseId: KidId | null = Object.keys(STEP_OF).find((k) => STEP_OF[k as KidId] === nextStep && !placed[k as KidId]) as KidId | null;

  return (
    <Scene bg="linear-gradient(180deg,#EFE3F7 0%,#E2D5F0 100%)">
      {/* floor */}
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "8%" }} aria-hidden>
        <rect width="400" height="40" fill="#D9CFC4" />
        <path d="M0 4 h400" stroke="#3B2E5A" strokeWidth="3" opacity="0.35" />
      </svg>

      {/* three steps of the line: smallest on the right, tallest on the left */}
      <svg viewBox="0 0 400 150" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full" style={{ height: "44%" }} aria-hidden>
        <rect x="266" y="106" width="104" height="44" rx="8" fill="#C9B6E8" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="148" y="76" width="104" height="74" rx="8" fill="#B49BE0" stroke="#3B2E5A" strokeWidth="3.4" />
        <rect x="30" y="46" width="104" height="104" rx="8" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3.4" />
        <text x="318" y="134" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
          ۱
        </text>
        <text x="200" y="118" textAnchor="middle" fontSize="20" fontWeight="900" fill="#3B2E5A">
          ۲
        </text>
        <text x="82" y="102" textAnchor="middle" fontSize="20" fontWeight="900" fill="#FAFAFA">
          ۳
        </text>
      </svg>

      {/* drop zones over each step (step 1 is the rightmost) */}
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          ref={(el) => {
            stepRefs.current[i] = el;
          }}
          className="absolute"
          style={{
            left: `${66 - i * 29}%`,
            bottom: `${16 + i * 10}%`,
            width: "27%",
            height: "26%",
            borderRadius: 16,
            animation: shakeStep === i ? "shake-hard .4s ease-in-out" : undefined,
          }}
          aria-hidden
        />
      ))}

      {/* kids: scattered above until placed on their matching step */}
      {KIDS.map((kid) => {
        const isPlaced = placed[kid.id];
        const spot = STEP_SPOTS[STEP_OF[kid.id]];
        const dragging = drag?.id === kid.id;
        return (
          <div
            key={kid.id}
            ref={dragging ? dragRef : undefined}
            role="button"
            aria-label={lang === "fa" ? "دانش‌آموز" : "student"}
            onPointerDown={(e) => onDown(e, kid.id)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="absolute cursor-grab"
            style={{
              left: isPlaced ? spot.left : kid.home.left,
              top: isPlaced ? undefined : kid.home.top,
              bottom: isPlaced ? spot.bottom : undefined,
              width: `${kid.w}%`,
              touchAction: "none",
              zIndex: dragging ? 50 : isPlaced ? 30 : 20,
              filter: hintPulse > 0 && !solved && pulseId === kid.id ? "drop-shadow(0 0 12px #FFD154)" : undefined,
              transform: dragging ? `translate(${drag!.dx}px, ${drag!.dy}px)` : undefined,
              transition: dragging ? "none" : "left .3s ease, top .3s ease, bottom .3s ease",
              animation: isPlaced && !dragging ? "pop-in .35s ease both" : dragging ? undefined : "bob 2.4s ease-in-out infinite",
            }}
          >
            <KidSvg kid={kid} />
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
            <span className="text-sm font-black">{lang === "fa" ? "صف از کوتاه به بلند مرتب شد!" : "The line is sorted by height!"}</span>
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
