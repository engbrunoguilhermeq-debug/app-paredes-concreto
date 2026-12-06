import { useState } from 'react';
import { useEstado, setEstado, PERFIS, type Perfil, useDialogo } from './store';
import Painel from './telas/Painel';
import Cronograma from './telas/Cronograma';
import ObraTela from './telas/ObraTela';
import Obras from './telas/Obras';
import Empreiteiros from './telas/Empreiteiros';
import Feriados from './telas/Feriados';

export type Rota = { tela: 'painel' | 'cronograma' | 'obras' | 'obra' | 'empreiteiros' | 'feriados'; obraId?: string };

const MENU: { tela: Rota['tela']; nome: string; ico: string }[] = [
  { tela: 'painel', nome: 'Painel', ico: '▦' },
  { tela: 'cronograma', nome: 'Cronograma', ico: '▤' },
  { tela: 'obras', nome: 'Obras', ico: '⌂' },
  { tela: 'empreiteiros', nome: 'Empreiteiros', ico: '◎' },
  { tela: 'feriados', nome: 'Feriados', ico: '◷' },
];

export default function App() {
  const e = useEstado();
  const dlg = useDialogo();
  const [rota, setRota] = useState<Rota>({ tela: 'painel' });
  const ir = (r: Rota) => { setRota(r); window.scrollTo(0, 0); };
  const ativo = rota.tela === 'obra' ? 'obras' : rota.tela;

  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca"><div className="logo">PC</div><div><b>Paredes de Concreto</b><small>Gestão de ciclos e formas</small></div></div>
        {MENU.map(m => (
          <button key={m.tela} className={`nav ${ativo === m.tela ? 'ativo' : ''}`} onClick={() => ir({ tela: m.tela })}>
            <span>{m.ico}</span>{m.nome}
          </button>
        ))}
        <div className="rodape">Versão de teste · Etapa 1<br />Dados salvos neste aparelho</div>
      </aside>

      <main className="conteudo">
        <div className="topo" style={{ marginBottom: 8, justifyContent: 'flex-end' }}>
          <div className="perfil">
            Perfil:
            <select value={e.perfil} onChange={ev => setEstado(s => { s.perfil = ev.target.value as Perfil; })}>
              {PERFIS.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
        </div>
        {rota.tela === 'painel' && <Painel ir={ir} />}
        {rota.tela === 'cronograma' && <Cronograma ir={ir} />}
        {rota.tela === 'obras' && <Obras ir={ir} />}
        {rota.tela === 'obra' && rota.obraId && <ObraTela obraId={rota.obraId} ir={ir} />}
        {rota.tela === 'empreiteiros' && <Empreiteiros />}
        {rota.tela === 'feriados' && <Feriados />}
      </main>

      {dlg && (
        <div className="modal-fundo" onClick={() => dlg.resolver(false)}>
          <div className="cartao modal" onClick={ev => ev.stopPropagation()}>
            <p style={{ marginTop: 0 }}>{dlg.msg}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {dlg.confirmar && <button className="btn" onClick={() => dlg.resolver(false)}>Cancelar</button>}
              <button className="btn pri" onClick={() => dlg.resolver(true)}>{dlg.confirmar ? 'Confirmar' : 'OK'}</button>
            </div>
          </div>
        </div>
      )}
      <nav className="mobile-nav">
        {MENU.map(m => (
          <button key={m.tela} className={ativo === m.tela ? 'ativo' : ''} onClick={() => ir({ tela: m.tela })}>
            <span style={{ fontSize: 18 }}>{m.ico}</span>{m.nome}
          </button>
        ))}
      </nav>
    </div>
  );
}
