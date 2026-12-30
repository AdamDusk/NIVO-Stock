// Le relais, à l'adresse irbah.pages.dev : le même programme que chez l'autre hébergement (serveur/relais.mjs), rien de plus.
// Les deux réglages sont publics : les mêmes que dans serveur.js et wrangler.jsonc (outils/pages.js le vérifie). Les clés des caisses se mettent dans Cloudflare, jamais ici.
import relais from '../../serveur/relais.mjs';
const REGLAGES = { SUPABASE_URL: 'https://qvpxnvuxelkuasifhhei.supabase.co', SUPABASE_CLE: 'sb_publishable_z_cKE4nZBlAz348joAlIhw_2ecsEVDM' };
export const onRequest = c => relais.fetch(c.request, { ...REGLAGES, ...c.env }, { waitUntil: p => c.waitUntil(p) });
