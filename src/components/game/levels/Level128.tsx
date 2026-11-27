"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LevelProps, Lang } from "@/lib/game/types";
import { Scene, Pulse, sfx } from "./shared";
import { num } from "@/lib/game/utils";

/* ------------------------------------------------------------------ */
/* Level 128 — Two Pictures, Three Differences: the same picnic scene  */
/* is drawn twice. Butterfly color, an apple on the blanket and a kite */
/* exist only in one of the two panels. Tap each difference's hotspot  */
/* in either picture; a green dashed ring marks it in both.            */
/* ------------------------------------------------------------------ */

/* Hotspot centers in % of the picture panel (same coords in both). */
const DIFFS: Array<{ fa: string; en: string; left: string; top: string }> = [
  { fa: "تفاوت پروانه", en: "butterfly difference", left: "21.4%", top: "44.7%" },
  { fa: "تفاوت سیب", en: "apple difference", left: "38.6%", top: "80%" },
  { fa: "تفاوت بادبادک", en: "kite difference", left: "78%", top: "18%" },
];

/* The picnic scene; variant 0 = orange butterfly + apple + kite. */
function PicArt({ variant }: { variant: 0 | 1 }) {
  const wing = variant === 0 ? "#FF8C42" : "#FF6B81";
  return (
    <svg viewBox="0 0 350 190" preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      <defs>
        <clipPath id={`pic-blanket-${variant}`}>
          <rect x="52" y="140" width="164" height="44" rx="9" />
        </clipPath>
      </defs>
      {/* sky + grass */}
      <rect x="0" y="0" width="350" height="122" fill="#DFF3FB" />
      <rect x="0" y="122" width="350" height="68" fill="#8BC34A" />
      {/* sun */}
      <g stroke="#3B2E5A" strokeWidth="2.4" strokeLinecap="round">
        <path d="M64 12 V20 M64 48 V56 M42 34 H50 M78 34 H86 M48 18 L54 24 M74 44 L80 50 M80 18 L74 24 M54 44 L48 50" />
      </g>
      <circle cx="64" cy="34" r="13" fill="#FFD154" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="60" cy="32" r="1.7" fill="#3B2E5A" />
      <circle cx="68" cy="32" r="1.7" fill="#3B2E5A" />
      <path d="M60 38 Q64 41 68 38" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      {/* cloud */}
      <ellipse cx="150" cy="26" rx="22" ry="11" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
      <ellipse cx="170" cy="20" rx="15" ry="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="2.6" />
      {/* kite (difference 3: only in variant 0) */}
      {variant === 0 && (
        <g>
          <path d="M259 26 Q245 45 238 66" fill="none" stroke="#3B2E5A" strokeWidth="1.8" opacity="0.6" />
          <path d="M272 9 L285 26 L272 43 L259 26 Z" fill="#6C4AB6" stroke="#3B2E5A" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M272 9 L272 43 M259 26 L285 26" stroke="#3B2E5A" strokeWidth="1.8" />
          <path d="M272 43 Q266 56 275 63 Q282 69 275 77" fill="none" stroke="#3B2E5A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M268 53 L276 56 L269 61 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M279 66 L271 69 L278 74 Z" fill="#FFD154" stroke="#3B2E5A" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}
      {/* tree */}
      <path d="M312 132 L314 92 L326 92 L328 132 Z" fill="#C68B59" stroke="#3B2E5A" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="318" cy="64" r="30" fill="#4CAF50" stroke="#3B2E5A" strokeWidth="3.2" />
      <circle cx="296" cy="86" r="17" fill="#66BB6A" stroke="#3B2E5A" strokeWidth="3" />
      <circle cx="336" cy="88" r="14" fill="#66BB6A" stroke="#3B2E5A" strokeWidth="3" />
      {/* checkered picnic blanket */}
      <rect x="52" y="140" width="164" height="44" rx="9" fill="#FAFAFA" stroke="#3B2E5A" strokeWidth="3" />
      <g clipPath={`url(#pic-blanket-${variant})`}>
        {Array.from({ length: 16 }, (_, k) => {
          const c = k % 8;
          const r = Math.floor(k / 8);
          return (c + r) % 2 === 0 ? (
            <rect key={k} x={52 + c * 21} y={140 + r * 22} width="21" height="21" rx="3" fill="#FF5A5F" opacity="0.92" />
          ) : null;
        })}
      </g>
      {/* picnic basket */}
      <g>
        <path d="M162 116 Q187 90 212 116" fill="none" stroke="#3B2E5A" strokeWidth="4" />
        <path d="M154 122 L160 166 Q161 172 168 172 L202 172 Q209 172 210 166 L216 122 Z" fill="#D9A05B" stroke="#3B2E5A" strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M158 138 Q185 144 212 138 M160 152 Q185 158 210 152" fill="none" stroke="#B97E42" strokeWidth="3" />
        <path d="M172 124 L174 170 M198 124 L196 170" stroke="#B97E42" strokeWidth="2.6" />
        <rect x="146" y="112" width="72" height="13" rx="6.5" fill="#C68B59" stroke="#3B2E5A" strokeWidth="3.2" />
      </g>
      {/* apple (difference 2: only in variant 0) */}
      {variant === 0 && (
        <g>
          <path d="M135 151 Q136 146 139 144" fill="none" stroke="#8B5E3C" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="135" cy="159" r="9.5" fill="#FF5A5F" stroke="#3B2E5A" strokeWidth="2.8" />
          <circle cx="131" cy="155" r="2.2" fill="#FAFAFA" opacity="0.8" />
        </g>
      )}
      {/* butterfly (difference 1: color changes) */}
      <g>
        <ellipse cx="66" cy="79" rx="10" ry="7.5" fill={wing} stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(-24 66 79)" />
        <ellipse cx="84" cy="79" rx="10" ry="7.5" fill={wing} stroke="#3B2E5A" strokeWidth="2.8" transform="rotate(24 84 79)" />
        <ellipse cx="68" cy="92" rx="7" ry="5.5" fill={wing} stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(-18 68 92)" />
        <ellipse cx="82" cy="92" rx="7" ry="5.5" fill={wing} stroke="#3B2E5A" strokeWidth="2.6" transform="rotate(18 82 92)" />
        <ellipse cx="75" cy="86" rx="3.4" ry="8.5" fill="#3B2E5A" />
        <circle cx="70" cy="77" r="1.8" fill="#FAFAFA" />
        <circle cx="80" cy="77" r="1.8" fill="#FAFAFA" />
        <path d="M72 78 Q69 71 65 69 M78 78 Q81 71 85 69" fill="none" stroke="#3B2E5A" strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* grass tufts */}
      <path d="M28 176 Q30 168 28 163 M34 176 Q36 169 36 165" fill="none" stroke="#57B257" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M250 172 Q252 164 250 159 M256 172 Q258 165 258 161" fill="none" stroke="#57B257" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/* One picture panel's content: art + the three invisible hotspots. */
function Pic({
  variant,
  found,
  onTap,
  interactive,
  lang,
  hintOn,
  hintIdx,
}: {
  variant: 0 | 1;
  found: boolean[];
  onTap: (i: number) => void;
  interactive: boolean;
  lang: Lang;
  hintOn: boolean;
  hintIdx: number;
}) {
  return (
    <div className="relative h-full w-full" dir="ltr">
      <PicArt variant={variant} />
      {DIFFS.map((d, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: d.left, top: d.top, width: "18%", aspectRatio: "1 / 1", transform: "translate(-50%, -50%)" }}
        >
          {found[i] && (
            <div
              className="pointer-events-none absolute rounded-full border-4 border-dashed border-[#4CAF50]"
              style={{ inset: "-4px", boxShadow: "0 0 12px rgba(76,175,80,.65)", animation: "pop-in .35s ease-out both" }}
              aria-hidden
            />
          )}
          <Pulse active={hintOn && i === hintIdx} className="h-full w-full">
            <button
              type="button"
              onClick={() => onTap(i)}
              disabled={!interactive || found[i]}
              aria-label={lang === "fa" ? d.fa : d.en}
              className="block h-full w-full cursor-pointer rounded-full"
            />
          </Pulse>
        </div>
      ))}
    </div>
  );
}

function HeartSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 21 Q3 14 3 8 Q3 3 8 3 Q11 3 12 6 Q13 3 16 3 Q21 3 21 8 Q21 14 12 21 Z" fill="#FF6B81" stroke="#3B2E5A" strokeWidth="2" />
    </svg>
  );
}

export default function Level128({ lang, solved, onSolved, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<boolean[]>([false, false, false]);
  const [won, setWon] = useState(false);
  const doneRef = useRef(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onSolved();
  }, [onSolved]);

  const tap = useCallback(
    (i: number) => {
      if (solved || won || found[i]) return;
      const nf = [...found];
      nf[i] = true;
      setFound(nf);
      sfx.pop();
      const cnt = nf.filter(Boolean).length;
      onProgress(cnt / 3);
      if (cnt === 3) {
        setWon(true);
        sfx.fanfare();
        timers.current.push(setTimeout(finish, 1200));
      }
    },
    [solved, won, found, onProgress, finish]
  );

  const hintOn = hintPulse > 0 && !solved && !won;
  const hintIdx = found.findIndex((f) => !f);

  return (
    <Scene bg="#FDF6E9">
      {/* two identical picture panels, kept LTR so they align perfectly */}
      {([0, 1] as const).map((v) => (
        <div
          key={v}
          className="absolute left-[6%] w-[88%] overflow-hidden rounded-2xl border-4 border-[#3B2E5A] bg-white"
          style={{ top: v === 0 ? "2%" : "52%", height: "46%" }}
        >
          <Pic variant={v} found={found} onTap={tap} interactive={!solved && !won} lang={lang} hintOn={hintOn} hintIdx={hintIdx} />
          <div
            className="absolute left-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154] text-base font-black text-[#3B2E5A]"
            aria-hidden
          >
            {num(v + 1, lang)}
          </div>
        </div>
      ))}

      {/* win celebration: confetti hearts */}
      {won &&
        [
          { left: "14%", top: "8%" },
          { left: "46%", top: "47%" },
          { left: "74%", top: "9%" },
        ].map((p, i) => (
          <div
            key={i}
            className="pointer-events-none absolute z-50"
            style={{ left: p.left, top: p.top, animation: `float-up 1.4s ${i * 0.22}s ease-out infinite` }}
            aria-hidden
          >
            <HeartSvg className="w-6" />
          </div>
        ))}
    </Scene>
  );
}
