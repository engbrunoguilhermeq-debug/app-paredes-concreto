import { useState } from 'react';
import { supa, getManter, setManter } from '../supa';
import Logo from '../Logo';

export default function Login({ recuperando, onSenhaDefinida }: { recuperando: boolean; onSenhaDefinida: () => void }) {
  const [modo, setModo] = useState<'entrar' | 'criar' | 'esqueci'>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [ver, setVer] = useState(false);
  const [manter, setManterLocal] = useState(getManter());
  const volta = window.location.origin + window.location.pathname;

  const enviar = async () => {
    setMsg(null); setCarregando(true);
    try {
      const em = email.trim().toLowerCase();
      if (recuperando) {
        const { error } = await supa.auth.updateUser({ password: senha });
        if (error) throw error;
        setMsg({ ok: true, t: 'Senha alterada.' }); onSenhaDefinida();
      } else if (modo === 'entrar') {
        setManter(manter);
        const { error } = await supa.auth.signInWithPassword({ email: em, password: senha });
        if (error) throw error;
      } else if (modo === 'criar') {
        if (senha.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        const { data, error } = await supa.auth.signUp({ email: em, password: senha, options: { emailRedirectTo: volta } });
        if (error) throw error;
        if (!data.session) setMsg({ ok: true, t: 'Enviamos um e-mail de confirmação. Abra o link e depois entre com o seu e-mail e senha.' });
      } else {
        const { error } = await supa.auth.resetPasswordForEmail(em, { redirectTo: volta });
        if (error) throw error;
        setMsg({ ok: true, t: 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.' });
      }
    } catch (e) {
      const t = e instanceof Error ? e.message : String(e);
      setMsg({ ok: false, t: t.includes('Invalid login') ? 'E-mail ou senha incorretos.' : t.includes('Email not confirmed') ? 'Confirme o seu e-mail pelo link que enviamos antes de entrar.' : t });
    } finally { setCarregando(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div className="cartao" style={{ width: '100%', maxWidth: 380 }}>
        <div className="marca" style={{ padding: '0 0 16px' }}><Logo /><div><b>Paredes de Concreto</b><small>Gestão de ciclos e formas</small></div></div>
        <h2 style={{ marginBottom: 14 }}>{recuperando ? 'Criar nova senha' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Primeiro acesso' : 'Esqueci minha senha'}</h2>
        <form onSubmit={ev => { ev.preventDefault(); void enviar(); }}>
          {!recuperando && <div className="campo"><label htmlFor="em">E-mail corporativo</label><input id="em" type="email" autoComplete="email" required value={email} onChange={ev => setEmail(ev.target.value)} /></div>}
          {(recuperando || modo !== 'esqueci') && <div className="campo"><label htmlFor="se">{recuperando || modo === 'criar' ? 'Nova senha (mín. 8 caracteres)' : 'Senha'}</label><input id="se" type={ver ? 'text' : 'password'} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} required value={senha} onChange={ev => setSenha(ev.target.value)} /><div className="linha-chk"><input id="versenha" type="checkbox" checked={ver} onChange={ev => setVer(ev.target.checked)} /><label htmlFor="versenha">Mostrar senha</label></div></div>}
          {!recuperando && modo === 'entrar' && <div className="linha-chk" style={{ marginTop: -6, marginBottom: 10 }}><input id="manter" type="checkbox" checked={manter} onChange={ev => setManterLocal(ev.target.checked)} /><label htmlFor="manter">Manter conectado neste aparelho</label></div>}
          {msg && <div className="aviso" style={{ marginBottom: 12, background: msg.ok ? '#12301f' : '#3a1414', color: msg.ok ? 'var(--ok)' : 'var(--erro)' }}>{msg.t}</div>}
          <button className="btn pri" style={{ width: '100%' }} disabled={carregando}>{carregando ? 'Aguarde…' : recuperando ? 'Salvar senha' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar acesso' : 'Enviar link'}</button>
        </form>
        {!recuperando && <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 13 }}>
          {modo !== 'entrar' ? <a style={{ color: 'var(--lar2)', cursor: 'pointer' }} onClick={() => { setModo('entrar'); setMsg(null); }}>Já tenho acesso</a>
            : <a style={{ color: 'var(--lar2)', cursor: 'pointer' }} onClick={() => { setModo('criar'); setMsg(null); }}>Primeiro acesso</a>}
          {modo === 'entrar' && <a style={{ color: 'var(--txt2)', cursor: 'pointer' }} onClick={() => { setModo('esqueci'); setMsg(null); }}>Esqueci a senha</a>}
        </div>}
        <div className="sub" style={{ marginTop: 16 }}>Só entra quem foi cadastrado por um administrador.</div>
      </div>
    </div>
  );
}
