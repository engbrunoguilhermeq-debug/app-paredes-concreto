import { useSyncExternalStore } from 'react';
import type { Obra, Jogo, Empreiteiro, Funcionario, Feriado } from './engine/tipos';
import { OBRAS_SEED, JOGOS_SEED } from './engine/seed';
import { feriadosPadrao } from './engine/calendario';

export type Perfil = 'admin' | 'analista' | 'engenheiro' | 'estagiario';
export const PERFIS: { id: Perfil; nome: string }[] = [
  { id: 'admin', nome: 'Administrador' }, { id: 'analista', nome: 'Analista de formas' },
  { id: 'engenheiro', nome: 'Engenheiro' }, { id: 'estagiario', nome: 'Estagiário' },
];

export interface Estado {
  versao: number;
  perfil: Perfil;
  obras: Obra[];
  jogos: Jogo[];
  empreiteiros: Empreiteiro[];
  funcionarios: Funcionario[];
  feriados: Feriado[];
  historico: { em: string; perfil: Perfil; acao: string }[];
}

const CHAVE = 'paredes-app-v1';
const VERSAO = 1;

function inicial(): Estado {
  return {
    versao: VERSAO, perfil: 'admin',
    obras: structuredClone(OBRAS_SEED), jogos: structuredClone(JOGOS_SEED),
    empreiteiros: [], funcionarios: [], feriados: feriadosPadrao(2026, 2030), historico: [],
  };
}

function carregar(): Estado {
  try {
    const raw = localStorage.getItem(CHAVE);
    if (raw) { const e = JSON.parse(raw) as Estado; if (e.versao === VERSAO) return e; }
  } catch { /* sem storage */ }
  return inicial();
}

let estado = carregar();
const ouvintes = new Set<() => void>();

export function getEstado() { return estado; }
export function setEstado(fn: (e: Estado) => void, acao?: string) {
  const novo = structuredClone(estado);
  fn(novo);
  if (acao) novo.historico = [{ em: new Date().toISOString(), perfil: novo.perfil, acao }, ...novo.historico].slice(0, 500);
  estado = novo;
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* storage indisponível */ }
  ouvintes.forEach(f => f());
}
export function resetar() { estado = inicial(); try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* */ } ouvintes.forEach(f => f()); }
export function useEstado() {
  return useSyncExternalStore(cb => { ouvintes.add(cb); return () => ouvintes.delete(cb); }, () => estado);
}
export const uid = () => Math.random().toString(36).slice(2, 10);

// Permissões (Bloco 2)
export const pode = {
  cadastrarObra: (p: Perfil) => p === 'admin',
  alterarPlano: (p: Perfil) => p === 'admin',
  registrar: (_p: Perfil) => true,
  /** registros com até 30 dias; depois só administrador */
  editarRegistro: (p: Perfil, dias: number) => p === 'admin' || dias <= 30,
  verTodas: (p: Perfil) => p === 'admin' || p === 'analista',
};

// Diálogo próprio (alert/confirm são bloqueados em alguns visualizadores)
type Dialogo = { msg: string; confirmar: boolean; resolver: (v: boolean) => void } | null;
let dialogo: Dialogo = null;
const ouvDialogo = new Set<() => void>();
const emitir = () => ouvDialogo.forEach(f => f());
export function perguntar(msg: string) { return new Promise<boolean>(res => { dialogo = { msg, confirmar: true, resolver: v => { dialogo = null; emitir(); res(v); } }; emitir(); }); }
export function avisar(msg: string) { return new Promise<boolean>(res => { dialogo = { msg, confirmar: false, resolver: v => { dialogo = null; emitir(); res(v); } }; emitir(); }); }
export function useDialogo() { return useSyncExternalStore(cb => { ouvDialogo.add(cb); return () => ouvDialogo.delete(cb); }, () => dialogo); }
