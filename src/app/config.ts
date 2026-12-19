export const config = {
  apiUrl: '',
  /** Fakture, narudžbe radnji i recepture: Cloudflare Worker (cloudflare/worker.js). Shop ostaje na apiUrl. */
  dataUrl: 'https://butteria-podaci.mirza-banda.workers.dev',
  companySlug: 'butteria', companyName: 'Butteria'
};
/** Putanje koje idu na server podataka (Cloudflare), a ne na shop server. */
export const isDataPath = (path: string) => path.startsWith('/api/admin/fin') || path.startsWith('/api/admin/prod');
export const urlFor = (path: string) => (isDataPath(path) ? config.dataUrl : config.apiUrl) + path;
