import type { Obra, Jogo, Bloco, CicloTipo } from './tipos';

export const JOGOS_SEED: Jogo[] = [
  { id: 'j1', nome: 'Jogo 1', tipologia: 'Tipologia 01' },
  { id: 'j2', nome: 'Jogo 2', tipologia: 'Tipologia 01' },
  { id: 'j3', nome: 'Jogo 3', tipologia: 'Tipologia 01' },
  { id: 'j4', nome: 'Jogo 4', tipologia: 'Tipologia 01' },
  { id: 'j5', nome: 'Jogo 5 (em negociação)', tipologia: 'Tipologia 01' },
];

const c = (codigo: string, ordem: number, finais: number[], extras: string[], fase: 1 | 2): CicloTipo => ({ codigo, ordem, finais, extras, fase });

const blocoAC = (id: string, nome: string, ordem: number): Bloco => ({
  id, nome, pavimentos: 10, aptosPorPav: 8, platibandas: 6, ordem,
  ciclos: [
    c(`${nome}1`, 1, [1, 2], ['Corredor', 'Hall/elevador'], 1),
    c(`${nome}2`, 2, [3, 4], ['Escada'], 1),
    c(`${nome}3`, 3, [5, 6], [], 2),
    c(`${nome}4`, 4, [7, 8], ['Corredor'], 2),
  ],
});

const vazia = () => ({ concretagens: [], semConcretagem: [], chamada: [] });

/** Santa Chiara: cadastro completo. Datas de forma das demais obras lidas do cronograma atual (aprox.). */
export const OBRAS_SEED: Obra[] = [
  {
    id: 'o107', codigoHcs: '107', nome: 'Residencial Santa Chiara', cidade: 'Curitiba', uf: 'PR', tipologia: 'Tipologia 01',
    jogoId: 'j2', ordemNoJogo: 1, dataInicioObra: '2026-07-01', dataInicioForma: '2026-11-16',
    modo: 'meia_torre', curva: 'novo',
    blocos: [
      {
        id: 'b107B', nome: 'B', pavimentos: 10, aptosPorPav: 10, platibandas: 6, ordem: 1,
        ciclos: [
          c('B1', 1, [1, 2], ['Corredor', 'Hall/elevador'], 1),
          c('B2', 2, [3, 4], ['Escada'], 1),
          c('B3', 3, [5, 6, 7], [], 2),
          c('B4', 4, [8, 9, 10], ['Corredor'], 2),
        ],
      },
      blocoAC('b107A', 'A', 2),
      blocoAC('b107C', 'C', 3),
    ],
    ...vazia(),
  },
  m('o1282', '128-2', 'Portal Domus 2', 'j1', 1, '2026-11-01', '2027-02-02', '2027-11-07'),
  m('o1281e2', '128-1', 'Portal Domus 1 – Etapa 2', 'j1', 2, undefined, '2027-11-16', '2028-04-03'),
  m('o137', '137', 'Morada Sollare', 'j2', 2, '2027-03-25', '2027-07-27', '2028-04-14'),
  m('o1281e1', '128-1', 'Portal Domus 1 – Etapa 1', 'j3', 1, '2026-11-14', '2027-03-11', '2027-07-02'),
  m('o129', '129', 'Portal Lumen', 'j3', 2, '2027-03-28', '2027-07-28', '2028-02-10'),
  m('o136', '136', 'Elvira Zagonel', 'j3', 3, '2027-08-28', '2028-01-03', '2028-08-01'),
  m('o135', '135', 'Bella Vista', 'j4', 1, '2026-11-30', '2027-04-29', '2027-11-10'),
  m('o133', '133', 'Djalma Dutra', 'j4', 2, '2027-07-28', '2027-11-29', '2028-06-26'),
  m('o131', '131', 'Morada Essenza', 'j5', 1, '2027-10-29', '2028-05-16', '2028-11-01'),
];

function m(id: string, cod: string, nome: string, jogoId: string, ordem: number, inicioObra: string | undefined, ini: string, fim: string): Obra {
  return {
    id, codigoHcs: cod, nome, cidade: 'Curitiba', uf: 'PR', tipologia: 'Tipologia 01', jogoId, ordemNoJogo: ordem,
    dataInicioObra: inicioObra, modo: 'pavimento_completo', curva: 'transicao', blocos: [],
    manual: { inicioForma: ini, fimForma: fim }, ...vazia(),
  };
}
