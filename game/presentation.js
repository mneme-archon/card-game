// Printed field notes live separately from duel rules. Reapply only when the
// application replaces a screen; nested presentation edits do not retrigger it.
import { SUITS, TEMPERS, FORMS, RIVALS, BOONS, FEATS, OMENS, suitOf } from './data.js';
import { wheel } from './art.js';

const phaseRows = [
  ['First Shadow', 'Turn +1 step; losing suits feed the eclipse.'],
  ['Deepening', 'Starts halfway. Feeding also drains 1 HP.'],
  ['Totality', 'Both drain 3+ HP each turn; ignores guard.']
];
function phaseTable() {
  return `<div class="phase-table"><div class="field-label">ECLIPSE / THREE PHASES</div>${phaseRows.map(([name, rule], i) => `<div><b><i>${['◔', '◑', '●'][i]}</i> ${name}</b><span>${rule}</span></div>`).join('')}<small>Darkness rises by 1 per 2 extra steps beyond totality.</small></div>`;
}
function collectionCounters(save) {
  const feats = FEATS.filter(f => save.stats[f.stat] >= f.goal).length;
  return `<div class="archive-counts"><span><b>${save.boons.length}/${BOONS.length}</b> BOONS</span><span><b>${feats}/${FEATS.length}</b> FEATS</span><span><b>${OMENS.length}</b> OMENS TO READ</span></div>`;
}
function printEndings(main, qa) {
  if (main.dataset.printed) return;
  main.dataset.printed = 'true';
  for (const panel of main.querySelectorAll('.ending-panel')) {
    const win = panel.classList.contains('win-panel');
    const art = panel.querySelector('.ending-illustration').outerHTML;
    const metrics = panel.querySelector('.ending-metrics').outerHTML;
    const track = panel.querySelector('.ending-track, .ending-track-empty').outerHTML;
    const button = panel.querySelector('button').outerHTML;
    panel.innerHTML = `<div class="archive-heading"><div><div class="eyebrow">${win ? 'I / THE UN-ECLIPSED MINUTE' : 'II / THE OBSERVATORY GOES DARK'}</div><h3>${win ? 'WIN' : 'LOSE'}</h3><h4>${win ? 'A minute saved.' : 'The light goes out.'}</h4></div>${art}</div>
      <p class="archive-rule">${win ? 'Reduce your rival to <b>0 HP</b> while your light survives. Cancel an intent to riposte for your pips.' : 'Your HP reaches <b>0</b>. Uncountered intents resolve; losing suits hasten the eclipse. Both bleed at totality.'}</p>
      <div class="ending-condition">${win ? 'If darkness fells both: win only with <b>more HP before the drain</b>.' : 'If both fall: less pre-drain HP <b>or a tie means defeat</b>.'}</div>
      ${metrics}${track}${phaseTable()}
      <div class="archive-wheel">${wheel(true)}<p>Winning suit → counter pips · Fill threshold → cancel + riposte.<br>Excess after a cancel carries exactly <b>1 pip</b> to the next turn.</p></div>
      <div class="archive-boss"><b>FINAL DOSSIER / SAINT ABSENCE</b><span>Phase II at half HP: current, queued and future intents gain <b>+2 power</b>.</span></div>
      ${collectionCounters(qa.save)}<div class="archive-action">${button}<em>${win ? 'One more bell rings across the drowned city.' : 'The next stranger lights a lamp for you.'}</em></div>`;
  }
}
function omenTradeoff(omen) {
  const e = omen.effects;
  const costs = [
    e.openingCost > 0 ? `turn 1 cards cost +${e.openingCost}` : '',
    e.grace < 0 ? `eclipse ${-e.grace} step${e.grace < -1 ? 's' : ''} sooner` : '',
    e.maxHP < 0 ? `maximum and starting HP ${e.maxHP}` : '',
    e.openingEnergy < 0 ? `opening energy ${e.openingEnergy}` : '',
    e.intentPower > 0 ? `rival intents +${e.intentPower} power` : '',
    e.attack < 0 ? `Blades ${e.attack} damage` : '',
    e.handLimit < 0 ? `hand cap ${10 + e.handLimit}` : ''
  ].filter(Boolean);
  return `TRADE-OFF / ${costs.length ? costs.join(' · ') : 'None. This omen lasts only this duel.'}`;
}
function printPlay(main, qa) {
  if (main.dataset.printed) return;
  main.dataset.printed = 'true';
  const d = qa.state;
  const omen = main.querySelector('.active-omen');
  omen.innerHTML = `<div class="system-title"><b>◐ ${d.omen.name}</b><small>OMEN / DUEL-LONG</small></div><span>${d.omen.text}</span><small class="system-detail">${omenTradeoff(d.omen)}</small><small class="system-detail">${d.boonIDs.length} active boons · Hand limit ${d.handLimit} · Draw to ${5 + d.passive('drawCount')} each turn</small>`;
  const chainColor = suitOf(d.chainSuit)?.color || '#e8c785';
  const pips = d.passive('chainPips');
  const heal = d.passive('chainHeal');
  main.querySelector('.resonance').innerHTML = `<div class="system-title"><b>${suitOf(d.chainSuit)?.icon || '◇'} RESONANCE ×${d.chain}</b><small>${d.chainSuit ? suitOf(d.chainSuit).name.toUpperCase() : 'NO SUIT'} / CURRENT CHAIN</small></div><div class="chain-ladder" style="--suit:${chainColor}">${[[1, 'Start a suit'], [2, `+${1 + pips} pip${heal ? `, heal ${heal}` : ''}`], [3, `+${2 + pips} pips, draw 1${heal ? `, heal ${heal}` : ''}`]].map(([n, text]) => `<span class="${d.chain === n ? 'current' : d.chain > n ? 'reached' : ''}"><b>×${n}</b> ${text}</span>`).join('')}</div><small class="system-detail">Only ×2 / ×3 trigger. Suit change or end turn resets the chain.</small>`;
  const queue = main.querySelector('.intent-queue span');
  queue.textContent = `${d.nextIntent.threshold} pips to counter · ${d.cancelled && d.pips > d.intent.threshold ? '1 pip banked' : 'Cancel + excess → carry exactly 1 pip next turn'}`;
}
function printCampaign(main) {
  if (main.dataset.printed) return;
  main.dataset.printed = 'true';
  // Each tile has its own bell tag, so the wide column header is redundant.
  main.querySelector('.ladder-columns').innerHTML = '<span>THE ROOFTOP ROUTE / FIRST BELL OPENS THE NEXT RIVAL</span><span>36 DUELS · 108 STARS</span>';
  for (const [i, row] of [...main.querySelectorAll('.rival-row')].entries()) {
    row.style.setProperty('--rival', RIVALS[i].color);
    row.querySelectorAll('.bell-cell').forEach((cell, bell) => {
      const tag = document.createElement('span');
      tag.className = 'bell-modifier';
      tag.textContent = bell === 0 ? 'BASE RULES' : bell === 1 ? '+1 POWER · +4 GUARD' : '+2 POWER · +8 GUARD';
      cell.append(tag);
    });
  }
  const relics = main.querySelector('.relic-icons');
  relics.querySelectorAll('span').forEach(el => el.setAttribute('aria-label', el.title));
  const note = document.createElement('div');
  note.className = 'campaign-omen-count';
  note.innerHTML = `<b>◐ ${OMENS.length} OMENS</b><span>Choose 1 of 3 before each campaign duel.</span>`;
  main.querySelector('.campaign-sidebar').append(note);
}
export function applyPresentation() {
  const qa = window.vesperline;
  if (!qa) return;
  const app = document.querySelector('#app');
  const endings = app.querySelector('.endings-screen');
  const play = app.querySelector('.play-screen');
  const campaign = app.querySelector('.campaign-screen');
  if (endings) printEndings(endings, qa);
  if (play) printPlay(play, qa);
  if (campaign) printCampaign(campaign);
  for (const card of app.querySelectorAll('.card')) {
    const type = card.querySelector('.card-type')?.textContent.trim().toLowerCase();
    const temper = TEMPERS.find(t => type?.startsWith(t.name.toLowerCase()));
    if (temper) card.classList.add(`temper-${temper.id}`);
  }
  const formula = app.querySelector('.gallery-note small');
  if (formula && !formula.dataset.printed) {
    formula.dataset.printed = 'true';
    formula.innerHTML = `${SUITS.length} × ${SUITS[0].ranks.length} × ${TEMPERS.length} × ${FORMS.length}<span>SUITS · RANKS · TEMPERS · FORMS</span>`;
  }
}
new MutationObserver(applyPresentation).observe(document.querySelector('#app'), { childList: true });
