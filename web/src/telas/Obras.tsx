import type { Rota } from '../App';
import { useEstado, setEstado, pode, uid, obrasVisiveis } from '../store';
import { temCadastro } from '../calculo';
import { fmt } from '../engine/calendario';

export default function Obras({ ir }: { ir: (r: Rota) => void }) {
  const e = useEstado();
  const nova = () => {
    const id = 'o' + uid();
    setEstado(s => {
      s.obras.push({ id, codigoHcs: '', nome: 'Nova obra', cidade: 'Curitiba', uf: 'PR', modo: 'pavimento_completo', curva: 'novo', blocos: [], concretagens: [], semConcretagem: [], chamada: [] });
    }, 'Obra criada');
    ir({ tela: 'obra', obraId: id });
  };
  return (
    <>
      <div className="topo">
        <div><h1>Obras</h1><div className="sub">Códigos iguais aos do HCS</div></div>
        {pode.cadastrarObra(e.perfil) && <button className="btn pri" onClick={nova}>+ Nova obra</button>}
      </div>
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
