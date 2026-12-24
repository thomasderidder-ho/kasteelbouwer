// Een tekstballon met een staart naar wie spreekt. De ballon blijft in beeld; de staart wijst altijd naar die persoon, ook als die buiten beeld loopt.
const NS = 'http://www.w3.org/2000/svg', klem = (v, a, b) => v < a ? a : v > b ? b : v;
export function maakBallon(el) {
  const svg = document.createElementNS(NS, 'svg'), pad = document.createElementNS(NS, 'path'); svg.setAttribute('class', 'staart'); svg.setAttribute('aria-hidden', 'true'); svg.append(pad); el.append(svg);
  /* mond = waar het hoofd op het scherm staat: { x, y, voor }; vast = { cx, voet } als iemand anders de plaats van de ballon kiest (de raad, met vier ballonnen tegelijk) */
  const dik = document.body.classList.contains('stemmen') ? 9.5 : 9, gat = 26, lang = document.body.classList.contains('stemmen') ? 34 : 60; /* halve breedte van de staart waar hij vertrekt */
  return (mond, vast) => {
    let { x, y } = mond; if (!mond.voor) { x = innerWidth - x; y = innerHeight + 200; } const b = el.offsetWidth, h = el.offsetHeight, r = 20, top = innerHeight < 480 ? 66 : x - b / 2 < 250 ? 118 : 72, onder = innerHeight - (innerHeight < 480 ? 62 : 84);
    const cx = vast ? vast.cx : klem(x, b / 2 + 34, innerWidth - b / 2 - (innerWidth < 600 ? 92 : 34)), boven = y - gat - h >= top || y > innerHeight / 2, voet = vast ? vast.voet : klem(boven ? y - gat : y + gat + h, top + h, onder), links = cx - b / 2, kop = voet - h; el.style.left = cx + 'px'; el.style.top = voet + 'px';
    /* de staart vertrekt aan de kant van de ballon die het dichtst bij de spreker ligt en is kort, zodat ze de ballon niet overheerst */
    const px = klem(x, links + r, links + b - r), py = klem(y, kop + r, voet - r), zij = (x < links || x > links + b) && y > kop && y < voet, ax = zij ? (x < links ? links + 2 : links + b - 2) : px, ay = zij ? py : y >= voet ? voet - 2 : kop + 2, d = Math.hypot(x - ax, y - ay) || 1, l = Math.min(lang, Math.max(0, d - 4)) / d, tx = ax + (x - ax) * l, ty = ay + (y - ay) * l, [ux, uy] = zij ? [0, dik] : [dik, 0];
    const X = v => (v - links).toFixed(1), Y = v => (v - kop).toFixed(1); pad.setAttribute('d', d < 8 || x > links && x < links + b && y > kop && y < voet /* de spreker staat achter de ballon */ ? '' : `M${X(ax - ux)} ${Y(ay - uy)}Q${X((ax + tx) / 2 - ux * .2)} ${Y((ay + ty) / 2 - uy * .2)} ${X(tx)} ${Y(ty)}Q${X((ax + tx) / 2 + ux * .6)} ${Y((ay + ty) / 2 + uy * .6)} ${X(ax + ux)} ${Y(ay + uy)}Z`);
  };
}
