"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 385 — The Mirror Fairy. DOCX: «پری داخل آینه گیر افتاده است.»  */
/* / راه‌حل: «آینه را بچرخان تا نور ماه به آن بتابد و راه خروج باز       */
/* شود.» Mechanic: Mirror Rotation Moonbeam Catch (medium). Night      */
/* room: window top-left with crescent moon, a soft yellow-white       */
/* moonbeam band angling toward a standing oval mirror (gold frame)    */
/* center-right; a tiny sad fairy with crown is pressed against the    */
/* INSIDE of the glass with a «کمک!/Help!» bubble. A round gold knob   */
/* at the mirror base (plus the mirror body itself) DRAGS left/right   */
/* to rotate the mirror smoothly, clamped -50°..+50°. When the angle   */
/* comes within 15° of the hidden target (-18°) the beam edge glows    */
/* faint and onProgress(0.5) fires once; within 7° the beam CONNECTS:  */
/* it brightens, a reflected beam shoots to the crystal gate on the    */
/* left, the gate glows open, the fairy flies out along the beam with  */
/* a sparkle trail (sfx.fanfare) → onSolved(). Tapping the fairy is a  */
/* rate-limited mistake. Differs from L380/L386 point-to-point drops:  */
/* this is one CONTINUOUS analog rotation knob. hintPulse glows the    */
/* knob.                                                               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 4px rgba(0,0,0,.5)" };

const TARGET = -18;
const CLAMP = 50;
const ALIGNED_DEG = 7;
const NEAR_DEG = 15;
const KNOB_K = 0.22;
const MIRROR_K = 0.3;
const MIRROR = { x: 620, y: 238 };
const DOOR = { x: 190, y: 296 };
const clampA = (a: number) => Math.max(-CLAMP, Math.min(CLAMP, a));
const TRAIL = [0.2, 0.4, 0.6, 0.8].map((t) => ({
  x: MIRROR.x + (DOOR.x - MIRROR.x) * t,
  y: MIRROR.y + (DOOR.y - MIRROR.y) * t,
}));

export default function Level385({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [angleState, setAngleState] = useState(26);
  const [dragBase, setDragBase] = useState<{ angle: number; k: number } | null>(null);
  const [fly, setFly] = useState(false);
  const [flyGo, setFlyGo] = useState(false);
  const [done, setDone] = useState(false);
  const nearRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* continuous rotation: knob dial (fine) + mirror body (coarse) */
  const knobDrag = useDragMove((d, api) => {
    api.reset();
    if (dragBase) {
      if (!doneRef.current && !solved) {
        setAngleState(clampA(dragBase.angle + d.x * dragBase.k));
        sfx.tick();
      }
      setDragBase(null);
    }
  });
  const mirrorDrag = useDragMove((d, api) => {
    api.reset();
    if (dragBase) {
      if (!doneRef.current && !solved) {
        setAngleState(clampA(dragBase.angle + d.x * dragBase.k));
        sfx.tick();
      }
      setDragBase(null);
    }
  });

  const shownAngle =
    dragBase && (knobDrag.dragging || mirrorDrag.dragging)
      ? clampA(dragBase.angle + (knobDrag.dragging ? knobDrag.x * KNOB_K : mirrorDrag.x * MIRROR_K))
      : angleState;
  const aligned = Math.abs(shownAngle - TARGET) <= ALIGNED_DEG;
  const near = Math.abs(shownAngle - TARGET) <= NEAR_DEG;
  const active = !solved && !done && !fly;
  const hlKnob = hintPulse > 0 && active;

  function wrong(msgFa: string, msgEn: string) {
    const now = Date.now();
    if (now - lastWrongRef.current < 1500) return;
    lastWrongRef.current = now;
    sfx.fail();
    onMistake({ fa: msgFa, en: msgEn });
  }

  function winSeq() {
    if (doneRef.current) return;
    doneRef.current = true;
    knobDrag.reset();
    mirrorDrag.reset();
    setAngleState(TARGET);
    setFly(true);
    onProgress(1);
    sfx.unlock();
    timers.current.push(setTimeout(() => setFlyGo(true), 140));
    timers.current.push(setTimeout(() => sfx.sparkle(), 800));
    timers.current.push(setTimeout(() => sfx.cheer(), 1500));
    timers.current.push(setTimeout(() => sfx.fanfare(), 2000));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 2800)
    );
  }

  useEffect(() => {
    if (solved || doneRef.current) return;
    if (!nearRef.current && near) {
      nearRef.current = true;
      onProgress(0.5);
      sfx.chime();
    }
  }, [near, solved, onProgress]);

  useEffect(() => {
    if (!aligned || solved || doneRef.current) return;
    /* defer out of the effect body so state updates don't cascade synchronously */
    timers.current.push(setTimeout(() => winSeq(), 0));
  }, [aligned, solved]);

  function knobDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (solved || doneRef.current) return;
    setDragBase({ angle: angleState, k: KNOB_K });
    knobDrag.bind.onPointerDown(e);
  }

  function mirrorDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (solved || doneRef.current) return;
    setDragBase({ angle: angleState, k: MIRROR_K });
    mirrorDrag.bind.onPointerDown(e);
  }

  return (
    <Scene bg="#F3E8F7">
      {/* tiny wall stars */}
      {[
        { x: 320, y: 84 }, { x: 508, y: 64 }, { x: 845, y: 108 }, { x: 400, y: 330 },
      ].map((p, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${pctX(p.x)}%`, top: `${pctY(p.y)}%`, width: "1.2%", opacity: 0.5, animation: `breathe ${1.4 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M 6 1 L 7.2 4.4 L 10.8 4.6 L 8 6.8 L 9 10.4 L 6 8.4 L 3 10.4 L 4 6.8 L 1.2 4.6 L 4.8 4.4 Z" fill="#FFE082" />
        </svg>
      ))}

      {/* night room scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* deep plum wall + floor */}
          <rect x="0" y="0" width="900" height="414" fill="#46325E" />
          <rect x="0" y="414" width="900" height="46" fill="#382A4E" />
          <rect x="0" y="414" width="900" height="5" fill="#2E2140" />
          {/* window with crescent moon + stars */}
          <rect x="56" y="48" width="170" height="168" rx="14" fill="#6D4C41" stroke="#4E342E" strokeWidth="4" />
          <rect x="68" y="60" width="146" height="144" rx="8" fill="#2A1F45" />
          <line x1="141" y1="60" x2="141" y2="204" stroke="#6D4C41" strokeWidth="6" />
          <line x1="68" y1="132" x2="214" y2="132" stroke="#6D4C41" strokeWidth="6" />
          <circle cx="170" cy="100" r="21" fill="#FFE9A8" />
          <circle cx="179" cy="93" r="18" fill="#2A1F45" />
          {[
            { x: 96, y: 84 }, { x: 104, y: 168 }, { x: 190, y: 182 },
          ].map((p, i) => (
            <path key={i} d="M 0 -4 L 1.2 -1.2 L 4 0 L 1.2 1.2 L 0 4 L -1.2 1.2 L -4 0 L -1.2 -1.2 Z" transform={`translate(${p.x} ${p.y})`} fill="#FFE9A8" opacity="0.9" />
          ))}
          <rect x="46" y="216" width="190" height="14" rx="6" fill="#5D4037" stroke="#4E342E" strokeWidth="3" />
          {/* knob pedestal under the mirror */}
          <rect x="584" y="388" width="72" height="20" rx="9" fill="#4E342E" stroke="#382519" strokeWidth="3" />
        </svg>
      </div>
      {/* floor strip continuation below the svg band */}
      <div className="absolute" style={{ left: 0, right: 0, bottom: 0, height: "16%", background: "#382A4E" }} aria-hidden />

      {/* dynamic beams + crystal gate */}
      <div className="pointer-events-none absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* moonbeam from the window toward the mirror */}
          <polygon
            points="218,106 218,158 612,266 612,210"
            fill="#FFF3C4"
            opacity={aligned ? 0.4 : 0.16}
            stroke={near && !aligned ? "#FFF3C4" : "none"}
            strokeWidth="3"
            strokeDasharray="10 8"
          />
          {aligned && (
            <polygon points="218,122 218,142 612,248 612,228" fill="#FFFBEA" opacity="0.55" style={{ animation: "breathe 1.4s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          )}
          {/* reflected beam toward the crystal gate */}
          {aligned && (
            <>
              <polygon points="604,228 622,258 208,318 184,288" fill="#FFE9A8" opacity="0.5" />
              <polygon points="604,236 612,252 200,306 192,294" fill="#FFFBEA" opacity="0.5" />
            </>
          )}
          {/* crystal gate */}
          <path d="M 128 408 L 128 292 Q 128 244 190 244 Q 252 244 252 292 L 252 408 Z" fill="#CBB7E8" stroke="#9E86C9" strokeWidth="4" />
          {!(flyGo || done) && (
            <>
              <path d="M 190 244 L 190 408 M 152 266 L 152 408 M 228 266 L 228 408" stroke="#B9A6D9" strokeWidth="3" opacity="0.7" />
              <circle cx="214" cy="330" r="5" fill="#C9A227" />
            </>
          )}
          {(flyGo || done) && (
            <>
              <path d="M 140 408 L 140 296 Q 140 254 190 254 Q 240 254 240 296 L 240 408 Z" fill="#FFF3C4" opacity="0.9" style={{ animation: "pop-in .5s ease both", transformBox: "fill-box", transformOrigin: "50% 100%" }} />
              <path d="M 128 408 L 128 292 Q 128 244 190 244 Q 252 244 252 292 L 252 408 Z" fill="none" stroke="#C9A227" strokeWidth="4" />
              {[
                { x: 168, y: 300 }, { x: 214, y: 316 }, { x: 190, y: 356 },
              ].map((p, i) => (
                <path key={i} d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z" transform={`translate(${p.x} ${p.y})`} fill="#FFD154" style={{ animation: `breathe ${1 + i * 0.2}s ease-in-out infinite`, transformBox: "fill-box", transformOrigin: "50% 50%" }} />
              ))}
            </>
          )}
          {/* sparkle trail while the fairy escapes */}
          {flyGo &&
            TRAIL.map((p, i) => (
              <path
                key={i}
                d="M 0 -6 L 1.8 -1.8 L 6 0 L -1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z"
                transform={`translate(${p.x} ${p.y})`}
                fill="#FFE082"
                style={{ animation: `float-up 1.6s ${0.2 + i * 0.28}s ease-out both` }}
              />
            ))}
        </svg>
      </div>

      {/* the standing mirror (body drag rotates it) */}
      <div className="absolute" style={{ left: `${pctX(MIRROR.x)}%`, top: `${pctY(MIRROR.y)}%`, width: "26%", minWidth: 210, aspectRatio: "220 / 330", transform: "translate(-50%, -50%)", zIndex: 20 }}>
        <button
          type="button"
          aria-label={fa ? "آینه ایستاده؛ برای چرخش بکش" : "standing mirror; drag to rotate"}
          {...(active ? mirrorDrag.bind : {})}
          onPointerDown={mirrorDown}
          className="absolute inset-0 block h-full w-full border-none bg-transparent p-0"
          style={{
            transform: `rotate(${shownAngle}deg)`,
            transformOrigin: "50% 94%",
            transition: mirrorDrag.dragging ? "none" : "transform .3s ease",
            touchAction: "none",
            cursor: active ? (mirrorDrag.dragging ? "grabbing" : "grab") : "default",
          }}
        >
          <svg viewBox="0 0 220 330" className="block h-full w-full" style={{ filter: "drop-shadow(0 4px 5px rgba(0,0,0,.3))" }} aria-hidden>
            {/* legs */}
            <line x1="78" y1="262" x2="58" y2="318" stroke="#5D4037" strokeWidth="11" strokeLinecap="round" />
            <line x1="142" y1="262" x2="162" y2="318" stroke="#5D4037" strokeWidth="11" strokeLinecap="round" />
            <line x1="62" y1="298" x2="158" y2="298" stroke="#5D4037" strokeWidth="7" strokeLinecap="round" />
            {/* frame + glass */}
            <ellipse cx="110" cy="138" rx="86" ry="128" fill="#C9A227" stroke="#8A6D1B" strokeWidth="4" />
            <ellipse cx="110" cy="138" rx="72" ry="114" fill="#E9DFFB" stroke="#B9A6D9" strokeWidth="3" />
            <path d="M 62 88 Q 78 54 106 46" stroke="#FFFFFF" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.55" />
            <path d="M 58 126 Q 64 100 80 84" stroke="#FFFFFF" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.45" />
            {/* trapped fairy, pressed against the glass */}
            <g transform="translate(110 168)" style={{ opacity: fly ? 0 : 1, transition: "opacity .3s ease" }}>
              <FairyArt sad />
            </g>
          </svg>
        </button>
      </div>

      {/* tapping the fairy = mistake */}
      <button
        type="button"
        aria-label={fa ? "پری داخل آینه" : "fairy inside the mirror"}
        disabled={!active}
        onClick={() => wrong("پری را نزن! آینه را بچرخان تا نور ماه به آن برسد.", "Don't tap the fairy! Rotate the mirror so the moonlight reaches it.")}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(620)}%`, top: `${pctY(226)}%`, width: "13%", minWidth: 86, aspectRatio: "1 / 1.1", transform: "translate(-50%, -50%)", zIndex: 30, cursor: active ? "pointer" : "default" }}
      />

      {/* rotation knob at the mirror base */}
      <button
        type="button"
        aria-label={fa ? "دستگیرهٔ چرخش آینه" : "mirror rotation knob"}
        {...(active ? knobDrag.bind : {})}
        onPointerDown={knobDown}
        className="absolute border-none bg-transparent p-0"
        style={{
          left: `${pctX(620)}%`,
          top: `${pctY(402)}%`,
          width: "10%",
          minWidth: 58,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          zIndex: 25,
          touchAction: "none",
          cursor: active ? (knobDrag.dragging ? "grabbing" : "grab") : "default",
          filter: hlKnob ? "drop-shadow(0 0 12px #FFD154)" : undefined,
        }}
      >
        <svg viewBox="0 0 60 60" className="block w-full" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }} aria-hidden>
          <circle cx="30" cy="30" r="26" fill="#C9A227" stroke="#8A6D1B" strokeWidth="4" />
          <circle cx="30" cy="30" r="18" fill="#FFD154" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const rad = (a * Math.PI) / 180;
            return <circle key={a} cx={30 + 22 * Math.cos(rad)} cy={30 + 22 * Math.sin(rad)} r="2.4" fill="#8A6D1B" />;
          })}
          <g transform={`rotate(${shownAngle} 30 30)`}>
            <path d="M 30 7 L 36 18 L 24 18 Z" fill="#4A3660" />
          </g>
        </svg>
      </button>

      {/* help bubble — centering on outer div, bob on inner span */}
      {!fly && !done && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(764)}%`, top: `${pctY(128)}%`, transform: "translate(-50%, -50%)", zIndex: 15 }}>
          <span dir={fa ? "rtl" : "ltr"} className="inline-block rounded-full px-3 py-1 text-[13px] font-black" style={{ background: "#FFF8E1", color: "#4A3660", border: "3px solid #C9A227", whiteSpace: "nowrap", animation: "bob 1.6s ease-in-out infinite" }}>
            {fa ? "کمک!" : "Help!"}
          </span>
        </div>
      )}

      {/* flying fairy overlay */}
      {fly && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${pctX(flyGo ? DOOR.x : MIRROR.x)}%`,
            top: `${pctY(flyGo ? DOOR.y : MIRROR.y)}%`,
            width: "11%",
            minWidth: 66,
            transform: "translate(-50%, -50%)",
            transition: "left 1.9s ease-in-out, top 1.9s ease-in-out",
            zIndex: 40,
            filter: "drop-shadow(0 0 8px rgba(255,209,84,.8))",
          }}
        >
          <svg viewBox="-26 -42 52 70" className="block w-full" aria-hidden>
            <FairyArt sad={false} flap />
          </svg>
        </div>
      )}

      {/* inert window + gate taps */}
      <button
        type="button"
        aria-label={fa ? "پنجرهٔ شب" : "night window"}
        onClick={() => sfx.click()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(140)}%`, top: `${pctY(132)}%`, width: "20%", aspectRatio: "170 / 168", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />
      <button
        type="button"
        aria-label={fa ? "دروازهٔ بلور" : "crystal gate"}
        onClick={() => sfx.chime()}
        className="absolute border-none bg-transparent p-0"
        style={{ left: `${pctX(190)}%`, top: `${pctY(322)}%`, width: "15%", aspectRatio: "124 / 164", transform: "translate(-50%, -50%)", zIndex: 6, cursor: "default" }}
      />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p dir={fa ? "rtl" : "ltr"} className="text-center text-xs font-black text-[#F2E8D5]" style={CAPTION_STYLE}>
          {done
            ? fa
              ? "پری آزاد شد و پرواز کرد!"
              : "The fairy is free and flying!"
            : near
              ? fa
                ? "دارد نزدیک می‌شود! کمی دیگر بچرخان…"
                : "Getting close! Rotate a little more…"
              : fa
                ? "آینه را بچرخان تا نور ماه به آن بتابد!"
                : "Rotate the mirror to catch the moonbeam!"}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-40 w-fit px-4 py-1.5"
            style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }}
            role="status"
          >
            <span dir={fa ? "rtl" : "ltr"} className="text-sm font-black">
              {fa ? "پری آزاد شد! 🧚✨" : "The fairy is free! 🧚✨"}
            </span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <circle cx="8" cy="8" r="5.5" fill={["#F48FB1", "#AB47BC", "#FFD154", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

/* tiny kawaii fairy: crown, wings, dress; sad = pressed on glass + tear */
function FairyArt({ sad, flap }: { sad: boolean; flap?: boolean }) {
  const wingAnim = flap ? { animation: "wobble .6s ease-in-out infinite", transformBox: "fill-box" as const, transformOrigin: "50% 50%" } : undefined;
  return (
    <g>
      {/* wings */}
      <ellipse cx="-15" cy="-12" rx="10" ry="17" fill="#E6DCFA" stroke="#B9A6D9" strokeWidth="2.5" transform="rotate(-24 -15 -12)" style={wingAnim} />
      <ellipse cx="15" cy="-12" rx="10" ry="17" fill="#E6DCFA" stroke="#B9A6D9" strokeWidth="2.5" transform="rotate(24 15 -12)" style={wingAnim} />
      {/* dress */}
      <path d="M -8 -4 Q -11 12 -13 20 L 13 20 Q 11 12 8 -4 Z" fill="#F48FB1" stroke="#AD1457" strokeWidth="2.5" />
      {/* arms + pressed hands */}
      {sad ? (
        <>
          <path d="M -8 0 Q -15 5 -14 11" stroke="#FFE0B2" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M 8 0 Q 15 5 14 11" stroke="#FFE0B2" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="-14" cy="12" r="4" fill="#FFE0B2" stroke="#B98E68" strokeWidth="1.5" />
          <circle cx="14" cy="12" r="4" fill="#FFE0B2" stroke="#B98E68" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M -8 0 Q -16 -6 -17 -14" stroke="#FFE0B2" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M 8 0 Q 16 -6 17 -14" stroke="#FFE0B2" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="-17" cy="-15" r="4" fill="#FFE0B2" stroke="#B98E68" strokeWidth="1.5" />
          <circle cx="17" cy="-15" r="4" fill="#FFE0B2" stroke="#B98E68" strokeWidth="1.5" />
        </>
      )}
      {/* head + hair + crown */}
      <circle cx="0" cy="-16" r="11" fill="#FFE0B2" stroke="#B98E68" strokeWidth="2.5" />
      <path d="M -11 -18 Q 0 -30 11 -18 Q 0 -24 -11 -18 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" />
      <path d="M -7 -28 L -3.5 -34 L 0 -28 L 3.5 -34 L 7 -28 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="2" strokeLinejoin="round" />
      {/* face */}
      {sad ? (
        <>
          <circle cx="-4" cy="-16" r="2.2" fill="#4E342E" />
          <circle cx="4" cy="-16" r="2.2" fill="#4E342E" />
          <path d="M -7 -21 L -2 -19.5" stroke="#4E342E" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 7 -21 L 2 -19.5" stroke="#4E342E" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M -4 -9 Q 0 -12.5 4 -9" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="-4.5" cy="-11.5" r="1.7" fill="#B3DFF0" opacity="0.85" />
        </>
      ) : (
        <>
          <path d="M -6.5 -16 Q -4 -19 -1.5 -16" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 1.5 -16 Q 4 -19 6.5 -16" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M -4 -10 Q 0 -6 4 -10" stroke="#4E342E" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}
      <circle cx="-8" cy="-12" r="2.6" fill="#F8BBD0" opacity="0.75" />
      <circle cx="8" cy="-12" r="2.6" fill="#F8BBD0" opacity="0.75" />
    </g>
  );
}
