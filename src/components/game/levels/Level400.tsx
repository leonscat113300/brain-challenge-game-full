"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LevelProps } from "@/lib/game/types";
import { Scene, sfx, useDragMove, overElement } from "./shared";
import type { DragState } from "./shared";

/* ------------------------------------------------------------------ */
/* Level 400 — King of the Wizards. DOCX: «پادشاه جادوگران را پیدا     */
/* کن!» / "Find the king of the wizards!"                              */
/* Mechanic: Regalia Hunt Multi-Step Dress (special). A royal courtyard*/
/* with TWO waiting wizards: a young one (orange pointy hat, NO beard) */
/* and an elder (big white beard, gray-blue robe, kind eyes). Three    */
/* royal regalia hide in the scene: a golden CROWN tucked behind the   */
/* waving banner (top-right corner peeks out), a golden STAFF leaning  */
/* behind the bucket (bottom-left), and a purple ROBE draped on the    */
/* flower bush (bottom-right, sleeve visible). STEP 1-3: tap each      */
/* hiding spot → the item pops out with a sparkle and appears in a     */
/* small wooden tray at bottom-center (onProgress(found/3 * 0.7)).     */
/* STEP 4: drag each tray item onto the ELDER's zone (pad 24) → it    */
/* attaches (crown above head, staff in hand, robe on body); dropping  */
/* on the young wizard shakes him + rate-limited mistake; elsewhere    */
/* returns to the tray. All three attached → golden glow, crown        */
/* gleams, elder raises the staff, confetti, chime → fanfare →         */
/* onSolved after ~2s. DIFFERS from L398/L401 (single hidden object):  */
/* three hidden items + a final give-to-the-right-character step.      */
/* hintPulse: outlines the hiding spots, then the elder.               */
/* ------------------------------------------------------------------ */

const pctX = (x: number) => (x / 900) * 96 + 2;
const pctY = (y: number) => (y / 460) * 82 + 2;
const CAPTION_STYLE: React.CSSProperties = { textShadow: "0 1px 3px rgba(255,255,255,.65)" };

/** squared distance between two elements' centers (null-safe for a) */
function distSq(a: HTMLElement | null, b: HTMLElement): number {
  if (!a) return Infinity;
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  const dx = ra.left + ra.width / 2 - (rb.left + rb.width / 2);
  const dy = ra.top + ra.height / 2 - (rb.top + rb.height / 2);
  return dx * dx + dy * dy;
}

type TrayKind = "crown" | "staff" | "robe";

const HIDES: Array<{ kind: TrayKind; x: number; y: number; w: string; h: string; nameFa: string; nameEn: string }> = [
  { kind: "crown", x: 712, y: 172, w: "14%", h: "18%", nameFa: "گوشه‌ای از تاج پشت پرچم", nameEn: "a corner of a crown behind the banner" },
  { kind: "staff", x: 196, y: 296, w: "13%", h: "26%", nameFa: "عصای پشت سطل", nameEn: "a staff behind the bucket" },
  { kind: "robe", x: 788, y: 362, w: "15%", h: "22%", nameFa: "ردای روی بوته‌ها", nameEn: "a robe on the flower bush" },
];

const YOUNG = { x: 350, y: 300 };
const ELDER = { x: 528, y: 298 };

function YoungArt() {
  return (
    <svg viewBox="0 0 130 200" className="block w-full" aria-hidden>
      <ellipse cx="48" cy="190" rx="11" ry="6" fill="#A9773F" stroke="#8C6136" strokeWidth="3" />
      <ellipse cx="82" cy="190" rx="11" ry="6" fill="#A9773F" stroke="#8C6136" strokeWidth="3" />
      <path d="M 65 88 C 34 94 26 150 24 182 L 106 182 C 104 150 96 94 65 88 Z" fill="#C89B6D" stroke="#A87E4F" strokeWidth="4" />
      <path d="M 34 106 Q 20 122 22 138" stroke="#C89B6D" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M 96 106 Q 110 122 108 138" stroke="#C89B6D" strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx="22" cy="140" r="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2" />
      <circle cx="108" cy="140" r="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2" />
      <rect x="42" y="118" width="46" height="9" rx="4" fill="#A87E4F" />
      <circle cx="65" cy="58" r="25" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <circle cx="56" cy="56" r="3" fill="#4E342E" />
      <circle cx="74" cy="56" r="3" fill="#4E342E" />
      <path d="M 58 66 Q 65 72 72 66" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="64" r="3.6" fill="#F8BBD0" opacity="0.8" />
      <circle cx="82" cy="64" r="3.6" fill="#F8BBD0" opacity="0.8" />
      <ellipse cx="65" cy="42" rx="40" ry="9" fill="#E65100" />
      <path d="M 34 42 Q 56 -12 96 42 Q 65 30 34 42 Z" fill="#F57C00" stroke="#E65100" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 58 14 L 60.4 20.5 L 67 21.5 L 62 26 L 63.5 32.5 L 58 29 L 52.5 32.5 L 54 26 L 49 21.5 L 55.6 20.5 Z" fill="#FFD54F" />
    </svg>
  );
}

function ElderArt({ robe, crown, staff, raised }: { robe: boolean; crown: boolean; staff: boolean; raised: boolean }) {
  const arm = robe ? "#8E44AD" : "#78909C";
  const raisedArm = staff && raised;
  return (
    <svg viewBox="0 0 130 200" className="block w-full" aria-hidden>
      <ellipse cx="48" cy="190" rx="11" ry="6" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
      <ellipse cx="82" cy="190" rx="11" ry="6" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
      <path d="M 65 88 C 34 94 26 150 24 182 L 106 182 C 104 150 96 94 65 88 Z" fill="#78909C" stroke="#546E7A" strokeWidth="4" />
      {robe && (
        <g style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "50% 50%" }}>
          <path d="M 65 88 C 34 94 26 150 24 182 L 106 182 C 104 150 96 94 65 88 Z" fill="#8E44AD" stroke="#6C3483" strokeWidth="4" />
          <path d="M 30 174 Q 65 188 100 174" stroke="#FFD154" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 65 92 L 65 150" stroke="#6C3483" strokeWidth="2.5" opacity="0.6" />
        </g>
      )}
      <path d="M 34 106 Q 20 122 22 138" stroke={arm} strokeWidth="10" fill="none" strokeLinecap="round" />
      <circle cx="22" cy="140" r="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2" />
      {raisedArm ? (
        <path d="M 94 104 Q 114 88 108 62" stroke={arm} strokeWidth="10" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M 96 106 Q 110 122 108 138" stroke={arm} strokeWidth="10" fill="none" strokeLinecap="round" />
      )}
      {raisedArm ? (
        <circle cx="108" cy="60" r="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2" />
      ) : (
        <circle cx="108" cy="140" r="6" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="2" />
      )}
      <circle cx="65" cy="58" r="25" fill="#FFE0B2" stroke="#B07B4F" strokeWidth="3" />
      <circle cx="42" cy="52" r="8" fill="#F5F5F0" stroke="#C9C9C0" strokeWidth="2.5" />
      <circle cx="88" cy="52" r="8" fill="#F5F5F0" stroke="#C9C9C0" strokeWidth="2.5" />
      <path d="M 50 54 Q 55 49 60 54" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M 70 54 Q 75 49 80 54" stroke="#4E342E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M 47 45 Q 55 41 62 45" stroke="#E8E8E0" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M 68 45 Q 75 41 83 45" stroke="#E8E8E0" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="65" cy="61" r="2.6" fill="#E0A96D" />
      <path d="M 42 64 Q 38 104 65 116 Q 92 104 88 64 Q 78 76 65 74 Q 52 76 42 64 Z" fill="#F5F5F0" stroke="#C9C9C0" strokeWidth="3" />
      {staff && (
        <g style={{ transformBox: "fill-box", transformOrigin: "50% 100%", transform: raisedArm ? "translateY(-6px) rotate(-4deg)" : "none", transition: "transform .6s ease" }}>
          <line x1="106" y1="42" x2="106" y2="176" stroke="#D9A93C" strokeWidth="9" strokeLinecap="round" />
          <circle cx="106" cy="30" r="12" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" />
          <circle cx="106" cy="30" r="5" fill="#FFF3C4" />
        </g>
      )}
      {crown && (
        <g style={{ animation: "pop-in .4s ease both", transformBox: "fill-box", transformOrigin: "50% 50%" }}>
          <path d="M 45 32 L 45 14 L 55 22 L 65 8 L 75 22 L 85 14 L 85 32 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="3" strokeLinejoin="round" />
          <rect x="44" y="30" width="42" height="8" rx="3" fill="#E0B23F" stroke="#C9A227" strokeWidth="2" />
          <circle cx="54" cy="21" r="2.5" fill="#E57373" />
          <circle cx="65" cy="17" r="2.5" fill="#CE93D8" />
          <circle cx="76" cy="21" r="2.5" fill="#A5D68C" />
        </g>
      )}
    </svg>
  );
}

function CrownArt() {
  return (
    <svg viewBox="0 0 90 70" className="block w-full" aria-hidden>
      <path d="M 10 62 L 10 28 L 26 42 L 45 16 L 64 42 L 80 28 L 80 62 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
      <rect x="9" y="58" width="72" height="10" rx="4" fill="#E0B23F" stroke="#C9A227" strokeWidth="2.5" />
      <circle cx="26" cy="52" r="3.4" fill="#E57373" />
      <circle cx="45" cy="50" r="3.4" fill="#CE93D8" />
      <circle cx="64" cy="52" r="3.4" fill="#A5D68C" />
    </svg>
  );
}

function StaffArt() {
  return (
    <svg viewBox="0 0 80 150" className="block w-full" aria-hidden>
      <line x1="40" y1="24" x2="40" y2="136" stroke="#D9A93C" strokeWidth="9" strokeLinecap="round" />
      <circle cx="40" cy="16" r="13" fill="#FFD54F" stroke="#C9A227" strokeWidth="3.5" />
      <circle cx="40" cy="16" r="5.5" fill="#FFF3C4" />
      <rect x="33" y="44" width="14" height="7" rx="3.5" fill="#C9A227" />
      <rect x="33" y="112" width="14" height="7" rx="3.5" fill="#C9A227" />
    </svg>
  );
}

function RobeArt() {
  return (
    <svg viewBox="0 0 90 80" className="block w-full" aria-hidden>
      <path d="M 45 12 C 22 16 12 40 12 70 L 78 70 C 78 40 68 16 45 12 Z" fill="#8E44AD" stroke="#6C3483" strokeWidth="4" />
      <path d="M 45 12 L 45 66" stroke="#6C3483" strokeWidth="2.5" opacity="0.6" />
      <path d="M 14 66 Q 45 76 76 66" stroke="#FFD154" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M 30 18 Q 22 34 24 52" stroke="#6C3483" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Level400({ lang, solved, onSolved, onMistake, onProgress, hintPulse }: LevelProps) {
  const [found, setFound] = useState<TrayKind[]>([]);
  const [attached, setAttached] = useState<TrayKind[]>([]);
  const [burst, setBurst] = useState<{ kind: TrayKind; t: number } | null>(null);
  const [youngShakeT, setYoungShakeT] = useState(0);
  const [done, setDone] = useState(false);
  const crownRef = useRef<HTMLButtonElement | null>(null);
  const staffRef = useRef<HTMLButtonElement | null>(null);
  const robeRef = useRef<HTMLButtonElement | null>(null);
  const elderZoneRef = useRef<HTMLDivElement | null>(null);
  const youngZoneRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const doneRef = useRef(false);
  const lastWrongRef = useRef(0);
  const fa = lang === "fa";

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const stageGiving = found.length === 3;

  function findItem(kind: TrayKind) {
    if (found.includes(kind) || solved || doneRef.current) return;
    const n = found.length + 1;
    setFound((f) => [...f, kind]);
    onProgress((n / 3) * 0.7);
    sfx.pop();
    timers.current.push(setTimeout(() => sfx.sparkle(), 220));
    setBurst({ kind, t: Date.now() });
    timers.current.push(setTimeout(() => setBurst(null), 950));
  }

  function attachItem(kind: TrayKind) {
    sfx.pop();
    const n = attached.length + 1;
    setAttached((a) => (a.includes(kind) ? a : [...a, kind]));
    onProgress(0.7 + (n / 3) * 0.3);
    if (n === 3 && !doneRef.current) {
      doneRef.current = true;
      onProgress(1);
      sfx.sparkle();
      timers.current.push(setTimeout(() => sfx.chime(), 500));
      timers.current.push(setTimeout(() => sfx.fanfare(), 1100));
      timers.current.push(
        setTimeout(() => {
          setDone(true);
          onSolved();
        }, 2000)
      );
    }
  }

  const giveOnEnd = (kind: TrayKind, ref: React.RefObject<HTMLButtonElement | null>) => (d: DragState, api: { reset: () => void }) => {
    if (solved || doneRef.current || attached.includes(kind)) {
      api.reset();
      return;
    }
    if (!d.everMoved) {
      sfx.click();
      api.reset();
      return;
    }
    /* nearest-center pick between the two wizard zones: their padded
       rects overlap, so a first-match elder check would swallow drops
       meant for the young wizard */
    const elderEl = elderZoneRef.current;
    const youngEl = youngZoneRef.current;
    const dEl = elderEl ? distSq(ref.current, elderEl) : Infinity;
    const dYg = youngEl ? distSq(ref.current, youngEl) : Infinity;
    const overElder = overElement(ref, elderZoneRef, 24);
    const overYoung = overElement(ref, youngZoneRef, 24);
    if (overElder && overYoung) {
      if (dEl <= dYg) {
        api.reset();
        attachItem(kind);
        return;
      }
      api.reset();
      setYoungShakeT(Date.now());
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "او پادشاه نیست! نشان‌ها را به جادوگرِ ریش‌سفید بده.",
        en: "He is not the king! Give the signs to the white-bearded wizard.",
      });
      return;
    }
    if (overElder) {
      api.reset();
      attachItem(kind);
      return;
    }
    if (overYoung) {
      api.reset();
      setYoungShakeT(Date.now());
      const now = Date.now();
      if (now - lastWrongRef.current < 1500) return;
      lastWrongRef.current = now;
      sfx.fail();
      onMistake({
        fa: "او پادشاه نیست! نشان‌ها را به جادوگرِ ریش‌سفید بده.",
        en: "He is not the king! Give the signs to the white-bearded wizard.",
      });
      return;
    }
    /* dropped somewhere else — the item returns to the tray */
    sfx.whoosh();
    api.reset();
  };

  const crownDrag = useDragMove(giveOnEnd("crown", crownRef));
  const staffDrag = useDragMove(giveOnEnd("staff", staffRef));
  const robeDrag = useDragMove(giveOnEnd("robe", robeRef));
  const dragOf: Record<TrayKind, ReturnType<typeof useDragMove>> = { crown: crownDrag, staff: staffDrag, robe: robeDrag };
  const refOf: Record<TrayKind, React.RefObject<HTMLButtonElement | null>> = { crown: crownRef, staff: staffRef, robe: robeRef };

  const burstHide = burst ? HIDES.find((h) => h.kind === burst.kind) : null;
  const hlHides = hintPulse > 0 && !stageGiving && !done && !solved;
  const hlElder = hintPulse > 0 && stageGiving && !done && !solved;

  return (
    <Scene bg="#FDEEDC">
      <style>{`
        @keyframes l400-wave { 0%, 100% { transform: skewY(0deg); } 50% { transform: skewY(2.4deg); } }
        @keyframes l400-shake { 0%, 100% { transform: translateX(0) rotate(0deg); } 20% { transform: translateX(-7px) rotate(-4deg); } 40% { transform: translateX(7px) rotate(4deg); } 60% { transform: translateX(-5px) rotate(-3deg); } 80% { transform: translateX(5px) rotate(3deg); } }
        @keyframes l400-burst { 0% { transform: scale(0) rotate(-30deg); opacity: 0; } 60% { transform: scale(1.3) rotate(8deg); opacity: 1; } 100% { transform: scale(.6) rotate(0deg); opacity: 0; } }
        @keyframes l400-gleam { 0%, 100% { opacity: .3; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.2); } }
      `}</style>

      {/* courtyard scenery */}
      <div className="absolute" style={{ left: "2%", right: "2%", top: "2%", bottom: "16%" }}>
        <svg viewBox="0 0 900 460" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect x="25" y="25" width="850" height="410" rx="28" fill="#E8D9BF" stroke="#C9B48A" strokeWidth="5" />
          {/* ground band */}
          <path d="M 25 396 L 875 396 L 875 407 Q 875 435 847 435 L 53 435 Q 25 435 25 407 Z" fill="#D9C08F" />
          {[120, 260, 400, 540, 680, 820].map((x) => (
            <g key={`g${x}`}>
              <line x1={x} y1="414" x2={x - 5} y2="404" stroke="#B9A268" strokeWidth="3" strokeLinecap="round" />
              <line x1={x + 8} y1="414" x2={x + 13} y2="404" stroke="#B9A268" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
          {/* smiling sun + clouds */}
          <circle cx="112" cy="84" r="26" fill="#FFD54F" stroke="#E0B23F" strokeWidth="3.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={`r${a}`} x1={112 + 32 * Math.cos((a * Math.PI) / 180)} y1={84 + 32 * Math.sin((a * Math.PI) / 180)} x2={112 + 40 * Math.cos((a * Math.PI) / 180)} y2={84 + 40 * Math.sin((a * Math.PI) / 180)} stroke="#E0B23F" strokeWidth="3.5" strokeLinecap="round" />
          ))}
          <circle cx="104" cy="80" r="2.8" fill="#8C6D1F" />
          <circle cx="120" cy="80" r="2.8" fill="#8C6D1F" />
          <path d="M 105 90 Q 112 96 119 90" stroke="#8C6D1F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <ellipse cx="250" cy="70" rx="34" ry="14" fill="#FFFDF5" opacity="0.9" />
          <ellipse cx="282" cy="76" rx="24" ry="11" fill="#FFFDF5" opacity="0.9" />
          <ellipse cx="600" cy="58" rx="30" ry="12" fill="#FFFDF5" opacity="0.9" />

          {/* the golden crown tucked behind the banner (drawn first = behind) */}
          <g>
            <path d="M 676 190 L 676 148 L 695 163 L 713 134 L 731 163 L 749 148 L 749 190 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="695" cy="180" r="3" fill="#E57373" />
            <circle cx="713" cy="178" r="3" fill="#CE93D8" />
            <circle cx="731" cy="180" r="3" fill="#A5D68C" />
          </g>
          {/* waving banner (drawn after the crown → covers its top) */}
          <rect x="692" y="28" width="9" height="132" rx="4" fill="#8D6E63" stroke="#6D4C41" strokeWidth="2.5" />
          <circle cx="696.5" cy="24" r="7" fill="#C9A227" stroke="#8C6D1F" strokeWidth="2.5" />
          <g style={{ transformBox: "fill-box", transformOrigin: "0% 50%", animation: "l400-wave 2.8s ease-in-out infinite" }} key="bannerwave">
            <path d="M 700 45 L 868 45 L 868 152 Q 824 128 782 152 Q 740 176 700 152 Z" fill="#E57373" stroke="#C62828" strokeWidth="4" />
            <circle cx="784" cy="96" r="10" fill="#FFD54F" stroke="#C62828" strokeWidth="2.5" />
          </g>

          {/* the golden staff leaning behind the bucket (drawn first) */}
          {!found.includes("staff") && (
            <g>
              <line x1="140" y1="428" x2="200" y2="240" stroke="#D9A93C" strokeWidth="10" strokeLinecap="round" />
              <circle cx="202" cy="232" r="14" fill="#FFD54F" stroke="#C9A227" strokeWidth="3.5" />
              <circle cx="202" cy="232" r="6" fill="#FFF3C4" />
            </g>
          )}
          {/* the bucket (covers the staff's lower half) */}
          <path d="M 92 352 L 172 352 L 163 424 L 101 424 Z" fill="#A8A29E" stroke="#616161" strokeWidth="4" />
          <rect x="88" y="346" width="88" height="12" rx="5" fill="#8C8880" stroke="#616161" strokeWidth="3" />
          <path d="M 96 348 Q 132 318 168 348" stroke="#616161" strokeWidth="4" fill="none" strokeLinecap="round" />

          {/* the flower bush (drawn first) */}
          <circle cx="755" cy="400" r="30" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
          <circle cx="825" cy="400" r="30" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
          <circle cx="790" cy="360" r="26" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
          <circle cx="790" cy="392" r="38" fill="#7CB56B" stroke="#5E9150" strokeWidth="3" />
          <circle cx="770" cy="378" r="5" fill="#F48FB1" />
          <circle cx="812" cy="372" r="5" fill="#F48FB1" />
          <circle cx="790" cy="408" r="5" fill="#F48FB1" />
          <circle cx="770" cy="378" r="2" fill="#FFD54F" />
          <circle cx="812" cy="372" r="2" fill="#FFD54F" />
          <circle cx="790" cy="408" r="2" fill="#FFD54F" />
          {/* the purple robe draped on the bush (drawn after → on top) */}
          {!found.includes("robe") && (
            <g>
              <path d="M 748 352 Q 790 322 832 352 L 832 402 Q 790 380 748 402 Z" fill="#8E44AD" stroke="#6C3483" strokeWidth="4" />
              <path d="M 752 356 L 744 412 L 762 414 L 768 360 Z" fill="#8E44AD" stroke="#6C3483" strokeWidth="3" strokeLinejoin="round" />
              <rect x="741" y="406" width="22" height="10" rx="4" fill="#6C3483" />
              <path d="M 782 336 Q 792 344 788 360" stroke="#6C3483" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* the wooden tray for found items */}
          {found.length > 0 && (
            <g>
              <rect x="368" y="430" width="164" height="17" rx="8" fill="#8D6E63" stroke="#6D4C41" strokeWidth="3" />
              <rect x="380" y="447" width="10" height="6" rx="2" fill="#6D4C41" />
              <rect x="510" y="447" width="10" height="6" rx="2" fill="#6D4C41" />
            </g>
          )}
        </svg>
      </div>

      {/* invisible give zones (elder = drop target, young = wrong target) */}
      <div
        ref={(el) => {
          elderZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{
          left: `${pctX(ELDER.x)}%`,
          top: `${pctY(ELDER.y)}%`,
          width: "17%",
          minWidth: 110,
          height: "36%",
          transform: "translate(-50%, -50%)",
          zIndex: 6,
          border: hlElder ? "4px dashed #FFD154" : undefined,
          borderRadius: 20,
          background: hlElder ? "rgba(255,209,84,.10)" : undefined,
        }}
        aria-hidden
      />
      <div
        ref={(el) => {
          youngZoneRef.current = el;
        }}
        className="pointer-events-none absolute"
        style={{ left: `${pctX(YOUNG.x)}%`, top: `${pctY(YOUNG.y)}%`, width: "17%", minWidth: 110, height: "36%", transform: "translate(-50%, -50%)", zIndex: 6 }}
        aria-hidden
      />

      {/* the young wizard (orange hat, no beard) */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(YOUNG.x)}%`, top: `${pctY(YOUNG.y)}%`, width: "13%", minWidth: 92, transform: "translate(-50%, -50%)", zIndex: 8 }}
        aria-hidden
      >
        <div key={youngShakeT} style={{ animation: youngShakeT ? "l400-shake .5s ease both" : undefined, filter: "drop-shadow(0 3px 4px rgba(0,0,0,.2))" }}>
          <YoungArt />
        </div>
      </div>

      {/* the elder wizard (white beard — the real king) */}
      <div
        className="pointer-events-none absolute"
        style={{ left: `${pctX(ELDER.x)}%`, top: `${pctY(ELDER.y)}%`, width: "13%", minWidth: 92, transform: "translate(-50%, -50%)", zIndex: 8 }}
        aria-hidden
      >
        <div
          style={{
            animation: done ? "breathe 1.6s ease-in-out infinite" : undefined,
            filter: done ? "drop-shadow(0 0 16px rgba(255,209,84,.9))" : "drop-shadow(0 3px 4px rgba(0,0,0,.2))",
          }}
        >
          <ElderArt robe={attached.includes("robe")} crown={attached.includes("crown")} staff={attached.includes("staff")} raised={done} />
        </div>
      </div>

      {/* crown gleam once the king is complete */}
      {done && (
        <div className="pointer-events-none absolute" style={{ left: `${pctX(556)}%`, top: `${pctY(222)}%`, width: "4%", minWidth: 30, zIndex: 20 }} aria-hidden>
          <div style={{ animation: "l400-gleam 1.2s ease-in-out infinite" }}>
            <svg viewBox="0 0 24 24" className="block w-full">
              <path d="M 12 0 L 15 9 L 24 12 L 15 15 L 12 24 L 9 15 L 0 12 L 9 9 Z" fill="#FFF3C4" stroke="#C9A227" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      )}

      {/* invisible tap zones over the hiding spots */}
      {HIDES.map((h) => {
        const isFound = found.includes(h.kind);
        return (
          <button
            key={`hide${h.kind}`}
            type="button"
            aria-label={fa ? h.nameFa : h.nameEn}
            onClick={() => findItem(h.kind)}
            disabled={isFound || solved || done}
            className="absolute border-none bg-transparent p-0"
            style={{
              left: `${pctX(h.x)}%`,
              top: `${pctY(h.y)}%`,
              width: h.w,
              minWidth: 88,
              height: h.h,
              transform: "translate(-50%, -50%)",
              zIndex: 10,
              cursor: isFound ? "default" : "pointer",
              border: hlHides && !isFound ? "4px dashed #FFD154" : "none",
              borderRadius: 16,
              background: hlHides && !isFound ? "rgba(255,209,84,.12)" : "transparent",
            }}
          />
        );
      })}

      {/* sparkle burst where an item was just found */}
      {burst && burstHide && (
        <div
          key={burst.t}
          className="pointer-events-none absolute"
          style={{ left: `${pctX(burstHide.x)}%`, top: `${pctY(burstHide.y)}%`, width: "12%", minWidth: 80, aspectRatio: "1", transform: "translate(-50%, -50%)", zIndex: 20 }}
          aria-hidden
        >
          {[0, 1, 2].map((k) => (
            <svg key={k} viewBox="0 0 24 24" className="absolute" style={{ left: `${[10, 55, 30][k]}%`, top: `${[15, 5, 55][k]}%`, width: "38%", animation: `l400-burst .7s ${k * 0.12}s ease-out both` }}>
              <path d="M 12 1 L 14.5 9.5 L 23 12 L 14.5 14.5 L 12 23 L 9.5 14.5 L 1 12 L 9.5 9.5 Z" fill="#FFD154" stroke="#C9A227" strokeWidth="1.5" />
            </svg>
          ))}
        </div>
      )}

      {/* draggable regalia in the tray */}
      {([
        { kind: "crown" as TrayKind, x: 400, y: 408, w: "10%", art: <CrownArt />, nameFa: "تاج طلایی", nameEn: "golden crown" },
        { kind: "staff" as TrayKind, x: 450, y: 404, w: "9%", art: <StaffArt />, nameFa: "عصای طلایی", nameEn: "golden staff" },
        { kind: "robe" as TrayKind, x: 500, y: 408, w: "10%", art: <RobeArt />, nameFa: "ردای سلطنتی", nameEn: "royal robe" },
      ] as Array<{ kind: TrayKind; x: number; y: number; w: string; art: React.ReactNode; nameFa: string; nameEn: string }>).map((t) => {
        if (!found.includes(t.kind) || attached.includes(t.kind)) return null;
        const d = dragOf[t.kind];
        return (
          <div
            key={`tray${t.kind}`}
            className="absolute"
            style={{ left: `${pctX(t.x)}%`, top: `${pctY(t.y)}%`, width: t.w, minWidth: 72, transform: "translate(-50%, -50%)", zIndex: d.dragging ? 50 : 14 }}
          >
            <button
              type="button"
              ref={(el) => {
                refOf[t.kind].current = el;
              }}
              {...(solved || done ? {} : d.bind)}
              aria-label={fa ? t.nameFa : t.nameEn}
              disabled={solved || done}
              className="block w-full border-none bg-transparent p-0"
              style={{
                transform: `translate(${d.x}px, ${d.y}px)`,
                transition: d.dragging ? "none" : "transform .45s cubic-bezier(.3,1.4,.5,1)",
                touchAction: "none",
                cursor: d.dragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 3px 5px rgba(0,0,0,.25))",
              }}
            >
              <div style={{ animation: "pop-in .4s ease both" }}>{t.art}</div>
            </button>
          </div>
        );
      })}

      {/* caption */}
      <div className="absolute" style={{ left: "10%", top: "1.5%", width: "80%" }} aria-hidden>
        <p className="text-center text-xs font-black text-[#6D4C41]" style={CAPTION_STYLE} dir={fa ? "rtl" : "ltr"}>
          {done
            ? fa
              ? "پادشاه جادوگران پیدا شد!"
              : "The king of the wizards is found!"
            : stageGiving
              ? fa
                ? "حالا نشان‌ها را به جادوگرِ ریش‌سفید بده!"
                : "Now give the royal signs to the white-bearded wizard!"
              : fa
                ? "تاج، عصای طلایی و ردا را پیدا کن و به پادشاه بده!"
                : "Find the crown, golden staff and robe, then give them to the king!"}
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
            <span className="text-sm font-black" dir={fa ? "rtl" : "ltr"}>
              {fa ? "پادشاه جادوگران پیدا شد!" : "The king of the wizards is found!"}
            </span>
          </div>
          {["#FFD54F", "#CE93D8", "#F48FB1", "#A5D68C"].map((c, i) => (
            <svg key={`cf${i}`} viewBox="0 0 16 16" className="pointer-events-none absolute z-40 w-[3.2%]" style={{ left: `${16 + i * 20}%`, top: "9%", animation: `confetti-fall 1.5s ${i * 0.15}s ease-in forwards` }} aria-hidden>
              <path d="M 8 1 L 10 6 L 15 6.4 L 11.2 9.8 L 12.6 14.6 L 8 12 L 3.4 14.6 L 4.8 9.8 L 1 6.4 L 6 6 Z" fill={c} stroke="#C9A227" strokeWidth="1.4" />
            </svg>
          ))}
        </>
      )}
    </Scene>
  );
}
