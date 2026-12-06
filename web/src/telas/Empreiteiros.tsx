import { useState } from 'react';
import { useEstado, setEstado, uid, avisar } from '../store';

const SERV = [['parede', 'Parede de concreto'], ['eletrica', 'Elétrica'], ['hidraulica', 'Hidráulica']] as const;

export default function Empreiteiros() {
  const e = useEstado();
  const [n, setN] = useState({ nome: '', telefone: '', servicos: ['parede'] as string[] });
  const salvar = () => {
    if (!n.nome || !n.telefone) { avisar('Informe nome e telefone.'); return; }
    setEstado(s => { s.empreiteiros.push({ id: uid(), ...n }); }, 'Empreiteiro cadastrado');
    setN({ nome: '', telefone: '', servicos: ['parede'] });
  };
  return (
    <>
      <div className="topo"><div><h1>Empreiteiros</h1><div className="sub">Cadastro mínimo: nome e telefone. Ranking e orçamentos entram na Etapa 4.</div></div></div>
      <div className="grade g2">
        <div className="cartao">
          <h2>Novo empreiteiro</h2>
          <div className="campo" style={{ marginTop: 12 }}><label>Nome</label><input value={n.nome} onChange={ev => setN({ ...n, nome: ev.target.value })} /></div>
          <div className="campo"><label>Telefone / WhatsApp</label><input inputMode="tel" value={n.telefone} onChange={ev => setN({ ...n, telefone: ev.target.value })} /></div>
          <label>Serviços</label>
          {SERV.map(([k, nome]) => (
            <div key={k} className="linha-chk"><input id={'s' + k} type="checkbox" checked={n.servicos.includes(k)} onChange={ev => setN({ ...n, servicos: ev.target.checked ? [...n.servicos, k] : n.servicos.filter(x => x !== k) })} /><label htmlFor={'s' + k}>{nome}</label></div>
          ))}
          <button className="btn pri" style={{ marginTop: 10, width: '100%' }} onClick={salvar}>Salvar</button>
        </div>
        <div className="cartao">
          <h2>Cadastrados</h2>
          {e.empreiteiros.length === 0 ? <div className="vazio">Nenhum empreiteiro.</div> :
            <table style={{ marginTop: 8 }}><thead><tr><th>Nome</th><th>Telefone</th><th>Serviços</th><th>Funcionários</th></tr></thead>
              <tbody>{e.empreiteiros.map(x => (
                <tr key={x.id}><td><b>{x.nome}</b></td><td>{x.telefone}</td><td>{x.servicos.map(s => <span key={s} className="chip">{SERV.find(v => v[0] === s)?.[1]}</span>)}</td><td>{e.funcionarios.filter(f => f.empreiteiroId === x.id).length}</td></tr>
              ))}</tbody></table>}
        </div>
      </div>
    </>
  );
}
