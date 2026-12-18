/** Tanque que se llena según los litros pedidos: hace tangible una cifra abstracta. */
export function Tanque({ litros, capacidad }: { litros: number; capacidad: number }) {
  const nivel = Math.max(0.04, Math.min(1, litros / capacidad));
  const ALTO = 150, TOPE = 28;
  const y = TOPE + ALTO * (1 - nivel);
  return (
    <svg viewBox="0 0 120 200" className="h-44 w-auto drop-shadow-[0_14px_20px_rgb(15_39_82/0.18)]" aria-hidden="true">
      <defs>
        <clipPath id="tq-cuerpo"><rect x="14" y={TOPE - 6} width="92" height={ALTO + 12} rx="16" /></clipPath>
        <linearGradient id="tq-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#55b0fd" />
          <stop offset="1" stopColor="#105bd6" />
        </linearGradient>
        <linearGradient id="tq-vidrio" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".9" />
          <stop offset=".5" stopColor="#eef7ff" stopOpacity=".6" />
          <stop offset="1" stopColor="#d9edff" stopOpacity=".9" />
        </linearGradient>
      </defs>
      {/* tapa */}
      <rect x="44" y="8" width="32" height="12" rx="4" fill="#163f88" />
      {/* cuerpo */}
      <rect x="14" y={TOPE - 6} width="92" height={ALTO + 12} rx="16" fill="url(#tq-vidrio)" stroke="#bbe0ff" strokeWidth="2" />
      <g clipPath="url(#tq-cuerpo)">
        <g style={{ transform: `translateY(${y}px)`, transition: "transform .6s cubic-bezier(.2,.8,.2,1)" }}>
          <g>
            <path d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 T150 6 T180 6 T210 6 T240 6 V200 H0Z" fill="#8ccdff" opacity=".7" />
            <animateTransform attributeName="transform" type="translate" from="0 0" to="-60 0" dur="3.2s" repeatCount="indefinite" />
          </g>
          <g>
            <path d="M0 10 Q15 4 30 10 T60 10 T90 10 T120 10 T150 10 T180 10 T210 10 T240 10 V200 H0Z" fill="url(#tq-agua)" />
            <animateTransform attributeName="transform" type="translate" from="-60 0" to="0 0" dur="2.4s" repeatCount="indefinite" />
          </g>
          <circle cx="40" cy="60" r="3" fill="#fff" opacity=".45" />
          <circle cx="70" cy="90" r="2" fill="#fff" opacity=".4" />
          <circle cx="55" cy="40" r="1.6" fill="#fff" opacity=".5" />
        </g>
      </g>
      {/* marcas de nivel */}
      {[0.25, 0.5, 0.75].map((m) => (
        <line key={m} x1="96" x2="104" y1={TOPE + ALTO * (1 - m)} y2={TOPE + ALTO * (1 - m)} stroke="#8ccdff" strokeWidth="2" strokeLinecap="round" />
      ))}
      {/* brillo */}
      <rect x="22" y={TOPE + 4} width="8" height={ALTO - 20} rx="4" fill="#fff" opacity=".55" />
      {/* base */}
      <rect x="20" y={TOPE + ALTO + 8} width="80" height="8" rx="3" fill="#163f88" opacity=".85" />
    </svg>
  );
}
