import type { Feriado } from './tipos';

// ---- Datas como texto 'yyyy-mm-dd' (sem fuso) ----
export const toD = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const fromD = (d: Date) => d.toISOString().slice(0, 10);
export const addDias = (s: string, n: number) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + n); return fromD(d); };
export const diaSemana = (s: string) => toD(s).getUTCDay(); // 0 dom ... 6 sáb
export const difDias = (a: string, b: string) => Math.round((toD(b).getTime() - toD(a).getTime()) / 86400000);
export const hoje = () => { const d = new Date(); return fromD(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); };
export const segundaDaSemana = (s: string) => { const w = diaSemana(s); return addDias(s, w === 0 ? -6 : 1 - w); };
export const fmt = (s?: string) => (s ? s.split('-').reverse().join('/') : '—');
export const fmtCurto = (s?: string) => { if (!s) return '—'; const [y, m, d] = s.split('-'); return `${d}/${m}/${y.slice(2)}`; };

// ---- Páscoa (algoritmo de Meeus) ----
function pascoa(ano: number) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return fromD(new Date(Date.UTC(ano, mes - 1, dia)));
}

/** Feriados pré-carregados. Municipais de outras cidades: o administrador cadastra. */
export function feriadosPadrao(anoIni: number, anoFim: number): Feriado[] {
  const out: Feriado[] = [];
  for (let y = anoIni; y <= anoFim; y++) {
    const p = pascoa(y);
    const fixos: [string, string][] = [
      ['01-01', 'Confraternização Universal'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'],
      ['09-07', 'Independência'], ['10-12', 'Nossa Senhora Aparecida'], ['11-02', 'Finados'],
      ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal'],
    ];
    fixos.forEach(([md, nome]) => out.push({ data: `${y}-${md}`, nome, escopo: 'nacional' }));
    out.push({ data: addDias(p, -2), nome: 'Sexta-feira Santa', escopo: 'nacional' });
    out.push({ data: addDias(p, -48), nome: 'Carnaval (segunda)', escopo: 'nacional' });
    out.push({ data: addDias(p, -47), nome: 'Carnaval (terça)', escopo: 'nacional' });
    out.push({ data: `${y}-12-19`, nome: 'Emancipação do Paraná', escopo: 'estadual', uf: 'PR' });
    out.push({ data: `${y}-03-29`, nome: 'Aniversário de Curitiba', escopo: 'municipal', cidade: 'Curitiba', uf: 'PR' });
    out.push({ data: `${y}-09-08`, nome: 'Nossa Senhora da Luz', escopo: 'municipal', cidade: 'Curitiba', uf: 'PR' });
    out.push({ data: addDias(p, 60), nome: 'Corpus Christi', escopo: 'municipal', cidade: 'Curitiba', uf: 'PR' });
  }
  return out;
}

export class Calendario {
  private set: Set<string>;
  constructor(feriados: Feriado[], cidade: string, uf: string) {
    this.set = new Set(
      feriados
        .filter(f => f.escopo === 'nacional' || (f.escopo === 'estadual' && f.uf === uf) || (f.escopo === 'municipal' && f.cidade === cidade))
        .map(f => f.data),
    );
  }
  /** Recesso de fim de ano: 20/12 a 10/01 */
  static recesso(s: string) { const md = s.slice(5); return md >= '12-20' || md <= '01-10'; }
  feriado(s: string) { return this.set.has(s); }
  /** Dia útil planejável: seg-sex, sem feriado e fora do recesso */
  util(s: string) { const w = diaSemana(s); return w >= 1 && w <= 5 && !this.feriado(s) && !Calendario.recesso(s); }
  /** Dias úteis planejáveis na semana (segunda a sexta) que começa em `seg` */
  uteisNaSemana(seg: string) { let n = 0; for (let i = 0; i < 5; i++) if (this.util(addDias(seg, i))) n++; return n; }
  proximoUtil(s: string) { let d = s; while (!this.util(d)) d = addDias(d, 1); return d; }
}
