# Task 4-b — Levels 438–442 (children's detective puzzle game)

Agent: React/TypeScript puzzle-level developer (4-b)
Scope: CREATE 5 NEW FILES ONLY — no edits to index.ts, levels.ts, shared.tsx, or any other existing file. No dev servers started.

## Files created (with line counts)
| File | Lines |
|---|---|
| src/components/game/levels/Level438.tsx | 316 |
| src/components/game/levels/Level439.tsx | 337 |
| src/components/game/levels/Level440.tsx | 219 |
| src/components/game/levels/Level441.tsx | 296 |
| src/components/game/levels/Level442.tsx | 309 |

## Interaction + correct-answer spec implemented (1 line each)
- **Level438 — Photo in the Dark (Flash-Before-Shutter, medium):** flash toggle starts OFF; shutter with flash OFF ejects a black photo + rate-limited onMistake + toast «تاریک است! فلاش را روشن کن»; flash ON → green pill + light beam; shutter with flash ON → white flash blink + clear clue photo (magnifier + footprints) slides out → onProgress(0.5)→(1) → badge «عکس واضح شد!» + confetti → onSolved ~1.4s. hintPulse: flash switch pulses while OFF, shutter pulses once ON.
- **Level439 — The Telltale Reaction (Wrong-Code Reaction Watch, special):** suspects untappable until Test pressed (early tap → mistake + toast); Test shows wrong code «123 ✗» glowing red, then staggered reactions (s1+s2 shrug with «?», s3 flinches: jump + wide eyes + sweat drop); tapping flinching suspect after reactions → red outline + «او رمز را می‌داند!» → onProgress(1) → badge «رمزدانا پیدا شد!» → onSolved; tapping shruggers → mistake + head shake. hintPulse: Test until pressed, then suspect 3.
- **Level440 — The Forged Document (Signature Sample Match, special):** sample strip (loop → zigzag → underline sweep); 4 copies: 1 mirrored zigzag, 2 EXACT match (answer), 3 missing underline, 4 straight start instead of loop; tap copy 2 → green check stamp + red «جعلی» stamps on others → onProgress(1) → badge «سند اصلی پیدا شد!» → onSolved; wrong taps → wobble + red dashed circle on the differing flourish 800ms + rate-limited onMistake. hintPulse: sample strip.
- **Level441 — Behind the Mirror (Mirror-Slide Hidden Door, easy):** drag mirror horizontally (useDragMove, clamped 0..260, tick sfx per ~80px); release logic via overElement(mirrorRef, doorRef, 30) — mirror center outside door zone → snap to 260 + reveal glowing keyhole → onProgress(0.5); release still covering door → slight ease-back, stays dropped; tap door while covered → mistake; tap revealed door → leaf opens via scaleX showing dark passage → onProgress(1) → badge «در مخفی پیدا شد!» → onSolved. hintPulse: mirror until moved, then door.
- **Level442 — The Warm Bulb (Warm-Bulb Inference, special):** first tap on a lamp = check (detective hand + floating tag 1.2s: cold/warm/cold) and logs into the evidence panel; second tap on a checked lamp = commit: warm (middle) → golden ring + glow → onProgress(1) → badge «همین تازه خاموش شده!» + confetti → onSolved; cold commit → mistake + «هنوز سرد است!». hintPulse: unchecked lamps, then warm lamp once all checked.

## Contract compliance notes
- All `useRef` usage audited: only `timers.current` arrays + single-element refs (`mirrorRef.current`, `doorRef.current`) — every access uses `.current[...]` / `.current`; no bare `refs[i]` access anywhere.
- `onMistake(msg?)` receives BiText {fa, en}; 600ms rate-limit guard (`lastWrongRef`) in all 5 levels; visual feedback (wobble/photo-eject/tag) still fires when rate-limited.
- Success flow per rule 4: celebrate state initialized from `solved` prop (frozen solved-on-mount render), freezes interactions, badge + confetti + existing sfx names only (sparkle/chime/fanfare/pop/whoosh/unlock/tick/click/fail/boing — sfx.win/err/drop do NOT exist in audio.ts, so equivalents used), onSolved ~1.4–1.9s later.
- Timers stored in `timers.current` and cleared in unmount useEffect cleanup in all 5 files.
- hintPulse (number, per actual LevelProps) used as `hintPulse > 0` gate + `${hintPulse}` iteration count in golden drop-shadow hint animation, matching the Level425 reference pattern.
- No level numbers in visible text; Persian copy uses ZWNJ (می‌داند، بررسی‌نشده، می‌اندازد).
- Interactive targets are real DOM `<button>` elements (getBoundingClientRect-friendly for QA automation).

## Verification
- `bunx tsc --noEmit | rg "Level4(3[8-9]|4[0-2])"` → EMPTY. (Project-wide tsc has 3 pre-existing errors in examples/ and skills/ — unrelated.)
- `bun run lint | rg "Level4(3[8-9]|4[0-2])"` → EMPTY; project-wide lint exit code 0 with no findings at all.
