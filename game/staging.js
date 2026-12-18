// Replay two real seeded outcomes for the Endings archive. Screenshot URLs
// use an isolated, non-persisting save in game.js; no forced statistics.
import './game.js';
import { beats, CARD_MAP } from './data.js';
import { applyPresentation } from './presentation.js';

const query = new URLSearchParams(location.search);
if (query.get('shot') === 'play') {
  // A fixed catalogue substitution, not a random roll: show the new temper
  // while retaining the same suit, rank, form and cost in the seeded hand.
  const d = window.vesperline.state;
  d.hand[2] = CARD_MAP.get('star-8-chiming-blade');
  d.onChange('turn');
}
if (query.get('shot') === 'endings') {
  const qa = window.vesperline;
  qa.navigate('sound');
  qa.start(6, 0, 'quick');
  let actions = 0;
  while (!qa.state.result && actions++ < 400) {
    const state = qa.state;
    const options = state.hand.map((card, index) => ({
      card,
      index,
      score: (beats(card.suit, state.intent.suit) && !state.cancelled ? 20 : 0)
        + (card.form === 'blade' ? card.power : state.player.hp < 20 ? 8 : 1)
        - (beats(state.intent.suit, card.suit) ? 8 : 0)
        - card.cost
    })).filter(option => option.card.cost <= state.energy);
    options.sort((a, b) => b.score - a.score || a.index - b.index);
    if (options.length) qa.play(options[0].index);
    else qa.endTurn();
  }
  // Waiting without countering lets Nere carry the night to totality.
  qa.start(3, 1, 'quick');
  actions = 0;
  while (!qa.state.result && actions++ < 100) qa.endTurn();
  qa.navigate('sound');
  qa.navigate('endings');
}
applyPresentation();
