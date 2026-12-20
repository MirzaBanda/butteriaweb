export const config = {
  apiUrl: '',
  /** Fakture, narudžbe radnji i recepture: Cloudflare Worker (cloudflare/worker.js). Shop ostaje na apiUrl. */
  // Na probnoj adresi vlastitog servera (…onrender.com) sve ide na taj server; na butteria.ba za sada Cloudflare.
  dataUrl: (typeof location !== 'undefined' && /\.onrender\.com$/.test(location.hostname)) ? '' : 'https://butteria-podaci.mirza-banda.workers.dev',
  companySlug: 'butteria', companyName: 'Butteria'
};
/** Putanje koje idu na server podataka (Cloudflare), a ne na shop server. */
export const isDataPath = (path: string) => path.startsWith('/api/admin/fin') || path.startsWith('/api/admin/prod');
export const urlFor = (path: string) => (isDataPath(path) ? config.dataUrl : config.apiUrl) + path;
