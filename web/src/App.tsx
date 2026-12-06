import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supa } from './supa';
import { useEstado, useDialogo, useStatus, carregarUsuario, sincronizar, sair, nomePerfil, perguntar } from './store';
import Painel from './telas/Painel';
import Cronograma from './telas/Cronograma';
import ObraTela from './telas/ObraTela';
import Obras from './telas/Obras';
import Empreiteiros from './telas/Empreiteiros';
import Feriados from './telas/Feriados';
import Usuarios from './telas/Usuarios';
import Login from './telas/Login';
import Logo from './Logo';

export type Rota = { tela: 'painel' | 'cronograma' | 'obras' | 'obra' | 'empreiteiros' | 'feriados' | 'usuarios'; sub?: string; obraId?: string };

type Item = { tela: Rota['tela']; nome: string; ico: string; admin?: boolean; subs?: { sub: string; nome: string; admin?: boolean }[] };
const MENU: Item[] = [
  { tela: 'painel', nome: 'Painel', ico: '▦' },
  { tela: 'cronograma', nome: 'Planejamento', ico: '▤', subs: [{ sub: 'grafico', nome: 'Cronograma de formas' }, { sub: 'datas', nome: 'Datas por obra' }] },
  { tela: 'obras', nome: 'Obras', ico: '⌂', subs: [{ sub: 'lista', nome: 'Lista de obras' }, { sub: 'nova', nome: 'Nova obra', admin: true }] },
  { tela: 'empreiteiros', nome: 'Empreiteiros', ico: '◎', subs: [{ sub: 'cadastro', nome: 'Cadastro' }, { sub: 'lista', nome: 'Cadastrados' }] },
  { tela: 'feriados', nome: 'Feriados', ico: '◷', subs: [{ sub: 'calendario', nome: 'Calendário' }, { sub: 'cadastro', nome: 'Cadastrar feriado', admin: true }] },
  { tela: 'usuarios', nome: 'Usuários', ico: '◉', admin: true, subs: [{ sub: 'cadastro', nome: 'Cadastro' }, { sub: 'lista', nome: 'Cadastrados' }] },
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
  const [gaveta, setGaveta] = useState(false);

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

  const ir = (r: Rota) => { setRota(r); setGaveta(false); window.scrollTo(0, 0); };
  const ativo = rota.tela === 'obra' ? 'obras' : rota.tela;
  const admin = e.perfil === 'admin';
  const menu = MENU.filter(m => !m.admin || admin).map(m => ({ ...m, subs: m.subs?.filter(x => !x.admin || admin) }));
  const abrir = (m: Item) => ir({ tela: m.tela, sub: m.subs?.[0]?.sub });
  const sub = rota.sub ?? MENU.find(m => m.tela === rota.tela)?.subs?.[0]?.sub;

  return (
    <div className="app">
      {gaveta && <div className="gaveta-fundo" onClick={() => setGaveta(false)} />}
      <aside className={`lateral ${gaveta ? 'aberta' : ''}`}>
        <div className="marca"><Logo /><div><b>Paredes de Concreto</b><small>Gestão de ciclos e formas</small></div></div>
        {menu.map(m => (
          <div key={m.tela}>
            <button className={`nav ${ativo === m.tela && !m.subs?.length ? 'ativo' : ''} ${ativo === m.tela && m.subs?.length ? 'grupo-ativo' : ''}`} onClick={() => abrir(m)}><span>{m.ico}</span>{m.nome}{m.subs?.length ? <span style={{ marginLeft: 'auto', fontSize: 11 }}>{ativo === m.tela ? '▾' : '▸'}</span> : null}</button>
            {ativo === m.tela && m.subs?.map(x => (
              <button key={x.sub} className={`nav subnav ${rota.tela === m.tela && sub === x.sub ? 'ativo' : ''}`} onClick={() => ir({ tela: m.tela, sub: x.sub })}>{x.nome}</button>
            ))}
          </div>
        ))}
        <div className="rodape">
          <div style={{ marginBottom: 10 }}><b style={{ color: 'var(--txt)' }}>{e.usuario?.nome || e.usuario?.email}</b><br />{nomePerfil(e.perfil)}</div>
          <button className="btn" style={{ width: '100%' }} onClick={() => void perguntar('Sair do app neste aparelho? Registros ainda não sincronizados serão perdidos.').then(ok => { if (ok) void sair(); })}>⎋ Sair</button>
        </div>
      </aside>

      <main className="conteudo">
        <div className="topo" style={{ marginBottom: 8, justifyContent: 'flex-end' }}>
          <button className="btn peq so-celular" style={{ marginRight: 'auto' }} onClick={() => setGaveta(true)} aria-label="Abrir menu">☰ Menu</button>
          <Status />
          <span className="perfil">{nomePerfil(e.perfil)}</span>
        </div>
        {rota.tela === 'painel' && <Painel ir={ir} />}
        {rota.tela === 'cronograma' && <Cronograma ir={ir} sub={sub as 'grafico' | 'datas'} />}
        {rota.tela === 'obras' && <Obras ir={ir} sub={sub as 'lista' | 'nova'} />}
        {rota.tela === 'obra' && rota.obraId && <ObraTela obraId={rota.obraId} ir={ir} />}
        {rota.tela === 'empreiteiros' && <Empreiteiros sub={sub as 'cadastro' | 'lista'} />}
        {rota.tela === 'feriados' && <Feriados sub={sub as 'calendario' | 'cadastro'} />}
        {rota.tela === 'usuarios' && e.perfil === 'admin' && <Usuarios sub={sub as 'cadastro' | 'lista'} />}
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
          <button key={m.tela} className={ativo === m.tela ? 'ativo' : ''} onClick={() => abrir(m)}><span style={{ fontSize: 18 }}>{m.ico}</span>{m.nome}</button>
        ))}
      </nav>
    </div>
  );
}
