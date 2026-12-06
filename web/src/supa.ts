import { createClient } from '@supabase/supabase-js';

// Chave publicável (feita para ficar no navegador; o acesso é controlado pelas regras do banco)
const URL = import.meta.env?.VITE_SUPABASE_URL ?? 'https://yxpklejvlwlllnykocec.supabase.co';
const KEY = import.meta.env?.VITE_SUPABASE_KEY ?? 'sb_publishable_TQMMBhB3AFkV0ZAmxnBwUw_k0zz0TTi';

export const supa = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
