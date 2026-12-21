// Bouwt een oplossing na met de echte spelregels (gebaar per gebaar) en controleert alle doelen.
import { parseLevel, newState, toList, fromList, runAll } from '../src/core.js';
export function buildToList(lv, b) { const s = newState(lv); for (const k of ['h', 'gate', 'dug', 'bridge', 'torch', 'fund']) s[k].set(b[k]); return toList(s); }
export function verify(def, build) {
  const lv = parseLevel(def), list = buildToList(lv, build);
  let s; try { s = fromList(lv, list); } catch (e) { return { ok: false, why: e.message }; }
  const R = runAll(s); return { ok: R.ok, stones: R.moves, list, res: R.res.map(r => [r.g.t, r.ok, r.why]) };
}
