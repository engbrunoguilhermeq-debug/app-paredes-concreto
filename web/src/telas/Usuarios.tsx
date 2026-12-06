import { useEffect, useState } from 'react';
import { supa } from '../supa';
import { useEstado, PERFIS, nomePerfil, avisar, type Usuario, type Perfil } from '../store';

export default function Usuarios({ sub }: { sub: 'cadastro' | 'lista' }) {
  const e = useEstado();
  const [lista, setLista] = useState<Usuario[]>([]);
  const [n, setN] = useState({ email: '', nome: '', perfil: 'estagiario' as Perfil, obras: [] as string[] });
  const [erro, setErro] = useState('');
  const carregar = async () => { const { data, error } = await supa.from('usuarios_app').select('*').order('nome'); if (error) setErro('Sem conexão: a lista de usuários precisa de internet.'); else { setErro(''); setLista(data as Usuario[]); } };
  useEffect(() => { void carregar(); }, []);

  const salvar = async () => {
    const email = n.email.trim().toLowerCase();
    if (!email.includes('@')) { void avisar('Informe um e-mail válido.'); return; }
    const { error } = await supa.from('usuarios_app').upsert({ email, nome: n.nome, perfil: n.perfil, obras: n.obras, ativo: true });
    if (error) { void avisar('Não foi possível salvar: ' + error.message); return; }
    setN({ email: '', nome: '', perfil: 'estagiario', obras: [] }); void carregar(); void avisar(`Usuário ${email} cadastrado. Ele já pode fazer o Primeiro acesso.`);
  };
  const alterar = async (u: Usuario, campos: Partial<Usuario>) => {
    if (campos.aprova_manutencao) await supa.from('usuarios_app').update({ aprova_manutencao: false }).neq('email', u.email);
    const { error } = await supa.from('usuarios_app').update(campos).eq('email', u.email);
    if (error) void avisar('Não foi possível salvar: ' + error.message); else void carregar();
  };
  const obrasCheck = (sel: string[], set: (v: string[]) => void) => (
    <div style={{ maxHeight: 160, overflowY: 'auto' }}>
      {e.obras.map(o => <div key={o.id} className="linha-chk"><input id={'ob' + o.id + sel.length} type="checkbox" checked={sel.includes(o.id)} onChange={ev => set(ev.target.checked ? [...sel, o.id] : sel.filter(x => x !== o.id))} /><label htmlFor={'ob' + o.id + sel.length}>{o.nome}</label></div>)}
    </div>
  );

  return (
    <>
      <div className="topo"><div><h1>Usuários · {sub === 'cadastro' ? 'Cadastro' : 'Cadastrados'}</h1><div className="sub">Só quem estiver nesta lista consegue entrar. Depois de cadastrado, a pessoa usa "Primeiro acesso" na tela de login com o mesmo e-mail.</div></div></div>
      {erro && <div className="aviso" style={{ marginBottom: 12 }}>{erro}</div>}
      <div className="grade" style={{ maxWidth: 820 }}>
        {sub === 'cadastro' && (
        <div className="cartao">
          <h2>Novo usuário</h2>
          <div className="campo" style={{ marginTop: 12 }}><label>E-mail corporativo</label><input type="email" value={n.email} onChange={ev => setN({ ...n, email: ev.target.value })} /></div>
          <div className="campo"><label>Nome</label><input value={n.nome} onChange={ev => setN({ ...n, nome: ev.target.value })} /></div>
          <div className="campo"><label>Perfil</label><select value={n.perfil} onChange={ev => setN({ ...n, perfil: ev.target.value as Perfil })}>{PERFIS.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></div>
          {(n.perfil === 'engenheiro' || n.perfil === 'estagiario') && <div className="campo"><label>Obras que pode ver</label>{obrasCheck(n.obras, v => setN({ ...n, obras: v }))}</div>}
          <button className="btn pri" style={{ width: '100%' }} onClick={() => void salvar()}>Cadastrar</button>
        </div>
        )}
        {sub === 'lista' && (
        <div className="cartao">
          <h2>Cadastrados</h2>
          <table style={{ marginTop: 8 }}><thead><tr><th>Usuário</th><th>Perfil</th><th>Obras</th><th>Opções</th></tr></thead>
            <tbody>{lista.map(u => (
              <tr key={u.email} style={{ opacity: u.ativo ? 1 : 0.5 }}>
                <td><b>{u.nome || '—'}</b><div className="sub">{u.email}</div></td>
                <td><select value={u.perfil} disabled={u.email === e.usuario?.email} onChange={ev => void alterar(u, { perfil: ev.target.value as Perfil })}>{PERFIS.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></td>
                <td className="sub">{u.perfil === 'admin' || u.perfil === 'analista' ? 'Todas' : u.obras.map(id => e.obras.find(o => o.id === id)?.nome ?? id).join(', ') || 'Todas'}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {u.perfil === 'admin' && <div className="linha-chk"><input id={'ap' + u.email} type="checkbox" checked={u.aprova_manutencao} onChange={ev => void alterar(u, { aprova_manutencao: ev.target.checked })} /><label htmlFor={'ap' + u.email}>Aprova manutenção</label></div>}
                  {u.perfil === 'admin' && <div className="linha-chk"><input id={'rr' + u.email} type="checkbox" checked={u.recebe_relatorio} onChange={ev => void alterar(u, { recebe_relatorio: ev.target.checked })} /><label htmlFor={'rr' + u.email}>Relatório semanal</label></div>}
                  {u.email !== e.usuario?.email && <button className="btn peq" onClick={() => void alterar(u, { ativo: !u.ativo })}>{u.ativo ? 'Desativar' : 'Reativar'}</button>}
                </td>
              </tr>
            ))}</tbody></table>
          <div className="sub" style={{ marginTop: 8 }}>Perfis: {PERFIS.map(p => nomePerfil(p.id)).join(' · ')}</div>
        </div>
        )}
      </div>
    </>
  );
}
