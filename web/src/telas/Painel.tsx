import { useMemo } from 'react';
import type { Rota } from '../App';
import { useEstado, obrasVisiveis } from '../store';
import { calDe, temCadastro, classeDesvio, txtDesvio, useCronograma } from '../calculo';
import { calcularObra, nomeDia } from '../engine/plano';
import { fmt, hoje, difDias } from '../engine/calendario';

export default function Painel({ ir }: { ir: (r: Rota) => void }) {
  const e = useEstado();
  const hj = hoje();
  const cron = useCronograma();
  const ativas = useMemo(() => obrasVisiveis(e).filter(temCadastro).map(o => ({ o, r: calcularObra(o, calDe(o, e.feriados), hj) })), [e.obras, e.feriados, hj]);
  const vis = new Set(obrasVisiveis(e).map(o => o.id));
  const conflitos = cron.flatMap(j => j.barras.filter(b => b.conflitoDias > 0 && vis.has(b.obra.id)).map(b => ({ jogo: j.jogo.nome, b })));
  const ano = hj.slice(0, 4);
  const aptosAno = ativas.reduce((s, { r }) => s + r.plano.slice(0, r.feitas).filter(x => x.data.startsWith(ano)).reduce((a, x) => a + x.aptos.length, 0), 0);

  return (
    <>
      <div className="topo"><div><h1>Painel</h1><div className="sub">{fmt(hj)} · {nomeDia(hj)}</div></div></div>

      <div className="grade g4" style={{ marginBottom: 14 }}>
        <div className="cartao kpi"><small>Obras com cadastro completo</small><b>{ativas.length}</b><span>de {e.obras.length} no cronograma</span></div>
        <div className="cartao kpi"><small>Jogos de forma</small><b>{e.jogos.length}</b><span>{e.jogos.filter(j => j.nome.includes('negocia')).length} em negociação</span></div>
        <div className="cartao kpi"><small>Apartamentos concretados em {ano}</small><b>{aptosAno}</b><span>pelos registros</span></div>
        <div className="cartao kpi"><small>Conflitos de forma</small><b style={{ color: conflitos.length ? 'var(--erro)' : undefined }}>{conflitos.length}</b><span>obras empurradas</span></div>
      </div>

      <h2 style={{ margin: '18px 0 10px' }}>Obras em acompanhamento</h2>
      {ativas.length === 0 && <div className="cartao vazio">Nenhuma obra com cadastro completo.</div>}
      <div className="grade g2">
        {ativas.map(({ o, r }) => {
          const pct = r.total ? Math.round((r.feitas / r.total) * 100) : 0;
          const hojePlan = r.plano.find(s => s.data === hj);
          return (
            <div key={o.id} className="cartao" style={{ cursor: 'pointer' }} onClick={() => ir({ tela: 'obra', obraId: o.id })}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div><h2>{o.nome}</h2><div className="sub">Cód. {o.codigoHcs} · {e.jogos.find(j => j.id === o.jogoId)?.nome ?? 'sem jogo'}</div></div>
                <span className={`selo ${classeDesvio(r.desvioDias)}`}>{r.feitas ? txtDesvio(r.desvioDias) : 'Sem registros'}</span>
              </div>
              <div style={{ margin: '14px 0 6px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{r.feitas} de {r.total} concretagens</span><b>{pct}%</b>
              </div>
              <div className="barra"><i style={{ width: `${pct}%` }} /></div>
              <div className="grade g3" style={{ marginTop: 14, gap: 8 }}>
                <div className="kpi"><small>Término plano</small><b style={{ fontSize: 16 }}>{fmt(r.fimPlano)}</b></div>
                <div className="kpi"><small>Término tendência</small><b style={{ fontSize: 16 }}>{fmt(r.fimTendencia)}</b></div>
                <div className="kpi"><small>Ritmo real</small><b style={{ fontSize: 16 }}>{r.ritmoReal ? `${r.ritmoReal.toFixed(1)}/sem` : '—'}</b></div>
              </div>
              <div className="sub" style={{ marginTop: 10 }}>
                {hojePlan ? <>Hoje: <b style={{ color: 'var(--lar2)' }}>Bloco {hojePlan.bloco} · {hojePlan.pavimento ? `${hojePlan.pavimento}º pav. · ${hojePlan.ciclo}` : 'Platibanda'}</b></>
                  : r.proximas[0] ? <>Próxima: Bloco {r.proximas[0].bloco} · {r.proximas[0].pavimento}º pav. · {r.proximas[0].ciclo} em {fmt(r.proximas[0].data)}</> : null}
              </div>
              {r.liberacaoModulos.filter(m => m.livreEm >= hj && difDias(hj, m.livreEm) <= 30).map(m => (
                <div key={m.modulo} className="aviso" style={{ marginTop: 10 }}>Módulo {m.modulo} livre em {fmt(m.livreEm)} ({difDias(hj, m.livreEm)} dias)</div>
              ))}
            </div>
          );
        })}
      </div>

      {conflitos.length > 0 && (
        <>
          <h2 style={{ margin: '22px 0 10px' }}>Conflitos no cronograma de formas</h2>
          <div className="cartao">
            <table><thead><tr><th>Jogo</th><th>Obra</th><th>Início desejado</th><th>Início possível</th><th>Diferença</th></tr></thead>
              <tbody>{conflitos.map(({ jogo, b }) => (
                <tr key={b.obra.id} className="clicavel" onClick={() => ir({ tela: 'cronograma' })}>
                  <td>{jogo}</td><td>{b.obra.nome}</td><td>{fmt(b.desejado)}</td><td>{fmt(b.inicio)}</td><td><span className="selo erro">+{b.conflitoDias} d</span></td>
                </tr>))}
              </tbody></table>
          </div>
        </>
      )}
    </>
  );
}
