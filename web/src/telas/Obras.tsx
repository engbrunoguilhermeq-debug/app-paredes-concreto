import { useState } from 'react';
import type { Rota } from '../App';
import { useEstado, setEstado, pode, uid, obrasVisiveis, avisar } from '../store';
import { temCadastro } from '../calculo';
import { fmt } from '../engine/calendario';

export default function Obras({ ir, sub }: { ir: (r: Rota) => void; sub: 'lista' | 'nova' }) {
  const e = useEstado();
  const [n, setN] = useState({ codigoHcs: '', nome: '', cidade: 'Curitiba', uf: 'PR' });
  const criar = () => {
    if (!n.nome.trim()) { void avisar('Informe o nome da obra.'); return; }
    const id = 'o' + uid();
    setEstado(s => { s.obras.push({ id, ...n, nome: n.nome.trim(), modo: 'pavimento_completo', curva: 'novo', blocos: [], concretagens: [], semConcretagem: [], chamada: [] }); }, 'Obra criada');
    ir({ tela: 'obra', obraId: id });
  };
  if (sub === 'nova') {
    if (!pode.cadastrarObra(e.perfil)) return <div className="cartao vazio">Somente o administrador cadastra obras.</div>;
    return (
      <>
        <div className="topo"><div><h1>Obras · Nova obra</h1><div className="sub">Use o mesmo código do HCS. Blocos, ciclos e datas são preenchidos na Configuração da obra, que abre em seguida.</div></div></div>
        <div className="cartao" style={{ maxWidth: 520 }}>
          <div className="campo"><label>Código HCS</label><input value={n.codigoHcs} onChange={ev => setN({ ...n, codigoHcs: ev.target.value })} /></div>
          <div className="campo"><label>Nome da obra</label><input value={n.nome} onChange={ev => setN({ ...n, nome: ev.target.value })} /></div>
          <div className="grade" style={{ gridTemplateColumns: 'minmax(0,1fr) 80px', gap: 10 }}>
            <div className="campo"><label>Cidade</label><input value={n.cidade} onChange={ev => setN({ ...n, cidade: ev.target.value })} /></div>
            <div className="campo"><label>UF</label><input maxLength={2} value={n.uf} onChange={ev => setN({ ...n, uf: ev.target.value.toUpperCase() })} /></div>
          </div>
          <button className="btn pri" style={{ width: '100%' }} onClick={criar}>Criar e configurar</button>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="topo"><div><h1>Obras · Lista de obras</h1><div className="sub">Códigos iguais aos do HCS. Clique na obra para abrir.</div></div></div>
      <div className="cartao" style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Código</th><th>Obra</th><th>Cidade</th><th>Jogo</th><th>Início da obra</th><th>Cadastro</th><th>Registros</th></tr></thead>
          <tbody>
            {obrasVisiveis(e).map(o => (
              <tr key={o.id} className="clicavel" onClick={() => ir({ tela: 'obra', obraId: o.id })}>
                <td>{o.codigoHcs || '—'}</td><td><b>{o.nome}</b></td><td>{o.cidade}</td>
                <td>{e.jogos.find(j => j.id === o.jogoId)?.nome ?? '—'}</td>
                <td>{fmt(o.dataInicioObra)}</td>
                <td>{temCadastro(o) ? <span className="selo ok">Completo</span> : <span className="selo alerta">Datas aproximadas</span>}</td>
                <td>{o.concretagens.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
