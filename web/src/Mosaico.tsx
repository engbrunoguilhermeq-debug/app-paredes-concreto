import { useEffect, useMemo, useState } from 'react';

/** Fundo "mosaico de painéis" (opção B · Equilibrado): 48% preto, 34% cinza, 18% laranja. */
const CORES = {
  preto: { face: ['#151517', '#1A1A1D', '#121214'], frame: '#0A0A0B', furo: '#2E2E33' },
  cinza: { face: ['#3B3B40', '#45454A', '#34343A'], frame: '#2A2A2E', furo: '#1E1E22' },
  laranja: { face: ['#D9601C', '#C9561A', '#E06A26'], frame: '#9A4010', furo: '#6E2C08' },
};
type Painel = { x: number; y: number; w: number; h: number; face: string; frame: string; furo: string };

function gerar(W: number, H: number, seed = 27, pesos = [48, 34, 18]) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const fam = () => { const r = rnd() * 100; return r < pesos[0] ? CORES.preto : r < pesos[0] + pesos[1] ? CORES.cinza : CORES.laranja; };
  const out: Painel[] = [];
  for (let y = 0; y < H; y += 240) {
    let x = 0;
    while (x < W) {
      let w = pick([60, 60, 50, 50, 40, 30, 20]);
      if (W - x - w < 20) w = W - x;
      const r = rnd();
      const alturas = r < 0.22 ? [120, 120] : r < 0.36 ? [180, 60] : r < 0.48 ? [60, 180] : [240];
      let yy = y;
      for (const h of alturas) { const c = fam(); out.push({ x: x + 1, y: yy + 1, w: w - 2, h: h - 2, face: pick(c.face), frame: c.frame, furo: c.furo }); yy += h; }
      x += w;
    }
  }
  return out;
}

export default function Mosaico() {
  const [tam, setTam] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const f = () => setTam({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const paineis = useMemo(() => gerar(Math.ceil(tam.w / 10) * 10 + 60, tam.h + 240), [tam.w, tam.h]);
  return (
    <svg className="mosaico" width="100%" height="100%" aria-hidden="true">
      {paineis.map((p, i) => (
        <g key={i}>
          <rect x={p.x + 1.5} y={p.y + 1.5} width={Math.max(0, p.w - 3)} height={Math.max(0, p.h - 3)} fill={p.face} stroke={p.frame} strokeWidth={3} />
          {p.w >= 28 && Array.from({ length: Math.floor((p.h - 6 - 15) / 30) + 1 }, (_, k) => 15 + k * 30).filter(t => t < p.h - 6).flatMap(t => [
            <circle key={'a' + t} cx={p.x + 4} cy={p.y + t - 3} r={2} fill={p.furo} />,
            <circle key={'b' + t} cx={p.x + p.w - 10} cy={p.y + t - 3} r={2} fill={p.furo} />,
          ])}
        </g>
      ))}
    </svg>
  );
}
