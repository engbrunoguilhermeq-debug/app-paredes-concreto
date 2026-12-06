/** Logotipo: painéis de forma (paredes) sob a laje, em laranja. */
export default function Logo({ tam = 34 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 34 34" role="img" aria-label="Paredes de Concreto" style={{ flex: 'none' }}>
      <rect width="34" height="34" rx="8" fill="#ff7a1a" />
      <rect x="6" y="7" width="22" height="3.5" rx="1" fill="#111" />
      <rect x="7" y="12.5" width="5" height="14.5" rx="1" fill="#111" />
      <rect x="14.5" y="12.5" width="5" height="14.5" rx="1" fill="#111" />
      <rect x="22" y="12.5" width="5" height="14.5" rx="1" fill="#111" />
      <rect x="12" y="16" width="2.5" height="1.6" fill="#111" />
      <rect x="19.5" y="16" width="2.5" height="1.6" fill="#111" />
      <rect x="12" y="22" width="2.5" height="1.6" fill="#111" />
      <rect x="19.5" y="22" width="2.5" height="1.6" fill="#111" />
    </svg>
  );
}
