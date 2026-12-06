import { useMemo } from 'react';
import { Calendario } from './engine/calendario';
import { calcularObra, cronogramaJogos } from './engine/plano';
import type { Obra, Feriado } from './engine/tipos';
import { useEstado } from './store';

export const calDe = (o: Obra, fer: Feriado[]) => new Calendario(fer, o.cidade, o.uf);
export const temCadastro = (o: Obra) => o.blocos.some(b => b.ciclos.length > 0) && !!o.dataInicioForma;

export function useCronograma() {
  const e = useEstado();
  return useMemo(() => cronogramaJogos(e.obras, e.jogos, o => calDe(o, e.feriados)), [e.obras, e.jogos, e.feriados]);
}

export function useResultado(obraId: string) {
  const e = useEstado();
  const obra = e.obras.find(o => o.id === obraId);
  return useMemo(() => (obra && temCadastro(obra) ? calcularObra(obra, calDe(obra, e.feriados)) : undefined), [obra, e.feriados]);
}

export function classeDesvio(d?: number) {
  if (d === undefined) return '';
  if (d <= 0) return 'ok';
  if (d < 7) return 'alerta';
  return 'erro';
}
export const txtDesvio = (d?: number) => (d === undefined ? '—' : d === 0 ? 'No prazo' : d > 0 ? `+${d} dias` : `${d} dias`);
