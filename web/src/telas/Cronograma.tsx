import { useMemo, useState } from 'react';
import type { Rota } from '../App';
import { useEstado, setEstado, pode, obrasVisiveis, uid, perguntar, avisar } from '../store';
import { useCronograma, calDe } from '../calculo';
import { addDias, difDias, fmt, hoje, toD } from '../engine/calendario';
import { aplicarCenario, cronogramaJogos, type BarraJogo } from '../engine/plano';
import type { Cenario, AltObra } from '../engine/tipos';

const CORES = ['#F26B1D', '#b8b8c0', '#ffb070', '#7d7d86', '#d9531e', '#e6e6ea'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const K_ATIVO = 'paredes-cenario-ativo';

export default function Cronograma({ ir }: { ir: (r: Rota) => void }) {
  const e = useEstado();
  const hj = hoje();
  const podeCen = pode.cenarios(e.perfil);
  const admin = pode.alterarPlano(e.perfil);
  const [ativoId, setAtivoIdLocal] = useState<string | null>(() => { try { return sessionStorage.getItem(K_ATIVO); } catch { return null; } });
  const setAtivoId = (id: string | null) => { setAtivoIdLocal(id); try { if (id) sessionStorage.setItem(K_ATIVO, id); else sessionStorage.removeItem(K_ATIVO); } catch { /* */ } };
  const cenarios = e.cenarios ?? [];
  const cen = podeCen ? cenarios.find(c => c.id === ativoId && c.status === 'aberto') : undefined;
  const [renomeando, setRenomeando] = useState<string | null>(null);
  const [nomeTmp, setNomeTmp] = useState('');

  const vis = new Set(obrasVisiveis(e).map(o => o.id));
  const filtrar = (c: ReturnType<typeof cronogramaJogos>) => c.map(j => ({ ...j, barras: j.barras.filter(b => vis.has(b.obra.id)) })).filter(j => j.barras.length);
  const cronAtual = filtrar(useCronograma());
  const obrasCen = useMemo(() => (cen ? aplicarCenario(e.obras, cen.alteracoes) : e.obras), [cen, e.obras]);
  const cron = useMemo(() => (cen ? filtrar(cronogramaJogos(obrasCen, e.jogos, o => calDe(o, e.feriados))) : cronAtual), [cen, obrasCen, e.jogos, e.feriados, cronAtual]); // eslint-disable-line react-hooks/exhaustive-deps
  const atualPorObra = new Map(cronAtual.flatMap(j => j.barras.map(b => [b.obra.id, b] as const)));

  // ---------------- cenários ----------------
  const criar = () => {
    const nums = cenarios.map(c => Number(/Cenário Hipotético (\d+)/.exec(c.nome)?.[1] ?? 0));
    const id = 'cen' + uid(), agora = new Date().toISOString();
    const c: Cenario = { id, nome: `Cenário Hipotético ${Math.max(0, ...nums) + 1}`, criadoPor: e.usuario?.nome || e.usuario?.email || '', criadoEm: agora, atualizadoEm: agora, status: 'aberto', alteracoes: {} };
    setEstado(s => { s.cenarios = [c, ...(s.cenarios ?? [])]; }, 'Cenário criado');
    setAtivoId(id);
  };
  const alterarCen = (obraId: string, campo: keyof AltObra, valor: AltObra[keyof AltObra]) => {
    if (!cen) return;
    setEstado(s => {
      const c = s.cenarios.find(x => x.id === cen.id)!;
      c.alteracoes = { ...c.alteracoes, [obraId]: { ...c.alteracoes[obraId], [campo]: valor } };
      c.atualizadoEm = new Date().toISOString();
    }, 'Cenário alterado');
  };
  const aplicar = (c: Cenario) => perguntar(`Aplicar "${c.nome}" como planejamento atual? As datas e jogos alterados no cenário passam a valer para todos.`).then(ok => {
    if (!ok) return;
    setEstado(s => {
      // obras já iniciadas não mudam de data (só jogo e ordem)
      const alt = Object.fromEntries(Object.entries(c.alteracoes).map(([id, a]) => {
        const iniciou = (s.obras.find(o => o.id === id)?.concretagens.length ?? 0) > 0;
        return [id, iniciou ? { jogoId: a.jogoId, ordemNoJogo: a.ordemNoJogo } : a];
      }));
      s.obras = aplicarCenario(s.obras, alt);
      const x = s.cenarios.find(y => y.id === c.id)!;
      x.status = 'aplicado'; x.aplicadoEm = new Date().toISOString(); x.aplicadoPor = e.usuario?.nome || e.usuario?.email || '';
    }, 'Cenário aplicado');
    setAtivoId(null);
    void avisar(`"${c.nome}" aplicado. O planejamento atual foi atualizado.`);
  });
  const descartar = (c: Cenario) => perguntar(`Descartar "${c.nome}"? O cenário será apagado e o planejamento atual não muda.`).then(ok => {
    if (!ok) return;
    setEstado(s => { s.cenarios = s.cenarios.filter(x => x.id !== c.id); }, 'Cenário descartado');
    if (ativoId === c.id) setAtivoId(null);
  });
  const renomear = (c: Cenario) => {
    const nome = nomeTmp.trim();
    if (nome) setEstado(s => { const x = s.cenarios.find(y => y.id === c.id)!; x.nome = nome; x.atualizadoEm = new Date().toISOString(); }, 'Cenário renomeado');
    setRenomeando(null);
  };

  // ---------------- edição direta (planejamento atual) ----------------
  const setInicioObra = (id: string, v: string) => cen ? alterarCen(id, 'dataInicioObra', v || null)
    : setEstado(s => { const o = s.obras.find(o => o.id === id)!; o.dataInicioObra = v || undefined; }, 'Data de início de obra alterada');
  const setInicioForma = (id: string, v: string) => cen ? alterarCen(id, 'inicioForma', v)
    : setEstado(s => {
      const o = s.obras.find(o => o.id === id)!;
      if (o.manual) { const dur = difDias(o.manual.inicioForma, o.manual.fimForma); o.manual = { inicioForma: v, fimForma: addDias(v, dur) }; }
      else o.dataInicioForma = v;
    }, 'Início de forma alterado');
  const editavel = !!cen || admin;

  const barras = cron.flatMap(j => j.barras);

  return (
    <>
      <div className="topo">
        <div><h1>Planejamento</h1><div className="sub">{cen ? 'Modo cenário: as alterações abaixo são hipotéticas e não mudam o planejamento atual.' : 'Planejamento atual.'}</div></div>
        {podeCen && !cen && <button className="btn pri" onClick={criar}>+ Criar cenário</button>}
      </div>

      {cen && (
        <div className="cartao cen-barra">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="selo lar">Cenário hipotético</span>
            {renomeando === cen.id
              ? <><input style={{ maxWidth: 260 }} autoFocus value={nomeTmp} onChange={ev => setNomeTmp(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && renomear(cen)} /><button className="btn peq" onClick={() => renomear(cen)}>OK</button></>
              : <><b style={{ fontSize: 16 }}>{cen.nome}</b><button className="btn peq" onClick={() => { setRenomeando(cen.id); setNomeTmp(cen.nome); }}>Renomear</button></>}
            <span className="sub">{Object.keys(cen.alteracoes).length} obra(s) alterada(s)</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn pri" disabled={!pode.aplicarCenario(e.perfil)} title={pode.aplicarCenario(e.perfil) ? '' : 'Só o administrador aplica cenários'} onClick={() => void aplicar(cen)}>Aplicar cenário</button>
            <button className="btn perigo" onClick={() => void descartar(cen)}>Descartar cenário</button>
            <button className="btn" onClick={() => setAtivoId(null)}>Sair e manter salvo</button>
          </div>
        </div>
      )}

      <h2 style={{ margin: '6px 0 10px' }}>Cronograma de formas</h2>
      {barras.length ? <Gantt cron={cron} hj={hj} ir={ir} atual={cen ? atualPorObra : undefined} /> : <div className="cartao vazio">Sem obras no cronograma.</div>}
      <div className="sub" style={{ marginTop: 8 }}>Barras = forma em execução (término pelo plano) · ● início da obra · vermelho = atraso causado pela obra anterior · tracejado = tendência{cen ? ' · contorno branco = posição no planejamento atual' : ''}. ≈ obra sem cadastro completo (datas aproximadas).</div>

      <div className="topo" style={{ marginTop: 26 }}><div><h2>Datas por obra</h2><div className="sub">{cen ? 'Altere datas, jogo e ordem para testar o cenário.' : admin ? 'Altere as datas de início das obras que ainda não começaram, ou crie um cenário para testar antes.' : 'Somente o administrador altera o planejamento atual. Crie um cenário para testar mudanças.'}</div></div></div>
      <div className="cartao" style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Jogo</th>{cen && <th>Ordem</th>}<th>Obra</th><th>Início da obra</th><th>Início desejado da forma</th><th>Início pelo plano</th><th>Término plano</th>{cen && <th>Diferença vs atual</th>}<th>Término tendência</th><th>Atraso por conflito</th></tr></thead>
          <tbody>
            {cron.flatMap(j => j.barras.map(b => {
              const iniciou = b.obra.concretagens.length > 0;
              const at = atualPorObra.get(b.obra.id);
              const dif = cen && at ? difDias(at.fim, b.fim) : 0;
              const alterada = !!cen?.alteracoes[b.obra.id];
              return (
                <tr key={b.obra.id} style={alterada ? { background: 'rgba(242,107,29,.07)' } : undefined}>
                  <td>{cen ? <select value={b.obra.jogoId ?? ''} onChange={ev => alterarCen(b.obra.id, 'jogoId', ev.target.value || null)}>{e.jogos.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select> : j.jogo.nome}</td>
                  {cen && <td><input type="number" style={{ width: 64 }} value={b.obra.ordemNoJogo ?? ''} onChange={ev => alterarCen(b.obra.id, 'ordemNoJogo', Number(ev.target.value))} /></td>}
                  <td><a style={{ color: 'var(--lar2)', cursor: 'pointer' }} onClick={() => ir({ tela: 'obra', obraId: b.obra.id })}>{b.obra.nome}</a></td>
                  <td>{editavel && !iniciou ? <input type="date" value={b.obra.dataInicioObra ?? ''} onChange={ev => setInicioObra(b.obra.id, ev.target.value)} /> : fmt(b.inicioObra)}</td>
                  <td>{editavel && !iniciou ? <input type="date" value={b.desejado ?? ''} onChange={ev => ev.target.value && setInicioForma(b.obra.id, ev.target.value)} /> : fmt(b.desejado)}</td>
                  <td>{fmt(b.inicio)}</td><td>{fmt(b.fim)}</td>
                  {cen && <td>{dif === 0 ? <span className="selo">igual</span> : <span className={`selo ${dif < 0 ? 'ok' : 'erro'}`}>{dif > 0 ? '+' : ''}{dif} dias</span>}</td>}
                  <td>{fmt(b.fimTendencia)}</td>
                  <td>{b.conflitoDias ? <span className="selo erro">+{b.conflitoDias} dias</span> : <span className="selo ok">—</span>}</td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>

      {podeCen && (
        <>
          <div className="topo" style={{ marginTop: 26 }}><div><h2>Cenários salvos</h2><div className="sub">Visíveis para administradores, analistas e engenheiros. Só o administrador aplica um cenário.</div></div></div>
          <div className="cartao" style={{ overflowX: 'auto' }}>
            {cenarios.length === 0 ? <div className="vazio">Nenhum cenário criado.</div> : (
              <table>
                <thead><tr><th>Cenário</th><th>Criado por</th><th>Última alteração</th><th>Obras alteradas</th><th>Situação</th><th /></tr></thead>
                <tbody>{cenarios.map(c => (
                  <tr key={c.id} style={c.id === cen?.id ? { background: 'rgba(242,107,29,.07)' } : undefined}>
                    <td>{renomeando === c.id && c.id !== cen?.id
                      ? <div style={{ display: 'flex', gap: 6 }}><input autoFocus value={nomeTmp} onChange={ev => setNomeTmp(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && renomear(c)} /><button className="btn peq" onClick={() => renomear(c)}>OK</button></div>
                      : <b>{c.nome}</b>}</td>
                    <td>{c.criadoPor || '—'}<div className="sub">{fmt(c.criadoEm.slice(0, 10))}</div></td>
                    <td>{fmt(c.atualizadoEm.slice(0, 10))}</td>
                    <td>{Object.keys(c.alteracoes).length}</td>
                    <td>{c.status === 'aplicado' ? <span className="selo ok">Aplicado {c.aplicadoEm ? fmt(c.aplicadoEm.slice(0, 10)) : ''}</span> : c.id === cen?.id ? <span className="selo lar">Aberto agora</span> : <span className="selo">Hipotético</span>}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {c.status === 'aberto' && c.id !== cen?.id && <button className="btn peq" onClick={() => { setAtivoId(c.id); window.scrollTo(0, 0); }}>Abrir</button>}{' '}
                      {c.id !== cen?.id && <button className="btn peq" onClick={() => { setRenomeando(c.id); setNomeTmp(c.nome); }}>Renomear</button>}{' '}
                      {c.status === 'aberto' && <button className="btn peq perigo" onClick={() => void descartar(c)}>Descartar</button>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}

function Gantt({ cron, hj, ir, atual }: { cron: { jogo: { nome: string; tipologia: string }; barras: BarraJogo[] }[]; hj: string; ir: (r: Rota) => void; atual?: Map<string, BarraJogo> }) {
  const barras = cron.flatMap(j => j.barras);
  const datas = barras.flatMap(b => [b.inicioObra, b.inicio, b.fim, b.fimTendencia, b.desejado, atual?.get(b.obra.id)?.inicio, atual?.get(b.obra.id)?.fim]).filter(Boolean) as string[];
  const min = datas.reduce((a, b) => (a < b ? a : b));
  const max = datas.reduce((a, b) => (a > b ? a : b));
  const ini = `${min.slice(0, 7)}-01`;
  const fimD = toD(max); fimD.setUTCMonth(fimD.getUTCMonth() + 2, 1);
  const fim = fimD.toISOString().slice(0, 10);
  const PX = 1.15, ESQ = 190, LIN = 34, CAB = 44;
  const x = (s: string) => ESQ + difDias(ini, s) * PX;
  const larg = x(fim) + 10;

  type Linha = { tipo: 'jogo'; nome: string; cor: string } | { tipo: 'obra'; b: BarraJogo; cor: string };
  const linhas: Linha[] = [];
  cron.forEach((j, i) => { linhas.push({ tipo: 'jogo', nome: `${j.jogo.nome} · ${j.jogo.tipologia}`, cor: CORES[i % CORES.length] }); j.barras.forEach(b => linhas.push({ tipo: 'obra', b, cor: CORES[i % CORES.length] })); });
  const alt = CAB + linhas.length * LIN + 10;
  const meses: string[] = [];
  for (let d = ini; d < fim;) { meses.push(d); const t = toD(d); t.setUTCMonth(t.getUTCMonth() + 1, 1); d = t.toISOString().slice(0, 10); }

  return (
    <div className="gantt">
      <svg width={larg} height={alt}>
        <defs>
          <pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#5a1717" /><line x1="0" y1="0" x2="0" y2="6" stroke="#ef4444" strokeWidth="3" /></pattern>
        </defs>
        {meses.map((m, i) => {
          const mx = x(m), ano = m.slice(0, 4), mi = Number(m.slice(5, 7)) - 1;
          return (
            <g key={m}>
              <rect x={mx} y={CAB} width={difDias(m, meses[i + 1] ?? fim) * PX} height={alt - CAB} fill={i % 2 ? '#141416' : '#18181a'} />
              {mi === 0 && <><line x1={mx} y1={0} x2={mx} y2={alt} stroke="#3a3a40" /><text x={mx + 4} y={16} fill="#ececec" fontSize="12" fontWeight="700">{ano}</text></>}
              <text x={mx + 4} y={36} fill="#8a8a92" fontSize="11">{MESES[mi]}</text>
            </g>
          );
        })}
        {linhas.map((l, i) => {
          const y = CAB + i * LIN;
          if (l.tipo === 'jogo') return <g key={i}><rect x={0} y={y} width={larg} height={LIN} fill="#202024" /><text x={10} y={y + 21} fill={l.cor} fontSize="12" fontWeight="700">{l.nome}</text></g>;
          const b = l.b, yb = y + 8, h = LIN - 16, a = atual?.get(b.obra.id);
          const mudou = a && (a.inicio !== b.inicio || a.fim !== b.fim);
          return (
            <g key={i} style={{ cursor: 'pointer' }} onClick={() => ir({ tela: 'obra', obraId: b.obra.id })}>
              <text x={18} y={y + 21} fill="#d0d0d4" fontSize="12">{b.obra.nome.length > 24 ? b.obra.nome.slice(0, 23) + '…' : b.obra.nome}</text>
              {b.inicioObra && <><line x1={x(b.inicioObra)} y1={y + LIN / 2} x2={x(b.desejado ?? b.inicio)} y2={y + LIN / 2} stroke="#6e6e74" strokeDasharray="2 3" /><circle cx={x(b.inicioObra)} cy={y + LIN / 2} r={5} fill="#0f0f10" stroke="#ececec" strokeWidth="2" /></>}
              {b.conflitoDias > 0 && b.desejado && <><rect x={x(b.desejado)} y={yb} width={x(b.inicio) - x(b.desejado)} height={h} fill="url(#hach)" rx={3} /><text x={x(b.desejado) + 4} y={yb + h - 5} fill="#fff" fontSize="10" fontWeight="700">+{b.conflitoDias}d</text></>}
              {b.fimTendencia && b.fimTendencia > b.fim && <rect x={x(b.fim)} y={yb} width={x(b.fimTendencia) - x(b.fim)} height={h} fill="none" stroke={l.cor} strokeDasharray="4 3" rx={3} />}
              <rect x={x(b.inicio)} y={yb} width={Math.max(4, x(b.fim) - x(b.inicio))} height={h} fill={l.cor} rx={3} opacity={b.calculada ? 1 : 0.75} />
              {mudou && <rect x={x(a.inicio)} y={yb - 3} width={Math.max(4, x(a.fim) - x(a.inicio))} height={h + 6} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeDasharray="3 3" rx={4} />}
              <text x={x(b.inicio) + 6} y={yb + h - 5} fill="#111" fontSize="10.5" fontWeight="700">{b.calculada ? '' : '≈ '}{fmt(b.inicio).slice(0, 5)} → {fmt(b.fim).slice(0, 5)}</text>
            </g>
          );
        })}
        {hj >= ini && hj <= fim && <><line x1={x(hj)} y1={CAB - 6} x2={x(hj)} y2={alt} stroke="#F26B1D" strokeWidth="2" /><text x={x(hj) + 4} y={alt - 4} fill="#F26B1D" fontSize="11">hoje</text></>}
      </svg>
    </div>
  );
}
