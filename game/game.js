import { SUITS, TEMPERS, FORMS, POOL, RIVALS, BOONS, FEATS, OMENS, DUELS, BELLS, MODES, DIFFICULTIES, SCALE, CARD_MAP, suitOf, beats, freshSave, audit, random, omenChoices, boonRewards } from './data.js';
import { cardHTML, portrait, wheel, eclipse, backdrop, backs } from './art.js';
import { Duel, loadSave, SAVE_KEY, draftCards } from './engine.js';

const $ = selector => document.querySelector(selector);
const app = $('#app');
const params = new URLSearchParams(location.search);
const staging = ['play', 'campaign', 'title', 'endings'].includes(params.get('shot'));
const seed = params.get('seed') || 'last-minute';
let save = staging ? freshSave() : loadSave();
let screen = 'title';
let duel = null;
let lastDuel = null;
const endingHistory = { win: null, loss: null };
let draft = [];
let rewardBoons = [];
let selectedRival = 0;
let codexSuit = 'all';
let codexTemper = 'all';
let codexForm = 'all';
let codexPage = 0;
let codexTab = 'cards';
let soundEnabled = true;
let audio = null;
let animationTimer = null;
let pendingReward = false;
let pendingDuel = null;
let offeredOmens = [];
const number = n => n.toLocaleString('en-US');

function persist() {
  if (staging) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* An in-memory run remains playable. */ }
}
function tone(event = 'play') {
  if (!soundEnabled) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const notes = { play: [261.63, 392], counter: [392, 523.25, 783.99], feed: [130.81, 98], turn: [196, 246.94], win: [261.63, 329.63, 392, 523.25], loss: [196, 174.61, 130.81], denied: [110, 103.83] }[event] || [293.66];
    notes.forEach((frequency, i) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const time = audio.currentTime + i * .08;
      oscillator.type = event === 'feed' ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(.07, time + .012);
      gain.gain.exponentialRampToValueAtTime(.001, time + .35);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(time); oscillator.stop(time + .4);
    });
  } catch { /* Audio never gates input. */ }
}
function scaleText() { return ['cards', 'rivals', 'duels', 'boons', 'feats', 'omens'].map(key => `${number(SCALE[key])} ${key}`).join(' · '); }
function scaleStrip() {
  return `<div class="scale-strip">${['cards', 'rivals', 'duels', 'boons', 'feats', 'omens'].map(key => `<span><b>${number(SCALE[key])}</b> ${key}</span>`).join('')}</div>`;
}
function header(section = 'THE LAST UN-ECLIPSED MINUTE') {
  return `<header class="topbar"><button class="brand" data-action="title" aria-label="VESPERLINE home"><span>◐</span> VESPERLINE<small>${section}</small></button><nav><button data-action="campaign" class="${screen === 'campaign' ? 'active' : ''}">The ladder</button><button data-action="codex" class="${screen === 'codex' ? 'active' : ''}">Codex</button><button data-action="endings">Endings</button><button data-action="sound" aria-label="Toggle sound">${soundEnabled ? '♫ ON' : '♫ OFF'}</button></nav></header>`;
}
function footer(text = 'An original observatory duel · All art drawn in code · No connection required') {
  return `<footer><span>${text}</span><span>SEED ${duel && screen === 'play' ? duel.seed : seed} / V.03</span></footer>`;
}
function completedFeats(source = save) { return FEATS.filter(f => source.stats[f.stat] >= f.goal).length; }
function titleScreen() {
  screen = 'title';
  const sample = ['thorn-9-thorned-aegis', 'ember-11-heavy-blade', 'star-12-echo-lantern', 'tide-10-swift-blade', 'star-7-piercing-chalice'].map(id => CARD_MAP.get(id));
  app.innerHTML = `${header()}<main class="title-screen"><div class="title-hero"><div class="title-copy">
    <div class="eyebrow">A DUEL FOR THE LAST LIGHT</div><h1>VESPER<span>LINE</span></h1>
    <p class="mechanic">Every rival shows two coming intents.<br><em>Counter now. Prepare for what follows.</em></p>
    ${scaleStrip()}<div class="mode-scale">${MODES.length} modes · ${DIFFICULTIES.length} nights</div>${wheel()}
    <div class="conditions"><div><b>WIN /</b> Bring your rival to 0 HP.</div><div><b>LOSE /</b> Your own light reaches 0 HP.</div><p>THE PRESSURE CLOCK: turns and losing suits feed the eclipse. Deepening makes feeding drain 1 HP. At Totality, darkness drains both. Simultaneous fall: higher pre-drain HP wins; ties lose.</p></div>
    </div><div class="title-right">${eclipse(.57, 5)}<div class="rooftop-caption">THE DROWNED OBSERVATORY<br><span>${RIVALS.length} strangers. ${BELLS.length} bells. One last minute.</span></div>
    <div class="title-rivals" aria-label="All ${RIVALS.length} rivals">${RIVALS.map(r => `<div>${portrait(r)}<span>${r.name.split(' ')[0]}</span></div>`).join('')}</div>
    <div class="mode-panel"><label class="eyebrow">CHOOSE YOUR NIGHT</label><div class="difficulty">${DIFFICULTIES.map((d, i) => `<button data-difficulty="${i}" class="${save.difficulty === i ? 'selected' : ''}" title="${d.note}">${d.name}</button>`).join('')}</div>
    <p class="difficulty-note">${DIFFICULTIES[save.difficulty].note} · ${DIFFICULTIES[save.difficulty].hp} starting HP</p>
    <button class="primary wide" data-action="campaign">Climb the ${BELLS.length} bells <span>CAMPAIGN →</span></button><div class="mode-row"><button data-action="quick">Quick duel ↗</button><button data-action="daily">Daily eclipse ◐</button></div>
    <div class="title-progress"><span>${save.stars.reduce((a, b) => a + b, 0)}/${SCALE.stars} stars</span><span>${save.boons.length}/${SCALE.boons} boons</span><span>${completedFeats()}/${SCALE.feats} feats</span></div></div></div></div>
    <div class="title-gallery"><span class="gallery-note">${SUITS.length} SUITS<br><b>${number(SCALE.cards)}</b><br>REAL POSSIBILITIES<br><small>${SUITS.length} × ${SUITS[0].ranks.length} × ${TEMPERS.length} × ${FORMS.length}</small></span><div class="sample-fan">${sample.map((c, i) => cardHTML(c, i, { static: true, tilt: (i - 2) * 4 })).join('')}</div><span class="gallery-note right">${SUITS[0].ranks.length} RANKS<br>${TEMPERS.length} TEMPERS<br>${FORMS.length} FORMS<br><button data-action="codex">Explore the folio →</button></span></div></main>${footer()}`;
}
function campaignViewSave() {
  if (!staging || params.get('shot') !== 'campaign') return save;
  const preview = freshSave();
  preview.stars = preview.stars.map((_, i) => i < 9 ? [3, 2, 1][i % 3] : i === 9 ? 2 : 0);
  preview.boons = BOONS.slice(0, 9).map(b => b.id);
  Object.assign(preview.stats, { wins: 10, counters: 31, cards: 87, darkWins: 1, drafts: 9, feeds: 13 });
  return preview;
}
function isUnlocked(id, source = save) {
  const entry = DUELS[id];
  if (id === 0) return true;
  return entry.bell > 0 ? source.stars[id - 1] > 0 : source.stars[(entry.rival - 1) * BELLS.length] > 0;
}
function campaignScreen() {
  screen = 'campaign';
  const source = campaignViewSave();
  app.innerHTML = `${header('THE THREE-BELL LADDER')}<main class="campaign-screen"><div class="section-heading"><div><div class="eyebrow">THE ROOFTOP REMEMBERS EVERY VICTORY</div><h2>${RIVALS.length} rivals. <em>${BELLS.length} bells.</em></h2><p>Win a first bell to reach the next rival. Choose an omen before every duel.</p><p class="boss-dossier">Saint Absence: Phase II at half HP — all intents +2 power.</p></div><div class="campaign-totals"><b>${source.stars.reduce((a, b) => a + b, 0)}<small>/${SCALE.stars}</small></b><span>CAMPAIGN STARS</span></div></div>
    <div class="ladder-layout"><div class="ladder"><div class="ladder-columns"><span>THE DUELISTS</span>${BELLS.map(b => `<span>${b.name}<small>${b.tag}</small></span>`).join('')}</div>
    ${RIVALS.map((r, i) => `<article class="rival-row ${i === RIVALS.length - 1 ? 'boss-row' : ''}"><div class="rival-cell">${portrait(r)}<div><span class="rival-number">${String(i + 1).padStart(2, '0')} / ${suitOf(r.suit).name.toUpperCase()}</span><h3>${r.name}</h3><p>${r.title}</p></div></div>${BELLS.map((b, j) => {
      const id = i * BELLS.length + j;
      const unlocked = isUnlocked(id, source);
      const stars = source.stars[id];
      return `<button class="bell-cell ${!unlocked ? 'locked' : ''} ${stars ? 'cleared' : ''}" data-duel="${id}" ${!unlocked ? 'disabled' : ''} aria-label="${r.name}, ${b.name}${!unlocked ? ', locked' : ''}"><span class="stars">${stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : unlocked ? '☆ ☆ ☆' : '⌑ LOCKED'}</span><b>${stars ? 'DUEL AGAIN ↗' : unlocked ? 'CHALLENGE →' : 'WIN PREVIOUS BELL'}</b><small>${r.hp + b.hp} HP · ${b.clock + DIFFICULTIES[save.difficulty].clock} base steps${j ? ` · +${b.guard} guard` : ''}</small></button>`;
    }).join('')}</article>`).join('')}</div>
    <aside class="campaign-sidebar"><div class="ledger-stat"><span>THE COLLECTED FOLIO</span><b>${source.deck.length}<small> cards in deck</small></b><p>${number(SCALE.cards)} possibilities. Win, draft one of three, keep it for the next duel.</p><button data-action="deck">Inspect your deck →</button></div>
    <div class="ledger-stat"><span>OBSERVATORY RELICS</span><b>${source.boons.length}<small> / ${SCALE.boons} boons</small></b><div class="relic-icons">${BOONS.map((b, i) => `<span class="${source.boons.includes(b.id) ? 'owned' : ''}" title="${b.name}: ${b.text}">${['◈', '✧', '☼', '⌁'][i % 4]}</span>`).join('')}</div><p>First wins grant a boon; Final Bells grant two. All effects follow you up the ladder.</p></div>
    <div class="feat-box"><span class="eyebrow">FEATS ${completedFeats(source)} / ${SCALE.feats}</span>${FEATS.slice(0, 6).map(f => `<div class="feat ${source.stats[f.stat] >= f.goal ? 'achieved' : ''}"><span>${source.stats[f.stat] >= f.goal ? '✦' : '◇'}</span><div><b>${f.name}</b><small>${Math.min(source.stats[f.stat], f.goal)}/${f.goal} · ${f.text}</small></div></div>`).join('')}<button data-action="feats">All ${SCALE.feats} feats →</button></div></aside></div>${scaleStrip()}</main>${footer('First bell: arrival · Second: shorter eclipse, +4 guard · Final: stronger intents, +8 guard')}`;
}
function intentDescription(intent) {
  return { Strike: `Deal ${intent.power} damage. Guard blocks it.`, Guard: `Gain ${intent.power} persistent guard.`, Hex: `Deal ${intent.power} piercing damage. Advance eclipse.`, Drain: `Deal ${intent.power} damage. Heal ${Math.ceil(intent.power / 2)} HP.`, Charge: `Add +${intent.power} to queued intent. Gain 3 guard.` }[intent.verb];
}
function healthBar(entity, label) {
  return `<div class="health-block"><div class="health-heading"><span>${label}</span><b>${entity.hp}<small>/${entity.maxHP}</small></b></div><div class="health-track"><i style="width:${Math.max(0, entity.hp / entity.maxHP) * 100}%"></i></div><div class="health-sub"><span>⬡ ${entity.guard} GUARD</span><span>⌁ ${entity.reflect} REFLECT</span></div></div>`;
}
function playScreen(event) {
  screen = 'play';
  const d = duel;
  const suit = suitOf(d.intent.suit);
  const nextSuit = suitOf(d.nextIntent.suit);
  const counterSuit = SUITS.find(s => beats(s.id, suit.id));
  const feedSuit = suitOf(suit.beats);
  const remaining = Math.max(0, d.clockMax - d.clock);
  const totality = remaining === 0;
  app.innerHTML = `${header(`${d.mode.toUpperCase()} · ${BELLS[d.bellIndex].name.toUpperCase()}`)}<main class="play-screen ${event ? `event-${event}` : ''}">
    <div class="duel-meta"><span>ROOFTOP ${String(d.rivalIndex + 1).padStart(2, '0')} / ${RIVALS.length} · TURN <b>${String(d.turn).padStart(2, '0')}</b></span><span>${scaleText()}</span></div>
    <section class="opponent-zone"><div class="opponent-identity"><div class="portrait-frame" style="--suit:${d.rival.color}">${portrait(d.rival, true)}<span>${suitOf(d.rival.suit).icon}</span></div><div class="opponent-name"><div class="eyebrow">${d.rival.title}</div><h2>${d.rival.name}</h2>${d.bossPhaseII ? '<div class="boss-phase">PHASE II — THE LAST MINUTE</div>' : ''}${healthBar(d.enemy, 'RIVAL LIGHT')}<p class="signature">${d.rival.rule}</p></div></div>
    <div class="sky-clock">${eclipse(Math.min(1, d.clock / d.clockMax), remaining, totality)}<div class="phase-name">${d.phase} <b>${d.clock}/${d.clockMax}</b></div><div class="clock-track">${Array.from({ length: d.clockMax }, (_, i) => `<i class="${i < d.clock ? 'elapsed' : ''}"></i>`).join('')}</div><small>${d.phaseRule}</small></div><div class="rival-folio">${backs(5)}<p>“${d.rival.taunts[(d.turn - 1) % d.rival.taunts.length]}”</p></div></section>
    <div class="duel-systems"><div class="active-omen"><b>◐ ${d.omen.name}</b><span>${d.omen.text}</span></div><div class="resonance" style="--suit:${suitOf(d.chainSuit)?.color || '#e8c785'}"><b>${d.chainSuit ? suitOf(d.chainSuit).icon : '◇'} RESONANCE ×${d.chain}</b><span>×2 +1 pip · ×3 +2 pips, draw 1</span></div></div>
    <section class="table-zone"><div class="intent-card ${d.cancelled ? 'cancelled' : ''}" style="--suit:${suit.color}"><div class="intent-icon">${suit.icon}<small>${suit.name}</small></div><div class="intent-copy"><span class="eyebrow">${d.cancelled ? 'CANCELLED · RIPOSTE LANDED' : 'CURRENT INTENT'}</span><h3>${d.intent.verb} <b>${d.intent.power}</b></h3><p>${intentDescription(d.intent)}</p></div><div class="counter-box"><span>COUNTER ${d.pips}/${d.intent.threshold}</span><div class="counter-pips">${Array.from({ length: d.intent.threshold }, (_, i) => `<i class="${i < d.pips ? 'filled' : ''}">◆</i>`).join('')}</div><small>${counterSuit.icon} ${counterSuit.name.toUpperCase()} COUNTERS</small></div></div>
    <div class="intent-queue" style="--suit:${nextSuit.color}"><b>QUEUED NEXT → ${nextSuit.icon} ${nextSuit.name} · ${d.nextIntent.verb} ${d.nextIntent.power}</b><span>${d.nextIntent.threshold} pips to counter · ${d.cancelled && d.pips > d.intent.threshold ? '1 pip banked' : 'Excess counter pips carry 1 forward'}</span></div>
    <div class="table-note"><span class="safe">${counterSuit.icon} ${counterSuit.name} → counter pips</span><span>${feedSuit.icon} ${feedSuit.name} → feeds eclipse</span><span>Fill ${d.intent.threshold} pips to cancel + riposte.</span></div></section>
    <section class="player-zone"><div class="player-status">${healthBar(d.player, 'YOUR LIGHT')}<div class="energy"><span>ENERGY</span><b>${d.energy}<small>/3</small></b><div>${Array.from({ length: Math.min(6, Math.max(3, d.energy)) }, (_, i) => `<i class="${i < d.energy ? 'lit' : ''}">◆</i>`).join('')}</div></div><button class="end-turn primary" data-action="end-turn">End turn <span>ENTER ↵</span></button></div>
    <div class="hand-layout"><div class="pile draw-pile"><span>✦</span><b>${d.drawPile.length}</b><small>DRAW</small></div><div class="hand" style="--count:${d.hand.length}">${d.hand.map((c, i) => cardHTML(c, i, { tilt: (i - (d.hand.length - 1) / 2) * 3, disabled: d.cost(c) > d.energy, cost: d.cost(c) })).join('')}${!d.hand.length ? '<div class="empty-hand">Your hand is spent.<br>End turn to draw again.</div>' : ''}</div><div class="pile discard-pile"><span>◇</span><b>${d.discard.length}</b><small>DISCARD</small></div></div></section>
    <div class="duel-bottom"><p class="duel-message" role="status">${d.message}</p><button data-action="help">? Rules</button><button data-action="log">Turn log</button></div>${wheel(true)}</main>${footer('Click or 1–9 · Enter ends turn · H rules · Guard persists · Darkness ignores guard')}`;
  $('#announcer').textContent = d.message;
  if (animationTimer) clearTimeout(animationTimer);
  animationTimer = setTimeout(() => $('.play-screen')?.classList.remove(`event-${event}`), 700);
}
function omenScreen() {
  screen = 'omen';
  const p = pendingDuel;
  app.innerHTML = `${header('READ THE OMENS')}<main class="omen-screen"><div class="eyebrow">${RIVALS[p.rival].name} · ${BELLS[p.bell].name}</div><h2>Choose the sky. <em>Then face the night.</em></h2><p>One of three drawn from ${OMENS.length} omens. Your choice lasts this duel only.</p><div class="omen-choices">${offeredOmens.map((o, i) => `<button data-omen="${i}"><span>◐ / ${i + 1}</span><h3>${o.name}</h3><p>${o.text}</p><b>Take this omen →</b></button>`).join('')}</div><button data-action="campaign">Back to ladder</button>${scaleStrip()}</main>${footer()}`;
}
function chooseOmen(index) {
  const omen = offeredOmens[index];
  if (screen !== 'omen' || !pendingDuel || !omen) return false;
  const p = pendingDuel;
  pendingDuel = null;
  save.stats.omenPicks++;
  persist();
  launchDuel({ ...p, omen });
  return true;
}
function startDuel(rival = 0, bell = 0, mode = 'quick', chosenSeed = seed) {
  pendingReward = false;
  rewardBoons = [];
  const options = { rival, bell, mode, chosenSeed };
  pendingDuel = null;
  if (mode === 'campaign' && !(staging && params.get('shot') === 'play')) {
    pendingDuel = options;
    offeredOmens = omenChoices(`${chosenSeed}:${save.stats.omenPicks}`, rival, bell);
    omenScreen();
  } else launchDuel(options);
}
function launchDuel({ rival, bell, mode, chosenSeed, omen }) {
  // Constructor turn callbacks must not render an old duel.
  screen = 'loading';
  duel = new Duel({ rival, bell, mode, seed: chosenSeed, save, omen,
    onChange: event => { if (screen === 'play') { playScreen(event); tone(event); } }, onFinish: finishDuel });
  if (staging && params.get('shot') === 'play') duel.stage();
  playScreen();
}
function finishDuel(d) {
  lastDuel = d;
  endingHistory[d.result] = { turn: d.turn, counters: d.stats.counters, clock: d.clock, clockMax: d.clockMax };
  if (d.result === 'win' && d.mode === 'campaign') {
    const id = d.rivalIndex * BELLS.length + d.bellIndex;
    const firstWin = save.stars[id] === 0;
    save.stars[id] = Math.max(save.stars[id], d.stars);
    rewardBoons = firstWin ? boonRewards(d.rivalIndex, d.bellIndex) : [];
    for (const boon of rewardBoons) if (!save.boons.includes(boon.id)) save.boons.push(boon.id);
    draft = draftCards(`${d.seed}:${id}:${save.stats.wins + 1}`, save.deck);
    pendingReward = true;
  }
  for (const key of Object.keys(save.stats)) save.stats[key] += d.stats[key] || 0;
  persist(); tone(d.result); resultScreen();
}
function rewardHTML() { return rewardBoons.map(b => `<div class="boon-reward">◈ ${b.name}<span>${b.text}</span></div>`).join(''); }
function resultScreen() {
  screen = 'result';
  const d = lastDuel;
  const win = d.result === 'win';
  app.innerHTML = `${header('THE BELL HAS SPOKEN')}<main class="result-screen"><div class="result-art">${eclipse(Math.min(1, d.clock / d.clockMax), Math.max(0, d.clockMax - d.clock), d.clock >= d.clockMax)}${portrait(d.rival, true)}</div><div class="eyebrow">${d.rival.name} · ${d.mode.toUpperCase()}</div><h1>${win ? 'A minute saved.' : 'The light goes out.'}</h1><div class="result-seal ${win ? 'win' : 'loss'}">${win ? 'WIN' : 'LOSE'}</div><p>${d.reason}</p><div class="result-stars">${win ? '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) : '◇ ◇ ◇'}</div><p class="muted">Stars: victory · finish at half HP or better · finish before totality</p>${resultStats(d)}${win && d.mode === 'campaign' ? rewardHTML() : ''}<div class="result-actions"><button class="primary" data-action="${win && pendingReward ? 'draft' : 'rematch'}">${win && pendingReward ? 'Choose your draft →' : 'Rematch ↗'}</button><button data-action="${win ? 'next-duel' : 'campaign'}">${win ? 'Next duel →' : 'Return to ladder'}</button><button data-action="title">Home</button></div></main>${footer()}`;
}
function resultStats(d) {
  return `<div class="result-stats"><div><b>${d.turn}</b><span>TURNS</span></div><div><b>${d.stats.counters}</b><span>COUNTERS LANDED</span></div><div><b>${d.stats.cards}</b><span>CARDS PLAYED</span></div><div><b>${d.clock >= d.clockMax ? 'TOTAL' : `${d.clock}/${d.clockMax}`}</b><span>ECLIPSE STATE</span></div></div>`;
}
function draftScreen() {
  if (!pendingReward) { campaignScreen(); return; }
  screen = 'draft';
  app.innerHTML = `${header('A NEW PAGE FOR YOUR FOLIO')}<main class="draft-screen"><div class="eyebrow">VICTORY LEAVES A GIFT</div><h2>Keep one. <em>Change the next duel.</em></h2><p>Your deck persists. Each choice comes from the real ${number(SCALE.cards)}-card pool.</p>${rewardHTML()}<div class="draft-choices">${draft.map((c, i) => `<div>${cardHTML(c, i, { static: true })}<button class="primary" data-draft="${i}">Keep ${suitOf(c.suit).name} card →</button></div>`).join('')}</div><p class="muted">One choice. No rerolls. The observatory keeps its promises.</p></main>${footer()}`;
}
function nextDuel() {
  if (pendingReward) { draftScreen(); return; }
  const d = lastDuel || duel;
  if (!d) { campaignScreen(); return; }
  const next = Math.min(DUELS.length - 1, d.rivalIndex * BELLS.length + d.bellIndex + 1);
  if (d.mode === 'campaign' && isUnlocked(next)) startDuel(DUELS[next].rival, DUELS[next].bell, 'campaign');
  else startDuel((d.rivalIndex + 1) % RIVALS.length, 0, d.mode === 'daily' ? 'quick' : d.mode);
}
function quickScreen() {
  screen = 'quick';
  app.innerHTML = `${header('CHOOSE A STRANGER')}<main class="quick-screen"><div class="section-heading"><div><div class="eyebrow">NO LOCKS. NO CAMPAIGN BONUSES.</div><h2>Who keeps <em>your minute?</em></h2><p>Quick duel: your collected deck, one random omen. Daily: UTC-date seed and the starter deck.</p></div></div><div class="quick-grid">${RIVALS.map((r, i) => `<button class="quick-rival ${selectedRival === i ? 'selected' : ''}" data-rival="${i}">${portrait(r)}<span class="eyebrow">${r.title}</span><h3>${r.name}</h3><p>${r.rule}</p><b>${r.hp} HP · ${suitOf(r.suit).name} ↗</b></button>`).join('')}</div></main>${footer()}`;
}
function endingMetrics(outcome) {
  const d = endingHistory[outcome];
  const clock = d ? `${Math.min(d.clock, d.clockMax)}/${d.clockMax}${d.clock >= d.clockMax ? ' · TOTAL' : ''}` : 'NOT PLAYED';
  const track = d ? `<div class="clock-track ending-track" role="img" aria-label="Eclipse ${Math.min(d.clock, d.clockMax)} of ${d.clockMax} steps">${Array.from({ length: d.clockMax }, (_, i) => `<i class="${i < d.clock ? 'elapsed' : ''}"></i>`).join('')}</div>` : '<div class="ending-track-empty">Play a duel to record its eclipse.</div>';
  return `<div class="ending-metrics"><span>TURNS <b>${d ? d.turn : '—'}</b></span><span>COUNTERS <b>${d ? d.counters : '—'}</b></span><span>ECLIPSE <b>${clock}</b></span></div>${track}`;
}
function endingEclipse(outcome) {
  const d = endingHistory[outcome];
  return d ? eclipse(Math.min(1, d.clock / d.clockMax), Math.max(0, d.clockMax - d.clock), d.clock >= d.clockMax) : eclipse(0, BELLS[0].clock + DIFFICULTIES[save.difficulty].clock);
}
function endingsScreen() {
  screen = 'endings';
  const d = lastDuel;
  app.innerHTML = `${header('TWO WAYS THE NIGHT CAN END')}<main class="endings-screen"><div class="section-heading"><div><div class="eyebrow">THE TERMS ARE PRINTED BEFORE YOU PLAY</div><h2>One rooftop. <em>Two endings.</em></h2><p>There is always a way to win. There is always a price for waiting.</p></div></div><div class="ending-panels">
    <article class="ending-panel win-panel"><div class="ending-illustration">${endingEclipse('win')}<span class="ending-glyph">✦</span></div><div class="eyebrow">I / THE UN-ECLIPSED MINUTE</div><h3>WIN</h3><h4>A minute saved.</h4><p>Reduce your rival to <b>0 HP</b> while your light survives. A cancelled intent ripostes for its pips.</p><div class="ending-condition">If darkness fells both: win only with <b>more HP before the drain</b>.</div>${endingMetrics('win')}<p class="ending-narrative">The sea forgets a name. The sun remembers yours.<br>One more bell rings across the drowned city.</p><button class="primary" data-action="${d ? 'next-duel' : 'campaign'}">Next duel →</button></article>
    <article class="ending-panel loss-panel"><div class="ending-illustration">${endingEclipse('loss')}<span class="ending-glyph">◌</span></div><div class="eyebrow">II / THE OBSERVATORY GOES DARK</div><h3>LOSE</h3><h4>The light goes out.</h4><p>Your HP reaches <b>0</b>. Uncountered intents resolve; losing suits hasten the eclipse. Both bleed at totality.</p><div class="ending-condition">If both fall: less pre-drain HP <b>or a tie means defeat</b>.</div>${endingMetrics('loss')}<p class="ending-narrative">The roof is still. A card turns in the salt wind.<br>The next stranger lights a lamp for you.</p><button data-action="${d ? 'rematch' : 'quick'}">Rematch ↗</button></article></div>
    <div class="ending-rivals" aria-label="The ${RIVALS.length} rooftop rivals">${RIVALS.map(r => `<figure>${portrait(r)}<figcaption>${r.name}</figcaption></figure>`).join('')}</div>${scaleStrip()}</main>${footer('Ending conditions are live rules, not chance · Darkness rises from 3 damage at totality')}`;
}
function codexScreen() {
  screen = 'codex';
  let cards = POOL.filter(c => (codexSuit === 'all' || c.suit === codexSuit) && (codexTemper === 'all' || c.temper === codexTemper) && (codexForm === 'all' || c.form === codexForm));
  if (codexTab === 'deck') cards = save.deck.map(id => CARD_MAP.get(id));
  const pages = Math.max(1, Math.ceil(cards.length / 8));
  codexPage = Math.min(codexPage, pages - 1);
  const visible = cards.slice(codexPage * 8, codexPage * 8 + 8);
  const filter = (label, id, items, selected) => `<label>${label} <select id="${id}-filter"><option value="all">All ${items.length}</option>${items.map(t => `<option value="${t.id}" ${selected === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}</select></label>`;
  app.innerHTML = `${header('THE OBSERVATORY CODEX')}<main class="codex-screen"><div class="section-heading"><div><div class="eyebrow">${SUITS.length} SUITS × ${SUITS[0].ranks.length} RANKS × ${TEMPERS.length} TEMPERS × ${FORMS.length} FORMS</div><h2>The living <em>folio.</em></h2><p>${number(SCALE.cards)} unique playable cards. Every card can be dealt.</p></div><b class="codex-count">${number(cards.length)}<small> / ${number(SCALE.cards)} cards</small></b></div>
    <div class="codex-tabs">${[['cards', 'All cards'], ['deck', `Your deck (${save.deck.length})`], ['rivals', `Rival dossiers (${RIVALS.length})`], ['boons', `Boons (${BOONS.length})`], ['feats', `Feats (${FEATS.length})`], ['omens', `Omens (${OMENS.length})`]].map(([id, label]) => `<button data-tab="${id}" class="${codexTab === id ? 'selected' : ''}">${label}</button>`).join('')}</div>${wheel(true)}
    ${codexTab === 'rivals' ? dossierGrid() : codexTab === 'boons' ? boonGrid() : codexTab === 'feats' ? featGrid() : codexTab === 'omens' ? omenGrid() : `<div class="codex-filters">${filter('SUIT', 'suit', SUITS, codexSuit)}${filter('TEMPER', 'temper', TEMPERS, codexTemper)}${filter('FORM', 'form', FORMS, codexForm)}<div class="pagination"><button data-action="prev-page" ${codexPage === 0 ? 'disabled' : ''}>←</button><b>${codexPage + 1} / ${pages}</b><button data-action="next-page">→</button></div></div><div class="codex-grid">${visible.map((c, i) => cardHTML(c, i, { static: true })).join('')}</div>`}${scaleStrip()}</main>${footer('Blade attacks · Aegis guards · Chalice heals/draws · Lantern grants energy/pips, high ranks heal')}`;
}
function dossierGrid() {
  return `<div class="dossier-grid">${RIVALS.map(r => `<article>${portrait(r)}<div><span class="eyebrow">${suitOf(r.suit).name} · ${r.hp} base HP</span><h3>${r.name}</h3><h4>${r.title}</h4><p>${r.rule}</p><small>STRIKE ${r.aggression} / GUARD ${r.guard} / HEX ${r.hex}</small><blockquote>“${r.taunts[0]}”</blockquote></div></article>`).join('')}</div>`;
}
function boonGrid() {
  const rewards = DUELS.flatMap(d => boonRewards(d.rival, d.bell).map(b => ({ boon: b.id, duel: d })));
  return `<div class="boon-grid">${BOONS.map((b, i) => {
    const d = rewards.find(r => r.boon === b.id).duel;
    return `<article class="${save.boons.includes(b.id) ? 'owned' : ''}"><span>${['◈', '☼', '✧', '⌁'][i % 4]}</span><div><h3>${b.name}</h3><p>${b.text}</p><small>${save.boons.includes(b.id) ? 'COLLECTED' : `REWARD / ${d.name}`}</small></div></article>`;
  }).join('')}</div>`;
}
function featGrid() {
  return `<div class="boon-grid">${FEATS.map(f => `<article class="${save.stats[f.stat] >= f.goal ? 'achieved' : ''}"><span>${save.stats[f.stat] >= f.goal ? '✦' : '◇'}</span><div><h3>${f.name}</h3><p>${f.text}</p><small>${Math.min(save.stats[f.stat], f.goal)} / ${f.goal}</small></div></article>`).join('')}</div>`;
}
function omenGrid() { return `<div class="boon-grid">${OMENS.map(o => `<article><span>◐</span><div><h3>${o.name}</h3><p>${o.text}</p><small>DUEL-LONG · CHOOSE BEFORE CAMPAIGN</small></div></article>`).join('')}</div>`; }
function modal(title, body) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-label="${title}"><button class="modal-close" data-action="close">×</button><div class="eyebrow">VESPERLINE / FIELD NOTES</div><h2>${title}</h2>${body}<button class="primary" data-action="close">Back to the rooftop</button></section>`;
  app.append(overlay); overlay.querySelector('.modal-close').focus();
}
function rulesModal() {
  modal('Read. Counter. Survive.', `${wheel()}<ol class="rules-list"><li>Read the current intent and queued next suit + action. Winning suits give 1 pip (2 at ranks 9–12). Universal pips work on any intent.</li><li>Fill the threshold: cancel and riposte once for your pips. End with excess pips to carry exactly 1 into the next intent.</li><li>Consecutive same-suit cards resonate: ×2 adds 1 universal pip; ×3 adds 2 and draws 1. Only these milestones trigger. Suit change or end turn breaks the chain.</li><li>First Shadow: turns advance eclipse +1; losing suits feed +1. Deepening starts halfway: feeding also drains 1 HP. Totality: both lose 3 HP per turn, rising every 2 extra steps; ignores guard. Simultaneous fall: more pre-drain HP wins; ties lose.</li><li>Start with 3 energy. End turn discards the hand and draws to 5. Empty piles reshuffle discard. Omens and boons may modify these rules.</li><li>Blade attacks; Aegis grants persistent guard; Chalice heals, draws and grants energy. Lantern grants 1 energy and universal pips equal to its printed pips, plus heal 2 at rank 9+. Its suit still counters or feeds normally.</li><li>Piercing ignores guard; Mending heals; Echo draws; Thorned reflects; Swift refunds energy; Heavy adds power and cost. Chiming grants 1 universal pip; Vigilant grants 4 guard, on every form.</li><li>Choose an omen before each campaign duel; Quick and Daily draw one automatically. It lasts only that duel. Campaign wins grant stars and a draft of three. First wins grant a boon; Final Bells grant two.</li><li>Saint Absence enters Phase II at half HP or below: current, queued and newly generated intents gain +2 power.</li></ol>`);
}
const actions = {
  title: titleScreen, campaign: campaignScreen, codex: () => { codexTab = 'cards'; codexScreen(); }, deck: () => { codexTab = 'deck'; codexPage = 0; codexScreen(); }, feats: () => { codexTab = 'feats'; codexScreen(); }, endings: endingsScreen, quick: quickScreen,
  daily: () => {
    const date = new Date().toISOString().slice(0, 10);
    const original = save;
    save = { ...save, deck: freshSave().deck };
    startDuel(Math.floor(random(date)() * RIVALS.length), 1, 'daily', date);
    save = original;
  },
  sound: () => { soundEnabled = !soundEnabled; const button = $('[data-action="sound"]'); if (button) button.textContent = soundEnabled ? '♫ ON' : '♫ OFF'; if (soundEnabled) tone(); },
  'end-turn': () => { if (screen === 'play') duel.endTurn(); },
  rematch: () => { const d = lastDuel || duel; if (d) startDuel(d.rivalIndex, d.bellIndex, d.mode, d.seed); else quickScreen(); },
  'next-duel': nextDuel, draft: draftScreen,
  'prev-page': () => { codexPage = Math.max(0, codexPage - 1); codexScreen(); }, 'next-page': () => { codexPage++; codexScreen(); }, help: rulesModal,
  log: () => modal('The turn ledger', `<ol class="turn-log">${duel.log.map(entry => `<li>${entry}</li>`).join('')}</ol>`), close: () => $('.modal-overlay')?.remove()
};
app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.dataset.action) actions[button.dataset.action]?.();
  else if (button.dataset.omen !== undefined) chooseOmen(Number(button.dataset.omen));
  else if (button.dataset.card !== undefined && screen === 'play') duel.play(Number(button.dataset.card));
  else if (button.dataset.difficulty !== undefined) { save.difficulty = Number(button.dataset.difficulty); persist(); titleScreen(); }
  else if (button.dataset.duel !== undefined) { const d = DUELS[Number(button.dataset.duel)]; if (isUnlocked(d.id, campaignViewSave())) startDuel(d.rival, d.bell, 'campaign'); }
  else if (button.dataset.rival !== undefined) { selectedRival = Number(button.dataset.rival); startDuel(selectedRival); }
  else if (button.dataset.tab) { codexTab = button.dataset.tab; codexPage = 0; codexScreen(); }
  else if (button.dataset.draft !== undefined) {
    const card = draft[Number(button.dataset.draft)];
    if (pendingReward && card) { save.deck.push(card.id); save.stats.drafts++; pendingReward = false; persist(); nextDuel(); }
  }
});
app.addEventListener('change', event => {
  if (event.target.id === 'suit-filter') codexSuit = event.target.value;
  else if (event.target.id === 'temper-filter') codexTemper = event.target.value;
  else if (event.target.id === 'form-filter') codexForm = event.target.value;
  else return;
  codexPage = 0; codexScreen();
});
document.addEventListener('keydown', event => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
  if (event.key === 'Escape') { $('.modal-overlay')?.remove(); return; }
  if ($('.modal-overlay')) return;
  if (screen === 'omen' && /^[1-3]$/.test(event.key)) { event.preventDefault(); chooseOmen(Number(event.key) - 1); }
  else if (screen === 'play') {
    if (/^[1-9]$/.test(event.key)) { event.preventDefault(); duel.play(Number(event.key) - 1); }
    else if (event.key === 'Enter') { event.preventDefault(); duel.endTurn(); }
    else if (event.key.toLowerCase() === 'h') rulesModal();
  }
});
window.vesperline = {
  audit, get state() { return duel; }, get screen() { return screen; }, get save() { return JSON.parse(JSON.stringify(save)); },
  start: (rival = 0, bell = 0, mode = 'quick') => startDuel(rival, bell, mode), chooseOmen,
  play: index => screen === 'play' && duel?.play(index), endTurn: () => { if (screen === 'play') duel?.endTurn(); },
  forceWin: () => { if (screen === 'play' && duel && !duel.result) { duel.enemy.hp = 0; duel.checkDeath(); } },
  forceLoss: () => { if (screen === 'play' && duel && !duel.result) { duel.player.hp = 0; duel.checkDeath(); } },
  navigate: name => actions[name]?.(), catalogue: () => POOL
};
$('#scenery').innerHTML = backdrop();
if (staging) {
  const shot = params.get('shot');
  if (shot === 'play') startDuel(3, 1, 'campaign');
  else if (shot === 'campaign') campaignScreen();
  else if (shot === 'endings') endingsScreen();
  else titleScreen();
} else titleScreen();
