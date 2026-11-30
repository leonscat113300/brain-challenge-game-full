"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 117 — «میوه‌چین باغ» / The Garden Sorter: tap a shelf item to  */
/* select it, then tap the right basket — fruits or vegetables.        */
/* ------------------------------------------------------------------ */

type ItemId = "apple" | "cherry" | "grape" | "banana" | "carrot" | "mushroom" | "lettuce" | "sprout";
type BasketId = "fruits" | "veggies";

interface ItemCfg {
  id: ItemId;
  fruit: boolean;
  fa: string;
  en: string;
}

const ITEMS: ItemCfg[] = [
  { id: "apple", fruit: true, fa: "سیب", en: "Apple" },
  { id: "cherry", fruit: true, fa: "گیلاس", en: "Cherry" },
  { id: "grape", fruit: true, fa: "انگور", en: "Grape" },
  { id: "banana", fruit: true, fa: "موز", en: "Banana" },
  { id: "carrot", fruit: false, fa: "هویج", en: "Carrot" },
  { id: "mushroom", fruit: false, fa: "قارچ", en: "Mushroom" },
  { id: "lettuce", fruit: false, fa: "کاهو", en: "Lettuce" },
  { id: "sprout", fruit: false, fa: "جوانه", en: "Sprout" },
];

const MINI_POS = [
  { l: "24%", t: "40%" },
  { l: "56%", t: "36%" },
  { l: "32%", t: "62%" },
  { l: "64%", t: "58%" },
];

/* ---------------- hand-drawn mini item art ---------------- */

function ItemArt({ id }: { id: ItemId }) {
  switch (id) {
    case "apple":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path d="M32 20 Q31 12 37 8" fill="none" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="42" cy="13" rx="8" ry="5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-20 42 13)" />
          <circle cx="32" cy="39" r="20" fill="#E4572E" stroke="#3B2E5A" strokeWidth="3.5" />
          <ellipse cx="25" cy="33" rx="4.5" ry="7" fill="#FAFAFA" opacity="0.4" transform="rotate(-16 25 33)" />
        </svg>
      );
    case "cherry":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path d="M22 36 Q24 18 36 12" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44 34 Q40 18 36 12" fill="none" stroke="#3B2E5A" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="45" cy="11" rx="8" ry="4.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-14 45 11)" />
          <circle cx="22" cy="44" r="10.5" fill="#E4572E" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="44" cy="42" r="10.5" fill="#E4572E" stroke="#3B2E5A" strokeWidth="3.4" />
          <circle cx="19" cy="41" r="2.4" fill="#FAFAFA" opacity="0.6" />
          <circle cx="41" cy="39" r="2.4" fill="#FAFAFA" opacity="0.6" />
        </svg>
      );
    case "grape":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path d="M32 20 L32 9" stroke="#3B2E5A" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="40" cy="10" rx="8" ry="4.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(18 40 10)" />
          {[
            [25, 28],
            [39, 28],
            [32, 34],
            [26, 42],
            [38, 42],
            [32, 49],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="7.5" fill="#9C7BD8" stroke="#3B2E5A" strokeWidth="3" />
          ))}
        </svg>
      );
    case "banana":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path
            d="M11 18 C13 40 30 53 51 46 C56 44 57 38 52 40 C36 46 21 36 18 19 C17 13 10 12 11 18 Z"
            fill="#FFD154"
            stroke="#3B2E5A"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <circle cx="11" cy="17" r="2.6" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="2" />
        </svg>
      );
    case "carrot":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path d="M28 21 Q25 12 19 9 M32 20 L32 10 M36 21 Q39 12 45 9" fill="none" stroke="#4CAF50" strokeWidth="4" strokeLinecap="round" />
          <path d="M25 24 Q32 19 39 24 L33 56 Q32 60 31 56 Z" fill="#FF8C42" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
        </svg>
      );
    case "mushroom":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <rect x="25" y="36" width="14" height="18" rx="7" fill="#E8B88A" stroke="#3B2E5A" strokeWidth="3.4" />
          <path d="M10 34 Q10 12 32 12 Q54 12 54 34 Q54 38 48 38 L16 38 Q10 38 10 34 Z" fill="#E4572E" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          <circle cx="22" cy="24" r="3.6" fill="#FAFAFA" />
          <circle cx="36" cy="20" r="3.2" fill="#FAFAFA" />
          <circle cx="44" cy="28" r="3" fill="#FAFAFA" />
        </svg>
      );
    case "lettuce":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <path d="M32 10 Q50 12 50 28 Q56 40 44 50 Q32 58 20 50 Q8 40 14 28 Q14 12 32 10 Z" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
          <path d="M32 18 Q42 22 42 32 M32 24 Q24 28 24 38 M32 34 Q34 42 30 48" fill="none" stroke="#3B8C3F" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "sprout":
      return (
        <svg viewBox="0 0 64 64" className="h-auto w-full" aria-hidden>
          <ellipse cx="32" cy="55" rx="12" ry="4" fill="#8B5E3C" stroke="#3B2E5A" strokeWidth="3" />
          <path d="M32 54 Q31 40 32 26" fill="none" stroke="#3B8C3F" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="22" cy="20" rx="10" ry="6.5" fill="#6BC36B" stroke="#3B2E5A" strokeWidth="3.2" transform="rotate(-30 22 20)" />
          <ellipse cx="42" cy="18" rx="10" ry="6.5" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.2" transform="rotate(24 42 18)" />
        </svg>
      );
  }
}

function BasketSvg({ color, dark }: { color: string; dark: string }) {
  return (
    <svg viewBox="0 0 120 96" className="h-auto w-full" aria-hidden>
      {/* rim */}
      <rect x="10" y="8" width="100" height="18" rx="9" fill={dark} stroke="#3B2E5A" strokeWidth="4" />
      {/* trapezoid body */}
      <path d="M18 26 L102 26 L92 82 Q91 88 84 88 L36 88 Q29 88 28 82 Z" fill={color} stroke="#3B2E5A" strokeWidth="4" strokeLinejoin="round" />
      {/* woven pattern */}
      <path d="M22 40 L98 40 M24 54 L96 54 M26 68 L94 68" stroke="rgba(59,46,90,0.25)" strokeWidth="3" />
      <path d="M38 26 L42 88 M60 26 L60 88 M82 26 L78 88" stroke="rgba(59,46,90,0.16)" strokeWidth="3" />
    </svg>
  );
}

export default function Level117({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [selected, setSelected] = useState<ItemId | null>(null);
  const [placed, setPlaced] = useState<ItemId[]>([]);
  const [wrongShake, setWrongShake] = useState<{ basket: BasketId; k: number } | null>(null);
  const [won, setWon] = useState(false);
  const [hearts, setHearts] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tapItem = useCallback(
    (id: ItemId) => {
      if (solved || won || placed.includes(id)) return;
      sfx.click();
      setSelected((prev) => (prev === id ? null : id));
    },
    [solved, won, placed]
  );

  const tapBasket = useCallback(
    (basket: BasketId) => {
      if (solved || won || selected === null) return;
      const item = ITEMS.find((it) => it.id === selected);
      if (!item) return;
      if (item.fruit === (basket === "fruits")) {
        const next = [...placed, item.id];
        setPlaced(next);
        setSelected(null);
        sfx.pop();
        onProgress((next.length / 8) * 0.9);
        if (next.length === 8) {
          setWon(true);
          setHearts(true);
          sfx.cheer();
          timers.current.push(setTimeout(finish, 1100));
        }
      } else {
        setWrongShake((w) => ({ basket, k: (w && w.basket === basket ? w.k : 0) + 1 }));
        setSelected(null);
        sfx.fail();
        onMistake({
          fa: `«${item.fa}» به این سبد تعلق ندارد!`,
          en: `"${item.en}" doesn't belong in this basket!`,
        });
        timers.current.push(setTimeout(() => setWrongShake(null), 700));
      }
    },
    [solved, won, selected, placed, onProgress, onMistake, finish]
  );

  const firstLeftIdx = ITEMS.findIndex((it) => !placed.includes(it.id));

  return (
    <Scene bg="linear-gradient(180deg,#CDEFF7 0%,#DFF3E1 55%,#A8DF9C 100%)">
      {/* decor: sun + cloud */}
      <div className="pointer-events-none absolute right-[6%] top-[4%] w-[12%]" aria-hidden>
        <svg viewBox="0 0 100 100">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="50" y1="14" x2="50" y2="3" stroke="#FFD154" strokeWidth="5" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
          ))}
          <circle cx="50" cy="50" r="24" fill="#FFD154" stroke="#3B2E5A" strokeWidth="4" />
          <circle cx="43" cy="46" r="2.4" fill="#3B2E5A" />
          <circle cx="57" cy="46" r="2.4" fill="#3B2E5A" />
          <path d="M44 55 Q50 61 56 55" fill="none" stroke="#3B2E5A" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>
      <div className="pointer-events-none absolute left-[6%] top-[5%] w-[16%]" aria-hidden>
        <svg viewBox="0 0 120 50">
          <ellipse cx="38" cy="30" rx="26" ry="12" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
          <ellipse cx="74" cy="24" rx="30" ry="15" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3.5" />
        </svg>
      </div>

      {/* floating hearts on success */}
      {hearts &&
        [
          { l: "41%", b: "38%", d: 0 },
          { l: "49%", b: "34%", d: 0.2 },
          { l: "56%", b: "39%", d: 0.4 },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-30"
            style={{ left: p.l, bottom: p.b, animation: `float-up 1.3s ${p.d}s ease-out infinite` }}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" className="w-7">
              <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
            </svg>
          </div>
        ))}

      {/* top shelf: 8 items */}
      <div className="absolute inset-x-0 top-[2.5%] flex justify-center">
        <div className="grid w-[min(94%,360px)] grid-cols-4 gap-2">
          {ITEMS.map((it, i) => {
            const isPlaced = placed.includes(it.id);
            const isSelected = selected === it.id;
            const isHint = i === firstLeftIdx;
            return (
              <Pulse key={it.id} active={isHint && hintPulse > 0 && !solved && !won} className="rounded-2xl">
                <button
                  type="button"
                  onClick={() => tapItem(it.id)}
                  disabled={solved || won || isPlaced}
                  aria-label={lang === "fa" ? it.fa : it.en}
                  className={`block w-full rounded-2xl p-1 transition-transform ${isSelected ? "scale-[1.12] ring-4 ring-[#FFD154]" : ""}`}
                >
                  <span
                    className="mx-auto block w-[58%]"
                    style={{
                      animation: isSelected
                        ? "bob 1.1s ease-in-out infinite"
                        : isPlaced
                          ? "pop-in .4s ease-in reverse forwards"
                          : undefined,
                    }}
                    aria-hidden
                  >
                    <ItemArt id={it.id} />
                  </span>
                  <span className={`block text-center text-[10px] font-black leading-4 text-[#3B2E5A] ${isPlaced ? "opacity-0" : ""}`}>
                    {lang === "fa" ? it.fa : it.en}
                  </span>
                </button>
              </Pulse>
            );
          })}
        </div>
      </div>

      {/* bottom baskets */}
      <div className="absolute inset-x-0 bottom-[2.5%] flex items-end justify-center gap-[3%] px-3">
        {(
          [
            { id: "fruits" as BasketId, color: "#FF6B81", dark: "#E14B63", fa: "میوه‌ها", en: "Fruits" },
            { id: "veggies" as BasketId, color: "#4CAF50", dark: "#3B8C3F", fa: "سبزیجات", en: "Vegetables" },
          ]
        ).map((bk) => {
          const contents = ITEMS.filter((it) => it.fruit === (bk.id === "fruits") && placed.includes(it.id));
          const isWrong = wrongShake !== null && wrongShake.basket === bk.id;
          const wrongK = isWrong && wrongShake ? wrongShake.k : 0;
          return (
            <button
              key={bk.id}
              type="button"
              onClick={() => tapBasket(bk.id)}
              disabled={solved || won}
              aria-label={lang === "fa" ? bk.fa : bk.en}
              className="relative block w-[44%] max-w-[190px] cursor-pointer"
            >
              <span
                key={`bk-${bk.id}-${wrongK}`}
                className="relative block w-full"
                style={{ animation: won ? "wobble .8s ease-in-out" : isWrong ? "shake-hard .5s ease-in-out" : undefined }}
              >
                <BasketSvg color={bk.color} dark={bk.dark} />
                {contents.map((it, idx) => (
                  <span
                    key={it.id}
                    aria-hidden
                    className="pointer-events-none absolute block w-[36%]"
                    style={{ left: MINI_POS[idx].l, top: MINI_POS[idx].t, animation: "pop-in .3s ease-out" }}
                  >
                    <ItemArt id={it.id} />
                  </span>
                ))}
                {/* counter chip n/4 */}
                <span
                  className="absolute -top-2 end-1 rounded-full border-2 border-[#3B2E5A] bg-white px-2 py-0.5 text-[11px] font-black text-[#3B2E5A]"
                  dir="ltr"
                >
                  {num(contents.length, lang)}/{num(4, lang)}
                </span>
              </span>
              <span className="mt-1 block text-center text-sm font-black text-[#3B2E5A]">{lang === "fa" ? bk.fa : bk.en}</span>
            </button>
          );
        })}
      </div>
    </Scene>
  );
}
