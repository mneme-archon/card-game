// VESPERLINE — deterministic, playable catalogue. Scale is derived only here.
export const SUITS = [
  { id: 'ember', name: 'Ember', color: '#f58b57', icon: '♨', beats: 'thorn', verb: 'burns', ranks: ['Spark', 'Cinder', 'Wick', 'Flare', 'Torch', 'Pyre', 'Furnace', 'Beacon', 'Phoenix', 'Sunfire', 'Sovereign', 'Crown'] },
  { id: 'thorn', name: 'Thorn', color: '#a8cf8e', icon: '♧', beats: 'star', verb: 'snags', ranks: ['Seed', 'Briar', 'Bud', 'Root', 'Nettle', 'Bramble', 'Thicket', 'Orchard', 'Ironwood', 'Wildheart', 'Regent', 'Crown'] },
  { id: 'star', name: 'Star', color: '#d8b9fb', icon: '✦', beats: 'tide', verb: 'commands', ranks: ['Mote', 'Glimmer', 'Comet', 'Orbit', 'Prism', 'Halo', 'Zenith', 'Astral', 'Nova', 'Firmament', 'Monarch', 'Crown'] },
  { id: 'tide', name: 'Tide', color: '#80d8df', icon: '≋', beats: 'ember', verb: 'drowns', ranks: ['Drop', 'Ripple', 'Foam', 'Current', 'Rill', 'Surge', 'Breaker', 'Tempest', 'Maelstrom', 'Abyss', 'Admiral', 'Crown'] }
];
export const TEMPERS = [
  { id: 'piercing', name: 'Piercing', glyph: '↗', text: 'Blade ignores guard; other forms strike through for 2.' },
  { id: 'mending', name: 'Mending', glyph: '✚', text: 'Restore 3 HP.' },
  { id: 'echo', name: 'Echo', glyph: '◎', text: 'Draw 1 card.' },
  { id: 'thorned', name: 'Thorned', glyph: '⌁', text: 'Gain 3 reflection for this turn.' },
  { id: 'swift', name: 'Swift', glyph: 'ϟ', text: 'Refund 1 energy.' },
  { id: 'heavy', name: 'Heavy', glyph: '◆', text: '+3 power, +1 cost (maximum 3).' },
  { id: 'chiming', name: 'Chiming', glyph: '♪', text: 'Gain 1 universal counter pip.' },
  { id: 'vigilant', name: 'Vigilant', glyph: '⬡', text: 'Gain 4 guard.' }
];
export const FORMS = [
  { id: 'blade', name: 'Blade' }, { id: 'aegis', name: 'Aegis' },
  { id: 'chalice', name: 'Chalice' }, { id: 'lantern', name: 'Lantern' }
];
export const suitOf = id => SUITS.find(s => s.id === id);
export const beats = (a, b) => suitOf(a)?.beats === b;
export const POOL = SUITS.flatMap(suit => suit.ranks.flatMap((rankName, index) => TEMPERS.flatMap(temper => FORMS.map(form => {
  const rank = index + 1;
  const power = 2 + Math.ceil(rank * .65) + (temper.id === 'heavy' ? 3 : 0);
  const cost = Math.min(3, Math.floor((rank - 1) / 4) + (temper.id === 'heavy' ? 1 : 0));
  const pips = rank >= 9 ? 2 : 1;
  const base = form.id === 'blade' ? `Deal ${power} damage.` : form.id === 'aegis' ? `Gain ${power + 1} guard.` : form.id === 'chalice' ? `Heal ${Math.ceil(power / 2)}, draw 1; gain 1 energy.` : `Gain 1 energy and ${pips} universal counter pip${pips > 1 ? 's' : ''}.${rank >= 9 ? ' Heal 2.' : ''}`;
  return { id: `${suit.id}-${rank}-${temper.id}-${form.id}`, name: `${temper.name} ${suit.name} ${rankName} ${form.name}`, short: `${rankName} ${form.name}`, suit: suit.id, rank, temper: temper.id, form: form.id, cost, power, pips, rules: `${base} ${temper.text}` };
}))));
export const CARD_MAP = new Map(POOL.map(card => [card.id, card]));
export const RIVALS = [
  { id: 'ivo', name: 'Ivo Wren', title: 'The Lamplighter', suit: 'ember', hp: 32, aggression: 6, guard: 2, hex: 1, signature: 'kindling', rule: 'His first Strike each duel gains +2 power.', color: '#dd9462', hat: 'cap', face: '#b78873', taunts: ['One light. One wager.', 'You can still see the stairs.', 'A spark is enough.'] },
  { id: 'mora', name: 'Mora Vell', title: 'The Briar Widow', suit: 'thorn', hp: 37, aggression: 3, guard: 4, hex: 3, signature: 'barbs', rule: 'Uncountered Guard also deals 2 damage.', color: '#a4bd7e', hat: 'veil', face: '#c49a83', taunts: ['The garden remembers.', 'Every kindness has a thorn.', 'Come closer, little light.'] },
  { id: 'cass', name: 'Cass Meridian', title: 'The Fallen Navigator', suit: 'star', hp: 41, aggression: 4, guard: 2, hex: 4, signature: 'orbit', rule: 'Every third turn, intents require +1 counter.', color: '#b69cdc', hat: 'astral', face: '#8f6d81', taunts: ['I charted your mistake.', 'The stars have no mercy.', 'All roads curve toward night.'] },
  { id: 'nere', name: 'Nere Sable', title: 'The Drowned Cantor', suit: 'tide', hp: 45, aggression: 4, guard: 3, hex: 4, signature: 'undertow', rule: 'He heals 2 HP whenever you feed the eclipse.', color: '#73bcc7', hat: 'crown', face: '#86aab2', taunts: ['The sea will keep your name.', 'Listen beneath the bells.', 'Sing me your last minute.'] },
  { id: 'ves', name: 'Vesper Rook', title: 'The Copper Inquisitor', suit: 'ember', hp: 49, aggression: 7, guard: 2, hex: 2, signature: 'inquest', rule: 'Every intent requires +1 counter.', color: '#f29b68', hat: 'inquisitor', face: '#bd8777', taunts: ['Show me what you would save.', 'A beautiful, ruinous choice.', 'The clock does not forgive.'] },
  { id: 'flora', name: 'Flora Knell', title: 'The Glass Botanist', suit: 'thorn', hp: 53, aggression: 3, guard: 6, hex: 3, signature: 'glassroot', rule: 'Begins each turn with 2 reflection.', color: '#b9d19a', hat: 'branches', face: '#b7a291', taunts: ['Even glass can bloom.', 'I grow what survives.', 'What an exquisite fracture.'] },
  { id: 'oriel', name: 'Oriel Vane', title: 'The Moon Cartographer', suit: 'star', hp: 58, aggression: 5, guard: 3, hex: 5, signature: 'moonfall', rule: 'Every Hex advances the eclipse by 1 extra.', color: '#b9b1e8', hat: 'crescent', face: '#918da9', taunts: ['Here is where the sun ends.', 'I have drawn this silence.', 'No border holds the dark.'] },
  { id: 'tavi', name: 'Tavi Tempo', title: 'The Cinder Conductor', suit: 'ember', hp: 60, aggression: 8, guard: 1, hex: 2, signature: 'metronome', rule: 'Strikes on even turns gain +2 power.', color: '#e66d75', hat: 'baton', face: '#ad7a66', taunts: ['Keep time, little flame.', 'The second beat bites.', 'An encore for the ashes.'] },
  { id: 'sil', name: 'Sil Moss', title: 'The Hushed Archivist', suit: 'thorn', hp: 62, aggression: 2, guard: 7, hex: 4, signature: 'silence', rule: 'Your opening turn has 1 less energy.', color: '#6fba9d', hat: 'hood', face: '#99a18c', taunts: ['No voices in the stacks.', 'A leaf for every debt.', 'Your silence is overdue.'] },
  { id: 'lux', name: 'Lux Aster', title: 'The Black Comet', suit: 'star', hp: 64, aggression: 5, guard: 2, hex: 7, signature: 'dusk', rule: 'A losing suit advances the eclipse by 2, not 1.', color: '#da91ce', hat: 'comet', face: '#a486ae', taunts: ['I arrive before the dark.', 'Make a wish. Quickly.', 'Every orbit has an end.'] },
  { id: 'brine', name: 'Brine Vale', title: 'The Pearl Ferryman', suit: 'tide', hp: 66, aggression: 6, guard: 5, hex: 2, signature: 'salt', rule: 'Uncountered Drain heals 2 extra HP.', color: '#73a6e3', hat: 'tricorn', face: '#9bb8b2', taunts: ['One pearl for passage.', 'The current takes its due.', 'No return fare tonight.'] },
  { id: 'absence', name: 'Saint Absence', title: 'Keeper of the Last Minute', suit: 'tide', hp: 72, aggression: 7, guard: 4, hex: 5, signature: 'totality', rule: 'All intents need +1 counter. At totality, +1 power per turn. Phase II at half HP: all intents +2 power.', color: '#d7bf83', hat: 'saint', face: '#8c9e9f', taunts: ['You brought a minute. I brought forever.', 'There is no thirteenth bell.', 'Let the last light be yours.'] }
];
export const BOONS = [
  { id: 'vital', name: 'Heart of Brass', hook: 'maxHP', value: 6, text: '+6 maximum HP.' },
  { id: 'fathom', name: 'Deep Lung', hook: 'maxHP', value: 4, text: '+4 maximum HP.' },
  { id: 'sunthread', name: 'Sunthread', hook: 'firstCounter', value: 1, text: 'First counter card each turn gains +1 pip.' },
  { id: 'prism', name: 'Prism Lens', hook: 'firstCounter', value: 1, text: 'First counter card each turn gains +1 pip.' },
  { id: 'grace', name: 'Borrowed Minute', hook: 'grace', value: 2, text: 'Totality arrives 2 steps later.' },
  { id: 'sundial', name: 'Broken Sundial', hook: 'grace', value: 1, text: 'Totality arrives 1 step later.' },
  { id: 'buckler', name: 'Roof Tile', hook: 'startGuard', value: 5, text: 'Start each duel with 5 guard.' },
  { id: 'mantle', name: 'Sea Mantle', hook: 'startGuard', value: 4, text: 'Start each duel with 4 guard.' },
  { id: 'flint', name: 'Flint Heart', hook: 'attack', value: 1, text: 'Blades deal +1 damage.' },
  { id: 'edge', name: 'Last Edge', hook: 'attack', value: 1, text: 'Blades deal +1 damage.' },
  { id: 'mortar', name: 'Silver Mortar', hook: 'guard', value: 1, text: 'Aegis cards grant +1 guard.' },
  { id: 'shell', name: 'Bell Shell', hook: 'guard', value: 2, text: 'Aegis cards grant +2 guard.' },
  { id: 'dew', name: 'Morning Dew', hook: 'healing', value: 1, text: 'All healing gains +1.' },
  { id: 'mercy', name: 'Small Mercy', hook: 'healing', value: 1, text: 'All healing gains +1.' },
  { id: 'spark', name: 'Pocket Lightning', hook: 'openingEnergy', value: 1, text: '+1 energy on the opening turn.' },
  { id: 'oil', name: 'Lantern Oil', hook: 'openingEnergy', value: 1, text: '+1 energy on the opening turn.' },
  { id: 'folio', name: 'Secret Folio', hook: 'openingDraw', value: 1, text: 'Draw 1 extra card on the opening turn.' },
  { id: 'letter', name: 'Unsent Letter', hook: 'openingDraw', value: 1, text: 'Draw 1 extra card on the opening turn.' },
  { id: 'cinder', name: 'Cinder Oath', hook: 'riposte', value: 1, text: 'Successful ripostes deal +1 damage.' },
  { id: 'needle', name: 'Compass Needle', hook: 'riposte', value: 2, text: 'Successful ripostes deal +2 damage.' },
  { id: 'nightglass', name: 'Nightglass', hook: 'darkResist', value: 1, text: 'Take 1 less darkness damage (minimum 1).' },
  { id: 'eclipse', name: 'Black Umbrella', hook: 'darkResist', value: 1, text: 'Take 1 less darkness damage (minimum 1).' },
  { id: 'renewal', name: 'Roof Garden', hook: 'regen', value: 1, text: 'Heal 1 HP at each turn start.' },
  { id: 'thimble', name: 'Briar Thimble', hook: 'reflect', value: 1, text: 'Gain 1 reflection each turn.' },
  { id: 'wick', name: 'Endless Wick', hook: 'lanternEnergy', value: 1, text: 'Lanterns grant +1 energy.' },
  { id: 'beacon', name: 'Signal Glass', hook: 'lanternPips', value: 1, text: 'Lanterns grant +1 universal counter pip.' },
  { id: 'suture', name: 'Suture Thread', hook: 'counterHeal', value: 2, text: 'Heal 2 HP on a successful counter.' },
  { id: 'answer', name: 'Iron Answer', hook: 'counterGuard', value: 3, text: 'Gain 3 guard on a successful counter.' },
  { id: 'chorus', name: 'Chorus Wire', hook: 'chainPips', value: 1, text: 'Resonance milestones grant +1 pip.' },
  { id: 'harmony', name: 'Quiet Harmony', hook: 'chainHeal', value: 2, text: 'Heal 2 HP at each resonance milestone.' },
  { id: 'satchel', name: 'Sky Satchel', hook: 'drawCount', value: 1, text: 'Draw to 6 each turn instead of 5.' },
  { id: 'reservoir', name: 'Blue Reservoir', hook: 'turnGuard', value: 2, text: 'Gain 2 guard at each turn start.' },
  { id: 'ribbon', name: 'Red Ribbon', hook: 'firstBlade', value: 2, text: 'First Blade each turn deals +2 damage.' },
  { id: 'anchor', name: 'Paper Anchor', hook: 'feedGuard', value: 2, text: 'Gain 2 guard when feeding the eclipse.' },
  { id: 'cradle', name: 'Moon Cradle', hook: 'chaliceGuard', value: 2, text: 'Chalices also grant 2 guard.' },
  { id: 'telescope', name: 'Cracked Telescope', hook: 'intentPower', value: -1, text: 'All rival intents have 1 less power (minimum 1).' },
  { id: 'bellheart', name: 'Bellheart', hook: 'maxHP', value: 8, text: '+8 maximum HP.' },
  { id: 'parapet', name: 'Copper Parapet', hook: 'startGuard', value: 7, text: 'Start each duel with 7 guard.' },
  { id: 'razor', name: 'Dawn Razor', hook: 'attack', value: 2, text: 'Blades deal +2 damage.' },
  { id: 'mason', name: 'Mason’s Seal', hook: 'guard', value: 3, text: 'Aegis cards grant +3 guard.' },
  { id: 'balm', name: 'Saltflower Balm', hook: 'healing', value: 2, text: 'All healing gains +2.' },
  { id: 'accumulator', name: 'Storm Accumulator', hook: 'openingEnergy', value: 2, text: '+2 energy on the opening turn.' },
  { id: 'atlas', name: 'Folded Atlas', hook: 'openingDraw', value: 2, text: 'Draw 2 extra cards on the opening turn.' },
  { id: 'retort', name: 'Golden Retort', hook: 'riposte', value: 3, text: 'Successful ripostes deal +3 damage.' },
  { id: 'lichen', name: 'Silver Lichen', hook: 'regen', value: 2, text: 'Heal 2 HP at each turn start.' },
  { id: 'bracer', name: 'Belfry Bracer', hook: 'counterGuard', value: 5, text: 'Gain 5 guard on a successful counter.' },
  { id: 'canticle', name: 'Green Canticle', hook: 'chainHeal', value: 4, text: 'Heal 4 HP at each resonance milestone.' },
  { id: 'keel', name: 'Sunken Keel', hook: 'feedGuard', value: 4, text: 'Gain 4 guard when feeding the eclipse.' }
];
// Duel-long hook sets, including explicit trade-offs.
export const OMENS = [
  { id: 'needle-sky', name: 'Needle Sky', text: 'First counter card each turn +1 pip.', effects: { firstCounter: 1 } },
  { id: 'late-moon', name: 'Late Moon', text: 'Eclipse starts 2 steps later.', effects: { grace: 2 } },
  { id: 'heavy-air', name: 'Heavy Air', text: 'Rival intents −1 power; your cards cost +1 on turn 1.', effects: { intentPower: -1, openingCost: 1 } },
  { id: 'six-windows', name: 'Six Windows', text: 'Draw to 6; hand limit 6.', effects: { drawCount: 1, handLimit: -4 } },
  { id: 'red-sun', name: 'Red Sun', text: 'Blades +2 damage; eclipse 1 step sooner.', effects: { attack: 2, grace: -1 } },
  { id: 'roof-rain', name: 'Roof Rain', text: 'Heal 1 HP at each turn start.', effects: { regen: 1 } },
  { id: 'glass-sea', name: 'Glass Sea', text: 'Start with 8 guard.', effects: { startGuard: 8 } },
  { id: 'long-breath', name: 'Long Breath', text: '+6 maximum and starting HP.', effects: { maxHP: 6 } },
  { id: 'blue-hour', name: 'Blue Hour', text: '+1 opening energy.', effects: { openingEnergy: 1 } },
  { id: 'open-book', name: 'Open Book', text: 'Draw 2 extra cards on turn 1.', effects: { openingDraw: 2 } },
  { id: 'sharp-answer', name: 'Sharp Answer', text: 'Ripostes deal +3 damage.', effects: { riposte: 3 } },
  { id: 'night-cloak', name: 'Night Cloak', text: 'Darkness deals 1 less damage (minimum 1).', effects: { darkResist: 1 } },
  { id: 'briar-halo', name: 'Briar Halo', text: 'Gain 2 reflection each turn.', effects: { reflect: 2 } },
  { id: 'white-mortar', name: 'White Mortar', text: 'Aegis cards grant +3 guard.', effects: { guard: 3 } },
  { id: 'soft-bell', name: 'Soft Bell', text: 'All healing gains +1.', effects: { healing: 1 } },
  { id: 'living-wick', name: 'Living Wick', text: 'Lanterns grant +1 energy.', effects: { lanternEnergy: 1 } },
  { id: 'signal-fire', name: 'Signal Fire', text: 'Lanterns grant +1 universal pip.', effects: { lanternPips: 1 } },
  { id: 'kind-answer', name: 'Kind Answer', text: 'Successful counters heal 3 HP.', effects: { counterHeal: 3 } },
  { id: 'iron-sky', name: 'Iron Sky', text: 'Successful counters grant 4 guard.', effects: { counterGuard: 4 } },
  { id: 'choir', name: 'The Choir', text: 'Resonance milestones grant +1 pip.', effects: { chainPips: 1 } },
  { id: 'green-echo', name: 'Green Echo', text: 'Resonance milestones heal 3 HP.', effects: { chainHeal: 3 } },
  { id: 'harbour', name: 'Still Harbour', text: 'Gain 2 guard at each turn start.', effects: { turnGuard: 2 } },
  { id: 'first-flame', name: 'First Flame', text: 'First Blade each turn deals +3 damage.', effects: { firstBlade: 3 } },
  { id: 'black-anchor', name: 'Black Anchor', text: 'Feeding grants 3 guard; eclipse 1 step sooner.', effects: { feedGuard: 3, grace: -1 } },
  { id: 'scarlet-fog', name: 'Scarlet Fog', text: 'Blades +3 damage; rival intents +1 power.', effects: { attack: 3, intentPower: 1 } },
  { id: 'sealed-vault', name: 'Sealed Vault', text: 'Start with 12 guard; opening energy −1.', effects: { startGuard: 12, openingEnergy: -1 } },
  { id: 'hollow-crown', name: 'Hollow Crown', text: 'First counter card +2 pips; maximum and starting HP −6.', effects: { firstCounter: 2, maxHP: -6 } },
  { id: 'hungry-garden', name: 'Hungry Garden', text: 'Heal 2 each turn; eclipse 2 steps sooner.', effects: { regen: 2, grace: -2 } },
  { id: 'narrow-bridge', name: 'Narrow Bridge', text: 'Draw to 7; hand limit 7; opening cards cost +1.', effects: { drawCount: 2, handLimit: -3, openingCost: 1 } },
  { id: 'brass-dawn', name: 'Brass Dawn', text: '+2 opening energy; rival intents +1 power.', effects: { openingEnergy: 2, intentPower: 1 } },
  { id: 'tender-night', name: 'Tender Night', text: 'All healing +2; Blades −1 damage.', effects: { healing: 2, attack: -1 } },
  { id: 'thorn-mirror', name: 'Thorn Mirror', text: 'Gain 3 reflection each turn; maximum and starting HP −4.', effects: { reflect: 3, maxHP: -4 } },
  { id: 'lighthouse', name: 'The Lighthouse', text: 'Lanterns grant +2 universal pips; eclipse 2 steps sooner.', effects: { lanternPips: 2, grace: -2 } },
  { id: 'sheltered-song', name: 'Sheltered Song', text: 'Resonance milestones heal 4 HP.', effects: { chainHeal: 4 } },
  { id: 'silver-cup', name: 'Silver Cup', text: 'Chalices also grant 4 guard.', effects: { chaliceGuard: 4 } },
  { id: 'patient-stone', name: 'Patient Stone', text: 'Gain 3 guard each turn; ripostes deal +1 damage.', effects: { turnGuard: 3, riposte: 1 } }
];
export const FEATS = [
  { id: 'first', name: 'First Light', text: 'Win a duel', stat: 'wins', goal: 1 },
  { id: 'three', name: 'Bell Ringer', text: 'Win 3 duels', stat: 'wins', goal: 3 },
  { id: 'eight', name: 'Rooftop Royalty', text: 'Win 8 duels', stat: 'wins', goal: 8 },
  { id: 'twentyfour', name: 'Last Minute', text: 'Win 24 duels', stat: 'wins', goal: 24 },
  { id: 'counter', name: 'Read the Sky', text: 'Land 1 counter', stat: 'counters', goal: 1 },
  { id: 'ten', name: 'Perfect Answer', text: 'Land 10 counters', stat: 'counters', goal: 10 },
  { id: 'fifty', name: 'Star Interpreter', text: 'Land 50 counters', stat: 'counters', goal: 50 },
  { id: 'cards', name: 'Ink Collector', text: 'Play 25 cards', stat: 'cards', goal: 25 },
  { id: 'hundred', name: 'Full Folio', text: 'Play 100 cards', stat: 'cards', goal: 100 },
  { id: 'dark', name: 'Night Survivor', text: 'Win at totality', stat: 'darkWins', goal: 1 },
  { id: 'draft', name: 'New Constellation', text: 'Draft 3 cards', stat: 'drafts', goal: 3 },
  { id: 'feed', name: 'Dangerous Appetite', text: 'Feed the eclipse 10 times', stat: 'feeds', goal: 10 },
  { id: 'lantern', name: 'Light Bearer', text: 'Play 10 Lanterns', stat: 'lanterns', goal: 10 },
  { id: 'chain2', name: 'Duet', text: 'Reach resonance ×2 five times', stat: 'chain2', goal: 5 },
  { id: 'chain3', name: 'Threefold Song', text: 'Reach resonance ×3 three times', stat: 'chain3', goal: 3 },
  { id: 'overflow', name: 'Tomorrow’s Answer', text: 'Carry a pip into 5 turns', stat: 'carries', goal: 5 },
  { id: 'mender', name: 'Field Medic', text: 'Restore 50 HP', stat: 'healing', goal: 50 },
  { id: 'breaker', name: 'Bell Breaker', text: 'Deal 250 damage', stat: 'damage', goal: 250 },
  { id: 'wall', name: 'Stone Listener', text: 'Block 50 damage with guard', stat: 'blocked', goal: 50 },
  { id: 'reader', name: 'Omen Reader', text: 'Choose 6 campaign omens', stat: 'omenPicks', goal: 6 },
  { id: 'shadow', name: 'Deep Walker', text: 'Begin 5 turns in Deepening', stat: 'deepTurns', goal: 5 },
  { id: 'endure', name: 'Umbra Heart', text: 'Survive 3 darkness drains', stat: 'darkSurvived', goal: 3 },
  { id: 'final', name: 'Iron Night', text: 'Win a Final Bell', stat: 'finalWins', goal: 1 },
  { id: 'saint', name: 'Absence Answered', text: 'Defeat Saint Absence', stat: 'bossWins', goal: 1 },
  { id: 'sixty', name: 'City of Bells', text: 'Win 60 duels', stat: 'wins', goal: 60 },
  { id: 'answers', name: 'Unbroken Dialogue', text: 'Land 150 counters', stat: 'counters', goal: 150 },
  { id: 'library', name: 'Living Library', text: 'Play 500 cards', stat: 'cards', goal: 500 },
  { id: 'beacons', name: 'Thousand Wicks', text: 'Play 100 Lanterns', stat: 'lanterns', goal: 100 },
  { id: 'curator', name: 'Sky Curator', text: 'Draft 30 cards', stat: 'drafts', goal: 30 },
  { id: 'appetite', name: 'Devour the Horizon', text: 'Feed the eclipse 100 times', stat: 'feeds', goal: 100 },
  { id: 'nightlord', name: 'Sovereign of Umbra', text: 'Win 12 duels at totality', stat: 'darkWins', goal: 12 },
  { id: 'ironchoir', name: 'Iron Choir', text: 'Win 12 Final Bells', stat: 'finalWins', goal: 12 },
  { id: 'saintless', name: 'A World Without Absence', text: 'Defeat Saint Absence 6 times', stat: 'bossWins', goal: 6 },
  { id: 'restorer', name: 'Garden of Mercy', text: 'Restore 500 HP', stat: 'healing', goal: 500 },
  { id: 'thunder', name: 'Thunder Over Water', text: 'Deal 2000 damage', stat: 'damage', goal: 2000 },
  { id: 'citadel', name: 'Last Citadel', text: 'Block 500 damage with guard', stat: 'blocked', goal: 500 }
];
export const BELLS = [
  { name: 'First Bell', tag: 'THE ARRIVAL', hp: 0, power: 0, clock: 11, guard: 0 },
  { name: 'Second Bell', tag: 'SHORTER SKY', hp: 8, power: 1, clock: 9, guard: 4 },
  { name: 'Final Bell', tag: 'IRON NIGHT', hp: 16, power: 2, clock: 7, guard: 8 }
];
export const DUELS = RIVALS.flatMap((rival, r) => BELLS.map((bell, b) => ({ id: r * BELLS.length + b, rival: r, bell: b, name: `${rival.name} · ${bell.name}` })));
// Each rival awards one relic per bell plus one extra for the Final Bell.
export function boonRewards(rival, bell) {
  const perRival = BOONS.length / RIVALS.length;
  const start = rival * perRival + bell;
  return BOONS.slice(start, start + (bell === BELLS.length - 1 ? perRival - bell : 1));
}
export const MODES = [
  { id: 'campaign', name: 'Campaign' }, { id: 'quick', name: 'Quick Duel' }, { id: 'daily', name: 'Daily Eclipse' }
];
export const DIFFICULTIES = [
  { name: 'Lantern', hp: 48, enemy: -1, clock: 2, note: 'More time. A gentler rooftop.' },
  { name: 'Vesper', hp: 40, enemy: 0, clock: 0, note: 'The intended duel.' },
  { name: 'Totality', hp: 34, enemy: 2, clock: -1, note: 'A merciless last minute.' }
];
export const SCALE = { cards: POOL.length, rivals: RIVALS.length, duels: DUELS.length, boons: BOONS.length, feats: FEATS.length, omens: OMENS.length, stars: DUELS.length * 3 };
export function seedNumber(value) {
  let h = 2166136261;
  for (const c of String(value)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function random(seed) {
  let state = seedNumber(seed);
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffle(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export function omenChoices(seed, rival, bell) { return shuffle(OMENS, random(`${seed}:${rival}:${bell}:omens`)).slice(0, 3); }
export function starterDeck() {
  return SUITS.flatMap(s => [`${s.id}-2-swift-blade`, `${s.id}-5-piercing-blade`, `${s.id}-3-${s.id === 'ember' ? 'vigilant' : 'echo'}-aegis`, `${s.id}-6-mending-chalice`, `${s.id}-8-thorned-blade`, `${s.id}-4-${s.id === 'star' ? 'chiming' : 'swift'}-lantern`]);
}
export function freshSave() {
  return { version: 3, deck: starterDeck(), stars: Array(DUELS.length).fill(0), boons: [], difficulty: 1,
    stats: Object.fromEntries([...new Set(FEATS.map(f => f.stat))].map(stat => [stat, 0])) };
}
export function audit() {
  return { ...SCALE, uniqueNames: new Set(POOL.map(c => c.name)).size, suits: SUITS.length, tempers: TEMPERS.length, forms: FORMS.length,
    valid: POOL.every(c => c.cost >= 0 && c.cost <= 3 && c.power > 0 && c.rules.length > 0) && [RIVALS, BOONS, FEATS, OMENS].every(items => new Set(items.map(i => i.id)).size === items.length) };
}
