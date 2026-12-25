// Kijkt na of de boomnummers in kern/js/jaar1/land.js nog bij de juiste soorten horen. Draai dit na elke nieuwe plantenlijst: node ronde/hulp/bomen.mjs
import fs from 'node:fs'; globalThis.__jaar1 = globalThis.__corsica = true;
const { BOOMNR } = await import('../../kern/js/jaar1/land.js'), BOOM = /^(eik|steeneik|donzeik|kastanje|kurkeik|ahorn|els|laricio|zeeden|oudkast|parasolden|aleppoden|johannesbrood)\d$/; let fout = 0;
for (const e of ['schuin', 'kalk', 'lei', 'lava', 'zand']) { const S = JSON.parse(fs.readFileSync(new URL(`../../kern/js/eilanden/${e}/soorten.json`, import.meta.url))), nu = [...BOOMNR.alle, ...(BOOMNR[e] ?? [])], moet = S.flatMap((n, i) => BOOM.test(n) ? [i] : []); const mist = moet.filter(i => !nu.includes(i)), teveel = nu.filter(i => !moet.includes(i)); fout += mist.length + teveel.length; console.log(e, mist.length || teveel.length ? `ontbreekt: ${mist.map(i => S[i])}, geen boom: ${teveel.map(i => S[i])}` : 'klopt'); }
process.exit(fout ? 1 : 0);
