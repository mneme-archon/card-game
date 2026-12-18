import assert from 'node:assert/strict';
import { audit, POOL, CARD_MAP, RIVALS, BOONS, OMENS, FEATS, DUELS, FORMS, freshSave, omenChoices, boonRewards } from '../game/data.js';
import { Duel } from '../game/engine.js';

const counts = audit();
assert.deepEqual([counts.cards, counts.rivals, counts.duels, counts.boons, counts.feats, counts.omens, counts.stars], [1536, 12, 36, 48, 36, 36, 108]);
assert.equal(counts.uniqueNames, counts.cards); assert.equal(counts.tempers, 8); assert.equal(counts.forms, 4); assert.equal(counts.valid, true);
assert.equal(RIVALS.at(-1).id, 'absence');
const rewards = DUELS.flatMap(d => boonRewards(d.rival, d.bell));
assert.equal(rewards.length, BOONS.length); assert.equal(new Set(rewards.map(b => b.id)).size, BOONS.length);
assert.equal(POOL.filter(c => c.form === 'lantern').length, 384);
assert.deepEqual(omenChoices('7', 0, 0), omenChoices('7', 0, 0)); assert.equal(new Set(omenChoices('7', 0, 0)).size, 3);
assert.ok(FEATS.every(f => Object.hasOwn(freshSave().stats, f.stat)));
assert.equal(freshSave().deck.length, 24);
for (const temper of ['chiming', 'vigilant']) assert.equal(freshSave().deck.filter(id => CARD_MAP.get(id).temper === temper).length, 1);
const card = id => CARD_MAP.get(id);
function duel(options = {}) {
  const d = new Duel({ seed: 'rules', omen: 'needle-sky', ...options });
  d.enemy.hp = d.enemy.maxHP = 1000; d.player.hp = d.player.maxHP = 1000;
  d.intent = { verb: 'Strike', suit: 'tide', power: 1, threshold: 3 };
  return d;
}
function play(d, id) { d.hand = [card(id)]; d.energy = 9; assert.equal(d.play(0), true); }
for (const c of POOL) {
  const d = duel(); play(d, c.id); assert.equal(d.stats.cards, 1);
  assert.ok(Number.isFinite(d.player.hp) && Number.isFinite(d.energy) && Number.isFinite(d.pips));
}
// Both new tempers on every form, with no suit or passive pip bonuses.
for (const form of FORMS) for (const temper of ['chiming', 'vigilant']) {
  const d = duel({ omen: 'late-moon' }); d.intent.suit = 'ember'; play(d, `ember-1-${temper}-${form.id}`);
  assert.equal(d.pips, (form.id === 'lantern' ? 1 : 0) + (temper === 'chiming' ? 1 : 0));
  assert.equal(d.player.guard, (form.id === 'aegis' ? 4 : 0) + (temper === 'vigilant' ? 4 : 0));
  assert.ok(card(`ember-1-${temper}-${form.id}`).rules.includes(temper === 'chiming' ? 'Gain 1 universal counter pip.' : 'Gain 4 guard.'));
}
{
  const d = duel({ omen: 'late-moon' }); d.player.hp -= 10; d.hand = [card('thorn-9-heavy-lantern')]; d.energy = 3;
  assert.ok(d.play(0)); assert.equal(d.energy, 1); assert.equal(d.pips, 2); assert.equal(d.player.hp, 992); assert.equal(d.stats.lanterns, 1);
}
{
  const d = duel({ omen: 'late-moon' }); d.hand = Array(3).fill(card('star-1-swift-lantern')); d.energy = 3;
  const queued = { ...d.nextIntent };
  assert.ok(d.play(0)); assert.equal(d.chain, 1);
  assert.ok(d.play(0)); assert.equal(d.chain, 2); assert.equal(d.stats.chain2, 1); assert.equal(d.cancelled, true);
  assert.ok(d.play(0)); assert.equal(d.chain, 3); assert.equal(d.stats.chain3, 1); assert.equal(d.stats.counters, 1); assert.equal(d.hand.length, 1);
  d.endTurn(); assert.equal(d.pips, 1); assert.equal(d.stats.carries, 1); assert.equal(d.chain, 0); assert.deepEqual(d.intent, queued);
  play(d, 'star-1-swift-aegis'); play(d, 'ember-1-swift-aegis'); assert.equal(d.chain, 1);
}
{ const d = duel({ omen: 'late-moon' }); d.pips = 3; d.counter(); d.endTurn(); assert.equal(d.pips, 0); }
{
  const d = duel({ omen: 'late-moon' }); assert.equal(d.phase, 'First Shadow'); const hp = d.player.hp;
  play(d, 'ember-1-heavy-aegis'); assert.equal(d.player.hp, hp);
  d.clock = Math.ceil(d.clockMax / 2); assert.equal(d.phase, 'Deepening');
  d.intent.suit = 'ember'; play(d, 'thorn-1-heavy-aegis'); assert.equal(d.player.hp, hp - 1);
  d.clock = d.clockMax; assert.equal(d.phase, 'Totality'); d.cancelled = true; d.endTurn();
  assert.equal(d.stats.darkSurvived, 1); assert.equal(d.player.hp, hp - 4);
}
const usedHooks = new Set();
for (const omen of OMENS) {
  const d = new Duel({ omen: omen.id });
  for (const [hook, value] of Object.entries(omen.effects)) assert.equal(d.passive(hook), value);
  const passive = d.passive.bind(d); d.passive = hook => { usedHooks.add(hook); return passive(hook); };
  d.player.hp = d.player.maxHP - 10; d.enemy.hp = d.enemy.maxHP = 1000;
  d.intent = { verb: 'Strike', suit: 'tide', power: 1, threshold: 2 };
  for (const id of ['star-1-swift-lantern', 'star-1-mending-aegis', 'star-1-echo-chalice', 'ember-1-swift-blade', 'thorn-1-heavy-aegis']) play(d, id);
  d.clock = d.clockMax; d.endTurn(); assert.equal(d.omen.id, omen.id);
  assert.equal(d.handLimit, 10 + (omen.effects.handLimit || 0)); assert.equal(d.clockMax, Math.max(5, 11 + (omen.effects.grace || 0)));
  assert.equal(d.player.maxHP, 40 + (omen.effects.maxHP || 0));
}
for (const hook of OMENS.flatMap(o => Object.keys(o.effects))) assert.ok(usedHooks.has(hook) || ['maxHP', 'grace', 'startGuard', 'openingEnergy', 'openingDraw'].includes(hook), `unexercised omen hook: ${hook}`);
for (const boon of BOONS) {
  const save = freshSave(); save.boons = [boon.id]; const d = duel({ save, mode: 'campaign', omen: 'late-moon' });
  assert.equal(d.passive(boon.hook), boon.value + (boon.hook === 'grace' ? 2 : 0));
}
{
  const save = freshSave(); save.boons = BOONS.slice(24, 36).map(b => b.id);
  const d = duel({ save, mode: 'campaign', omen: 'late-moon' }); d.player.hp -= 100;
  play(d, 'star-1-heavy-lantern'); assert.equal(d.energy, 9); assert.equal(d.pips, 3);
  play(d, 'star-1-heavy-aegis'); assert.equal(d.stats.counters, 1); assert.ok(d.player.guard >= 3); assert.ok(d.stats.healing >= 4);
  play(d, 'star-1-heavy-chalice'); assert.ok(d.player.guard >= 5); play(d, 'ember-1-heavy-blade'); assert.equal(d.firstBlade, true);
  const guard = d.player.guard; d.intent.suit = 'ember'; play(d, 'thorn-1-heavy-lantern'); assert.ok(d.player.guard >= guard + 2);
  d.cancelled = true; d.endTurn(); assert.equal(d.hand.length, 6); assert.ok(d.player.guard >= 2);
}
// New boons produce real event outcomes; suit changes reset resonance.
{
  const save = freshSave(); save.boons = BOONS.slice(36).map(b => b.id);
  const d = new Duel({ save, mode: 'campaign', omen: 'late-moon' });
  assert.equal(d.player.maxHP, 48); assert.equal(d.player.guard, 7); assert.equal(d.energy, 5); assert.equal(d.hand.length, 7);
  d.enemy.hp = d.enemy.maxHP = 1000; d.player.hp -= 30; d.intent = { verb: 'Strike', suit: 'tide', power: 1, threshold: 3 };
  const before = d.enemy.hp; play(d, 'ember-1-vigilant-blade'); assert.equal(d.enemy.hp, before - 5);
  play(d, 'star-1-vigilant-aegis'); assert.equal(d.player.guard, 26); assert.equal(d.stats.healing, 0);
  play(d, 'star-1-vigilant-lantern'); assert.equal(d.stats.counters, 1); assert.equal(d.stats.healing, 6); assert.ok(d.player.guard >= 31);
  const guard = d.player.guard; play(d, 'ember-1-vigilant-lantern'); assert.equal(d.player.guard, guard + 8);
  const hp = d.player.hp; d.cancelled = true; d.endTurn(); assert.equal(d.player.hp, hp + 4);
}
assert.ok(RIVALS.every((r, i) => i === 0 || r.hp > RIVALS[i - 1].hp));
{
  const d = new Duel({ rival: 8, omen: 'late-moon' }); assert.equal(d.energy, 2);
  const salt = duel({ rival: 10, omen: 'late-moon' }); salt.enemy.hp = 900;
  salt.intent = { verb: 'Drain', suit: 'tide', power: 4, threshold: 3 }; salt.resolveIntent(); assert.equal(salt.enemy.hp, 904);
  const dusk = duel({ rival: 9, omen: 'late-moon' }); dusk.intent.suit = 'ember'; play(dusk, 'thorn-1-heavy-aegis'); assert.equal(dusk.clock, 2);
  const tempo = new Duel({ rival: 7, seed: 'tempo', omen: 'late-moon' }), clone = new Duel({ rival: 7, seed: 'tempo', omen: 'late-moon' }); let found = false;
  for (let i = 0; i < 50; i++) { const odd = tempo.createIntent(3), even = clone.createIntent(4); if (odd.verb === 'Strike') { assert.equal(even.power, odd.power + 2); found = true; } }
  assert.ok(found);
}
// Exact Phase II boundary: all generated verbs, telegraphs, no stacking, promotion and recovery.
{
  const a = new Duel({ rival: 11, seed: 'phase', omen: 'late-moon' }), b = new Duel({ rival: 11, seed: 'phase', omen: 'late-moon' });
  b.enemy.hp = b.enemy.maxHP / 2; assert.equal(a.bossPhaseII, false); assert.equal(b.bossPhaseII, true);
  const verbs = new Set();
  for (let i = 0; i < 100; i++) { const normal = a.createIntent(3), powered = b.createIntent(3); assert.equal(powered.verb, normal.verb); assert.equal(powered.power, normal.power + 2); verbs.add(powered.verb); }
  assert.equal(verbs.size, 5); const current = b.intent.power, queued = b.nextIntent.power; b.checkDeath(); b.checkDeath();
  assert.equal(b.intent.power, current + 2); assert.equal(b.nextIntent.power, queued + 2);
  b.cancelled = true; b.endTurn(); assert.equal(b.intent.power, queued + 2);
  b.enemy.hp = b.enemy.maxHP; b.checkDeath(); assert.equal(b.bossPhaseII, false); assert.equal(b.intent.phaseBonus, 0);
}
{
  const d = duel({ rival: RIVALS.length - 1, bell: 2 }); d.finish(true, 'test'); assert.equal(d.stats.finalWins, 1); assert.equal(d.stats.bossWins, 1);
  const a = new Duel({ seed: '7' }), b = new Duel({ seed: '7' }); assert.deepEqual([a.omen, a.hand, a.intent, a.nextIntent], [b.omen, b.hand, b.intent, b.nextIntent]);
}
console.log(JSON.stringify(counts, null, 2));
console.log('PASS: all cards; new tempers on all forms; all rewards reachable; omens/boons; resonance/carry/queue; phases/signatures; Phase II +2 on all verbs; seed replay.');
