export type Modo = 'pavimento_completo' | 'meia_torre';
export type Curva = 'novo' | 'transicao';
export type Grupo = 'montagem' | 'armacao' | 'eletrica' | 'hidraulica' | 'andaime';
export const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'montagem', nome: 'Montagem' },
  { id: 'armacao', nome: 'Armação' },
  { id: 'eletrica', nome: 'Elétrica' },
  { id: 'hidraulica', nome: 'Hidráulica' },
  { id: 'andaime', nome: 'Andaime' },
];

export interface CicloTipo {
  codigo: string;          // 'B1'
  ordem: number;           // ordem no pavimento
  finais: number[];        // [1,2] => 101/102
  extras: string[];        // 'Escada' | 'Corredor' | 'Hall/elevador'
  fase: 1 | 2;
  volume_m3?: number;
}

export interface Bloco {
  id: string;
  nome: string;
  pavimentos: number;      // inclui térreo
  aptosPorPav: number;
  platibandas: number;
  ordem: number;
  ciclos: CicloTipo[];
}

export interface Feriado { data: string; nome: string; escopo: 'nacional' | 'estadual' | 'municipal'; cidade?: string; uf?: string }

export interface Concretagem {
  id: string;
  data: string;            // yyyy-mm-dd
  blocoId: string;
  pavimento: number;
  ciclo: string;           // código do ciclo
  platibanda: boolean;     // houve platibanda junto
  volumePrev?: number;
  volumeReal?: number;
  horaInicio?: string;
  horaFim?: string;
  vazamento: boolean;
  vazamentoM3?: number;
  nivelLaser?: boolean;
  obs?: string;
  soPlatibanda?: boolean;  // dia próprio de platibanda (última fase)
}

export interface DiaSemConcretagem { data: string; motivo: string; obs?: string }

export interface Funcionario { id: string; empreiteiroId: string; nome: string; funcao: 'oficial' | 'ajudante'; ativo: boolean }
export interface Empreiteiro { id: string; nome: string; telefone: string; servicos: string[] }
export interface Chamada { data: string; grupo: Grupo; funcionarioId: string }

export interface Obra {
  id: string;
  codigoHcs: string;
  nome: string;
  cidade: string;
  uf: string;
  endereco?: string;
  tipologia?: string;
  jogoId?: string;
  ordemNoJogo?: number;
  dataInicioObra?: string;
  dataInicioForma?: string;  // 1º ciclo (linha de base)
  modo: Modo;
  curva: Curva;
  empreiteiroParedeId?: string;
  empreiteiroEletricaId?: string;
  empreiteiroHidraulicaId?: string;
  blocos: Bloco[];
  // Obras ainda sem cadastro completo: datas manuais (lidas do cronograma atual)
  manual?: { inicioForma: string; fimForma: string };
  concretagens: Concretagem[];
  semConcretagem: DiaSemConcretagem[];
  chamada: Chamada[];
}

export interface Jogo { id: string; nome: string; tipologia: string }

// Slot = uma concretagem com dia próprio no plano
export interface Slot {
  idx: number;
  blocoId: string;
  bloco: string;
  fase: number;
  pavimento: number;      // 0 = só platibanda
  ciclo: string;
  aptos: string[];
  extras: string[];
  platibandas: number;    // platibandas executadas junto neste dia
  novaFase: boolean;      // primeiro slot de uma fase (descida antes)
}

export interface SlotDatado extends Slot { data: string }

// ---------------- Cenários hipotéticos de planejamento ----------------
export interface AltObra { dataInicioObra?: string | null; inicioForma?: string; jogoId?: string | null; ordemNoJogo?: number }
export interface Cenario {
  id: string;
  nome: string;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
  status: 'aberto' | 'aplicado';
  aplicadoEm?: string;
  aplicadoPor?: string;
  alteracoes: Record<string, AltObra>;
}
