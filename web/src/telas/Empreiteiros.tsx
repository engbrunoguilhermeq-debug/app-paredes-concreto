import { useState } from 'react';
import type React from 'react';
import { useEstado, setEstado, uid, avisar } from '../store';

export const fmtTel = (t: string) => {
  const d = t.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return t;
};
const COR_SERV: Record<string, React.CSSProperties> = {
  eletrica: { background: '#3a3110', color: '#f5c542' },
  hidraulica: { background: '#10263f', color: '#5aa9f5' },
};

const SERV = [['parede', 'Parede de concreto'], ['eletrica', 'Elétrica'], ['hidraulica', 'Hidráulica']] as const;

export default function Empreiteiros({ sub }: { sub: 'cadastro' | 'lista' }) {
  const e = useEstado();
  const [n, setN] = useState({ nome: '', telefone: '', servicos: ['parede'] as string[] });
  const salvar = () => {
    if (!n.nome || !n.telefone) { avisar('Informe nome e telefone.'); return; }
    setEstado(s => { s.empreiteiros.push({ id: uid(), ...n }); }, 'Empreiteiro cadastrado');
    setN({ nome: '', telefone: '', servicos: ['parede'] });
    void avisar(`Empreiteiro ${n.nome} cadastrado. Veja em Empreiteiros → Cadastrados.`);
  };
  return (
    <>
      <div className="topo"><div><h1>Empreiteiros · {sub === 'cadastro' ? 'Cadastro' : 'Cadastrados'}</h1><div className="sub">Cadastro mínimo: nome e telefone. Ranking e orçamentos entram na Etapa 4.</div></div></div>
      <div className="grade" style={{ maxWidth: 820 }}>
        {sub === 'cadastro' && (
        <div className="cartao">
          <h2>Novo empreiteiro</h2>
          <div className="campo" style={{ marginTop: 12 }}><label>Nome</label><input value={n.nome} onChange={ev => setN({ ...n, nome: ev.target.value })} /></div>
          <div className="campo"><label>Telefone / WhatsApp</label><input inputMode="tel" value={n.telefone} placeholder="(41) 99999-9999" onChange={ev => setN({ ...n, telefone: ev.target.value })} onBlur={() => setN(v => ({ ...v, telefone: fmtTel(v.telefone) }))} /></div>
          <label>Serviços</label>
          {SERV.map(([k, nome]) => (
            <div key={k} className="linha-chk"><input id={'s' + k} type="checkbox" checked={n.servicos.includes(k)} onChange={ev => setN({ ...n, servicos: ev.target.checked ? [...n.servicos, k] : n.servicos.filter(x => x !== k) })} /><label htmlFor={'s' + k}>{nome}</label></div>
          ))}
          <button className="btn pri" style={{ marginTop: 10, width: '100%' }} onClick={salvar}>Salvar</button>
        </div>
        )}
        {sub === 'lista' && (
        <div className="cartao">
          <h2>Cadastrados</h2>
          {e.empreiteiros.length === 0 ? <div className="vazio">Nenhum empreiteiro.</div> :
            <table style={{ marginTop: 8 }}><thead><tr><th>Nome</th><th>Telefone</th><th>Serviços</th><th>Funcionários</th></tr></thead>
              <tbody>{e.empreiteiros.map(x => (
                <tr key={x.id}><td><b>{x.nome}</b></td><td style={{ whiteSpace: 'nowrap' }}>{fmtTel(x.telefone)}</td><td>{x.servicos.map(s => <span key={s} className="chip" style={COR_SERV[s]}>{SERV.find(v => v[0] === s)?.[1]}</span>)}</td><td>{e.funcionarios.filter(f => f.empreiteiroId === x.id).length}</td></tr>
              ))}</tbody></table>}
        </div>
        )}
      </div>
    </>
  );
}
