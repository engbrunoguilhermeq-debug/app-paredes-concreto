import type { Rota } from '../App';
import { useEstado, setEstado, pode, obrasVisiveis } from '../store';
import { useCronograma } from '../calculo';
import { addDias, difDias, fmt, hoje, toD } from '../engine/calendario';

const CORES = ['#ff7a1a', '#b8b8c0', '#ffb070', '#7d7d86', '#d9531e', '#e6e6ea'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export default function Cronograma({ ir, sub }: { ir: (r: Rota) => void; sub: 'grafico' | 'datas' }) {
  const e = useEstado();
  const vis = new Set(obrasVisiveis(useEstado()).map(o => o.id));
  const cron = useCronograma().map(j => ({ ...j, barras: j.barras.filter(b => vis.has(b.obra.id)) })).filter(j => j.barras.length);
  const hj = hoje();
  const barras = cron.flatMap(j => j.barras);
  if (!barras.length) return <div className="cartao vazio">Sem obras no cronograma.</div>;

  const datas = barras.flatMap(b => [b.inicioObra, b.inicio, b.fim, b.fimTendencia, b.desejado]).filter(Boolean) as string[];
  const min = datas.reduce((a, b) => (a < b ? a : b));
  const max = datas.reduce((a, b) => (a > b ? a : b));
  const ini = `${min.slice(0, 7)}-01`;
  const fimD = toD(max); fimD.setUTCMonth(fimD.getUTCMonth() + 2, 1);
  const fim = fimD.toISOString().slice(0, 10);
  const PX = 1.15, ESQ = 190, LIN = 34, CAB = 44;
  const x = (s: string) => ESQ + difDias(ini, s) * PX;
  const larg = x(fim) + 10;

  type Linha = { tipo: 'jogo'; nome: string; cor: string } | { tipo: 'obra'; b: (typeof barras)[number]; cor: string };
  const linhas: Linha[] = [];
  cron.forEach((j, i) => { linhas.push({ tipo: 'jogo', nome: `${j.jogo.nome} · ${j.jogo.tipologia}`, cor: CORES[i % CORES.length] }); j.barras.forEach(b => linhas.push({ tipo: 'obra', b, cor: CORES[i % CORES.length] })); });
  const alt = CAB + linhas.length * LIN + 10;

  const meses: string[] = [];
  for (let d = ini; d < fim;) { meses.push(d); const t = toD(d); t.setUTCMonth(t.getUTCMonth() + 1, 1); d = t.toISOString().slice(0, 10); }

  const admin = pode.alterarPlano(e.perfil);
  const setInicioObra = (id: string, v: string) => setEstado(s => { const o = s.obras.find(o => o.id === id)!; o.dataInicioObra = v || undefined; }, 'Data de início de obra alterada');
  const setInicioForma = (id: string, v: string) => setEstado(s => {
    const o = s.obras.find(o => o.id === id)!;
    if (o.manual) { const dur = difDias(o.manual.inicioForma, o.manual.fimForma); o.manual = { inicioForma: v, fimForma: addDias(v, dur) }; }
    else o.dataInicioForma = v;
  }, 'Início de forma alterado');

  return (
    <>
      {sub === 'grafico' && <>
      <div className="topo"><div><h1>Cronograma de formas</h1><div className="sub">Barras = forma em execução (término pelo plano) · ● início da obra · vermelho = atraso causado pela obra anterior · tracejado = tendência</div></div></div>
      <div className="gantt">
        <svg width={larg} height={alt}>
          <defs>
            <pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#5a1717" /><line x1="0" y1="0" x2="0" y2="6" stroke="#ef4444" strokeWidth="3" /></pattern>
          </defs>
          {meses.map((m, i) => {
            const mx = x(m), ano = m.slice(0, 4), mi = Number(m.slice(5, 7)) - 1;
            return (
              <g key={m}>
                <rect x={mx} y={CAB} width={difDias(m, meses[i + 1] ?? fim) * PX} height={alt - CAB} fill={i % 2 ? '#141416' : '#18181a'} />
                {mi === 0 && <><line x1={mx} y1={0} x2={mx} y2={alt} stroke="#3a3a40" /><text x={mx + 4} y={16} fill="#ececec" fontSize="12" fontWeight="700">{ano}</text></>}
                <text x={mx + 4} y={36} fill="#8a8a92" fontSize="11">{MESES[mi]}</text>
              </g>
            );
          })}
          {linhas.map((l, i) => {
            const y = CAB + i * LIN;
            if (l.tipo === 'jogo') return (
              <g key={i}><rect x={0} y={y} width={larg} height={LIN} fill="#202024" /><text x={10} y={y + 21} fill={l.cor} fontSize="12" fontWeight="700">{l.nome}</text></g>
            );
            const b = l.b, yb = y + 8, h = LIN - 16;
            return (
              <g key={i} style={{ cursor: 'pointer' }} onClick={() => ir({ tela: 'obra', obraId: b.obra.id })}>
                <text x={18} y={y + 21} fill="#d0d0d4" fontSize="12">{b.obra.nome.length > 24 ? b.obra.nome.slice(0, 23) + '…' : b.obra.nome}</text>
                {b.inicioObra && <><line x1={x(b.inicioObra)} y1={y + LIN / 2} x2={x(b.desejado ?? b.inicio)} y2={y + LIN / 2} stroke="#6e6e74" strokeDasharray="2 3" /><circle cx={x(b.inicioObra)} cy={y + LIN / 2} r={5} fill="#0f0f10" stroke="#ececec" strokeWidth="2" /></>}
                {b.conflitoDias > 0 && b.desejado && <><rect x={x(b.desejado)} y={yb} width={x(b.inicio) - x(b.desejado)} height={h} fill="url(#hach)" rx={3} /><text x={x(b.desejado) + 4} y={yb + h - 5} fill="#fff" fontSize="10" fontWeight="700">+{b.conflitoDias}d</text></>}
                {b.fimTendencia && b.fimTendencia > b.fim && <rect x={x(b.fim)} y={yb} width={x(b.fimTendencia) - x(b.fim)} height={h} fill="none" stroke={l.cor} strokeDasharray="4 3" rx={3} />}
                <rect x={x(b.inicio)} y={yb} width={Math.max(4, x(b.fim) - x(b.inicio))} height={h} fill={l.cor} rx={3} opacity={b.calculada ? 1 : 0.75} />
                <text x={x(b.inicio) + 6} y={yb + h - 5} fill="#111" fontSize="10.5" fontWeight="700">{b.calculada ? '' : '≈ '}{fmt(b.inicio).slice(0, 5)} → {fmt(b.fim).slice(0, 5)}</text>
              </g>
            );
          })}
          {hj >= ini && hj <= fim && <><line x1={x(hj)} y1={CAB - 6} x2={x(hj)} y2={alt} stroke="#ff7a1a" strokeWidth="2" /><text x={x(hj) + 4} y={alt - 4} fill="#ff7a1a" fontSize="11">hoje</text></>}
        </svg>
      </div>
      <div className="sub" style={{ marginTop: 8 }}>≈ obra sem cadastro completo: datas aproximadas lidas do cronograma atual. Ao completar o cadastro, o app calcula as datas pelos ciclos.</div>

      </>}
      {sub === 'datas' && <>
      <div className="topo"><div><h1>Datas por obra</h1><div className="sub">{admin ? 'Altere as datas de início das obras que ainda não começaram.' : 'Somente o administrador altera as datas.'}</div></div></div>
      <div className="cartao" style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Jogo</th><th>Obra</th><th>Início da obra</th><th>Início desejado da forma</th><th>Início pelo plano</th><th>Término plano</th><th>Término tendência</th><th>Atraso por conflito</th></tr></thead>
          <tbody>
            {cron.flatMap(j => j.barras.map(b => {
              const iniciou = b.obra.concretagens.length > 0;
              return (
                <tr key={b.obra.id}>
                  <td>{j.jogo.nome}</td>
                  <td><a style={{ color: 'var(--lar2)', cursor: 'pointer' }} onClick={() => ir({ tela: 'obra', obraId: b.obra.id })}>{b.obra.nome}</a></td>
                  <td>{admin && !iniciou ? <input type="date" value={b.obra.dataInicioObra ?? ''} onChange={ev => setInicioObra(b.obra.id, ev.target.value)} /> : fmt(b.inicioObra)}</td>
                  <td>{admin && !iniciou ? <input type="date" value={b.desejado ?? ''} onChange={ev => ev.target.value && setInicioForma(b.obra.id, ev.target.value)} /> : fmt(b.desejado)}</td>
                  <td>{fmt(b.inicio)}</td><td>{fmt(b.fim)}</td><td>{fmt(b.fimTendencia)}</td>
                  <td>{b.conflitoDias ? <span className="selo erro">+{b.conflitoDias} dias</span> : <span className="selo ok">—</span>}</td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
      </>}
    </>
  );
}
