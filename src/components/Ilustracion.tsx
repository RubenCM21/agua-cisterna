/** Escena: camión cisterna llegando a las viviendas en el cerro. Decorativa. */
export function Ilustracion({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 190" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="il-tanque" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#bbe0ff" />
        </linearGradient>
        <linearGradient id="il-gota" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ccdff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      {/* cerros */}
      <path d="M0 120 C60 70 110 62 170 92 S280 60 360 96 V190 H0Z" fill="#fff" opacity=".07" />
      <path d="M0 140 C70 108 130 112 190 128 S300 104 360 124 V190 H0Z" fill="#fff" opacity=".09" />
      {/* viviendas */}
      {[
        [196, 96, 26], [228, 86, 22], [256, 94, 24], [286, 82, 22], [314, 92, 24],
      ].map(([x, y, w], i) => (
        <g key={i} opacity={0.9 - i * 0.08}>
          <rect x={x} y={y} width={w} height={w * 0.8} rx="2" fill="#fff" opacity=".85" />
          <path d={`M${x - 3} ${y + 1} L${x + w / 2} ${y - w * 0.45} L${x + w + 3} ${y + 1}Z`} fill="#8ccdff" />
          <rect x={x + w * 0.38} y={y + w * 0.38} width={w * 0.26} height={w * 0.42} rx="1" fill="#144aad" opacity=".55" />
          <rect x={x + w * 0.62} y={y - w * 0.2} width={w * 0.3} height={w * 0.3} rx="2" fill="#2e90f9" />
        </g>
      ))}
      {/* camino */}
      <path d="M0 168 H360" stroke="#fff" strokeOpacity=".18" strokeWidth="14" />
      <path d="M10 168 H350" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeDasharray="10 12" />
      {/* camión cisterna */}
      <g transform="translate(34 104)">
        <rect x="0" y="12" width="104" height="40" rx="20" fill="url(#il-tanque)" />
        <path d="M14 22 h76" stroke="#2e90f9" strokeWidth="3" strokeLinecap="round" opacity=".5" />
        <text x="52" y="40" textAnchor="middle" fontSize="11" fontWeight="800" fill="#105bd6" fontFamily="system-ui">AGUA</text>
        <rect x="-6" y="50" width="146" height="10" rx="3" fill="#0f2752" opacity=".85" />
        <path d="M108 22 h22 a6 6 0 0 1 5 3 l10 15 v12 h-37Z" fill="#fff" />
        <path d="M114 27 h14 l8 12 h-22Z" fill="#55b0fd" />
        {[18, 52, 124].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="62" r="10" fill="#0f2752" />
            <circle cx={cx} cy="62" r="4" fill="#8ccdff" />
          </g>
        ))}
      </g>
      {/* gotas */}
      <path d="M300 22c6 8 12 14 12 21a12 12 0 0 1-24 0c0-7 6-13 12-21Z" fill="url(#il-gota)" />
      <path d="M268 40c3 4 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 3-6.5 6-10.5Z" fill="url(#il-gota)" opacity=".8" />
      <path d="M330 52c2.5 3.4 5 6 5 9a5 5 0 0 1-10 0c0-3 2.5-5.6 5-9Z" fill="url(#il-gota)" opacity=".6" />
    </svg>
  );
}
