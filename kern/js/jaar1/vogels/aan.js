/* de getekende vogels van jaar 1; met ?vogels=0 in het adres komen de eenvoudige blokjes terug */
export const VOGELS = !/[?&]vogels=0/.test(globalThis.location?.search ?? '');
