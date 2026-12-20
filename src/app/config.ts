export const config = {
  apiUrl: '',
  /** Sve (shop, fakture, proizvodnja) ide na vlastiti server na Renderu – i na butteria.ba i na …onrender.com. */
  dataUrl: '',
  companySlug: 'butteria', companyName: 'Butteria'
};
/** Putanje koje idu na server podataka (Cloudflare), a ne na shop server. */
export const isDataPath = (path: string) => path.startsWith('/api/admin/fin') || path.startsWith('/api/admin/prod');
export const urlFor = (path: string) => (isDataPath(path) ? config.dataUrl : config.apiUrl) + path;
