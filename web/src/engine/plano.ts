import { Calendario, addDias, difDias, diaSemana, segundaDaSemana, hoje as hojeFn } from './calendario';
import type { Obra, Slot, SlotDatado, Bloco, Curva, Jogo } from './tipos';

export const CURVAS: Record<Curva, number[]> = { novo: [2, 3, 4], transicao: [3, 4] };
export const RITMO_PLANO = 4;

const nomeApto = (pav: number, final: number) => `${pav}${String(final).padStart(2, '0')}`;
export const chaveSlot = (blocoId: string, pav: number, ciclo: string) => `${blocoId}|${pav}|${ciclo}`;

/** Gera a sequência de concretagens da obra (plano de ataque + platibandas). */
export function gerarSequencia(obra: Obra): Slot[] {
  const slots: Slot[] = [];
  const pendPlat: { start: number; qtd: number; bloco: Bloco; fase: number }[] = [];
  const blocos = [...obra.blocos].sort((a, b) => a.ordem - b.ordem);

  for (const bl of blocos) {
    const ciclos = [...bl.ciclos].sort((a, b) => a.ordem - b.ordem);
    const fases = obra.modo === 'meia_torre' ? [...new Set(ciclos.map(c => c.fase))].sort() : [0];
    // divisão das platibandas entre as fases
    const qtdPorFase: Record<number, number> = {};
    if (fases.length === 2) {
      const ap = (f: number) => ciclos.filter(c => c.fase === f).reduce((s, c) => s + c.finais.length, 0);
      const maior = Math.ceil(bl.platibandas / 2), menor = Math.floor(bl.platibandas / 2);
      const f2Maior = ap(fases[1]) > ap(fases[0]);
      qtdPorFase[fases[0]] = f2Maior ? menor : maior;
      qtdPorFase[fases[1]] = f2Maior ? maior : menor;
    } else qtdPorFase[fases[0]] = bl.platibandas;

    for (const f of fases) {
      const cf = f === 0 ? ciclos : ciclos.filter(c => c.fase === f);
      if (!cf.length) continue;
      const inicioFase = slots.length;
      for (let pav = 1; pav <= bl.pavimentos; pav++) {
        cf.forEach((c, i) => slots.push({
          idx: slots.length, blocoId: bl.id, bloco: bl.nome, fase: f, pavimento: pav, ciclo: c.codigo,
          aptos: c.finais.map(n => nomeApto(pav, n)), extras: c.extras, platibandas: 0,
          novaFase: i === 0 && pav === 1 && inicioFase > 0,
        }));
      }
      // platibanda começa junto com a 2ª concretagem do último pavimento da fase
      const inicioUltPav = slots.length - cf.length;
      const start = cf.length >= 2 ? inicioUltPav + 1 : inicioUltPav;
      if (qtdPorFase[f] > 0) pendPlat.push({ start, qtd: qtdPorFase[f], bloco: bl, fase: f });
    }
  }
  // aloca platibandas nas concretagens seguintes; o que sobrar vira dia próprio
  for (const p of pendPlat) {
    let ptr = p.start;
    for (let k = 0; k < p.qtd; k++) {
      while (ptr < slots.length && (slots[ptr].platibandas > 0 || slots[ptr].pavimento === 0)) ptr++;
      if (ptr < slots.length) { slots[ptr].platibandas = 1; ptr++; }
      else slots.push({ idx: slots.length, blocoId: p.bloco.id, bloco: p.bloco.nome, fase: p.fase, pavimento: 0, ciclo: 'Platibanda', aptos: [], extras: [], platibandas: 1, novaFase: false });
    }
  }
  return slots;
}

/**
 * Distribui os slots no calendário.
 * taxa(semana) = ciclos por semana (pode ser fracionário na tendência).
 */
export function agendar(slots: Slot[], cal: Calendario, inicio: string, taxa: (semana: number) => number, semanaInicial = 0): SlotDatado[] {
  const out: SlotDatado[] = [];
  let d = inicio, i = 0, semana = semanaInicial - 1, segAtual = '', credito = 0, descidaIdx = -1, guard = 0;
  while (i < slots.length && guard++ < 6000) {
    const seg = segundaDaSemana(d);
    if (seg !== segAtual) {
      segAtual = seg;
      if (cal.uteisNaSemana(seg) > 0) { semana++; credito = Math.min(credito, 0.999) + taxa(semana); }
    }
    if (cal.util(d)) {
      // 1 dia útil de descida da forma antes do 1º ciclo de uma nova fase
      if (slots[i].novaFase && descidaIdx !== i) { descidaIdx = i; d = addDias(d, 1); continue; }
      if (credito >= 1) { out.push({ ...slots[i], data: d }); i++; credito -= 1; }
    }
    d = addDias(d, 1);
  }
  return out;
}

export interface ResultadoObra {
  sequencia: Slot[];
  linhaBase: SlotDatado[];
  plano: SlotDatado[];        // realizado + restante a 4/semana
  tendencia: SlotDatado[];    // realizado + restante no ritmo real
  feitas: number;
  total: number;
  ritmoReal?: number;
  inicio?: string;
  fimBase?: string;
  fimPlano?: string;
  fimTendencia?: string;
  desvioDias?: number;
  liberacaoModulos: { modulo: string; ultimoUso: string; livreEm: string }[];
  proximas: SlotDatado[];
}

const taxaCurva = (c: Curva) => (w: number) => CURVAS[c][w] ?? RITMO_PLANO;

export function calcularObra(obra: Obra, cal: Calendario, hojeStr = hojeFn(), inicioOverride?: string): ResultadoObra {
  const sequencia = gerarSequencia(obra);
  const inicio = inicioOverride ?? obra.dataInicioForma;
  const total = sequencia.length;
  const vazio: ResultadoObra = { sequencia, linhaBase: [], plano: [], tendencia: [], feitas: 0, total, liberacaoModulos: [], proximas: [] };
  if (!inicio || !total) return vazio;

  const linhaBase = agendar(sequencia.map(s => ({ ...s })), cal, cal.proximoUtil(inicio), taxaCurva(obra.curva));

  // realizado: casa registros com a sequência
  const feitosKey = new Map<string, string>();
  obra.concretagens.forEach(c => feitosKey.set(c.soPlatibanda ? `${c.blocoId}|0|Platibanda|${c.data}` : chaveSlot(c.blocoId, c.pavimento, c.ciclo), c.data));
  const realizados: SlotDatado[] = [];
  const restantes: Slot[] = [];
  const platDias = obra.concretagens.filter(c => c.soPlatibanda).map(c => c.data).sort();
  for (const s of sequencia) {
    if (s.pavimento === 0) {
      const dt = platDias.shift();
      if (dt) realizados.push({ ...s, data: dt }); else restantes.push(s);
      continue;
    }
    const dt = feitosKey.get(chaveSlot(s.blocoId, s.pavimento, s.ciclo));
    if (dt) realizados.push({ ...s, data: dt }); else restantes.push(s);
  }
  realizados.sort((a, b) => a.data.localeCompare(b.data));
  const feitas = realizados.length;

  let plano: SlotDatado[], tendencia: SlotDatado[], ritmoReal: number | undefined;
  if (feitas === 0) {
    plano = linhaBase; tendencia = linhaBase;
  } else {
    const primeiro = realizados[0].data, ultimo = realizados[feitas - 1].data;
    const ref = ultimo > hojeStr ? ultimo : hojeStr;
    // semanas trabalháveis decorridas desde a 1ª concretagem
    let semanas = 0;
    for (let seg = segundaDaSemana(primeiro); seg <= segundaDaSemana(ref); seg = addDias(seg, 7)) if (cal.uteisNaSemana(seg) > 0) semanas++;
    semanas = Math.max(1, semanas);
    ritmoReal = feitas / semanas;
    const prox = cal.proximoUtil(addDias(ref, 1));
    // semana da curva em que estamos
    const semanaAtual = semanas - 1 + (segundaDaSemana(prox) !== segundaDaSemana(ref) ? 1 : 0);
    // créditos já usados na semana corrente
    const resto = restantes.map((s, k) => ({ ...s, idx: k }));
    // descida pendente no 1º restante só se a fase mudou depois do último feito
    if (resto[0] && realizados.at(-1) && resto[0].fase === realizados.at(-1)!.fase && resto[0].blocoId === realizados.at(-1)!.blocoId) resto[0].novaFase = false;
    const feitasNaSemana = realizados.filter(r => segundaDaSemana(r.data) === segundaDaSemana(prox)).length;
    const taxaP = (w: number) => { const base = taxaCurva(obra.curva)(w); return w === semanaAtual ? Math.max(0, base - feitasNaSemana) : base; };
    const r = ritmoReal;
    const taxaT = (w: number) => (w === semanaAtual ? Math.max(0, r - feitasNaSemana) : r);
    plano = [...realizados, ...agendar(resto.map(s => ({ ...s })), cal, prox, taxaP, semanaAtual)];
    tendencia = [...realizados, ...agendar(resto.map(s => ({ ...s })), cal, prox, taxaT, semanaAtual)];
  }

  const fimBase = linhaBase.at(-1)?.data, fimPlano = plano.at(-1)?.data, fimTendencia = tendencia.at(-1)?.data;
  const desvioDias = fimPlano && fimTendencia ? difDias(fimPlano, fimTendencia) : undefined;

  // liberação de módulos especiais pelo plano
  const mods: { modulo: string; teste: (s: SlotDatado) => boolean }[] = [
    { modulo: 'Apto 3', teste: s => s.aptos.length >= 3 },
    { modulo: 'Escada', teste: s => s.extras.includes('Escada') },
    { modulo: 'Hall/elevador', teste: s => s.extras.includes('Hall/elevador') },
  ];
  const liberacaoModulos = mods.flatMap(m => {
    const usos = plano.filter(m.teste);
    if (!usos.length) return [];
    const ultimoUso = usos.at(-1)!.data;
    return [{ modulo: m.modulo, ultimoUso, livreEm: cal.proximoUtil(addDias(ultimoUso, 1)) }];
  });
  const proximas = plano.filter(s => s.data >= hojeStr && !realizados.includes(s)).slice(0, 12);

  return { sequencia, linhaBase, plano, tendencia, feitas, total, ritmoReal, inicio, fimBase, fimPlano, fimTendencia, desvioDias, liberacaoModulos, proximas };
}

// ---------------- Cronograma por jogo de forma ----------------
export interface BarraJogo {
  obra: Obra;
  inicioObra?: string;
  desejado?: string;      // início de forma desejado (cadastro)
  inicio: string;         // início posicionado (após liberação do jogo)
  fim: string;            // término pelo plano
  fimTendencia?: string;
  conflitoDias: number;   // dias empurrados pela obra anterior
  calculada: boolean;
}

export function cronogramaJogos(obras: Obra[], jogos: Jogo[], calDe: (o: Obra) => Calendario, hojeStr = hojeFn()) {
  return jogos.map(j => {
    const lista = obras.filter(o => o.jogoId === j.id).sort((a, b) => (a.ordemNoJogo ?? 0) - (b.ordemNoJogo ?? 0));
    const barras: BarraJogo[] = [];
    let anterior: BarraJogo | undefined;
    for (const o of lista) {
      const cal = calDe(o);
      const desejado = o.dataInicioForma ?? o.manual?.inicioForma;
      if (!desejado) continue;
      let disponivel = desejado;
      if (anterior) {
        const mesmo = anterior.obra.empreiteiroParedeId && anterior.obra.empreiteiroParedeId === o.empreiteiroParedeId;
        const intervalo = mesmo || !o.empreiteiroParedeId ? 7 : 14;
        disponivel = cal.proximoUtil(addDias(anterior.fim, intervalo));
      }
      const iniciou = o.concretagens.length > 0;
      const inicio = !iniciou && disponivel > desejado ? disponivel : desejado;
      const conflitoDias = Math.max(0, difDias(desejado, inicio));
      let barra: BarraJogo;
      if (o.blocos.length && o.blocos.some(b => b.ciclos.length)) {
        const r = calcularObra(o, cal, hojeStr, iniciou ? undefined : inicio);
        barra = { obra: o, inicioObra: o.dataInicioObra, desejado, inicio: r.plano[0]?.data ?? inicio, fim: r.fimPlano ?? inicio, fimTendencia: r.fimTendencia, conflitoDias, calculada: true };
      } else {
        const dur = o.manual ? difDias(o.manual.inicioForma, o.manual.fimForma) : 0;
        barra = { obra: o, inicioObra: o.dataInicioObra, desejado, inicio, fim: addDias(inicio, dur), conflitoDias, calculada: false };
      }
      barras.push(barra);
      anterior = barra;
    }
    return { jogo: j, barras };
  });
}

/** Agrupa um plano por semana (segunda-feira). */
export function porSemana(lista: SlotDatado[]) {
  const m = new Map<string, SlotDatado[]>();
  lista.forEach(s => { const k = segundaDaSemana(s.data); m.set(k, [...(m.get(k) ?? []), s]); });
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export const nomeDia = (s: string) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][diaSemana(s)];

/** Aplica as alterações de um cenário sobre as obras (sem mexer no original). */
export function aplicarCenario(obras: import('./tipos').Obra[], alt: Record<string, import('./tipos').AltObra>) {
  return obras.map(o => {
    const a = alt[o.id];
    if (!a) return o;
    const n = { ...o };
    if (a.dataInicioObra !== undefined) n.dataInicioObra = a.dataInicioObra ?? undefined;
    if (a.jogoId !== undefined) n.jogoId = a.jogoId ?? undefined;
    if (a.ordemNoJogo !== undefined) n.ordemNoJogo = a.ordemNoJogo;
    if (a.inicioForma) {
      if (n.manual) { const dur = difDias(n.manual.inicioForma, n.manual.fimForma); n.manual = { inicioForma: a.inicioForma, fimForma: addDias(a.inicioForma, dur) }; }
      else n.dataInicioForma = a.inicioForma;
    }
    return n;
  });
}
