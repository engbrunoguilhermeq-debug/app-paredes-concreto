// roundtrip estado -> documentos -> estado
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} } as any;
(globalThis as any).window = { addEventListener() {} };
(globalThis as any).setInterval = () => 0;
const { achatar } = await import('../web/src/store');
const { OBRAS_SEED, JOGOS_SEED } = await import('../web/src/engine/seed');
const e: any = { perfil: 'admin', obras: structuredClone(OBRAS_SEED), jogos: JOGOS_SEED, empreiteiros: [], funcionarios: [], feriados: [] };
e.obras[0].concretagens.push({ id: 'c1', data: '2026-11-16', blocoId: 'b107B', pavimento: 1, ciclo: 'B1', platibanda: false, vazamento: false });
e.obras[0].chamada.push({ data: '2026-11-16', grupo: 'montagem', funcionarioId: 'f1' });
const m = achatar(e);
const c:any={};for(const d of m.values())c[d.colecao]=(c[d.colecao]||0)+1;console.log(c);
