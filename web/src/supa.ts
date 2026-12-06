import { createClient } from '@supabase/supabase-js';

// Chave publicável (feita para ficar no navegador; o acesso é controlado pelas regras do banco)
const URL = import.meta.env?.VITE_SUPABASE_URL ?? 'https://yxpklejvlwlllnykocec.supabase.co';
const KEY = import.meta.env?.VITE_SUPABASE_KEY ?? 'sb_publishable_TQMMBhB3AFkV0ZAmxnBwUw_k0zz0TTi';

// "Manter conectado": sessão guardada no aparelho (localStorage) ou só até fechar o app (sessionStorage)
const K_MANTER = 'paredes-manter-conectado';
export const getManter = () => { try { return localStorage.getItem(K_MANTER) !== '0'; } catch { return true; } };
export const setManter = (v: boolean) => { try { localStorage.setItem(K_MANTER, v ? '1' : '0'); } catch { /* */ } };

const armazenamento = {
  getItem: (k: string) => { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch { return null; } },
  setItem: (k: string, v: string) => {
    try {
      if (getManter()) { localStorage.setItem(k, v); sessionStorage.removeItem(k); }
      else { sessionStorage.setItem(k, v); localStorage.removeItem(k); }
    } catch { /* sem storage */ }
  },
  removeItem: (k: string) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* */ } },
};

export const supa = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: armazenamento },
});
