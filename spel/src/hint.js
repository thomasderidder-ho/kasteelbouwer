/* Kasteelbouwer – hints: wijst één cel aan uit de bewezen oplossing, liefst naast wat het kind al bouwde.
   Gedeeld door het spel en de speelronde (tools/speelronde.mjs), zodat de hints zelf getest worden. */
import { nb6, left, GATE_H } from './core.js';
export function hintFor(s, t) {
  const lv = s.lv, need = [], extra = [];
  for (let i = 0; i < lv.N; i++) {
    if (t.fund[i] && !s.fund[i]) need.push([i, 'palen', 'Sla hier palen in.']);
    else if (t.dug[i] && !s.dug[i] && !s.h[i]) need.push([i, 'graven', 'Graaf hier.']);
    else if (t.h[i] > s.h[i] && !s.gate[i] && !t.gate[i]) need.push([i, 'optrekken', t.h[i] >= 3 && s.h[i] >= 1 ? 'Bouw hier hoger.' : 'Bouw hier een muur.']);
    else if (t.gate[i] && !s.gate[i]) need.push([i, s.h[i] ? 'poort' : 'optrekken', s.h[i] ? 'Hak hier een poort uit.' : 'Bouw hier een muur. Daarna komt er een poort in.']);
    else if (t.bridge[i] && !s.bridge[i]) need.push([i, 'brug', 'Leg hier een brug.']);
    else if (t.torch[i] && !s.torch[i] && s.h[i]) need.push([i, 'fakkel', 'Hang hier een fakkel.']);
    if (s.h[i] > t.h[i] && !t.gate[i]) extra.push([i, 'afbreken', 'Deze steen heb je niet nodig.']);
    else if (s.gate[i] && !t.gate[i]) extra.push([i, 'afbreken', 'Deze poort heb je niet nodig.']);
    else if (s.dug[i] && !t.dug[i]) extra.push([i, 'dichten', 'Deze gracht heb je niet nodig.']);
    if (s.torch[i] && !t.torch[i]) extra.push([i, 'afbreken', 'Deze fakkel hangt beter ergens anders.']);
    else if (s.bridge[i] && !t.bridge[i]) extra.push([i, 'afbreken', 'Deze brug heb je niet nodig.']);
    else if (s.fund[i] && !t.fund[i] && !s.h[i]) extra.push([i, 'afbreken', 'Deze palen heb je niet nodig.']);
  }
  // wat te veel staat en een gebaar in de weg zit, eerst weg
  const block = extra.find(([i]) => need.some(([j]) => j === i)); if (block) return block;
  if (!need.length) return extra[0] || null;
  // te weinig stenen over voor wat nog moet: eerst een overbodige steen terugnemen
  let still = 0; for (let i = 0; i < lv.N; i++) still += t.gate[i] ? Math.max(0, GATE_H - s.h[i]) : Math.max(0, t.h[i] - s.h[i]);
  if (extra.length && left(s).stenen < still) return extra.find(e => e[1] === 'afbreken') || extra[0];
  // een hulpmiddel op: eerst het verkeerd geplaatste terugnemen
  const L = left(s), item = { fakkel: 'fakkel', brug: 'brug', palen: 'fundering', graven: 'gracht' };
  for (const [i, op] of need) if (item[op] && L[item[op]] < 1) { const e = extra.find(e => (op === 'fakkel' && s.torch[e[0]]) || (op === 'brug' && s.bridge[e[0]]) || (op === 'palen' && s.fund[e[0]]) || (op === 'graven' && s.dug[e[0]])); if (e) return e; }
  const built = i => nb6(lv, i).some(j => s.h[j] || s.dug[j]) ? 1 : 0;
  need.sort((a, b) => (built(b[0]) - built(a[0])) || ((a[1] === 'optrekken' ? 0 : 1) - (b[1] === 'optrekken' ? 0 : 1)));
  return need[0];
}
