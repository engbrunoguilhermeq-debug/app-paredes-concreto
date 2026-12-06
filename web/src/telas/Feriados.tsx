import { useState } from 'react';
import { useEstado, setEstado, pode } from '../store';
import { fmt, diaSemana } from '../engine/calendario';
import { nomeDia } from '../engine/plano';

export default function Feriados({ sub }: { sub: 'calendario' | 'cadastro' }) {
  const e = useEstado();
  const [ano, setAno] = useState(new Date().getFullYear() + 1);
  const [n, setN] = useState({ data: '', nome: '', cidade: 'Curitiba' });
  const admin = pode.cadastrarObra(e.perfil);
  const lista = e.feriados.filter(f => f.data.startsWith(String(ano))).sort((a, b) => a.data.localeCompare(b.data));
  return (
    <>
      <div className="topo"><div><h1>Feriados · {sub === 'calendario' ? 'Calendário' : 'Cadastrar feriado'}</h1><div className="sub">Nunca planejados. Recesso fixo de 20/12 a 10/01. Sábados não entram no plano.</div></div></div>
      <div className="grade" style={{ maxWidth: 820 }}>
        {sub === 'calendario' && (
        <div className="cartao">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <button className="btn peq" onClick={() => setAno(ano - 1)}>‹</button><b>{ano}</b><button className="btn peq" onClick={() => setAno(ano + 1)}>›</button>
          </div>
          <table><tbody>{lista.map(f => (
            <tr key={f.data + f.nome}><td style={{ whiteSpace: 'nowrap' }}>{nomeDia(f.data)} {fmt(f.data)}</td><td>{f.nome}</td>
              <td><span className={`selo ${f.escopo === 'municipal' ? 'lar' : ''}`}>{f.escopo === 'municipal' ? f.cidade : f.escopo === 'estadual' ? f.uf : 'Nacional'}</span>{[0, 6].includes(diaSemana(f.data)) && <span className="sub"> fim de semana</span>}</td>
              <td>{admin && <button className="btn peq perigo" onClick={() => setEstado(s => { s.feriados = s.feriados.filter(x => !(x.data === f.data && x.nome === f.nome)); }, 'Feriado removido')}>×</button>}</td></tr>
          ))}</tbody></table>
        </div>
        )}
        {sub === 'cadastro' && (
        <div className="cartao">
          <h2>Feriado municipal</h2>
          <div className="sub">Cadastre o aniversário e os feriados das cidades das obras (Curitiba já vem cadastrada).</div>
          <div className="campo" style={{ marginTop: 12 }}><label>Data</label><input type="date" value={n.data} onChange={ev => setN({ ...n, data: ev.target.value })} /></div>
          <div className="campo"><label>Nome</label><input value={n.nome} onChange={ev => setN({ ...n, nome: ev.target.value })} /></div>
          <div className="campo"><label>Cidade (igual ao cadastro da obra)</label><input value={n.cidade} onChange={ev => setN({ ...n, cidade: ev.target.value })} /></div>
          <button className="btn pri" disabled={!admin || !n.data || !n.nome} style={{ width: '100%' }} onClick={() => { setEstado(s => { s.feriados.push({ data: n.data, nome: n.nome, escopo: 'municipal', cidade: n.cidade, uf: 'PR' }); }, 'Feriado cadastrado'); setN({ ...n, data: '', nome: '' }); }}>Adicionar</button>
        </div>
        )}
      </div>
    </>
  );
}
