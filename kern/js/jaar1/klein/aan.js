/* de kleine dieren van jaar 1; met ?klein=0 in het adres zijn ze er niet */
export const KLEIN = !/[?&]klein=0/.test(globalThis.location?.search ?? '');
