"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement, type DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 311 — The Alien Message. DOCX: پیام بیگانگان رمزگذاری شده        */
/* است / نمادهای روی صفحه را با جدول رمز کنار دستگاه تطبیق بده.          */
/* (رمزگشایی) The alien screen shows three glyphs in order: moon,      */
/* star, comet. The code table beside the device translates each glyph */
/* into an object tag. Drag the star/moon/comet tags into the three    */
/* slots under the screen in glyph order; all correct → screen decodes */
/* with a friendly alien → win. Wrong slot → teaching mistake.          */
/* Differs from L271 (letter match) and L312 (color keypad): a legend-  */
/* based translation mapping with draggable token slots.                */
/* ------------------------------------------------------------------ */

type TagKind = "moon" | "star" | "comet";
const EXPECT: TagKind[] = ["moon", "star", "comet"];

function Glyph({ kind }: { kind: TagKind }) {
  if (kind === "moon") {
    return (
      <svg viewBox="0 0 30 30" className="block w-full">
        <path d="M22 4 A12 12 0 1 0 22 26 A15 15 0 0 1 22 4 Z" fill="none" stroke="#7CFFB2" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="24" cy="15" r="2" fill="#7CFFB2" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 30 30" className="block w-full">
        <path d="M15 3 L17.5 11 L26 12 L19 17 L21 26 L15 20.5 L9 26 L11 17 L4 12 L12.5 11 Z" fill="none" stroke="#7CFFB2" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 30" className="block w-full">
      <circle cx="9" cy="20" r="6" fill="none" stroke="#7CFFB2" strokeWidth="2.6" />
      <path d="M13 15 L26 5 M14 20 L27 13 M9 13 L18 3" stroke="#7CFFB2" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function TagIcon({ kind }: { kind: TagKind }) {
  if (kind === "moon") {
    return (
      <svg viewBox="0 0 30 30" className="block w-full">
        <path d="M21 4 A12 12 0 1 0 21 26 A15 15 0 0 1 21 4 Z" fill="#B3E5FC" stroke="#78909C" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 30 30" className="block w-full">
        <path d="M15 2 L18 11 L27 12 L20 17.5 L22 27 L15 21.5 L8 27 L10 17.5 L3 12 L12 11 Z" fill="#FFE28A" stroke="#E6B84C" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 30 30" className="block w-full">
      <circle cx="10" cy="19" r="6.5" fill="#B39DDB" stroke="#7E57C2" strokeWidth="2" />
      <path d="M15 14 L27 4 M15 19 L28 12 M10 12 L19 3" stroke="#B39DDB" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const TAG_LABEL = {
  moon: { fa: "ماه", en: "moon" },
  star: { fa: "ستاره", en: "star" },
  comet: { fa: "شهاب", en: "comet" },
};

export default function Level311({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [filled, setFilled] = useState<(TagKind | null)[]>([null, null, null]);
  const [docked, setDocked] = useState<Record<TagKind, boolean>>({ moon: false, star: false, comet: false });
  const [decoded, setDecoded] = useState(false);
  const [done, setDone] = useState(false);
  const slotRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const tagRefs = {
    moon: useRef<HTMLDivElement>(null),
    star: useRef<HTMLDivElement>(null),
    comet: useRef<HTMLDivElement>(null),
  };
  const filledRef = useRef<(TagKind | null)[]>([null, null, null]);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const makeDrop = (kind: TagKind) => (d: DragState, api: { reset: () => void; setPos: (x: number, y: number) => void }) => {
    if (doneRef.current || solved) return;
    if (docked[kind] || filledRef.current.some((f) => f === kind)) return;
    const tagEl = tagRefs[kind].current;
    let hit = -1;
    for (let i = 0; i < 3; i++) {
      if (overElement(tagEl, slotRefs[i], 12)) {
        hit = i;
        break;
      }
    }
    if (hit < 0) {
      sfx.whoosh();
      api.reset();
      return;
    }
    if (filledRef.current[hit]) {
      sfx.whoosh();
      api.reset();
      return;
    }
    if (EXPECT[hit] !== kind) {
      sfx.fail();
      api.reset();
      onMistake({
        fa: "جدول رمز را نگاه کن؛ این خانه نماد دیگری می‌خواهد!",
        en: "Check the code table; this slot needs a different glyph!",
      });
      return;
    }
    // snap into the slot
    const slot = slotRefs[hit].current;
    const el = tagEl;
    if (slot && el) {
      const sr = slot.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      api.setPos(d.x + (sr.left + sr.width / 2 - (er.left + er.width / 2)), d.y + (sr.top + sr.height / 2 - (er.top + er.height / 2)));
    }
    sfx.coin();
    const nf = [...filledRef.current];
    nf[hit] = kind;
    filledRef.current = nf;
    setFilled(nf);
    setDocked((dd) => ({ ...dd, [kind]: true }));
    onProgress(0.3 + nf.filter(Boolean).length * 0.2);
    if (nf.every(Boolean) && !doneRef.current) {
      doneRef.current = true;
      timers.current.push(setTimeout(() => {
        setDecoded(true);
        sfx.chime();
      }, 500));
      timers.current.push(setTimeout(() => sfx.sparkle(), 1300));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1700));
      timers.current.push(setTimeout(() => {
        onProgress(1);
        setDone(true);
        onSolved();
      }, 2300));
    }
  };

  const moonTag = useDragMove(makeDrop("moon"));
  const starTag = useDragMove(makeDrop("star"));
  const cometTag = useDragMove(makeDrop("comet"));
  const movers: Record<TagKind, ReturnType<typeof useDragMove>> = { moon: moonTag, star: starTag, comet: cometTag };

  return (
    <Scene bg="linear-gradient(180deg,#1C1631 0%,#2B2150 55%,#241C38 100%)">
      {/* stars */}
      {[
        { l: "88%", t: "12%" }, { l: "92%", t: "40%" }, { l: "56%", t: "8%" }, { l: "84%", t: "70%" },
        { l: "94%", t: "88%" },
      ].map((s, i) => (
        <svg key={i} viewBox="0 0 12 12" className="pointer-events-none absolute" style={{ left: s.l, top: s.t, width: "1.5%", animation: `breathe ${1.2 + (i % 3) * 0.3}s ${i * 0.2}s ease-in-out infinite` }} aria-hidden>
          <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="#FFF3D6" />
        </svg>
      ))}

      {/* alien device */}
      <div className="absolute" style={{ left: "4%", top: "6%", width: "50%", height: "66%", background: "#33295A", borderRadius: 18, border: "4px solid #7E57C2", boxShadow: "0 6px 0 rgba(0,0,0,0.25)" }}>
        {/* screen */}
        <div
          className="absolute"
          style={{
            left: "7%",
            top: "8%",
            width: "86%",
            height: "42%",
            background: decoded ? "#1E4D38" : "#0E1417",
            borderRadius: 12,
            border: "3px solid #455A64",
            transition: "background .6s ease",
          }}
        >
          <div className="flex h-full items-center justify-around px-2">
            {EXPECT.map((g, i) => (
              <div key={i} style={{ width: "22%", opacity: decoded ? 0.35 : 1 }} aria-hidden>
                <Glyph kind={g} />
              </div>
            ))}
          </div>
          {/* decoded alien + greeting */}
          {decoded && (
            <div className="absolute inset-0 flex items-center justify-center gap-2" style={{ animation: "pop-in .5s ease both" }} aria-hidden>
              <svg viewBox="0 0 40 40" style={{ width: "26%" }}>
                <ellipse cx="20" cy="18" rx="12" ry="14" fill="#A5D6A7" />
                <ellipse cx="15" cy="16" rx="4" ry="6" fill="#2E4D2F" />
                <ellipse cx="25" cy="16" rx="4" ry="6" fill="#2E4D2F" />
                <path d="M15 27 q5 4 10 0" fill="none" stroke="#2E4D2F" strokeWidth="2" strokeLinecap="round" />
                <path d="M8 34 L32 34" stroke="#A5D6A7" strokeWidth="5" strokeLinecap="round" />
              </svg>
              <span className="text-base font-black" style={{ color: "#7CFFB2" }}>
                {fa ? "سلام!" : "HELLO!"}
              </span>
            </div>
          )}
        </div>

        {/* slots */}
        <div className="absolute flex items-center justify-between" style={{ left: "7%", top: "56%", width: "86%", height: "26%" }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              ref={slotRefs[i]}
              className="relative"
              style={{
                width: "28%",
                height: "88%",
                background: filled[i] ? "rgba(124,255,178,0.12)" : "rgba(255,255,255,0.06)",
                borderRadius: 12,
                border: `3px dashed ${filled[i] ? "#7CFFB2" : "#5E6BAA"}`,
                filter: hintPulse > 0 && !solved && !filled[i] && EXPECT[i] ? "drop-shadow(0 0 10px #FFD154)" : undefined,
              }}
              aria-hidden
            >
              <span className="absolute" style={{ left: "8%", top: "2%", fontSize: 10, fontWeight: 900, color: "#8F9BC7" }}>
                {i + 1}
              </span>
              {filled[i] && (
                <div className="absolute inset-[18%]" style={{ animation: "pop-in .3s ease both" }}>
                  <TagIcon kind={filled[i]!} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* code table */}
      <div className="absolute" style={{ left: "58%", top: "6%", width: "38%", height: "66%", background: "#FFF8E6", borderRadius: 18, border: "4px solid #8A6D1C" }}>
        <p className="px-3 pt-2 text-center text-xs font-black" style={{ color: "#4A3660" }} aria-hidden>
          {fa ? "جدول رمز" : "Code Table"}
        </p>
        <div className="flex flex-col justify-center gap-1 px-3" style={{ height: "78%" }}>
          {(["moon", "star", "comet"] as TagKind[]).map((k) => (
            <div key={k} className="flex items-center gap-2" style={{ background: "#FFF", borderRadius: 10, border: "2px solid #E6B84C", padding: "3% 5%" }}>
              <div style={{ width: "20%" }} aria-hidden>
                <Glyph kind={k} />
              </div>
              <span className="text-sm font-black" style={{ color: "#8A6D1C" }} aria-hidden>
                =
              </span>
              <div style={{ width: "20%" }} aria-hidden>
                <TagIcon kind={k} />
              </div>
              <span className="text-[11px] font-black" style={{ color: "#4A3660" }} aria-hidden>
                {fa ? TAG_LABEL[k].fa : TAG_LABEL[k].en}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* draggable tags */}
      {([
        { kind: "moon" as TagKind, left: "8%", mover: movers.moon, docked: docked.moon },
        { kind: "star" as TagKind, left: "24%", mover: movers.star, docked: docked.star },
        { kind: "comet" as TagKind, left: "40%", mover: movers.comet, docked: docked.comet },
      ]).map(({ kind, left, mover, docked: isDocked }) => (
        <div
          key={kind}
          ref={tagRefs[kind]}
          {...(isDocked ? {} : mover.bind)}
          className="absolute"
          style={{
            left,
            top: "78%",
            width: "14%",
            transform: `translate(${mover.x}px, ${mover.y}px)`,
            cursor: isDocked ? "default" : mover.dragging ? "grabbing" : "grab",
            pointerEvents: isDocked ? "none" : "auto",
            zIndex: 40,
            filter: hintPulse > 0 && !solved && !isDocked ? "drop-shadow(0 0 14px #FFD154)" : undefined,
          }}
        >
          <div className="rounded-xl border-2 bg-white/95" style={{ borderColor: "#7E57C2", padding: "6% 4%" }}>
            <TagIcon kind={kind} />
            <p className="mt-0.5 text-center text-[10px] font-black leading-none" style={{ color: "#4A3660" }} aria-hidden>
              {fa ? TAG_LABEL[kind].fa : TAG_LABEL[kind].en}
            </p>
          </div>
        </div>
      ))}

      {/* caption */}
      <div className="absolute" style={{ left: "4%", bottom: "2.5%", width: "92%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#E8DCCE]">
          {done
            ? fa ? "پیام رمزگشایی شد!" : "The message is decoded!"
            : decoded
              ? ""
              : fa ? "نمادها را با جدول رمز ترجمه کن و در خانه‌ها بگذار." : "Translate the glyphs with the code table and fill the slots."}
        </p>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div className="pointer-events-none absolute z-40 w-fit px-4 py-1.5" style={{ left: "50%", top: "2.5%", transform: "translateX(-50%)", background: "#7E57C2", color: "#fff", border: "3px solid #5B3A96", borderRadius: 999, animation: "pop-in .4s ease both", whiteSpace: "nowrap" }} role="status">
            <span className="text-sm font-black">{fa ? "رمزگشایی موفق!" : "Decoded!"}</span>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.4%]" style={{ left: `${14 + i * 22}%`, top: "8%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#7CFFB2", "#B39DDB", "#FFE28A", "#B3E5FC"][i]} stroke="#5B3A96" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
