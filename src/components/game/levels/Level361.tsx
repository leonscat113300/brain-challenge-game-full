"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 361 — Relight the Magic Star. DOCX: «ستاره جادویی خاموش شده   */
/* است.» / راه‌حل: «سه قطعه نور را از گوشه‌های تصویر پیدا کن و کنار     */
/* ستاره قرار بده.» (Hidden Object) Night garden: a big dark magic     */
/* star (gray, unlit, sad face) hangs center-right from a vine. Three */
/* hiding spots hold light shards: a BUSH bottom-left (tapped →       */
/* shakes + parts its leaves → shard pops out), a small CLOUD top-left */
/* (tapped → slides open → shard), a ROCK bottom-right (tapped → tips */
/* over → shard). Each shard auto-floats to an orbit slot near the    */
/* star (pop + sparkle). After all 3, the star's sockets glow → TAP   */
/* the star → the three shards fly into it simultaneously and the     */
/* star ignites golden (ray burst, smile) → win. Tapping the star     */
/* before all shards = rate-limited mistake («هنوز سه قطعه نور کم است؛ */
/* بگرد و پیدا کن!»). Progress = shards/3, then 1 at ignite.           */
/* hintPulse targets the star; unopened spots get dashed gold rings.  */
/* Differs from L356 (single flower with petals): three separate peek */
/* containers + an ignition finale.                                   */
/* ------------------------------------------------------------------ */

type SpotId = "bush" | "cloud" | "rock";

const STAR = { x: 645, y: 218 };
const ORBIT: Record<SpotId, { x: number; y: number }> = {
  bush: { x: 508, y: 132 },
  cloud: { x: 782, y: 128 },
  rock: { x: 645, y: 56 },
};
const SPOTS: { id: SpotId; x: number; y: number }[] = [
  { id: "bush", x: 150, y: 388 },
  { id: "cloud", x: 170, y: 92 },
  { id: "rock", x: 790, y: 392 },
];

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;

export default function Level361({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [openSpots, setOpenSpots] = useState<Record<SpotId, boolean>>({ bush: false, cloud: false, rock: false });
  const [pendingSpot, setPendingSpot] = useState<SpotId | null>(null);
  const [igniting, setIgniting] = useState(false);
  const [ignited, setIgnited] = useState(false);
  const [shakeStar, setShakeStar] = useState(false);
  const [done, setDone] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const collected = (Object.keys(openSpots) as SpotId[]).filter((k) => openSpots[k]).length;
  const ready = collected === 3;
  const hlStar = hintPulse > 0 && !done && !solved;

  function tapSpot(id: SpotId) {
    if (solved || doneRef.current || openSpots[id] || igniting || ignited) return;
    sfx.whoosh();
    const next = { ...openSpots, [id]: true };
    setOpenSpots(next);
    timers.current.push(
      setTimeout(() => {
        setPendingSpot(id);
        sfx.sparkle();
      }, 380)
    );
    timers.current.push(
      setTimeout(() => {
        setPendingSpot(null);
        sfx.pop();
        const n = (Object.keys(next) as SpotId[]).filter((k) => next[k]).length;
        onProgress(n / 3);
      }, 950)
    );
  }

  function tapStar() {
    if (solved || doneRef.current || igniting || ignited) return;
    if (!ready) {
      if (Date.now() - lastWrongRef.current < 700) return; // rate-limit mistakes
      lastWrongRef.current = Date.now();
      sfx.fail();
      onMistake({
        fa: "هنوز سه قطعه نور کم است؛ بگرد و پیدا کن!",
        en: "Three shards are still missing; go find them!",
      });
      setShakeStar(true);
      timers.current.push(setTimeout(() => setShakeStar(false), 500));
      return;
    }
    /* ignite: the three orbit shards fly into the star together */
    doneRef.current = true;
    setIgniting(true);
    sfx.unlock();
    onProgress(1);
    timers.current.push(
      setTimeout(() => {
        setIgnited(true);
        sfx.sparkle();
      }, 550)
    );
    timers.current.push(setTimeout(() => sfx.fanfare(), 950));
    timers.current.push(
      setTimeout(() => {
        setDone(true);
        onSolved();
      }, 1300)
    );
  }

  return (
    <Scene bg="linear-gradient(180deg,#141033 0%,#241A4D 55%,#33265E 100%)">
      {/* night-sky stars */}
      {[
        { x: 320, y: 50 },
        { x: 430, y: 110 },
        { x: 540, y: 40 },
        { x: 760, y: 60 },
        { x: 860, y: 150 },
        { x: 60, y: 200 },
        { x: 380, y: 170 },
        { x: 300, y: 300 },
        { x: 60, y: 330 },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1.3%", opacity: 0.7, animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.18}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFE9A8" />
        </svg>
      ))}
      {/* fireflies */}
      {[
        { x: 260, y: 240 },
        { x: 420, y: 330 },
        { x: 860, y: 300 },
      ].map((s, i) => (
        <svg key={`f${i}`} viewBox="0 0 10 10" className="pointer-events-none absolute" style={{ left: `${(s.x / 900) * 96 + 2}%`, top: `${(s.y / 460) * 82 + 2}%`, width: "1%", animation: `breathe ${1 + i * 0.3}s ${i * 0.4}s ease-in-out infinite` }} aria-hidden>
          <circle cx="5" cy="5" r="4" fill="#FFE082" opacity="0.85" />
        </svg>
      ))}

      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* crescent moon */}
          <g transform="translate(838 62)">
            <circle r="26" fill="#FFF3C4" opacity="0.95" />
            <circle cx="12" cy="-6" r="22" fill="#241A4D" />
          </g>
          {/* garden ground */}
          <rect x="0" y="380" width="900" height="80" fill="#1C1533" />
          <rect x="0" y="380" width="900" height="7" fill="#231C42" />
          {[
            { x: 60, y: 408 },
            { x: 320, y: 418 },
            { x: 520, y: 424 },
            { x: 880, y: 404 },
          ].map((t, i) => (
            <path key={i} d={`M ${t.x} ${t.y} q 4 -12 8 0 M ${t.x + 8} ${t.y} q 4 -9 8 0`} fill="none" stroke="#23402F" strokeWidth="4" strokeLinecap="round" />
          ))}
          {/* tiny toadstools */}
          <g transform="translate(410 416)">
            <rect x="-4" y="-2" width="8" height="14" rx="3" fill="#E8DCCE" />
            <path d="M -12 -2 Q 0 -18 12 -2 Z" fill="#EF5350" stroke="#B34A42" strokeWidth="3" />
            <circle cx="-4" cy="-8" r="2" fill="#FFF7E0" />
          </g>

          {/* vine holding the star */}
          <path d="M 700 0 C 692 44 664 78 648 122" fill="none" stroke="#2E7D32" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="678" cy="52" rx="12" ry="7" fill="#2E7D32" transform="rotate(38 678 52)" />
          <ellipse cx="660" cy="92" rx="11" ry="6" fill="#2E7D32" transform="rotate(30 660 92)" />

          {/* the big magic star */}
          <g transform={`translate(${STAR.x} ${STAR.y})`}>
            <g style={{ animation: shakeStar ? "shake-hard .45s ease-in-out" : "bob 2.6s ease-in-out infinite", filter: hlStar || ignited ? "drop-shadow(0 0 16px rgba(255,209,84,.9))" : undefined }}>
            {/* ray burst when ignited */}
            {ignited &&
              [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <g key={i} transform={`rotate(${i * 45})`}>
                  <line x1="0" y1="-106" x2="0" y2="-134" stroke="#FFE082" strokeWidth="7" strokeLinecap="round" style={{ animation: `star-pop .45s ${i * 0.05}s ease both`, transformBox: "fill-box", transformOrigin: "center" }} />
                </g>
              ))}
            {/* star body */}
            <path
              d="M 0 -92 L 24 -32 L 88 -28 L 38 12 L 54 74 L 0 40 L -54 74 L -38 12 L -88 -28 L -24 -32 Z"
              fill={ignited ? "#FFD154" : "#6E6E7A"}
              stroke={ignited ? "#C9A227" : "#4E4E5A"}
              strokeWidth="6"
              strokeLinejoin="round"
              style={{ transition: "fill .5s ease, stroke .5s ease" }}
            />
            {/* three light sockets */}
            {[{ x: -28, y: 4 }, { x: 0, y: 18 }, { x: 28, y: 4 }].map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r="9"
                fill={ready || ignited ? "#FFD154" : "#4E4E5A"}
                stroke={ready || ignited ? "#C9A227" : "#3C3C46"}
                strokeWidth="4"
                style={ready && !ignited ? { animation: "breathe 1s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center", transition: "fill .4s ease" } : { transition: "fill .4s ease" }}
              />
            ))}
            {/* face */}
            {ignited ? (
              <g>
                <circle cx="-22" cy="-22" r="6" fill="#37474F" />
                <circle cx="22" cy="-22" r="6" fill="#37474F" />
                <circle cx="-20" cy="-24" r="2" fill="#fff" />
                <circle cx="24" cy="-24" r="2" fill="#fff" />
                <path d="M -10 -6 q 10 12 20 0" fill="none" stroke="#37474F" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="-36" cy="-8" r="7" fill="#F8BBD0" opacity="0.85" />
                <circle cx="36" cy="-8" r="7" fill="#F8BBD0" opacity="0.85" />
              </g>
            ) : (
              <g>
                <path d="M -30 -20 q 8 -8 16 0" fill="none" stroke="#3C3C46" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M 14 -20 q 8 -8 16 0" fill="none" stroke="#3C3C46" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M -10 6 q 10 -11 20 0" fill="none" stroke="#3C3C46" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            )}
            {/* celebratory sparkles */}
            {ignited &&
              [
                { x: -78, y: -50 },
                { x: 80, y: -44 },
                { x: 0, y: -110 },
                { x: 60, y: 60 },
              ].map((p, i) => (
                <g key={i} transform={`translate(${p.x} ${p.y})`}>
                  <g style={{ animation: `star-pop .4s ${0.25 + i * 0.1}s ease both` }}>
                    <path d="M0 -9 L2.8 -3 L9 -2.4 L4.4 2.4 L6 9 L0 5.6 L-6 9 L-4.4 2.4 L-9 -2.4 L-2.8 -3 Z" fill="#FFE082" />
                  </g>
                </g>
              ))}
            </g>
          </g>

          {/* hint rings + hiding spots */}
          {SPOTS.map((sp) => {
            const open = openSpots[sp.id];
            const ring = hintPulse > 0 && !open && !done && !solved;
            return (
              <g key={sp.id}>
                {ring && <ellipse cx={sp.x} cy={sp.y} rx="62" ry="42" fill="none" stroke="#FFD154" strokeWidth="4" strokeDasharray="10 8" style={{ animation: "pulse-ring 1.2s ease-in-out infinite", transformBox: "fill-box", transformOrigin: "center" }} />}
                {sp.id === "bush" && (
                  <g>
                    {/* hollow with the shard */}
                    <ellipse cx={sp.x} cy={sp.y + 2} rx="34" ry="20" fill="#120C28" />
                    {pendingSpot === "bush" && (
                      <g transform={`translate(${sp.x} ${sp.y - 6})`}>
                        <g style={{ animation: "pop-in .3s ease both" }}>
                          <ShardArt />
                        </g>
                      </g>
                    )}
                    {/* leaf halves part when tapped */}
                    <g style={{ transform: open ? "translateX(-20px)" : "translateX(0px)", transition: "transform .45s ease" }}>
                      <ellipse cx={sp.x - 26} cy={sp.y + 6} rx="30" ry="24" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
                      <ellipse cx={sp.x - 44} cy={sp.y - 8} rx="20" ry="16" fill="#388E3C" stroke="#1B5E20" strokeWidth="4" />
                    </g>
                    <g style={{ transform: open ? "translateX(20px)" : "translateX(0px)", transition: "transform .45s ease" }}>
                      <ellipse cx={sp.x + 26} cy={sp.y + 6} rx="30" ry="24" fill="#2E7D32" stroke="#1B5E20" strokeWidth="5" />
                      <ellipse cx={sp.x + 44} cy={sp.y - 8} rx="20" ry="16" fill="#388E3C" stroke="#1B5E20" strokeWidth="4" />
                    </g>
                    <circle cx={sp.x - 30} cy={sp.y - 4} r="4.5" fill="#F48FB1" />
                    <circle cx={sp.x + 34} cy={sp.y - 2} r="4.5" fill="#F48FB1" />
                  </g>
                )}
                {sp.id === "cloud" && (
                  <g>
                    <ellipse cx={sp.x} cy={sp.y + 4} rx="30" ry="18" fill="#120C28" />
                    {pendingSpot === "cloud" && (
                      <g transform={`translate(${sp.x} ${sp.y - 2})`}>
                        <g style={{ animation: "pop-in .3s ease both" }}>
                          <ShardArt />
                        </g>
                      </g>
                    )}
                    <g style={{ transform: open ? "translateX(-34px)" : "translateX(0px)", transition: "transform .45s ease" }}>
                      <circle cx={sp.x - 24} cy={sp.y + 6} r="20" fill="#8E9AAF" stroke="#5C6B7A" strokeWidth="4.5" />
                      <circle cx={sp.x - 44} cy={sp.y + 12} r="14" fill="#8E9AAF" stroke="#5C6B7A" strokeWidth="4" />
                    </g>
                    <g style={{ transform: open ? "translateX(34px)" : "translateX(0px)", transition: "transform .45s ease" }}>
                      <circle cx={sp.x + 24} cy={sp.y + 4} r="22" fill="#8E9AAF" stroke="#5C6B7A" strokeWidth="4.5" />
                      <circle cx={sp.x + 46} cy={sp.y + 12} r="13" fill="#8E9AAF" stroke="#5C6B7A" strokeWidth="4" />
                    </g>
                    <ellipse cx={sp.x} cy={sp.y - 12} rx="26" ry="16" fill="#A5B4C6" stroke="#5C6B7A" strokeWidth="4.5" style={{ transform: open ? "translateY(-16px)" : undefined, transition: "transform .45s ease" }} />
                  </g>
                )}
                {sp.id === "rock" && (
                  <g>
                    <ellipse cx={sp.x - 4} cy={sp.y + 16} rx="36" ry="14" fill="#120C28" />
                    {pendingSpot === "rock" && (
                      <g transform={`translate(${sp.x - 10} ${sp.y + 6})`}>
                        <g style={{ animation: "pop-in .3s ease both" }}>
                          <ShardArt />
                        </g>
                      </g>
                    )}
                    <g transform={`translate(${sp.x} ${sp.y})`}>
                      <g style={{ transform: open ? "rotate(-26deg)" : "rotate(0deg)", transformBox: "fill-box", transformOrigin: "12% 94%", transition: "transform .5s cubic-bezier(.4,1.3,.6,1)" }}>
                        <path d="M -40 26 L -26 -30 L 24 -40 L 46 4 L 34 28 Z" fill="#75707E" stroke="#4E4A5A" strokeWidth="5" strokeLinejoin="round" />
                        <path d="M -26 -30 L 0 -6 L 24 -40 M 0 -6 L 34 28" fill="none" stroke="#4E4A5A" strokeWidth="4" strokeLinecap="round" />
                        <circle cx="-12" cy="8" r="4.5" fill="#37474F" />
                        <circle cx="8" cy="8" r="4.5" fill="#37474F" />
                      </g>
                    </g>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* hiding-spot tap targets */}
      {SPOTS.map((sp) => (
        <button
          key={sp.id}
          onClick={() => tapSpot(sp.id)}
          disabled={openSpots[sp.id] || igniting || ignited || solved || done}
          className="absolute rounded-full"
          style={{
            left: `${pctX(sp.x)}%`,
            top: `${pctY(sp.id === "cloud" ? sp.y : sp.y + 4)}%`,
            width: sp.id === "cloud" ? "18%" : "16%",
            minWidth: 56,
            aspectRatio: sp.id === "cloud" ? "1.7 / 1" : "1.5 / 1",
            transform: "translate(-50%, -50%)",
            background: "transparent",
            cursor: "pointer",
          }}
          aria-label={fa ? (sp.id === "bush" ? "بوته" : sp.id === "cloud" ? "ابر کوچک" : "سنگ") : sp.id === "bush" ? "bush" : sp.id === "cloud" ? "little cloud" : "rock"}
        />
      ))}

      {/* orbiting shards near the star (converge into it on ignite) */}
      {(Object.keys(ORBIT) as SpotId[]).map((id) =>
        openSpots[id] && pendingSpot !== id && !ignited ? (
          <div
            key={id}
            className="pointer-events-none absolute"
            style={{
              left: `${pctX(igniting ? STAR.x : ORBIT[id].x)}%`,
              top: `${pctY(igniting ? STAR.y : ORBIT[id].y)}%`,
              width: "5.4%",
              minWidth: 40,
              aspectRatio: "1 / 1",
              transform: `translate(-50%, -50%) scale(${igniting ? 0.3 : 1})`,
              transition: igniting ? "left .55s ease, top .55s ease, transform .55s ease, opacity .5s ease" : undefined,
              opacity: igniting ? 0 : 1,
              zIndex: 25,
            }}
          >
            <svg viewBox="-20 -20 40 40" className="block w-full" style={{ animation: "bob 2s ease-in-out infinite, pop-in .3s ease both", filter: "drop-shadow(0 0 8px rgba(255,209,84,.9))" }} aria-hidden>
              <ShardArt />
            </svg>
          </div>
        ) : null
      )}

      {/* star tap target */}
      <button
        onClick={tapStar}
        disabled={igniting || ignited || solved || done}
        className="absolute rounded-full"
        style={{
          left: `${pctX(STAR.x)}%`,
          top: `${pctY(STAR.y)}%`,
          width: "27%",
          minWidth: 44,
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          background: "transparent",
          cursor: "pointer",
        }}
        aria-label={fa ? "ستارهٔ جادویی" : "magic star"}
      />

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]" style={{ textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>
          {done
            ? fa ? "ستارهٔ جادویی روشن شد!" : "The magic star shines again!"
            : ready
              ? fa ? "سه قطعه نور کنار ستاره‌اند؛ حالا روی ستاره بزن!" : "Three shards orbit the star; now tap the star!"
              : collected > 0
                ? fa ? `${collected} قطعه از سه قطعه پیدا شد؛ بقیه را پیدا کن!` : `${collected} of 3 shards found; keep searching!`
                : fa ? "ستاره جادویی خاموش شده است؛ سه قطعه نور را در باغ پیدا کن." : "The magic star went dark; find three light shards in the garden."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: 0, right: 0, top: "2.5%", margin: "0 auto", width: "fit-content", background: "#FFD154", color: "#4A3660", border: "3px solid #C9A227", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "ستارهٔ جادویی روشن شد! ⭐" : "The magic star is lit! ⭐"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#FFE082", "#B39DDB", "#7FCB8F"][i]} stroke="#C9A227" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}

function ShardArt() {
  return (
    <g>
      <path d="M 0 -15 L 9 0 L 0 17 L -9 0 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
      <line x1="0" y1="-8" x2="0" y2="8" stroke="#FFE082" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}
