/* Proefbeelden van vogels: window.schiet({ soort, doe, az, el, r, b, h }) tekent één beeld. */
import { maakStudio } from '../studio.js';
import { SOORT } from '../../kern/js/jaar1/vogels/soorten.js';
import { SOORT2 } from '../../kern/js/jaar1/vogels/soorten2.js';
const A = { ...SOORT, ...SOORT2 }, S = maakStudio(document.getElementById('doek'), A); window.S = S; window.soorten = Object.keys(A);
window.schiet = o => { S.maat(o.b ?? 600, o.h ?? 450, 1); S.proef(o); return document.getElementById('doek').toDataURL('image/jpeg', .9); }; window.klaar = true;
