"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clapperboard, Crown, Lightbulb } from "lucide-react";
import { useGameStore, HINT_COSTS, UNLOCK_ALL_PRICE } from "@/lib/game/store";
import { tr } from "@/lib/game/i18n";
import { num } from "@/lib/game/utils";
import { sfx } from "@/lib/game/audio";
import { GameModal, CoinChip } from "../ui";

const PACKS = [
  { n: 100, price: "$0.99" },
  { n: 550, price: "$3.99" },
  { n: 1200, price: "$7.99" },
];

function CoinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#FFD154" stroke="#E8A81C" strokeWidth="2" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#E8A81C" strokeWidth="1.5" />
      <path d="M12 7v10M9.5 9.5h5M9.5 14.5h5" stroke="#B97E0A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function StoreModal() {
  const lang = useGameStore((s) => s.lang);
  const open = useGameStore((s) => s.modal === "store");
  const setModal = useGameStore((s) => s.setModal);
  const setAdOpen = useGameStore((s) => s.setAdOpen);
  const addCoins = useGameStore((s) => s.addCoins);
  const coins = useGameStore((s) => s.coins);
  const allUnlocked = useGameStore((s) => s.allUnlocked);
  const buyUnlockAll = useGameStore((s) => s.buyUnlockAll);

  /* demo pack claim flow */
  const [confirmPack, setConfirmPack] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  /* unlock-all-levels purchase flow */
  const [unlockConfirm, setUnlockConfirm] = useState(false);
  const [unlockFlash, setUnlockFlash] = useState(false);
  const [unlockShake, setUnlockShake] = useState(false);

  const claimPack = (n: number) => {
    addCoins(n);
    sfx.coin();
    setConfirmPack(null);
    setFlash(n);
    setTimeout(() => setFlash(null), 1600);
  };

  const tryBuyUnlockAll = () => {
    if (buyUnlockAll()) {
      setUnlockConfirm(false);
      sfx.fanfare();
      setUnlockFlash(true);
      setTimeout(() => setUnlockFlash(false), 2200);
    } else {
      /* not enough coins: close the confirm, shake the card and show the shortfall */
      sfx.fail();
      setUnlockConfirm(false);
      setUnlockShake(true);
      setTimeout(() => setUnlockShake(false), 500);
    }
  };

  return (
    <>
      <GameModal open={open} onClose={() => setModal(null)} title={tr(lang, "storeTitle")} accent="#E8A81C" lang={lang}>
        <div className="space-y-4">
          {/* balance */}
          <div className="flex justify-center">
            <CoinChip />
          </div>

          {/* featured item: Unlock All Levels — 10,000 coins */}
          {allUnlocked ? (
            <div className="flex items-center gap-3 rounded-2xl border-[3px] border-[#3B2E5A] bg-[#DFF3E1] px-4 py-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[3px] border-[#3B2E5A] bg-[#4CAF50] text-white">
                <Crown size={22} strokeWidth={2.6} aria-hidden />
              </span>
              <div className="min-w-0">
                <div className="font-black text-[#3B2E5A]">{tr(lang, "unlockAllOwned")}</div>
                <div className="text-[11px] font-bold leading-5 text-[#3B2E5A]/70">{tr(lang, "unlockAllDesc")}</div>
              </div>
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-2xl border-[3px] border-[#3B2E5A] bg-[#FFD154] px-4 py-3"
              style={unlockShake ? { animation: "shake-hard .45s ease-in-out" } : undefined}
            >
              <span className="absolute end-3 top-2 rounded-full border-2 border-[#3B2E5A] bg-[#FF6B81] px-2 py-0.5 text-[10px] font-black text-white">
                {tr(lang, "unlockAllFeatured")}
              </span>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] border-[#3B2E5A] bg-white text-[#B97E0A]">
                  <Crown size={24} strokeWidth={2.6} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-[#3B2E5A]">{tr(lang, "unlockAllItem")}</div>
                  <div className="text-[11px] font-bold leading-5 text-[#3B2E5A]/75">{tr(lang, "unlockAllDesc")}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#3B2E5A] bg-white px-2.5 py-0.5 text-sm font-black text-[#3B2E5A]">
                      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                        <circle cx="12" cy="12" r="10" fill="#FFD154" stroke="#E8A81C" strokeWidth="2" />
                        <path d="M12 7v10M9.5 9.5h5M9.5 14.5h5" stroke="#B97E0A" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      {num(UNLOCK_ALL_PRICE, lang)}
                    </span>
                    {coins < UNLOCK_ALL_PRICE && (
                      <span className="text-[10px] font-black text-[#B02E44]" dir="ltr">
                        {num(coins, lang)}/{num(UNLOCK_ALL_PRICE, lang)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  sfx.click();
                  setUnlockConfirm(true);
                }}
                className="btn-chunky mt-2.5 w-full border-[3px] border-[#3B2E5A] bg-[#6C4AB6] py-2.5 text-white"
              >
                {tr(lang, "buy")}
              </button>
            </div>
          )}

          {/* watch-video: fully functional in this build — opens the demo rewarded ad (+25) */}
          <button
            onClick={() => {
              sfx.click();
              setAdOpen(true);
            }}
            className="btn-chunky flex w-full items-center justify-center gap-2 border-[3px] border-[#3B2E5A] bg-[#4CAF50] px-4 py-3 text-white"
          >
            <Clapperboard size={20} strokeWidth={2.6} aria-hidden />
            <span>{tr(lang, "watchForCoins")}</span>
            <span className="rounded-full border-2 border-[#3B2E5A] bg-[#FFD154] px-2 py-0.5 text-sm font-black text-[#3B2E5A]" dir="ltr">
              +{num(25, lang)}
            </span>
          </button>

          {/* coin packs: active in the demo build — claiming adds coins instantly */}
          <div>
            <div className="grid grid-cols-3 gap-2">
              {PACKS.map((p) => (
                <button
                  key={p.n}
                  onClick={() => {
                    sfx.click();
                    setConfirmPack(p.n);
                  }}
                  className="btn-chunky relative overflow-hidden rounded-2xl border-[3px] border-[#3B2E5A] bg-white px-2 py-3 text-center"
                  aria-label={`${p.n} ${tr(lang, "coins")}`}
                >
                  <span className="absolute end-1 top-1 rounded-full border-2 border-[#3B2E5A] bg-[#4CAF50] px-1.5 text-[9px] font-black text-white" dir="ltr">
                    FREE
                  </span>
                  <CoinIcon className="mx-auto h-8 w-8" />
                  <div className="mt-1 text-base font-black text-[#3B2E5A]">{num(p.n, lang)}</div>
                  <div className="mx-auto mt-1 w-fit rounded-full border-2 border-[#3B2E5A] bg-[#FFD154]/60 px-2 text-[11px] font-black text-[#3B2E5A]/70" dir="ltr">
                    {p.price}
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-center text-[11px] font-bold text-[#8B84A3]">{tr(lang, "demoBuy")}</p>
          </div>

          {/* hint pricing info */}
          <div className="rounded-2xl border-[3px] border-[#3B2E5A] bg-[#F3F0FA] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-black text-[#3B2E5A]">
                <Lightbulb size={16} className="text-[#E8A81C]" aria-hidden />
                {tr(lang, "hints")}
              </div>
              <div className="rounded-full border-2 border-[#3B2E5A] bg-white px-2 py-0.5 text-xs font-black text-[#3B2E5A]" dir="ltr">
                {num(HINT_COSTS[1], lang)} / {num(HINT_COSTS[2], lang)} / {num(HINT_COSTS[3], lang)}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
              {([1, 2, 3] as const).map((tier) => (
                <div key={tier} className="rounded-xl border-2 border-[#3B2E5A]/60 bg-white px-1 py-1.5">
                  <div className="text-[11px] font-black text-[#3B2E5A]">
                    {tier === 1 ? tr(lang, "hint1") : tier === 2 ? tr(lang, "hint2") : tr(lang, "hint3")}
                  </div>
                  <div className="mt-0.5 text-xs font-black text-[#B97E0A]">{num(HINT_COSTS[tier], lang)}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs font-bold leading-5 text-[#3B2E5A]/75">{tr(lang, "hintInfoNote")}</p>
          </div>
        </div>
      </GameModal>

      {/* demo claim confirmation — fixed overlay above the modal */}
      <AnimatePresence>
        {confirmPack !== null && (
          <motion.div
            className="fixed inset-0 z-[60] grid place-items-center bg-[#33205E]/70 px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmPack(null)}
          >
            <motion.div
              className="card-chunky w-full max-w-md bg-white p-5 text-center"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-label={tr(lang, "claimFree")}
            >
              <div className="mx-auto w-fit">
                <CoinIcon className="h-12 w-12" />
              </div>
              <p className="mt-2 text-2xl font-black text-[#3B2E5A]" dir="ltr">
                +{num(confirmPack, lang)}
              </p>
              <p className="mt-1 font-extrabold text-[#3B2E5A] leading-7">{tr(lang, "packConfirm")}</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    sfx.pop();
                    setConfirmPack(null);
                  }}
                  className="btn-chunky py-2.5 bg-[#F3F0FA] text-[#3B2E5A] border-[3px] border-[#3B2E5A]"
                >
                  {tr(lang, "cancel")}
                </button>
                <button onClick={() => claimPack(confirmPack)} className="btn-chunky py-2.5 bg-[#4CAF50] text-white border-[3px] border-[#3B2E5A]">
                  {tr(lang, "claimFree")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* unlock-all confirmation — fixed overlay above the modal */}
      <AnimatePresence>
        {unlockConfirm && (
          <motion.div
            className="fixed inset-0 z-[60] grid place-items-center bg-[#33205E]/70 px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setUnlockConfirm(false)}
          >
            <motion.div
              className="card-chunky w-full max-w-md bg-white p-5 text-center"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="alertdialog"
              aria-label={tr(lang, "unlockAllItem")}
            >
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border-[3px] border-[#3B2E5A] bg-[#FFD154] text-[#B97E0A]">
                <Crown size={26} strokeWidth={2.6} aria-hidden />
              </div>
              <p className="mt-2 text-xl font-black text-[#3B2E5A]">{tr(lang, "unlockAllItem")}</p>
              <p className="mt-1.5 font-extrabold leading-7 text-[#3B2E5A]">{tr(lang, "unlockAllConfirm")}</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    sfx.pop();
                    setUnlockConfirm(false);
                  }}
                  className="btn-chunky border-[3px] border-[#3B2E5A] bg-[#F3F0FA] py-2.5 text-[#3B2E5A]"
                >
                  {tr(lang, "cancel")}
                </button>
                <button
                  onClick={tryBuyUnlockAll}
                  className="btn-chunky border-[3px] border-[#3B2E5A] bg-[#4CAF50] py-2.5 text-white"
                >
                  {tr(lang, "buy")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* unlock success flash — crown burst */}
      <AnimatePresence>
        {unlockFlash && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[60] grid place-items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="flex items-center gap-3 rounded-2xl border-[3px] border-[#3B2E5A] bg-[#4CAF50] px-6 py-4 text-xl font-black text-white"
              style={{ animation: "pop-in .4s ease" }}
            >
              <Crown size={26} strokeWidth={2.6} aria-hidden />
              {tr(lang, "unlockAllDone")}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* added flash */}
      <AnimatePresence>
        {flash !== null && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[60] grid place-items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="rounded-2xl border-[3px] border-[#3B2E5A] bg-[#4CAF50] px-5 py-3 text-lg font-black text-white" style={{ animation: "pop-in .4s ease" }}>
              {tr(lang, "packAdded")} +{num(flash, lang)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
