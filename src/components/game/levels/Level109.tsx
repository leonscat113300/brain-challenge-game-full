"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { useDragMove, Scene, Pulse, sfx } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 109 — Bees and the Cloud: drag the big rain cloud off the     */
/* flight path (≥90px). The sky clears, a sun peeks out, the bees fly  */
/* to the flower one by one and the flower blooms.                     */
/* ------------------------------------------------------------------ */

function BeeSvg({ flying }: { flying: boolean }) {
  return (
    <svg viewBox="0 0 64 52" className="h-auto w-full" aria-hidden>
      {/* wings */}
      <g style={{ animation: flying ? "wobble .18s linear infinite" : undefined, transformOrigin: "30px 12px" }}>
        <ellipse cx="24" cy="9" rx="9" ry="5.5" fill="#DFF3F8" stroke="#3B2E5A" strokeWidth="3" transform="rotate(-18 24 9)" />
        <ellipse cx="36" cy="8" rx="9" ry="5.5" fill="#DFF3F8" stroke="#3B2E5A" strokeWidth="3" transform="rotate(14 36 8)" />
      </g>
      {/* stinger */}
      <path d="M50 28 L60 30 L50 34 Z" fill="#3B2E5A" />
      {/* body */}
      <ellipse cx="34" cy="30" rx="17" ry="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* stripes */}
      <path d="M28 19 Q26.5 30 28 41" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      <path d="M38 18.5 Q36.5 30 38 42" fill="none" stroke="#3B2E5A" strokeWidth="5" strokeLinecap="round" />
      {/* head */}
      <circle cx="14" cy="28" r="9" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3.5" />
      {/* antennae */}
      <path d="M10 20 Q8 12 3 10 M16 19 Q16 11 21 8" fill="none" stroke="#3B2E5A" strokeWidth="2.5" strokeLinecap="round" />
      {/* eye */}
      <circle cx="11" cy="26" r="2.4" fill="#3B2E5A" />
      <circle cx="11.8" cy="25.2" r="0.9" fill="#FAFAFA" />
      {/* mouth: worried while parked, happy in flight */}
      {flying ? (
        <path d="M8 32 Q11 35 15 32" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M6 22 L11 24" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 33 Q11 31 15 33" fill="none" stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function FlowerSvg({ bloomed }: { bloomed: boolean }) {
  return (
    <svg viewBox="0 0 120 160" className="h-auto w-full" aria-hidden>
      {/* stem */}
      {bloomed ? (
        <path d="M60 152 L60 86" fill="none" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
      ) : (
        <path d="M60 152 Q50 120 56 88" fill="none" stroke="#4CAF50" strokeWidth="6" strokeLinecap="round" />
      )}
      {/* leaves */}
      <ellipse cx="40" cy="118" rx="14" ry="7" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.5" transform="rotate(-28 40 118)" />
      <ellipse cx="82" cy="128" rx="14" ry="7" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.5" transform="rotate(24 82 128)" />
      {/* blossom */}
      <g style={{ transform: bloomed ? "rotate(0deg)" : "rotate(-12deg)", transformOrigin: "60px 60px", transition: "transform .6s ease" }}>
        {/* petals */}
        <g
          style={
            bloomed
              ? { animation: "pop-in .7s ease-out both", transformOrigin: "60px 60px" }
              : { transformOrigin: "60px 60px" }
          }
        >
          {[0, 1, 2, 3, 4, 5].map((k) =>
            bloomed ? (
              <ellipse
                key={k}
                cx="60"
                cy="28"
                rx="11"
                ry="19"
                fill="#FF6B81"
                stroke="#3B2E5A"
                strokeWidth="3.4"
                transform={`rotate(${k * 60} 60 60)`}
              />
            ) : (
              <ellipse
                key={k}
                cx="60"
                cy="36"
                rx="7.5"
                ry="11"
                fill="#F98BA0"
                stroke="#3B2E5A"
                strokeWidth="3"
                transform={`rotate(${k * 60 + 30} 60 60)`}
              />
            )
          )}
        </g>
        {/* center + face */}
        <circle cx="60" cy="60" r="15" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
        {bloomed ? (
          <>
            <circle cx="53" cy="56" r="3" fill="#3B2E5A" />
            <circle cx="54" cy="55" r="1.1" fill="#FAFAFA" />
            <circle cx="67" cy="56" r="3" fill="#3B2E5A" />
            <circle cx="68" cy="55" r="1.1" fill="#FAFAFA" />
            <path d="M50 66 Q60 76 70 66" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="45" cy="64" r="4" fill="#FF9FB2" opacity="0.9" />
            <circle cx="75" cy="64" r="4" fill="#FF9FB2" opacity="0.9" />
          </>
        ) : (
          <>
            <path d="M51 55 Q54 52 57 55" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M63 55 Q66 52 69 55" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M52 68 Q60 62 68 68" fill="none" stroke="#3B2E5A" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  );
}

function SunSvg() {
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full" aria-hidden>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line
          key={a}
          x1="50"
          y1="14"
          x2="50"
          y2="3"
          stroke="#FFD154"
          strokeWidth="5"
          strokeLinecap="round"
          transform={`rotate(${a} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="26" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <circle cx="43" cy="46" r="2.6" fill="#3B2E5A" />
      <circle cx="57" cy="46" r="2.6" fill="#3B2E5A" />
      <path d="M44 55 Q50 61 56 55" fill="none" stroke="#3B2E5A" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function HiveSvg() {
  return (
    <svg viewBox="0 0 120 110" className="h-auto w-full" aria-hidden>
      <circle cx="60" cy="16" r="14" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="60" cy="38" rx="40" ry="18" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="60" cy="62" rx="48" ry="20" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="60" cy="86" rx="44" ry="20" fill="#E8B23C" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M48 90 L48 72 Q48 62 60 62 Q72 62 72 72 L72 90 Z" fill="#33205E" />
      <path d="M24 60 Q60 52 96 60 M28 84 Q60 76 92 84" fill="none" stroke="#E89B2E" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function CloudSvg() {
  return (
    <svg viewBox="0 0 200 120" className="h-auto w-full" aria-hidden>
      <ellipse cx="60" cy="80" rx="48" ry="30" fill="#D8D4E4" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="110" cy="60" rx="52" ry="34" fill="#E3E0EE" stroke="#3B2E5A" strokeWidth="4" />
      <ellipse cx="155" cy="80" rx="42" ry="28" fill="#D8D4E4" stroke="#3B2E5A" strokeWidth="4" />
      <path d="M30 96 Q100 108 178 94" fill="none" stroke="#B9B3CC" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

const BEES = [
  { left: "26%", top: "14%", w: "9%" },
  { left: "7%", top: "28%", w: "8%" },
  { left: "27%", top: "33%", w: "8.5%" },
];

export default function Level109({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [clear, setClear] = useState(false); // cloud moved away: sky cleared
  const [bloomed, setBloomed] = useState(false);
  const [cloudT, setCloudT] = useState({ x: 0, y: 0 });
  const [beeT, setBeeT] = useState([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);
  const [flying, setFlying] = useState([false, false, false]);
  const [beeShake, setBeeShake] = useState(-1);
  const [flowerShake, setFlowerShake] = useState(false);
  const doneRef = useRef(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cloudRef = useRef<HTMLDivElement>(null);
  const flowerSpotRef = useRef<HTMLDivElement>(null);
  const bee0 = useRef<HTMLDivElement>(null);
  const bee1 = useRef<HTMLDivElement>(null);
  const bee2 = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const succeed = useCallback(
    (d: DragState) => {
      setClear(true);
      sfx.whoosh();
      onProgress(0.5);
      /* slide the cloud to the top-right corner, mostly out of view */
      const s = sceneRef.current?.getBoundingClientRect();
      const c = cloudRef.current?.getBoundingClientRect();
      if (s && c) {
        const tx = d.x + (s.right - c.width * 0.25 - (c.left + c.width / 2));
        const ty = d.y + (s.top + c.height * 0.3 - (c.top + c.height / 2));
        setCloudT({ x: tx, y: ty });
      } else {
        setCloudT({ x: d.x + 260, y: d.y - 120 });
      }
      /* bees take off one after another */
      timers.current.push(
        setTimeout(() => {
          onProgress(0.9);
          [bee0, bee1, bee2].forEach((r, i) => {
            timers.current.push(
              setTimeout(() => {
                const b = r.current?.getBoundingClientRect();
                const t = flowerSpotRef.current?.getBoundingClientRect();
                if (b && t) {
                  const dx = t.left + t.width / 2 - (b.left + b.width / 2);
                  const dy = t.top + t.height / 2 - (b.top + b.height / 2);
                  setBeeT((prev) => prev.map((p, k) => (k === i ? { x: p.x + dx, y: p.y + dy } : p)));
                }
                setFlying((prev) => prev.map((f, k) => (k === i ? true : f)));
              }, i * 300)
            );
          });
        }, 500)
      );
      /* the flower blooms once all bees have arrived */
      timers.current.push(
        setTimeout(() => {
          setBloomed(true);
          sfx.pop();
          sfx.sparkle();
        }, 2600)
      );
      timers.current.push(setTimeout(() => sfx.cheer(), 3200));
      timers.current.push(setTimeout(finish, 4800));
    },
    [onProgress, finish]
  );

  const cloudDrag = useDragMove(
    useCallback(
      (d: DragState, api: { reset: () => void }) => {
        if (solved || clear) return;
        if (!d.everMoved) {
          api.reset();
          return;
        }
        const moved = Math.hypot(d.x, d.y);
        if (moved >= 90) {
          succeed(d);
        } else {
          /* not far enough: the cloud floats back home — no penalty */
          api.reset();
          onProgress(Math.min(0.5, moved / 180));
        }
      },
      [solved, clear, succeed, onProgress]
    )
  );

  const tapBee = useCallback(
    (i: number) => {
      if (solved || clear) return;
      setBeeShake(i);
      timers.current.push(setTimeout(() => setBeeShake(-1), 520));
      onMistake({
        fa: "زنبورها از باران رد نمی‌شوند؛ ابر را کنار بکش!",
        en: "The bees can't fly through rain; move the cloud away!",
      });
    },
    [solved, clear, onMistake]
  );

  const tapFlower = useCallback(() => {
    if (solved || clear) return;
    setFlowerShake(true);
    timers.current.push(setTimeout(() => setFlowerShake(false), 520));
    onMistake({
      fa: "گل منتظر است؛ مسیر پرواز را باز کن!",
      en: "The flower is waiting; open the flight path!",
    });
  }, [solved, clear, onMistake]);

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF3E1 62%,#A8DF9C 63%,#8FCF84 100%)">
      <div ref={sceneRef} className="absolute inset-0">
        {/* dotted flight path from hive to flower */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <path
              d="M18 22 Q50 6 83 76"
              fill="none"
              stroke="#3B2E5A"
              strokeWidth="0.7"
              strokeLinecap="round"
              strokeDasharray="0.1 2.2"
              opacity={clear ? 0.1 : 0.3}
            />
          </svg>
        </div>

        {/* sun — pops out once the rain cloud leaves */}
        {clear && (
          <div className="pointer-events-none absolute left-[42%] top-[7%] w-[18%]" style={{ animation: "pop-in .7s ease-out both" }} aria-hidden>
            <SunSvg />
          </div>
        )}

        {/* decorative clouds + meadow details */}
        <div className="pointer-events-none absolute right-[6%] top-[8%] w-[16%]" aria-hidden>
          <svg viewBox="0 0 90 40">
            <ellipse cx="45" cy="24" rx="34" ry="14" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
          </svg>
        </div>
        <div className="pointer-events-none absolute bottom-[4%] left-[38%] w-[10%]" aria-hidden>
          <svg viewBox="0 0 60 40">
            <path d="M10 36 Q14 22 10 12 M24 36 Q28 20 24 8 M38 36 Q42 22 38 14" fill="none" stroke="#57B257" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>
        <div className="pointer-events-none absolute bottom-[6%] left-[52%] w-[7%]" aria-hidden>
          <svg viewBox="0 0 50 40">
            <circle cx="25" cy="16" r="7" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="25" cy="4" rx="4" ry="6" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.4" transform={`rotate(${a} 25 16)`} />
            ))}
          </svg>
        </div>

        {/* beehive */}
        <div className="absolute left-[3%] top-[5%] w-[22%]" aria-hidden>
          <HiveSvg />
        </div>

        {/* parked bees */}
        {BEES.map((b, i) => (
          <div
            key={i}
            ref={i === 0 ? bee0 : i === 1 ? bee1 : bee2}
            className="absolute z-20"
            style={{
              left: b.left,
              top: b.top,
              width: b.w,
              transform: `translate(${beeT[i].x}px, ${beeT[i].y}px)`,
              transition: clear ? "transform 1.2s cubic-bezier(0.45,0.05,0.35,1)" : undefined,
            }}
          >
            <button
              type="button"
              onClick={() => tapBee(i)}
              aria-label={lang === "fa" ? "زنبور" : "bee"}
              className="block w-full cursor-pointer"
            >
              <div style={{ animation: beeShake === i ? "wobble .5s ease-in-out" : flying[i] ? "bob .8s ease-in-out infinite" : undefined }}>
                <BeeSvg flying={flying[i]} />
              </div>
            </button>
          </div>
        ))}

        {/* flower (goal) */}
        <button
          type="button"
          onClick={tapFlower}
          aria-label={lang === "fa" ? "گل" : "flower"}
          className="absolute bottom-[3%] right-[5%] z-20 block w-[24%] cursor-pointer"
          style={{ transform: bloomed ? "rotate(0deg)" : "rotate(-4deg)", transition: "transform .6s ease" }}
        >
          <div style={{ animation: flowerShake ? "wobble .5s ease-in-out" : undefined }}>
            <FlowerSvg bloomed={bloomed} />
          </div>
        </button>
        {/* arrival point for the bees (measured) */}
        <div ref={flowerSpotRef} className="pointer-events-none absolute bottom-[22%] right-[16%] h-2 w-2" aria-hidden />

        {/* big draggable rain cloud blocking the path */}
        <div
          ref={cloudRef}
          {...cloudDrag.bind}
          role="button"
          aria-label={lang === "fa" ? "ابر باران‌زا" : "rain cloud"}
          className="absolute left-[34%] top-[20%] z-30 w-[40%] cursor-grab active:cursor-grabbing"
          style={{
            transform: `translate(${clear ? cloudT.x : cloudDrag.x}px, ${clear ? cloudT.y : cloudDrag.y}px)`,
            transition: clear ? "transform .8s ease-in-out" : cloudDrag.dragging ? "none" : "transform .5s cubic-bezier(0.34,1.6,0.64,1)",
          }}
        >
          <Pulse active={hintPulse > 0 && !clear && !solved}>
            <div className="relative">
              <CloudSvg />
              {/* rain drops */}
              {!clear &&
                [
                  { l: "24%", d: "0s" },
                  { l: "42%", d: ".25s" },
                  { l: "60%", d: ".1s" },
                  { l: "78%", d: ".35s" },
                ].map((p, i) => (
                  <div
                    key={i}
                    className="pointer-events-none absolute top-[80%] w-[3%]"
                    style={{ left: p.l, animation: `drop-fall .9s linear ${p.d} infinite` }}
                    aria-hidden
                  >
                    <svg viewBox="0 0 8 30">
                      <line x1="4" y1="0" x2="4" y2="24" stroke="#7FC6DB" strokeWidth="3.5" strokeLinecap="round" />
                    </svg>
                  </div>
                ))}
            </div>
          </Pulse>
        </div>

        {/* celebration hearts at the flower */}
        {bloomed &&
          [
            { r: "12%", b: "30%" },
            { r: "6%", b: "38%" },
          ].map((p, i) => (
            <div
              key={i}
              className="pointer-events-none absolute z-30"
              style={{ right: p.r, bottom: p.b, animation: `float-up 1.4s ${i * 0.25}s ease-out infinite` }}
              aria-hidden
            >
              <svg viewBox="0 0 24 24" className="w-6">
                <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
              </svg>
            </div>
          ))}
      </div>
    </Scene>
  );
}
