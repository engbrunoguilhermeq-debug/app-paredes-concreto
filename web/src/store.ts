import { useSyncExternalStore } from 'react';
import type { Obra, Jogo, Empreiteiro, Funcionario, Feriado, Concretagem, DiaSemConcretagem, Chamada, Cenario } from './engine/tipos';
import { OBRAS_SEED, JOGOS_SEED } from './engine/seed';
import { feriadosPadrao } from './engine/calendario';
import { supa } from './supa';

export type Perfil = 'admin' | 'analista' | 'engenheiro' | 'estagiario';
export const PERFIS: { id: Perfil; nome: string }[] = [
  { id: 'admin', nome: 'Administrador' }, { id: 'analista', nome: 'Analista de formas' },
  { id: 'engenheiro', nome: 'Engenheiro' }, { id: 'estagiario', nome: 'Estagiário' },
];
export const nomePerfil = (p?: string) => PERFIS.find(x => x.id === p)?.nome ?? '—';

export interface Usuario { email: string; nome: string; perfil: Perfil; obras: string[]; aprova_manutencao: boolean; recebe_relatorio: boolean; ativo: boolean }

export interface Estado {
  perfil: Perfil;
  usuario?: Usuario;
  obras: Obra[];
  jogos: Jogo[];
  empreiteiros: Empreiteiro[];
  funcionarios: Funcionario[];
  feriados: Feriado[];
  cenarios: Cenario[];
}

type Doc = { colecao: string; id: string; dados: unknown; excluido?: boolean };

const K_CACHE = 'paredes-cache-v2', K_FILA = 'paredes-fila-v2', K_PULL = 'paredes-pull-v2', K_USER = 'paredes-usuario-v2';
const ler = <T,>(k: string, d: T): T => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } };

const vazio = (): Estado => ({ perfil: 'estagiario', obras: [], jogos: [], empreiteiros: [], funcionarios: [], feriados: [], cenarios: [] });

// ---------------- documentos <-> estado ----------------
const chaveFer = (f: Feriado) => `${f.data}|${f.escopo}|${f.cidade ?? f.uf ?? ''}|${f.nome}`;
export function achatar(e: Estado): Map<string, Doc> {
  const m = new Map<string, Doc>();
  const put = (colecao: string, id: string, dados: unknown) => m.set(`${colecao}:${id}`, { colecao, id, dados });
  for (const o of e.obras) {
    const { concretagens, semConcretagem, chamada, ...base } = o;
    put('obra', o.id, base);
    concretagens.forEach(c => put('conc', c.id, { ...c, obraId: o.id }));
    semConcretagem.forEach(s => put('semconc', `${o.id}|${s.data}`, { ...s, obraId: o.id }));
    chamada.forEach(c => put('chamada', `${o.id}|${c.data}|${c.grupo}|${c.funcionarioId}`, { ...c, obraId: o.id }));
  }
  e.jogos.forEach(j => put('jogo', j.id, j));
  e.empreiteiros.forEach(x => put('empreiteiro', x.id, x));
  e.funcionarios.forEach(x => put('funcionario', x.id, x));
  e.feriados.forEach(f => put('feriado', chaveFer(f), f));
  (e.cenarios ?? []).forEach(c => put('cenario', c.id, c));
  return m;
}
function montar(m: Map<string, Doc>, base: Estado): Estado {
  const e: Estado = { ...base, obras: [], jogos: [], empreiteiros: [], funcionarios: [], feriados: [], cenarios: [] };
  const filhos: Doc[] = [];
  for (const d of m.values()) {
    const v = d.dados as Record<string, unknown>;
    if (d.colecao === 'obra') e.obras.push({ ...(v as unknown as Obra), concretagens: [], semConcretagem: [], chamada: [] });
    else if (d.colecao === 'jogo') e.jogos.push(v as unknown as Jogo);
    else if (d.colecao === 'empreiteiro') e.empreiteiros.push(v as unknown as Empreiteiro);
    else if (d.colecao === 'funcionario') e.funcionarios.push(v as unknown as Funcionario);
    else if (d.colecao === 'feriado') e.feriados.push(v as unknown as Feriado);
    else if (d.colecao === 'cenario') e.cenarios.push(v as unknown as Cenario);
    else filhos.push(d);
  }
  const porId = new Map(e.obras.map(o => [o.id, o]));
  for (const d of filhos) {
    const { obraId, ...v } = d.dados as Record<string, unknown> & { obraId: string };
    const o = porId.get(obraId); if (!o) continue;
    if (d.colecao === 'conc') o.concretagens.push(v as unknown as Concretagem);
    if (d.colecao === 'semconc') o.semConcretagem.push(v as unknown as DiaSemConcretagem);
    if (d.colecao === 'chamada') o.chamada.push(v as unknown as Chamada);
  }
  e.obras.sort((a, b) => (a.jogoId ?? '').localeCompare(b.jogoId ?? '') || (a.ordemNoJogo ?? 0) - (b.ordemNoJogo ?? 0));
  e.jogos.sort((a, b) => a.nome.localeCompare(b.nome));
  e.cenarios.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  return e;
}

// ---------------- estado + fila de envio ----------------
let estado: Estado = { ...vazio(), ...ler<Estado>(K_CACHE, vazio()) };
let fila: Record<string, Doc> = ler(K_FILA, {});
const usuarioCache = ler<Usuario | undefined>(K_USER, undefined);
if (usuarioCache) { estado.usuario = usuarioCache; estado.perfil = usuarioCache.perfil; }

const ouvintes = new Set<() => void>();
const notificar = () => ouvintes.forEach(f => f());

export function getEstado() { return estado; }
export function useEstado() { return useSyncExternalStore(cb => { ouvintes.add(cb); return () => ouvintes.delete(cb); }, () => estado); }
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

function enfileirarDiferencas(antes: Estado, depois: Estado) {
  const a = achatar(antes), d = achatar(depois);
  for (const [k, doc] of d) if (JSON.stringify(a.get(k)?.dados) !== JSON.stringify(doc.dados)) fila[k] = doc;
  for (const [k, doc] of a) if (!d.has(k)) fila[k] = { ...doc, excluido: true };
}

export function setEstado(fn: (e: Estado) => void, _acao?: string) {
  const novo = structuredClone(estado);
  fn(novo);
  enfileirarDiferencas(estado, novo);
  estado = novo;
  gravar(K_CACHE, estado); gravar(K_FILA, fila);
  notificar();
  agendarSync();
}

// ---------------- sincronização ----------------
export type StatusSync = { online: boolean; pendentes: number; sincronizando: boolean; ultimo?: string; erro?: string };
let status: StatusSync = { online: typeof navigator === 'undefined' ? true : navigator.onLine, pendentes: Object.keys(fila).length, sincronizando: false };
const ouvStatus = new Set<() => void>();
const setStatus = (s: Partial<StatusSync>) => { status = { ...status, ...s, pendentes: Object.keys(fila).length }; ouvStatus.forEach(f => f()); };
export function useStatus() { return useSyncExternalStore(cb => { ouvStatus.add(cb); return () => ouvStatus.delete(cb); }, () => status); }

let timer: ReturnType<typeof setTimeout> | undefined;
export function agendarSync(ms = 800) { clearTimeout(timer); timer = setTimeout(() => { void sincronizar(); }, ms); }

let rodando = false;
export async function sincronizar() {
  if (rodando || !navigator.onLine) { setStatus({ online: navigator.onLine }); return; }
  const { data: s } = await supa.auth.getSession();
  if (!s.session || !estado.usuario) return;
  rodando = true; setStatus({ sincronizando: true, online: true, erro: undefined });
  try {
    // 1) envia pendências
    const enviar = Object.entries(fila);
    for (let i = 0; i < enviar.length; i += 200) {
      const lote = enviar.slice(i, i + 200);
      const { error } = await supa.from('docs').upsert(lote.map(([, d]) => ({ colecao: d.colecao, id: d.id, dados: d.dados, excluido: !!d.excluido })));
      if (error) throw error;
      for (const [k, d] of lote) if (fila[k] === d) delete fila[k];
      gravar(K_FILA, fila);
    }
    // 2) recebe alterações de outros aparelhos
    let desde = ler<string>(K_PULL, '1970-01-01T00:00:00Z');
    const primeiro = desde.startsWith('1970');
    const mapa = achatar(estado);
    let recebidos = 0, totalServidor = 0;
    for (;;) {
      const { data, error } = await supa.from('docs').select('colecao,id,dados,excluido,atualizado_em').gt('atualizado_em', desde).order('atualizado_em').limit(1000);
      if (error) throw error;
      if (!data.length) break;
      for (const r of data) {
        totalServidor++;
        const k = `${r.colecao}:${r.id}`;
        if (fila[k]) continue; // alteração local ainda não enviada prevalece
        if (r.excluido) mapa.delete(k); else mapa.set(k, { colecao: r.colecao, id: r.id, dados: r.dados });
        recebidos++;
      }
      desde = data[data.length - 1].atualizado_em;
      gravar(K_PULL, desde);
      if (data.length < 1000) break;
    }
    if (primeiro && totalServidor === 0 && estado.usuario.perfil === 'admin' && mapa.size === 0) {
      // banco vazio: o administrador envia o cadastro inicial (Santa Chiara, cronograma, feriados)
      const sem: Estado = { ...estado, obras: structuredClone(OBRAS_SEED), jogos: structuredClone(JOGOS_SEED), feriados: feriadosPadrao(2026, 2030) };
      enfileirarDiferencas(estado, sem); estado = sem;
      gravar(K_CACHE, estado); gravar(K_FILA, fila); notificar();
      rodando = false; setStatus({ sincronizando: false });
      return sincronizar();
    }
    if (recebidos) { estado = montar(mapa, estado); gravar(K_CACHE, estado); notificar(); }
    setStatus({ sincronizando: false, ultimo: new Date().toISOString() });
  } catch (err) {
    setStatus({ sincronizando: false, erro: err instanceof Error ? err.message : String(err) });
  } finally { rodando = false; }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { setStatus({ online: true }); agendarSync(100); });
  window.addEventListener('offline', () => setStatus({ online: false }));
  setInterval(() => agendarSync(0), 30000);
}

// ---------------- sessão / usuário ----------------
export async function carregarUsuario(email: string): Promise<Usuario | null> {
  const { data, error } = await supa.from('usuarios_app').select('*').eq('email', email.toLowerCase()).maybeSingle();
  if (error) return estado.usuario ?? null; // offline: usa o último conhecido
  if (!data || !data.ativo) { estado = { ...estado, usuario: undefined }; gravar(K_USER, null); notificar(); return null; }
  const u = data as Usuario;
  estado = { ...estado, usuario: u, perfil: u.perfil }; gravar(K_USER, u); notificar();
  return u;
}
export async function sair() {
  await supa.auth.signOut();
  estado = vazio(); fila = {};
  [K_CACHE, K_FILA, K_PULL, K_USER].forEach(k => { try { localStorage.removeItem(k); } catch { /* */ } });
  notificar(); setStatus({});
}
export async function resetar() { /* no modo compartilhado, nada é apagado do banco */ }

// Permissões (Bloco 2)
export const pode = {
  cadastrarObra: (p: Perfil) => p === 'admin',
  alterarPlano: (p: Perfil) => p === 'admin',
  registrar: (_p: Perfil) => true,
  editarRegistro: (p: Perfil, dias: number) => p === 'admin' || dias <= 30,
  verTodas: (p: Perfil) => p === 'admin' || p === 'analista',
  /** cenários hipotéticos: criar, editar e ver */
  cenarios: (p: Perfil) => p === 'admin' || p === 'analista' || p === 'engenheiro',
  /** aplicar um cenário ao planejamento atual */
  aplicarCenario: (p: Perfil) => p === 'admin',
};
export function obrasVisiveis(e: Estado) {
  if (pode.verTodas(e.perfil) || !e.usuario?.obras?.length) return e.obras;
  return e.obras.filter(o => e.usuario!.obras.includes(o.id));
}

// Diálogo próprio (alert/confirm são bloqueados em alguns visualizadores)
type Dialogo = { msg: string; confirmar: boolean; resolver: (v: boolean) => void } | null;
let dialogo: Dialogo = null;
const ouvDialogo = new Set<() => void>();
const emitir = () => ouvDialogo.forEach(f => f());
export function perguntar(msg: string) { return new Promise<boolean>(res => { dialogo = { msg, confirmar: true, resolver: v => { dialogo = null; emitir(); res(v); } }; emitir(); }); }
export function avisar(msg: string) { return new Promise<boolean>(res => { dialogo = { msg, confirmar: false, resolver: v => { dialogo = null; emitir(); res(v); } }; emitir(); }); }
export function useDialogo() { return useSyncExternalStore(cb => { ouvDialogo.add(cb); return () => ouvDialogo.delete(cb); }, () => dialogo); }
