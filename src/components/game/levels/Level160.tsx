"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang, LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 160 — The Heavy Backpack. DOCX: کتاب‌های غیرضروری را از کیف    */
/* خارج کن و فقط کتاب‌های برنامه امروز را نگه دار. Six items live in   */
/* the bag; only Math/Science/Reading (today's schedule) must stay.    */
/* Drag History, the ball and the teddy into the extras basket.        */
/* Dragging a needed book out costs a mistake and it jumps back in.    */
/* ------------------------------------------------------------------ */

interface Item {
  id: string;
  label: { fa: string; en: string };
  color: string;
  kind: "book" | "ball" | "teddy";
  needed: boolean;
  pos: { left: string; top: string };
  w: number;
}

const ITEMS: Item[] = [
  { id: "math", label: { fa: "ریاضی", en: "Math" }, color: "#FF6B81", kind: "book", needed: true, pos: { left: "14%", top: "34%" }, w: 15 },
  { id: "sci", label: { fa: "علوم", en: "Science" }, color: "#4CAF50", kind: "book", needed: true, pos: { left: "29%", top: "30%" }, w: 15 },
  { id: "fa", label: { fa: "فارسی", en: "Reading" }, color: "#FFD154", kind: "book", needed: true, pos: { left: "17%", top: "52%" }, w: 15 },
  { id: "hist", label: { fa: "تاریخ", en: "History" }, color: "#B197FC", kind: "book", needed: false, pos: { left: "31%", top: "54%" }, w: 15 },
  { id: "ball", label: { fa: "توپ", en: "Ball" }, color: "#FF8C42", kind: "ball", needed: false, pos: { left: "26%", top: "72%" }, w: 13 },
  { id: "teddy", label: { fa: "خرس", en: "Teddy" }, color: "#A97142", kind: "teddy", needed: false, pos: { left: "12%", top: "73%" }, w: 13 },
];

function ItemSvg({ item }: { item: Item }) {
  if (item.kind === "book") {
    return (
      <svg viewBox="0 0 90 110" className="block w-full" aria-hidden>
        <rect x="8" y="6" width="74" height="96" rx="10" fill={item.color} stroke="#3B2E5A" strokeWidth="4" />
        <rect x="18" y="26" width="54" height="30" rx="7" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
        <text x="45" y="48" textAnchor="middle" fontSize="13" fontWeight="900" fill="#3B2E5A">
          {item.label.fa}
        </text>
        <path d="M20 80 h50" stroke="#FAFAFA" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (item.kind === "ball") {
    return (
      <svg viewBox="0 0 80 80" className="block w-full" aria-hidden>
        <circle cx="40" cy="40" r="32" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M40 22 L45 35 L59 35 L48 44 L52 58 L40 49 L28 58 L32 44 L21 35 L35 35 Z" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 90" className="block w-full" aria-hidden>
      <circle cx="40" cy="34" r="24" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.6" />
      <circle cx="22" cy="18" r="9" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="58" cy="18" r="9" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="32" cy="32" r="4" fill="#3B2E5A" />
      <circle cx="48" cy="32" r="4" fill="#3B2E5A" />
      <ellipse cx="40" cy="42" rx="7" ry="5.4" fill="#FFF3D6" stroke="#3B2E5A" strokeWidth="2.4" />
      <ellipse cx="40" cy="70" rx="22" ry="18" fill="#C98A5B" stroke="#3B2E5A" strokeWidth="3.6" />
    </svg>
  );
}

export default function Level160({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [basketBounce, setBasketBounce] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null, null, null]);
  const basketRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const dropItem = (i: number, api?: { reset: () => void }) => {
    if (solved || doneRef.current) return;
    const item = ITEMS[i];
    /* array ref must be wrapped: overElement reads `.current` itself */
    if (overElement({ current: itemRefs.current[i] }, basketRef, 30)) {
      if (item.needed) {
        /* today needs this book: it jumps back into the bag */
        sfx.pop();
        setShakeIdx(i);
        timers.current.push(setTimeout(() => setShakeIdx(null), 500));
        timers.current.push(setTimeout(() => api?.reset(), 60));
        onMistake(lang === "fa" ? { fa: "این کتاب امروز لازم است!", en: "Today needs this book!" } : undefined);
      } else {
        sfx.coin();
        setBasketBounce(true);
        timers.current.push(setTimeout(() => setBasketBounce(false), 500));
        setRemoved((prev) => {
          const next = [...prev, item.id];
          const n = next.length;
          onProgress(n / 3);
          if (n === 3) {
            doneRef.current = true;
            setDone(true);
            onProgress(1);
            sfx.sparkle();
            timers.current.push(setTimeout(() => sfx.cheer(), 500));
            timers.current.push(setTimeout(() => sfx.fanfare(), 900));
            timers.current.push(setTimeout(() => onSolved(), 1600));
          }
          return next;
        });
      }
    } else {
      api?.reset();
    }
  };

  /* one drag controller per item (fixed order) */
  const d0 = useDragMove((_d, api) => dropItem(0, api));
  const d1 = useDragMove((_d, api) => dropItem(1, api));
  const d2 = useDragMove((_d, api) => dropItem(2, api));
  const d3 = useDragMove((_d, api) => dropItem(3, api));
  const d4 = useDragMove((_d, api) => dropItem(4, api));
  const d5 = useDragMove((_d, api) => dropItem(5, api));
  const drags = [d0, d1, d2, d3, d4, d5];

  const weightLeft = ((3 - removed.length) / 3) * 100;

  return (
    <Scene bg="linear-gradient(180deg,#E9F6DB 0%,#DBEFC6 100%)">
      {/* weight meter */}
      <div className="absolute rounded-2xl border-[3px] border-[#3B2E5A] bg-white px-3 py-2" style={{ left: "3%", top: "3%", width: "34%" }}>
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-black text-[#3B2E5A]">{lang === "fa" ? "وزن کیف" : "Bag weight"}</span>
          <span className={`text-[11px] font-black ${done ? "text-[#2FA898]" : "text-[#B02E44]"}`} role="status">
            {done ? (lang === "fa" ? "سبک شد!" : "Light!") : lang === "fa" ? "سنگین!" : "Heavy!"}
          </span>
        </div>
        <div className="mt-1 h-3.5 rounded-full border-2 border-[#3B2E5A] bg-[#F3F0FA]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.max(0, weightLeft)}%`, background: done ? "#4CAF50" : "#FF6B81" }}
          />
        </div>
      </div>

      {/* today's schedule card */}
      <div
        className="absolute rounded-2xl border-[3px] border-[#3B2E5A] bg-white px-3 py-2"
        style={{ right: "3%", top: "3%", width: "40%", filter: hintPulse > 0 && !solved && !done ? "drop-shadow(0 0 10px #FFD154)" : undefined }}
        aria-label={lang === "fa" ? "برنامهٔ امروز" : "today's schedule"}
      >
        <div className="text-[11px] font-black text-[#6C4AB6]">{lang === "fa" ? "برنامهٔ امروز" : "Today"}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {ITEMS.filter((it) => it.needed).map((it) => (
            <span key={it.id} className="rounded-full border-2 border-[#3B2E5A] px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]" style={{ background: `${it.color}33` }}>
              {lang === "fa" ? it.label.fa : it.label.en}
            </span>
          ))}
        </div>
      </div>

      {/* open backpack */}
      <svg viewBox="0 0 220 240" className="absolute" style={{ left: "3%", top: "24%", width: "48%", animation: done ? "wobble .6s ease-in-out" : undefined }} aria-hidden>
        <ellipse cx="110" cy="230" rx="86" ry="6" fill="#3B2E5A" opacity="0.12" />
        <path d="M40 90 Q40 40 110 40 Q180 40 180 90 L180 200 Q180 220 110 220 Q40 220 40 200 Z" fill="#2B9EB3" stroke="#3B2E5A" strokeWidth="4.4" />
        <path d="M60 96 Q60 66 110 66 Q160 66 160 96 L160 112 L60 112 Z" fill="#1F7C8E" stroke="#3B2E5A" strokeWidth="3.6" />
        <rect x="84" y="140" width="52" height="44" rx="10" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.6" />
        <path d="M110 148 L110 176 M96 162 L124 162" stroke="#2B9EB3" strokeWidth="4" strokeLinecap="round" />
        <path d="M84 40 Q110 22 136 40" fill="none" stroke="#3B2E5A" strokeWidth="6" strokeLinecap="round" />
      </svg>

      {/* items inside the bag */}
      {ITEMS.map((item, i) => {
        if (removed.includes(item.id)) return null;
        const d = drags[i];
        return (
          <div
            key={item.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            {...d.bind}
            role="button"
            aria-label={lang === "fa" ? item.label.fa : item.label.en}
            className="absolute cursor-grab"
            style={{
              left: item.pos.left,
              top: item.pos.top,
              width: `${item.w}%`,
              touchAction: "none",
              zIndex: 30,
              transform: `translate(${d.x}px, ${d.y}px)`,
              animation: shakeIdx === i ? "shake-hard .45s ease-in-out" : undefined,
              filter: hintPulse > 0 && !solved && !done && !item.needed ? "drop-shadow(0 0 10px #FFD154)" : undefined,
            }}
          >
            <ItemSvg item={item} />
          </div>
        );
      })}

      {/* extras basket */}
      <div
        ref={basketRef}
        className="absolute grid place-items-end justify-items-center"
        style={{ right: "5%", bottom: "5%", width: "27%", animation: basketBounce ? "wobble .5s ease-in-out" : undefined }}
      >
        <svg viewBox="0 0 130 110" className="block w-full drop-shadow-[0_3px_0_rgba(59,46,90,0.2)]" aria-hidden>
          <path d="M18 40 L112 40 L100 100 Q98 106 92 106 L38 106 Q32 106 30 100 Z" fill="#A97142" stroke="#3B2E5A" strokeWidth="4" />
          <path d="M14 40 Q65 24 116 40" fill="none" stroke="#8C5A2B" strokeWidth="6" strokeLinecap="round" />
          <path d="M40 52 h50 M44 66 h42 M48 80 h34" stroke="#8C5A2B" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
        <span className="absolute -top-1 rounded-full border-2 border-[#3B2E5A] bg-white px-2 py-0.5 text-[10px] font-black text-[#3B2E5A]">
          {lang === "fa" ? "اضافه‌ها" : "Extras"}
        </span>
      </div>

      {/* celebration */}
      {done && (
        <>
          <div
            className="pointer-events-none absolute z-30 w-fit px-4 py-1.5"
            style={{ left: "50%", top: "22%", transform: "translateX(-50%)", background: "#4CAF50", color: "#fff", border: "3px solid #3B2E5A", borderRadius: 999, animation: "pop-in .4s ease both" }}
            role="status"
          >
            <span className="text-sm font-black">{lang === "fa" ? "کیف سبک شد! ایول" : "Backpack lightened!"}</span>
          </div>
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 16 16" className="pointer-events-none absolute z-30 w-[3.2%]" style={{ left: `${26 + i * 22}%`, top: "44%", animation: `confetti-fall 1.4s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <rect x="2" y="2" width="10" height="10" rx="3" fill={["#FFD154", "#1EC8CF", "#FF6B81"][i]} stroke="#3B2E5A" strokeWidth="1.6" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
