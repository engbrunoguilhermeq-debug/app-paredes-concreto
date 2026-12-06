/** Logotipo FormaPro: pino e cunha + palavra FORMAPRO. */
export function Simbolo({ larg = 40 }: { larg?: number }) {
  return (
    <svg width={larg} height={(larg * 44) / 52} viewBox="0 0 52 44" aria-hidden="true" style={{ flex: 'none' }}>
      <path d="M3 17.5L50 26v3.5L3 36z" fill="#F26B1D" />
      <path d="M18.5 5h12v4.5h-12z" fill="#FFFFFF" />
      <path d="M20.5 9.5h8l-.8 4.5v20.5l-1 1.2v5.3h-4.4v-5.3l-1-1.2V14z" fill="#FFFFFF" />
    </svg>
  );
}

export default function Logo({ tam = 19, sub = true }: { tam?: number; sub?: boolean }) {
  return (
    <div className="logo-fp">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Simbolo larg={tam * 2.1} />
        <div style={{ width: 1, height: tam * 1.25, background: '#444' }} />
        <div style={{ fontSize: tam, letterSpacing: 0.5, lineHeight: 1, whiteSpace: 'nowrap' }} aria-label="FormaPro">
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, color: '#ECECEC' }}>FORMA</span>
          <span style={{ fontFamily: "'Saira Stencil One', sans-serif", color: '#F26B1D' }}>PRO</span>
        </div>
      </div>
      {sub && <div className="logo-sub">Gestão de paredes de concreto</div>}
    </div>
  );
}
