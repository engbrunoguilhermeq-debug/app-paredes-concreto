import { useMemo, useState } from 'react';
import type { Rota } from '../App';
import { useEstado, setEstado, pode, uid, perguntar, avisar } from '../store';
import { useResultado, classeDesvio, txtDesvio, temCadastro, calDe } from '../calculo';
import { fmt, hoje, difDias, diaSemana } from '../engine/calendario';
import { chaveSlot, nomeDia, porSemana } from '../engine/plano';
import { GRUPOS, type Obra, type Grupo, type Bloco } from '../engine/tipos';

type Aba = 'resumo' | 'registro' | 'chamada' | 'plano' | 'config';
const MOTIVOS = ['Chuva', 'Concreto não chegou', 'Checklist reprovado', 'Falta de equipe', 'Problema na forma', 'Outro'];

export default function ObraTela({ obraId, ir }: { obraId: string; ir: (r: Rota) => void }) {
  const e = useEstado();
  const obra = e.obras.find(o => o.id === obraId);
  const [aba, setAba] = useState<Aba>(obra && temCadastro(obra) ? 'resumo' : 'config');
  if (!obra) return <div className="cartao vazio">Obra não encontrada.</div>;
  const completo = temCadastro(obra);
  const abas: { id: Aba; nome: string; ok: boolean }[] = [
    { id: 'resumo', nome: 'Resumo', ok: completo }, { id: 'registro', nome: 'Registro do dia', ok: completo },
    { id: 'chamada', nome: 'Chamada de equipe', ok: completo }, { id: 'plano', nome: 'Plano semanal', ok: completo },
    { id: 'config', nome: 'Configuração', ok: true },
  ];
  return (
    <>
      <div className="topo">
        <div>
          <a className="sub" style={{ cursor: 'pointer' }} onClick={() => ir({ tela: 'obras' })}>← Obras</a>
          <h1 style={{ marginTop: 4 }}>{obra.nome}</h1>
          <div className="sub">Cód. HCS {obra.codigoHcs || '—'} · {obra.cidade}/{obra.uf} · {e.jogos.find(j => j.id === obra.jogoId)?.nome ?? 'sem jogo'} · {obra.modo === 'meia_torre' ? 'Meia torre' : 'Pavimento completo'}</div>
        </div>
      </div>
      <div className="abas">{abas.map(a => <button key={a.id} disabled={!a.ok} className={`aba ${aba === a.id ? 'ativo' : ''}`} onClick={() => setAba(a.id)}>{a.nome}</button>)}</div>
      {!completo && aba !== 'config' && <div className="aviso">Complete a configuração (blocos, ciclos e início da forma) para liberar o planejamento.</div>}
      {completo && aba === 'resumo' && <Resumo obra={obra} />}
      {completo && aba === 'registro' && <Registro obra={obra} />}
      {completo && aba === 'chamada' && <ChamadaTela obra={obra} />}
      {completo && aba === 'plano' && <PlanoSemanal obra={obra} />}
      {aba === 'config' && <Config obra={obra} />}
    </>
  );
}

/* ------------------------------ RESUMO ------------------------------ */
function Resumo({ obra }: { obra: Obra }) {
  const r = useResultado(obra.id)!;
  const hj = hoje();
  const pct = r.total ? Math.round((r.feitas / r.total) * 100) : 0;
  const aptosTot = r.sequencia.reduce((s, x) => s + x.aptos.length, 0);
  const aptosFeitos = r.plano.slice(0, r.feitas).reduce((s, x) => s + x.aptos.length, 0);
  const vaz = obra.concretagens.reduce((s, c) => s + (c.vazamentoM3 ?? 0), 0);
  const volP = obra.concretagens.reduce((s, c) => s + (c.volumePrev ?? 0), 0);
  const volR = obra.concretagens.reduce((s, c) => s + (c.volumeReal ?? 0), 0);
  const motivos = obra.semConcretagem.reduce<Record<string, number>>((m, d) => ({ ...m, [d.motivo]: (m[d.motivo] ?? 0) + 1 }), {});
  return (
    <>
      <div className="grade g4" style={{ marginBottom: 14 }}>
        <div className="cartao kpi"><small>Concretagens</small><b>{r.feitas} / {r.total}</b><div className="barra" style={{ marginTop: 8 }}><i style={{ width: `${pct}%` }} /></div></div>
        <div className="cartao kpi"><small>Apartamentos concretados</small><b>{aptosFeitos} / {aptosTot}</b><span>{pct}% das concretagens</span></div>
        <div className="cartao kpi"><small>Ritmo real (desde o início)</small><b>{r.ritmoReal ? r.ritmoReal.toFixed(2) : '—'}</b><span>ciclos/semana · plano 4</span></div>
        <div className="cartao kpi"><small>Desvio da tendência</small><b><span className={`selo ${classeDesvio(r.desvioDias)}`} style={{ fontSize: 16 }}>{r.feitas ? txtDesvio(r.desvioDias) : 'Sem registros'}</span></b></div>
      </div>
      <div className="grade g2">
        <div className="cartao">
          <h3>Datas das paredes</h3>
          <table style={{ marginTop: 8 }}><tbody>
            <tr><td>1º ciclo (linha de base)</td><td><b>{fmt(r.linhaBase[0]?.data)}</b></td></tr>
            <tr><td>Término – linha de base</td><td>{fmt(r.fimBase)}</td></tr>
            <tr><td>Término – plano (4 ciclos/semana)</td><td><b>{fmt(r.fimPlano)}</b></td></tr>
            <tr><td>Término – tendência (ritmo real)</td><td><b style={{ color: 'var(--lar2)' }}>{fmt(r.fimTendencia)}</b></td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 16 }}>Liberação de módulos (pelo plano)</h3>
          <table style={{ marginTop: 8 }}><thead><tr><th>Módulo</th><th>Último uso</th><th>Livre a partir de</th></tr></thead><tbody>
            {r.liberacaoModulos.map(m => <tr key={m.modulo}><td>{m.modulo}</td><td>{fmt(m.ultimoUso)}</td><td><b>{fmt(m.livreEm)}</b> {m.livreEm >= hj && <span className="sub">({difDias(hj, m.livreEm)} dias)</span>}</td></tr>)}
          </tbody></table>
        </div>
        <div className="cartao">
          <h3>Próximas concretagens (plano)</h3>
          <table style={{ marginTop: 8 }}><tbody>
            {r.proximas.map(s => <tr key={s.idx}><td>{nomeDia(s.data)} {fmt(s.data)}</td><td>Bloco {s.bloco}</td><td>{s.pavimento ? `${s.pavimento}º pav. · ${s.ciclo}` : 'Platibanda'}</td><td>{s.aptos.join('/')} {s.platibandas > 0 && s.pavimento > 0 && <span className="chip on">+ platibanda</span>}</td></tr>)}
          </tbody></table>
        </div>
        <div className="cartao">
          <h3>Concreto</h3>
          <table style={{ marginTop: 8 }}><tbody>
            <tr><td>Previsto (registrado)</td><td>{volP.toFixed(1)} m³</td></tr>
            <tr><td>Realizado</td><td>{volR.toFixed(1)} m³</td></tr>
            <tr><td>Perda por vazamento</td><td>{vaz.toFixed(1)} m³ · {obra.concretagens.filter(c => c.vazamento).length} concretagens</td></tr>
            <tr><td>Nível laser</td><td>{obra.concretagens.filter(c => c.nivelLaser).length} de {obra.concretagens.length}</td></tr>
          </tbody></table>
        </div>
        <div className="cartao">
          <h3>Dias úteis sem concretagem</h3>
          {Object.keys(motivos).length === 0 ? <div className="vazio">Nenhum registrado</div> :
            <table style={{ marginTop: 8 }}><tbody>{Object.entries(motivos).map(([m, n]) => <tr key={m}><td>{m}</td><td>{n}</td></tr>)}</tbody></table>}
        </div>
      </div>
    </>
  );
}

/* ------------------------------ REGISTRO ------------------------------ */
function Registro({ obra }: { obra: Obra }) {
  const e = useEstado();
  const r = useResultado(obra.id)!;
  const cal = calDe(obra, e.feriados);
  const [data, setData] = useState(hoje());
  const [semConc, setSemConc] = useState(false);
  const feitos = useMemo(() => new Set(obra.concretagens.map(c => (c.soPlatibanda ? '' : chaveSlot(c.blocoId, c.pavimento, c.ciclo)))), [obra.concretagens]);
  const platFeitas = obra.concretagens.filter(c => c.soPlatibanda).length;
  const pendentes = [
    ...r.sequencia.filter(s => s.pavimento > 0 && !feitos.has(chaveSlot(s.blocoId, s.pavimento, s.ciclo))),
    ...r.sequencia.filter(s => s.pavimento === 0).slice(platFeitas),
  ];
  const [slotIdx, setSlotIdx] = useState<number | undefined>(pendentes[0]?.idx);
  const slot = r.sequencia.find(s => s.idx === slotIdx) ?? pendentes[0];
  const [f, setF] = useState({ volumePrev: '', volumeReal: '', horaInicio: '', horaFim: '', vazamento: false, vazamentoM3: '', nivelLaser: false, obs: '', platibanda: null as boolean | null, motivo: MOTIVOS[0] });
  const platChk = f.platibanda ?? (!!slot && slot.platibandas > 0);
  const up = (k: string, v: unknown) => setF(p => ({ ...p, [k]: v }));
  const naoPlanejado = !cal.util(data);
  const jaTemDia = obra.concretagens.some(c => c.data === data);

  const salvar = () => {
    if (semConc) {
      setEstado(s => { const o = s.obras.find(o => o.id === obra.id)!; o.semConcretagem = [...o.semConcretagem.filter(d => d.data !== data), { data, motivo: f.motivo, obs: f.obs || undefined }]; }, 'Dia sem concretagem registrado');
    } else if (slot) {
      setEstado(s => {
        const o = s.obras.find(o => o.id === obra.id)!;
        o.semConcretagem = o.semConcretagem.filter(d => d.data !== data);
        o.concretagens.push({
          id: uid(), data, blocoId: slot.blocoId, pavimento: slot.pavimento, ciclo: slot.ciclo, soPlatibanda: slot.pavimento === 0,
          platibanda: slot.pavimento === 0 ? true : platChk,
          volumePrev: Number(f.volumePrev) || undefined, volumeReal: Number(f.volumeReal) || undefined,
          horaInicio: f.horaInicio || undefined, horaFim: f.horaFim || undefined,
          vazamento: f.vazamento, vazamentoM3: f.vazamento ? Number(f.vazamentoM3) || 0 : undefined,
          nivelLaser: f.nivelLaser, obs: f.obs || undefined,
        });
      }, `Concretagem registrada: Bloco ${slot.bloco} ${slot.pavimento}º ${slot.ciclo}`);
      setSlotIdx(undefined);
    }
    setF(p => ({ ...p, volumePrev: '', volumeReal: '', horaInicio: '', horaFim: '', vazamento: false, vazamentoM3: '', obs: '', platibanda: null }));
  };
  const excluir = (id: string, d: string) => {
    if (!pode.editarRegistro(e.perfil, difDias(d, hoje()))) { avisar('Registros com mais de 30 dias: só o administrador pode alterar.'); return; }
    perguntar('Excluir este registro?').then(ok => ok && setEstado(s => { const o = s.obras.find(o => o.id === obra.id)!; o.concretagens = o.concretagens.filter(c => c.id !== id); }, 'Concretagem excluída'));
  };
  const excluirSem = (d: string) => {
    if (!pode.editarRegistro(e.perfil, difDias(d, hoje()))) { avisar('Registros com mais de 30 dias: só o administrador pode alterar.'); return; }
    setEstado(s => { const o = s.obras.find(o => o.id === obra.id)!; o.semConcretagem = o.semConcretagem.filter(x => x.data !== d); }, 'Dia sem concretagem excluído');
  };
  const limite = difDias(data, hoje()) > 30 && !pode.editarRegistro(e.perfil, 31);

  return (
    <div className="grade g2">
      <div className="cartao">
        <h2>Registrar</h2>
        <div className="campo" style={{ marginTop: 12 }}><label>Data</label><input type="date" value={data} max={hoje()} onChange={ev => setData(ev.target.value)} /></div>
        {limite && <div className="aviso" style={{ marginBottom: 10 }}>Data com mais de 30 dias: só o administrador pode lançar.</div>}
        <div className="linha-chk"><input id="sc" type="checkbox" checked={semConc} onChange={ev => setSemConc(ev.target.checked)} /><label htmlFor="sc">Não houve concretagem neste dia útil</label></div>
        {semConc ? (
          <>
            <div className="campo"><label>Motivo</label><select value={f.motivo} onChange={ev => up('motivo', ev.target.value)}>{MOTIVOS.map(m => <option key={m}>{m}</option>)}</select></div>
            <div className="campo"><label>Observação</label><textarea rows={2} value={f.obs} onChange={ev => up('obs', ev.target.value)} /></div>
          </>
        ) : pendentes.length === 0 ? <div className="vazio">Todas as concretagens foram registradas.</div> : (
          <>
            {naoPlanejado && <div className="aviso" style={{ marginBottom: 10 }}>{diaSemana(data) === 6 ? 'Sábado' : 'Dia não planejado (feriado/recesso)'}: a concretagem conta como realizada e adianta o cronograma.</div>}
            {jaTemDia && <div className="aviso" style={{ marginBottom: 10 }}>Já existe concretagem registrada nesta data.</div>}
            <div className="campo"><label>Ciclo concretado (sugestão: próximo do plano)</label>
              <select value={slot?.idx} onChange={ev => { const s = r.sequencia.find(x => x.idx === Number(ev.target.value)); setSlotIdx(Number(ev.target.value)); up('platibanda', null); void s; }}>
                {pendentes.slice(0, 40).map(s => <option key={s.idx} value={s.idx}>Bloco {s.bloco} · {s.pavimento ? `${s.pavimento}º pav. · ${s.ciclo} (${s.aptos.join('/')})` : 'Platibanda (dia próprio)'}</option>)}
              </select>
            </div>
            {slot && slot.pavimento > 0 && <div className="linha-chk"><input id="pl" type="checkbox" checked={platChk} onChange={ev => up('platibanda', ev.target.checked)} /><label htmlFor="pl">Platibanda junto {slot.platibandas > 0 && <span className="chip on">prevista hoje</span>}</label></div>}
            <div className="grade g2" style={{ gap: 10 }}>
              <div className="campo"><label>Volume previsto (m³)</label><input inputMode="decimal" value={f.volumePrev} onChange={ev => up('volumePrev', ev.target.value)} /></div>
              <div className="campo"><label>Volume realizado (m³)</label><input inputMode="decimal" value={f.volumeReal} onChange={ev => up('volumeReal', ev.target.value)} /></div>
              <div className="campo"><label>Início</label><input type="time" value={f.horaInicio} onChange={ev => up('horaInicio', ev.target.value)} /></div>
              <div className="campo"><label>Fim</label><input type="time" value={f.horaFim} onChange={ev => up('horaFim', ev.target.value)} /></div>
            </div>
            <div className="linha-chk"><input id="vz" type="checkbox" checked={f.vazamento} onChange={ev => up('vazamento', ev.target.checked)} /><label htmlFor="vz">Houve vazamento?</label></div>
            {f.vazamento && <div className="campo"><label>Volume aproximado do vazamento (m³)</label><input inputMode="decimal" value={f.vazamentoM3} onChange={ev => up('vazamentoM3', ev.target.value)} /></div>}
            <div className="linha-chk"><input id="nl" type="checkbox" checked={f.nivelLaser} onChange={ev => up('nivelLaser', ev.target.checked)} /><label htmlFor="nl">Foi utilizado nível laser no nivelamento?</label></div>
            <div className="campo"><label>Observações</label><textarea rows={2} value={f.obs} onChange={ev => up('obs', ev.target.value)} /></div>
          </>
        )}
        <button className="btn pri" style={{ width: '100%' }} disabled={limite || (!semConc && !slot)} onClick={salvar}>Salvar registro</button>
      </div>

      <div className="cartao">
        <h2>Registros</h2>
        {obra.concretagens.length + obra.semConcretagem.length === 0 && <div className="vazio">Nenhum registro ainda.</div>}
        <table style={{ marginTop: 8 }}><tbody>
          {[...obra.concretagens.map(c => ({ d: c.data, c })), ...obra.semConcretagem.map(s => ({ d: s.data, s }))].sort((a, b) => b.d.localeCompare(a.d)).map((x, i) => (
            <tr key={i}>
              <td style={{ whiteSpace: 'nowrap' }}>{nomeDia(x.d)} {fmt(x.d)}</td>
              {'c' in x && x.c ? <>
                <td>Bloco {obra.blocos.find(b => b.id === x.c!.blocoId)?.nome} · {x.c.soPlatibanda ? 'Platibanda' : `${x.c.pavimento}º · ${x.c.ciclo}`}
                  {x.c.platibanda && !x.c.soPlatibanda && <span className="chip on">+plat.</span>}{x.c.vazamento && <span className="chip">vazou {x.c.vazamentoM3} m³</span>}{x.c.nivelLaser && <span className="chip">laser</span>}</td>
                <td><button className="btn peq perigo" onClick={() => excluir(x.c!.id, x.d)}>Excluir</button></td>
              </> : <>
                <td><span className="selo alerta">Sem concretagem</span> {'s' in x && x.s?.motivo}</td>
                <td><button className="btn peq perigo" onClick={() => excluirSem(x.d)}>Excluir</button></td>
              </>}
            </tr>
          ))}
        </tbody></table>
      </div>
    </div>
  );
}

/* ------------------------------ CHAMADA ------------------------------ */
function ChamadaTela({ obra }: { obra: Obra }) {
  const e = useEstado();
  const [data, setData] = useState(hoje());
  const [novo, setNovo] = useState<Record<string, { nome: string; funcao: 'oficial' | 'ajudante' }>>({});
  const empDe = (g: Grupo) => (g === 'eletrica' ? obra.empreiteiroEletricaId ?? obra.empreiteiroParedeId : g === 'hidraulica' ? obra.empreiteiroHidraulicaId ?? obra.empreiteiroParedeId : obra.empreiteiroParedeId);
  const presente = (g: Grupo, fid: string) => obra.chamada.some(c => c.data === data && c.grupo === g && c.funcionarioId === fid);
  const marcar = (g: Grupo, fid: string, v: boolean) => setEstado(s => {
    const o = s.obras.find(o => o.id === obra.id)!;
    o.chamada = o.chamada.filter(c => !(c.data === data && c.grupo === g && c.funcionarioId === fid));
    if (v) o.chamada.push({ data, grupo: g, funcionarioId: fid });
  });
  const adicionar = (g: Grupo, empId: string) => {
    const n = novo[g]; if (!n?.nome) return;
    const id = uid();
    setEstado(s => { s.funcionarios.push({ id, empreiteiroId: empId, nome: n.nome, funcao: n.funcao, ativo: true }); const o = s.obras.find(o => o.id === obra.id)!; o.chamada.push({ data, grupo: g, funcionarioId: id }); }, 'Funcionário adicionado');
    setNovo(p => ({ ...p, [g]: { nome: '', funcao: n.funcao } }));
  };
  // resumo dos últimos 10 registros de chamada
  const dias = [...new Set(obra.chamada.map(c => c.data))].sort().reverse().slice(0, 10);
  const conta = (d: string, g: Grupo, fn: 'oficial' | 'ajudante') => obra.chamada.filter(c => c.data === d && c.grupo === g && e.funcionarios.find(f => f.id === c.funcionarioId)?.funcao === fn).length;

  return (
    <>
      <div className="cartao" style={{ marginBottom: 14, display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 180 }}><label>Data da chamada</label><input type="date" value={data} max={hoje()} onChange={ev => setData(ev.target.value)} /></div>
        <div className="sub">Marque quem está presente em cada grupo. O app conta oficiais e ajudantes.</div>
      </div>
      <div className="grade g2">
        {GRUPOS.map(g => {
          const empId = empDe(g.id);
          const emp = e.empreiteiros.find(x => x.id === empId);
          const funcs = e.funcionarios.filter(f => f.empreiteiroId === empId && f.ativo);
          const of = funcs.filter(f => f.funcao === 'oficial' && presente(g.id, f.id)).length;
          const aj = funcs.filter(f => f.funcao === 'ajudante' && presente(g.id, f.id)).length;
          return (
            <div key={g.id} className="cartao">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>{g.nome}</h2><span className="selo lar">{of} of. · {aj} aj.</span></div>
              <div className="sub">{emp ? emp.nome : 'Defina o empreiteiro na Configuração da obra'}</div>
              {emp && <>
                <div style={{ marginTop: 8 }}>{funcs.map(f => (
                  <div key={f.id} className="linha-chk"><input id={g.id + f.id} type="checkbox" checked={presente(g.id, f.id)} onChange={ev => marcar(g.id, f.id, ev.target.checked)} /><label htmlFor={g.id + f.id}>{f.nome} <span className="sub">· {f.funcao}</span></label></div>
                ))}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <input placeholder="Novo funcionário" value={novo[g.id]?.nome ?? ''} onChange={ev => setNovo(p => ({ ...p, [g.id]: { nome: ev.target.value, funcao: p[g.id]?.funcao ?? 'oficial' } }))} />
                  <select style={{ width: 120 }} value={novo[g.id]?.funcao ?? 'oficial'} onChange={ev => setNovo(p => ({ ...p, [g.id]: { nome: p[g.id]?.nome ?? '', funcao: ev.target.value as 'oficial' | 'ajudante' } }))}><option value="oficial">Oficial</option><option value="ajudante">Ajudante</option></select>
                  <button className="btn" onClick={() => adicionar(g.id, emp.id)}>+</button>
                </div>
              </>}
            </div>
          );
        })}
      </div>
      <h2 style={{ margin: '20px 0 10px' }}>Equipe por grupo (últimos dias)</h2>
      <div className="cartao" style={{ overflowX: 'auto' }}>
        {dias.length === 0 ? <div className="vazio">Sem chamadas registradas.</div> :
          <table><thead><tr><th>Data</th>{GRUPOS.map(g => <th key={g.id}>{g.nome}</th>)}</tr></thead>
            <tbody>{dias.map(d => <tr key={d}><td>{nomeDia(d)} {fmt(d)}</td>{GRUPOS.map(g => <td key={g.id}>{conta(d, g.id, 'oficial')} of. · {conta(d, g.id, 'ajudante')} aj.</td>)}</tr>)}</tbody></table>}
      </div>
    </>
  );
}

/* ------------------------------ PLANO SEMANAL ------------------------------ */
function PlanoSemanal({ obra }: { obra: Obra }) {
  const r = useResultado(obra.id)!;
  const [modo, setModo] = useState<'plano' | 'tendencia' | 'linhaBase'>('plano');
  const lista = r[modo];
  const feitas = new Set(r.plano.slice(0, r.feitas).map(s => s.idx));
  return (
    <>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {([['plano', 'Plano (4 ciclos/sem.)'], ['tendencia', 'Tendência (ritmo real)'], ['linhaBase', 'Linha de base']] as const).map(([k, n]) =>
          <button key={k} className={`btn peq ${modo === k ? 'pri' : ''}`} onClick={() => setModo(k)}>{n}</button>)}
        <span className="sub" style={{ alignSelf: 'center' }}>Término: <b>{fmt(lista.at(-1)?.data)}</b></span>
      </div>
      <div className="cartao">
        {porSemana(lista).map(([seg, itens]) => (
          <div key={seg} className="semana">
            <div><b>{fmt(seg).slice(0, 5)}</b> <span className="sub">· {itens.length} ciclo{itens.length > 1 ? 's' : ''}</span></div>
            <div className="dias">{itens.map(s => (
              <span key={s.idx} className={`dia ${feitas.has(s.idx) && modo !== 'linhaBase' ? 'feito' : ''}`}>
                {nomeDia(s.data)} · <b>{s.bloco}</b> {s.pavimento ? `${s.pavimento}º ${s.ciclo}` : 'Platibanda'}{s.platibandas > 0 && s.pavimento > 0 ? ' +P' : ''}
              </span>
            ))}</div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------ CONFIGURAÇÃO ------------------------------ */
const EXTRAS = ['Escada', 'Corredor', 'Hall/elevador'];
function Config({ obra }: { obra: Obra }) {
  const e = useEstado();
  const admin = pode.cadastrarObra(e.perfil);
  const iniciou = obra.concretagens.length > 0;
  const set = (fn: (o: Obra) => void, acao = 'Configuração da obra alterada') => setEstado(s => fn(s.obras.find(o => o.id === obra.id)!), acao);
  const setB = (bid: string, fn: (b: Bloco) => void) => set(o => fn(o.blocos.find(b => b.id === bid)!));
  const emps = (serv: string) => e.empreiteiros.filter(x => x.servicos.includes(serv));
  const dis = !admin;

  return (
    <>
      {!admin && <div className="aviso" style={{ marginBottom: 12 }}>Somente o administrador altera a configuração da obra.</div>}
      <div className="cartao" style={{ marginBottom: 14 }}>
        <h2>Dados da obra</h2>
        <div className="grade g3" style={{ marginTop: 12, gap: 10 }}>
          <div><label>Código HCS</label><input disabled={dis} value={obra.codigoHcs} onChange={ev => set(o => { o.codigoHcs = ev.target.value; })} /></div>
          <div><label>Nome</label><input disabled={dis} value={obra.nome} onChange={ev => set(o => { o.nome = ev.target.value; })} /></div>
          <div><label>Tipologia</label><input disabled={dis} value={obra.tipologia ?? ''} onChange={ev => set(o => { o.tipologia = ev.target.value; })} /></div>
          <div><label>Cidade (feriados municipais)</label><input disabled={dis} value={obra.cidade} onChange={ev => set(o => { o.cidade = ev.target.value; })} /></div>
          <div><label>UF</label><input disabled={dis} value={obra.uf} maxLength={2} onChange={ev => set(o => { o.uf = ev.target.value.toUpperCase(); })} /></div>
          <div><label>Endereço</label><input disabled={dis} value={obra.endereco ?? ''} onChange={ev => set(o => { o.endereco = ev.target.value; })} /></div>
          <div><label>Jogo de forma</label><select disabled={dis} value={obra.jogoId ?? ''} onChange={ev => set(o => { o.jogoId = ev.target.value || undefined; })}><option value="">—</option>{e.jogos.map(j => <option key={j.id} value={j.id}>{j.nome} · {j.tipologia}</option>)}</select></div>
          <div><label>Ordem no jogo</label><input disabled={dis} type="number" value={obra.ordemNoJogo ?? ''} onChange={ev => set(o => { o.ordemNoJogo = Number(ev.target.value) || undefined; })} /></div>
          <div><label>Início da obra</label><input disabled={dis || iniciou} type="date" value={obra.dataInicioObra ?? ''} onChange={ev => set(o => { o.dataInicioObra = ev.target.value || undefined; })} /></div>
          <div><label>Início da forma (1º ciclo)</label><input disabled={dis || iniciou} type="date" value={obra.dataInicioForma ?? obra.manual?.inicioForma ?? ''} onChange={ev => set(o => { o.dataInicioForma = ev.target.value || undefined; })} /></div>
          <div><label>Modo de execução</label><select disabled={dis} value={obra.modo} onChange={ev => set(o => { o.modo = ev.target.value as Obra['modo']; })}><option value="pavimento_completo">Pavimento completo</option><option value="meia_torre">Meia torre (fases)</option></select></div>
          <div><label>Curva de aprendizagem inicial</label><select disabled={dis} value={obra.curva} onChange={ev => set(o => { o.curva = ev.target.value as Obra['curva']; })}><option value="novo">Empreiteiro/equipe nova (2-3-4)</option><option value="transicao">Mesmo empreiteiro de outra obra (3-4)</option></select></div>
          <div><label>Empreiteiro de parede de concreto</label><select disabled={dis} value={obra.empreiteiroParedeId ?? ''} onChange={ev => set(o => { o.empreiteiroParedeId = ev.target.value || undefined; })}><option value="">—</option>{emps('parede').map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
          <div><label>Empreiteiro de elétrica (opcional)</label><select disabled={dis} value={obra.empreiteiroEletricaId ?? ''} onChange={ev => set(o => { o.empreiteiroEletricaId = ev.target.value || undefined; })}><option value="">Mesmo da parede</option>{emps('eletrica').map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
          <div><label>Empreiteiro de hidráulica (opcional)</label><select disabled={dis} value={obra.empreiteiroHidraulicaId ?? ''} onChange={ev => set(o => { o.empreiteiroHidraulicaId = ev.target.value || undefined; })}><option value="">Mesmo da parede</option>{emps('hidraulica').map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
        </div>
        {obra.manual && <div className="sub" style={{ marginTop: 10 }}>Esta obra usa datas aproximadas ({fmt(obra.manual.inicioForma)} → {fmt(obra.manual.fimForma)}) até o cadastro de blocos e ciclos ficar completo.</div>}
      </div>

      <div className="topo" style={{ marginTop: 6 }}>
        <div><h2>Blocos e ciclos</h2><div className="sub">Ordem = ordem de ataque. Aptos: finais separados por vírgula (ex.: 1,2 → 101/102 no térreo, 201/202 no 2º).{obra.modo === 'meia_torre' ? ' Fase: em qual metade da torre o ciclo é executado.' : ''}</div></div>
        {admin && <button className="btn pri" onClick={() => set(o => { o.blocos.push({ id: 'b' + uid(), nome: String.fromCharCode(65 + o.blocos.length), pavimentos: 10, aptosPorPav: 8, platibandas: 0, ordem: o.blocos.length + 1, ciclos: [] }); }, 'Bloco adicionado')}>+ Bloco</button>}
      </div>
      {obra.blocos.length === 0 && <div className="cartao vazio">Nenhum bloco cadastrado.</div>}
      <div className="grade" style={{ gap: 14 }}>
        {[...obra.blocos].sort((a, b) => a.ordem - b.ordem).map(b => (
          <div key={b.id} className="cartao">
            <div className="grade g4" style={{ gap: 10 }}>
              <div><label>Bloco</label><input disabled={dis} value={b.nome} onChange={ev => setB(b.id, x => { x.nome = ev.target.value; })} /></div>
              <div><label>Ordem de ataque</label><input disabled={dis} type="number" value={b.ordem} onChange={ev => setB(b.id, x => { x.ordem = Number(ev.target.value); })} /></div>
              <div><label>Pavimentos (com térreo)</label><input disabled={dis} type="number" value={b.pavimentos} onChange={ev => setB(b.id, x => { x.pavimentos = Number(ev.target.value); })} /></div>
              <div><label>Concretagens de platibanda</label><input disabled={dis} type="number" value={b.platibandas} onChange={ev => setB(b.id, x => { x.platibandas = Number(ev.target.value); })} /></div>
            </div>
            <table style={{ marginTop: 12 }}>
              <thead><tr><th>Ciclo</th><th>Ordem</th><th>Aptos (finais)</th><th>Elementos</th>{obra.modo === 'meia_torre' && <th>Fase</th>}<th /></tr></thead>
              <tbody>
                {[...b.ciclos].sort((x, y) => x.ordem - y.ordem).map(c => {
                  const setC = (fn: (cc: typeof c) => void) => setB(b.id, x => fn(x.ciclos.find(cc => cc.codigo === c.codigo)!));
                  return (
                    <tr key={c.codigo}>
                      <td><input disabled={dis} value={c.codigo} style={{ width: 70 }} onChange={ev => setC(cc => { cc.codigo = ev.target.value; })} /></td>
                      <td><input disabled={dis} type="number" value={c.ordem} style={{ width: 60 }} onChange={ev => setC(cc => { cc.ordem = Number(ev.target.value); })} /></td>
                      <td><input disabled={dis} defaultValue={c.finais.join(',')} style={{ width: 110 }} onBlur={ev => setC(cc => { cc.finais = ev.target.value.split(',').map(n => Number(n.trim())).filter(Boolean); })} /></td>
                      <td>{EXTRAS.map(x => <span key={x} className={`chip ${c.extras.includes(x) ? 'on' : ''}`} style={{ cursor: dis ? 'default' : 'pointer' }} onClick={() => !dis && setC(cc => { cc.extras = cc.extras.includes(x) ? cc.extras.filter(y => y !== x) : [...cc.extras, x]; })}>{x}</span>)}</td>
                      {obra.modo === 'meia_torre' && <td><select disabled={dis} value={c.fase} style={{ width: 70 }} onChange={ev => setC(cc => { cc.fase = Number(ev.target.value) as 1 | 2; })}><option value={1}>1</option><option value={2}>2</option></select></td>}
                      <td>{admin && <button className="btn peq perigo" onClick={() => setB(b.id, x => { x.ciclos = x.ciclos.filter(cc => cc.codigo !== c.codigo); })}>×</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {admin && <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="btn peq" onClick={() => setB(b.id, x => { const n = x.ciclos.length + 1; x.ciclos.push({ codigo: `${x.nome}${n}`, ordem: n, finais: [], extras: [], fase: 1 }); })}>+ Ciclo</button>
              <button className="btn peq perigo" onClick={() => perguntar(`Remover o bloco ${b.nome}?`).then(ok => ok && set(o => { o.blocos = o.blocos.filter(x => x.id !== b.id); }, 'Bloco removido'))}>Remover bloco</button>
            </div>}
          </div>
        ))}
      </div>
    </>
  );
}
