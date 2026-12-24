/* Vos en everzwijn; uitzetten met ?wild=0. */
export const WILD = typeof location === 'undefined' || new URLSearchParams(location.search).get('wild') !== '0';
