import { POOL, CARD_MAP, RIVALS, BELLS, BOONS, OMENS, DIFFICULTIES, SUITS, beats, random, shuffle, freshSave, starterDeck, omenChoices } from './data.js';

export const SAVE_KEY = 'vesperline.save.v3';
export function loadSave() {
  const base = freshSave();
  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!stored || stored.version !== base.version) return base;
    base.deck = Array.isArray(stored.deck) ? stored.deck.filter(id => CARD_MAP.has(id)).slice(0, 100) : base.deck;
    if (base.deck.length < 8) base.deck = starterDeck();
    base.stars = base.stars.map((_, i) => Math.max(0, Math.min(3, Number(stored.stars?.[i]) || 0)));
    base.boons = [...new Set(stored.boons || [])].filter(id => BOONS.some(b => b.id === id));
    base.difficulty = [0, 1, 2].includes(stored.difficulty) ? stored.difficulty : 1;
    for (const key of Object.keys(base.stats)) base.stats[key] = Math.max(0, Number(stored.stats?.[key]) || 0);
  } catch { /* Blocked or corrupt storage never prevents an offline duel. */ }
  return base;
}

export class Duel {
  constructor({ rival = 0, bell = 0, mode = 'quick', seed = 'vesper', save = freshSave(), difficulty, omen, onChange, onFinish }) {
    this.rivalIndex = rival;
    this.rival = RIVALS[rival];
    this.bellIndex = bell;
    this.bell = BELLS[bell];
    this.mode = mode;
    this.seed = seed;
    this.rng = random(`${seed}:${rival}:${bell}`);
    this.save = save;
    this.omen = OMENS.find(o => o.id === (omen?.id || omen)) || omenChoices(seed, rival, bell)[0];
    this.difficulty = DIFFICULTIES[difficulty ?? save.difficulty];
    this.onChange = onChange || (() => {});
    this.onFinish = onFinish || (() => {});
    this.boonIDs = mode === 'campaign' ? save.boons : [];
    const hp = this.difficulty.hp + this.passive('maxHP');
    this.player = { maxHP: hp, hp, guard: this.passive('startGuard'), reflect: 0 };
    const enemyHP = this.rival.hp + this.bell.hp;
    this.enemy = { maxHP: enemyHP, hp: enemyHP, guard: this.bell.guard, reflect: 0 };
    this.turn = 0;
    this.energy = 3;
    this.clock = 0;
    this.clockMax = Math.max(5, this.bell.clock + this.difficulty.clock + this.passive('grace'));
    this.drawPile = shuffle(save.deck.map(id => CARD_MAP.get(id)), this.rng);
    this.discard = [];
    this.hand = [];
    this.pips = 0;
    this.cancelled = false;
    this.firstCounter = false;
    this.firstStrike = true;
    this.chain = 0;
    this.chainSuit = null;
    this.result = null;
    this.stats = Object.fromEntries([...Object.keys(save.stats), 'damage', 'healing', 'blocked'].map(key => [key, 0]));
    this.log = [];
    this.message = 'Read two intents. Match suits to resonate; bank excess pips for tomorrow.';
    this.newTurn();
  }

  passive(hook) {
    return BOONS.filter(b => this.boonIDs.includes(b.id) && b.hook === hook).reduce((sum, b) => sum + b.value, 0) + (this.omen.effects[hook] || 0);
  }
  get bossPhaseII() { return this.rival.signature === 'totality' && this.enemy.hp <= this.enemy.maxHP / 2; }
  // Reconcile already-telegraphed intents too, without stacking the bonus on repeated plays.
  refreshBossIntents() {
    if (this.rival.signature !== 'totality') return;
    for (const intent of [this.intent, this.nextIntent]) {
      if (!intent) continue;
      const bonus = this.bossPhaseII ? 2 : 0;
      intent.power += bonus - (intent.phaseBonus || 0);
      intent.phaseBonus = bonus;
    }
  }
  get phase() { return this.clock >= this.clockMax ? 'Totality' : this.clock >= Math.ceil(this.clockMax / 2) ? 'Deepening' : 'First Shadow'; }
  get phaseRule() {
    return this.phase === 'Totality' ? 'Darkness drains both each turn; ignores guard.' : this.phase === 'Deepening' ? 'Feeding also drains 1 HP.' : 'Each turn +1 step. Losing suits feed +1.';
  }
  get handLimit() { return 10 + this.passive('handLimit'); }
  cost(card) { return card.cost + (this.turn === 1 ? this.passive('openingCost') : 0); }
  addLog(message) { this.log.unshift(message); this.log = this.log.slice(0, 18); this.message = message; }
  draw(count = 1) {
    for (let i = 0; i < count; i++) {
      if (this.hand.length >= this.handLimit) break;
      if (!this.drawPile.length) { this.drawPile = shuffle(this.discard, this.rng); this.discard = []; }
      if (this.drawPile.length) this.hand.push(this.drawPile.pop());
    }
  }
  heal(amount) {
    const before = this.player.hp;
    this.player.hp = Math.min(this.player.maxHP, this.player.hp + amount + this.passive('healing'));
    this.stats.healing += this.player.hp - before;
  }
  hit(target, amount, piercing = false) {
    const source = target === this.enemy ? this.player : this.enemy;
    const blocked = piercing ? 0 : Math.min(target.guard, amount);
    target.guard -= blocked;
    if (target === this.player) this.stats.blocked += blocked;
    const damage = Math.max(0, amount - blocked);
    target.hp = Math.max(0, target.hp - damage);
    if (target === this.enemy) this.stats.damage += damage;
    if (damage > 0 && target.reflect > 0) {
      source.hp = Math.max(0, source.hp - target.reflect);
      this.addLog(`Briars reflect ${target.reflect} damage.`);
    }
    return damage;
  }
  createIntent(turn) {
    const r = this.rival;
    const suit = this.rng() < .62 ? r.suit : SUITS[Math.floor(this.rng() * SUITS.length)].id;
    const total = r.aggression + r.guard + r.hex + 3;
    const roll = this.rng() * total;
    let verb = 'Strike';
    if (roll >= r.aggression && roll < r.aggression + r.guard) verb = 'Guard';
    else if (roll >= r.aggression + r.guard && roll < total - 3) verb = 'Hex';
    else if (roll >= total - 3) verb = this.rng() < .5 ? 'Drain' : 'Charge';
    let power = 5 + Math.floor(this.rng() * 4) + Math.floor(this.rivalIndex / 2) + this.bell.power + this.difficulty.enemy;
    if (verb === 'Hex') power = Math.max(3, power - 3);
    if (verb === 'Guard') power += 2;
    if (verb === 'Charge') power = 3 + this.bellIndex;
    if (r.signature === 'kindling' && this.firstStrike && verb === 'Strike') { power += 2; this.firstStrike = false; }
    if (r.signature === 'metronome' && turn % 2 === 0 && verb === 'Strike') power += 2;
    if (r.signature === 'totality' && this.clock >= this.clockMax) power += turn;
    power = Math.max(1, power + this.passive('intentPower'));
    if (this.bossPhaseII) power += 2;
    let threshold = 2 + (this.bellIndex === 2 ? 1 : 0);
    if (['inquest', 'totality'].includes(r.signature)) threshold++;
    if (r.signature === 'orbit' && turn % 3 === 0) threshold++;
    return { verb, suit, power, threshold, ...(r.signature === 'totality' ? { phaseBonus: this.bossPhaseII ? 2 : 0 } : {}) };
  }
  newTurn() {
    if (this.result) return;
    const carry = this.cancelled && this.pips > (this.intent?.threshold || 0) ? 1 : 0;
    this.turn++;
    this.energy = 3 + (this.turn === 1 ? this.passive('openingEnergy') - (this.rival.signature === 'silence' ? 1 : 0) : 0);
    this.pips = carry;
    if (carry) this.stats.carries++;
    this.cancelled = false;
    this.firstCounter = false;
    this.firstBlade = false;
    this.chain = 0;
    this.chainSuit = null;
    this.player.reflect = this.passive('reflect');
    this.player.guard += this.passive('turnGuard');
    this.enemy.reflect = this.rival.signature === 'glassroot' ? 2 : 0;
    if (this.passive('regen')) this.heal(this.passive('regen'));
    if (this.phase === 'Deepening') this.stats.deepTurns++;
    this.draw(Math.max(0, 5 + this.passive('drawCount') - this.hand.length) + (this.turn === 1 ? this.passive('openingDraw') : 0));
    this.intent = this.nextIntent || this.createIntent(this.turn);
    this.nextIntent = this.createIntent(this.turn + 1);
    this.refreshBossIntents();
    this.onChange('turn');
  }
  counter() {
    if (this.cancelled || this.pips < this.intent.threshold) return false;
    this.cancelled = true;
    this.stats.counters++;
    const damage = this.pips + this.passive('riposte');
    this.hit(this.enemy, damage, true);
    if (this.passive('counterHeal')) this.heal(this.passive('counterHeal'));
    this.player.guard += this.passive('counterGuard');
    this.addLog(`COUNTER! Intent cancelled. Riposte for ${damage}. Excess banks 1 pip next turn.`);
    return true;
  }
  play(index) {
    if (this.result) return false;
    const card = this.hand[index];
    if (!card) return false;
    const cost = this.cost(card);
    if (cost > this.energy) {
      this.addLog(`Need ${cost} energy. Choose another card or end your turn.`);
      this.onChange('denied');
      return false;
    }
    this.hand.splice(index, 1);
    this.energy -= cost;
    this.stats.cards++;
    this.discard.push(card);
    this.addLog(`${card.short} · ${card.rules}`);
    let event = 'play';
    this.chain = this.chainSuit === card.suit ? this.chain + 1 : 1;
    this.chainSuit = card.suit;
    let gained = card.temper === 'chiming' ? 1 : 0;
    if (beats(card.suit, this.intent.suit)) gained += card.pips;
    else if (beats(this.intent.suit, card.suit)) {
      const deep = this.phase === 'Deepening';
      this.clock += this.rival.signature === 'dusk' ? 2 : 1;
      this.stats.feeds++;
      if (deep) this.player.hp = Math.max(0, this.player.hp - 1);
      this.player.guard += this.passive('feedGuard');
      if (this.rival.signature === 'undertow') this.enemy.hp = Math.min(this.enemy.maxHP, this.enemy.hp + 2);
      this.addLog(`Losing suit feeds the eclipse.${deep ? ' Deepening drains 1 HP.' : ''}`);
      event = 'feed';
    }
    if (this.chain === 2 || this.chain === 3) {
      this.stats[this.chain === 2 ? 'chain2' : 'chain3']++;
      gained += (this.chain === 2 ? 1 : 2) + this.passive('chainPips');
      if (this.passive('chainHeal')) this.heal(this.passive('chainHeal'));
      if (this.chain === 3) this.draw(1);
      this.addLog(`RESONANCE ×${this.chain} · +${this.chain === 2 ? 1 : 2} pips${this.chain === 3 ? ' · draw 1' : ''}.`);
    }
    if (card.form === 'lantern') {
      this.stats.lanterns++;
      this.energy += 1 + this.passive('lanternEnergy');
      gained += card.pips + this.passive('lanternPips');
      if (card.rank >= 9) this.heal(2);
    }
    if (gained) {
      gained += this.firstCounter ? 0 : this.passive('firstCounter');
      this.firstCounter = true;
      this.pips += gained;
      if (this.counter()) event = 'counter';
    }
    if (card.form === 'blade') {
      this.hit(this.enemy, card.power + this.passive('attack') + (this.firstBlade ? 0 : this.passive('firstBlade')), card.temper === 'piercing');
      this.firstBlade = true;
    } else if (card.form === 'aegis') this.player.guard += card.power + 1 + this.passive('guard');
    else if (card.form === 'chalice') { this.heal(Math.ceil(card.power / 2)); this.draw(1); this.energy++; this.player.guard += this.passive('chaliceGuard'); }
    switch (card.temper) {
      case 'piercing': if (card.form !== 'blade') this.hit(this.enemy, 2, true); break;
      case 'mending': this.heal(3); break;
      case 'echo': this.draw(1); break;
      case 'thorned': this.player.reflect += 3; break;
      case 'swift': this.energy++; break;
      case 'vigilant': this.player.guard += 4; break;
      // Chiming is included in gained pips for every form; Heavy is catalogue-derived.
    }
    this.energy = Math.min(9, this.energy);
    if (!this.checkDeath()) this.onChange(event);
    return true;
  }
  resolveIntent() {
    this.refreshBossIntents();
    if (this.cancelled) { this.addLog('The cancelled intent dissolves into the sea.'); return; }
    const intent = this.intent;
    switch (intent.verb) {
      case 'Strike': this.hit(this.player, intent.power); this.addLog(`${this.rival.name} strikes for ${intent.power}.`); break;
      case 'Guard':
        this.enemy.guard += intent.power;
        if (this.rival.signature === 'barbs') this.hit(this.player, 2, true);
        this.addLog(`${this.rival.name} raises ${intent.power} guard.`);
        break;
      case 'Hex':
        this.hit(this.player, intent.power, true);
        this.clock += this.rival.signature === 'moonfall' ? 2 : 1;
        this.addLog(`Hex pierces for ${intent.power}. Eclipse advances.`);
        break;
      case 'Drain':
        this.hit(this.player, intent.power);
        this.enemy.hp = Math.min(this.enemy.maxHP, this.enemy.hp + Math.ceil(intent.power / 2) + (this.rival.signature === 'salt' ? 2 : 0));
        this.addLog(`Drain: ${intent.power} damage; the rival recovers.`);
        break;
      case 'Charge':
        this.nextIntent.power += intent.power;
        this.enemy.guard += 3;
        this.addLog(`Charge adds +${intent.power} to the queued intent and gains 3 guard.`);
        break;
    }
  }
  endTurn() {
    if (this.result) return;
    this.resolveIntent();
    if (this.checkDeath()) return;
    this.clock++;
    if (this.clock >= this.clockMax) {
      const beforePlayer = this.player.hp;
      const beforeEnemy = this.enemy.hp;
      const darkness = 3 + Math.floor((this.clock - this.clockMax) / 2);
      this.player.hp = Math.max(0, this.player.hp - Math.max(1, darkness - this.passive('darkResist')));
      this.enemy.hp = Math.max(0, this.enemy.hp - darkness);
      if (this.player.hp > 0) this.stats.darkSurvived++;
      this.addLog(`TOTALITY · darkness drains ${darkness} HP from both duelists.`);
      if (this.player.hp <= 0 && this.enemy.hp <= 0) { this.finish(beforePlayer > beforeEnemy, 'Both fell to darkness. Higher HP before the drain wins; ties lose.'); return; }
      if (this.checkDeath()) return;
    }
    this.discard.push(...this.hand);
    this.hand = [];
    this.newTurn();
  }
  checkDeath() {
    this.refreshBossIntents();
    if (this.enemy.hp <= 0 || this.player.hp <= 0) {
      this.finish(this.enemy.hp <= 0 && this.player.hp > 0, this.enemy.hp <= 0 ? 'The rival has no light left.' : 'Your last light has gone out.');
      return true;
    }
    return false;
  }
  finish(win, reason) {
    if (this.result) return;
    this.result = win ? 'win' : 'loss';
    this.reason = reason;
    this.stars = win ? 1 + (this.player.hp >= this.player.maxHP / 2 ? 1 : 0) + (this.clock < this.clockMax ? 1 : 0) : 0;
    if (win) {
      this.stats.wins++;
      if (this.clock >= this.clockMax) this.stats.darkWins++;
      if (this.bellIndex === BELLS.length - 1) this.stats.finalWins++;
      if (this.rivalIndex === RIVALS.length - 1) this.stats.bossWins++;
    }
    this.onFinish(this);
  }
  stage() {
    this.turn = 5;
    this.clock = Math.round(this.clockMax * .6);
    this.player.hp = this.player.maxHP - 9;
    this.player.guard = 7;
    this.enemy.hp = this.enemy.maxHP - 15;
    this.enemy.guard = 4;
    this.energy = 3;
    this.intent = { verb: 'Drain', suit: 'tide', power: 11, threshold: 3 };
    this.nextIntent = { verb: 'Hex', suit: 'ember', power: 6, threshold: 3 };
    this.pips = 1;
    this.chain = 2;
    this.chainSuit = 'star';
    this.hand = ['ember-9-heavy-blade', 'thorn-5-mending-aegis', 'star-8-echo-blade', 'tide-6-swift-lantern', 'star-10-piercing-blade'].map(id => CARD_MAP.get(id));
    this.message = 'STAR commands TIDE. Two more pips cancel Nere’s Drain; excess banks 1.';
    this.log = [this.message, 'Nere Sable: “Listen beneath the bells.”'];
  }
}
export function draftCards(seed, deck) { return shuffle(POOL.filter(c => !deck.includes(c.id)), random(`${seed}:draft:${deck.length}`)).slice(0, 3); }
