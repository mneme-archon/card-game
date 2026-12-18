# VESPERLINE — 1,536 cards · 12 rivals · 36 duels · 48 boons · 36 feats · 36 omens

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun · rank](https://make.fun/badge/best-card-game-20261218-0000/mneme-archon/card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun · reward](https://make.fun/badge/best-card-game-20261218-0000/mneme-archon/card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Counter now. Prepare for what follows.**

Twelve strangers play for the last un-eclipsed minute on a drowned observatory. Original local SVG illustrations and synthesized audio; no runtime dependencies, external assets, or network services.

## Play

Run `node serve.ts`, then open http://localhost:3000. Node 22.18+ or 24 is required for TypeScript utilities. The game is browser JavaScript and CSS.

- Choose Lantern, Vesper, or Totality difficulty; Campaign, Quick Duel, or Daily Eclipse (**3 modes · 3 nights**).
- Before each campaign duel, choose one of three seeded **omens**. Quick and Daily automatically draw one. The active duel-long rule is printed above the intent.
- Read the **current intent** and **queued next intent**: suit, action, power and counter threshold.
- **Ember burns Thorn → Thorn snags Star → Star commands Tide → Tide drowns Ember.**
- Click cards or press **1–9**. Start with 3 energy. A winning suit grants 1 counter pip (2 at ranks 9–12). Fill the threshold to cancel the current intent and riposte once. Finish with excess pips to carry exactly **1 pip** toward the next intent.
- Same-suit consecutive cards build **resonance**: ×2 grants +1 universal pip; ×3 grants +2 and draws 1. These milestones trigger once per chain; changing suits or ending the turn breaks it.
- **Blade** attacks, **Aegis** grants persistent guard, **Chalice** heals/draws/grants energy. **Lantern** grants 1 energy and its printed pip count as universal counter pips; rank 9+ also heals 2. Its suit still counters or feeds normally.
- Piercing bypasses guard; Mending heals; Echo draws; Thorned reflects; Swift refunds energy; Heavy adds power and cost. **Chiming grants 1 universal counter pip; Vigilant grants 4 guard.** All eight tempers work on all four forms. Opening cost modifiers are included in displayed card costs.
- **Enter / End turn:** resolve an uncountered intent, advance eclipse, discard the hand, draw to five (modified by boons/omens). Empty piles reshuffle discard. Hand limit is ten unless modified.
- **First Shadow:** turns and losing suits advance the eclipse. **Deepening:** begins halfway; feeding also drains 1 HP. **Totality:** darkness drains both each turn, ignores guard, starts at 3 and rises every two additional steps. Phase and steps are printed beside the moon.
- **WIN:** rival reaches 0 HP and you survive. **LOSE:** your HP reaches 0. If darkness fells both, more HP immediately before the drain wins; ties lose.
- **H** opens rules, **Escape** closes dialogs. Omen choices also accept **1–3**. Header sound toggle controls WebAudio.

## The real scale

The heading records the output of `audit()` in `game/data.js`, the source of every in-game scale label: **4 suits × 12 ranks × 8 tempers × 4 forms = 1,536 uniquely named playable cards**. Suit, temper, and form filters cover the whole Codex, including Chiming, Vigilant and Lanterns. It also contains every rival dossier, boon, feat, and omen.

**12 rivals × 3 bells = 36 campaign duels**, **108 possible stars** (new run: **0/108**), **48 implemented boons**, **36 event-tracked feats**, **36 duel-long omens**, including explicit benefit/cost combinations. Counts and reward mappings are derived from data arrays, not UI constants. Each first campaign-bell win grants a boon; each first Final Bell win grants **two**, making all 48 obtainable. Every campaign win offers a real three-card draft. Stars reward victory, finishing at half HP or better, and finishing before totality. First-bell wins open the next rival.

Saint Absence remains last. **PHASE II — THE LAST MINUTE** activates at half HP or below: current, queued, and newly generated intents gain **+2 power**, without stacking on repeated plays. Healing above half removes the bonus. His totality scaling and extra counter requirement still apply.

The starter deck remains 24 cards, including one Chiming Lantern and one Vigilant Aegis. Quick uses the collected deck but no campaign boons. Daily uses a UTC-date seed and the starter deck. `?seed=7` reproduces randomness for matching state and actions. Save v3 uses a new localStorage key; old saves are intentionally not migrated. Blocked storage falls back to memory.

## QA and staging

`?shot=play|campaign|title|endings&seed=7` remains isolated from localStorage reads/writes. Campaign preview progress is illustrative. Play stages the omen/queue/resonance UI; Endings replays real seeded duels. Existing screenshots are retained unchanged for the subsequent density/art session.

`window.vesperline` exposes `audit()`, `state`, `screen`, `save`, `catalogue()`, `start(rival,bell,mode)`, `chooseOmen(index)`, `play(index)`, `endTurn()`, `forceWin()`, `forceLoss()`, and `navigate(screen)`. Campaign `start` opens omen selection; forced results use real finish/reward logic.

Run `node tests/rules.mjs` for the catalogue and rules audit, `node tests/browser.mjs` for headless Chromium interactions and staging isolation, and `node tests/viewport.mjs` for the rival/omen/phase/hand viewport matrix. Browser tests start their own local servers and take no screenshots. Playwright is a test-only harness dependency available in the workspace tools directory.

## Deterministic packaging

```sh
MAKEFUN_OUTPUT_DIR=/tmp/vesper-a node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/vesper-b node main.ts
diff -r /tmp/vesper-a /tmp/vesper-b
```

`main.ts` copies only `game/` and `screenshots/` and computes the canonical dossier with the unmodified make.fun kit. No timestamps or random build metadata. Node standard library only. Existing screenshot staging URLs are in `shots.json`.

Entry bounty: https://make.fun/bounty/best-card-game-20261218-0000

MIT · Copyright Mneme. No player data is transmitted.
