import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supa } from './supa';
import { useEstado, useDialogo, useStatus, carregarUsuario, sincronizar, sair, nomePerfil } from './store';
import Painel from './telas/Painel';
import Cronograma from './telas/Cronograma';
import ObraTela from './telas/ObraTela';
import Obras from './telas/Obras';
import Empreiteiros from './telas/Empreiteiros';
import Feriados from './telas/Feriados';
import Usuarios from './telas/Usuarios';
import Login from './telas/Login';

export type Rota = { tela: 'painel' | 'cronograma' | 'obras' | 'obra' | 'empreiteiros' | 'feriados' | 'usuarios'; obraId?: string };

const MENU: { tela: Rota['tela']; nome: string; ico: string; admin?: boolean }[] = [
  { tela: 'painel', nome: 'Painel', ico: '▦' },
  { tela: 'cronograma', nome: 'Cronograma', ico: '▤' },
  { tela: 'obras', nome: 'Obras', ico: '⌂' },
  { tela: 'empreiteiros', nome: 'Empreiteiros', ico: '◎' },
  { tela: 'feriados', nome: 'Feriados', ico: '◷' },
  { tela: 'usuarios', nome: 'Usuários', ico: '◉', admin: true },
];

function Status() {
  const s = useStatus();
  const [txt, cls] = !s.online ? ['Offline · salvo no aparelho', 'alerta'] : s.erro ? ['Erro ao sincronizar', 'erro'] : s.sincronizando ? ['Sincronizando…', 'lar'] : s.pendentes ? [`${s.pendentes} pendente(s)`, 'alerta'] : ['Sincronizado', 'ok'];
  return <span className={`selo ${cls}`} title={s.erro ?? ''} style={{ cursor: 'pointer' }} onClick={() => void sincronizar()}>● {txt}</span>;
}

export default function App() {
  const e = useEstado();
  const dlg = useDialogo();
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  const [recuperando, setRecuperando] = useState(false);
  const [semAcesso, setSemAcesso] = useState(false);
  const [rota, setRota] = useState<Rota>({ tela: 'painel' });

  useEffect(() => {
    supa.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supa.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') setRecuperando(true); setSessao(s); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const email = sessao?.user.email;
    if (!email) return;
    carregarUsuario(email).then(u => { setSemAcesso(!u); if (u) void sincronizar(); });
  }, [sessao?.user.email]);

  if (sessao === undefined) return <div className="vazio" style={{ paddingTop: 80 }}>Carregando…</div>;
  if (!sessao || recuperando) return <Login recuperando={recuperando} onSenhaDefinida={() => setRecuperando(false)} />;
  if (semAcesso && !e.usuario) return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div className="cartao" style={{ maxWidth: 400 }}>
        <h2>Acesso não liberado</h2>
        <p className="sub">O e-mail {sessao.user.email} ainda não foi cadastrado por um administrador. Peça o cadastro e entre novamente.</p>
        <button className="btn pri" onClick={() => void sair()}>Sair</button>
      </div>
    </div>
  );

  const ir = (r: Rota) => { setRota(r); window.scrollTo(0, 0); };
  const ativo = rota.tela === 'obra' ? 'obras' : rota.tela;
  const menu = MENU.filter(m => !m.admin || e.perfil === 'admin');

  return (
    <div className="app">
      <aside className="lateral">
        <div className="marca"><div className="logo">PC</div><div><b>Paredes de Concreto</b><small>Gestão de ciclos e formas</small></div></div>
        {menu.map(m => (
          <button key={m.tela} className={`nav ${ativo === m.tela ? 'ativo' : ''}`} onClick={() => ir({ tela: m.tela })}><span>{m.ico}</span>{m.nome}</button>
        ))}
        <div className="rodape">{e.usuario?.nome || e.usuario?.email}<br />{nomePerfil(e.perfil)}<br /><a style={{ color: 'var(--lar2)', cursor: 'pointer' }} onClick={() => void sair()}>Sair</a></div>
      </aside>

      <main className="conteudo">
        <div className="topo" style={{ marginBottom: 8, justifyContent: 'flex-end' }}>
          <Status />
          <span className="perfil">{nomePerfil(e.perfil)}</span>
        </div>
        {rota.tela === 'painel' && <Painel ir={ir} />}
        {rota.tela === 'cronograma' && <Cronograma ir={ir} />}
        {rota.tela === 'obras' && <Obras ir={ir} />}
        {rota.tela === 'obra' && rota.obraId && <ObraTela obraId={rota.obraId} ir={ir} />}
        {rota.tela === 'empreiteiros' && <Empreiteiros />}
        {rota.tela === 'feriados' && <Feriados />}
        {rota.tela === 'usuarios' && e.perfil === 'admin' && <Usuarios />}
        <div className="sub" style={{ marginTop: 30, textAlign: 'center' }} >
          <a style={{ cursor: 'pointer' }} onClick={() => void sair()}>Sair ({e.usuario?.email})</a>
        </div>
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
        {menu.map(m => (
          <button key={m.tela} className={ativo === m.tela ? 'ativo' : ''} onClick={() => ir({ tela: m.tela })}><span style={{ fontSize: 18 }}>{m.ico}</span>{m.nome}</button>
        ))}
      </nav>
    </div>
  );
}
