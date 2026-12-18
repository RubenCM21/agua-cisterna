/** Marca AguaYa: gota con una ola interior. */
export function Logo({ tamano = 40, claro = false }: { tamano?: number; claro?: boolean }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={claro ? "#ffffff" : "#2e90f9"} />
          <stop offset="1" stopColor={claro ? "#bbe0ff" : "#0891b2"} />
        </linearGradient>
      </defs>
      <path d="M24 3c6.5 8.6 15 17.4 15 26.2C39 37.4 32.3 44 24 44S9 37.4 9 29.2C9 20.4 17.5 11.6 24 3Z" fill="url(#logo-g)" />
      <path d="M13 30.5c3.4-2.2 6.6-2.2 9.8 0s6.6 2.2 9.9 0c1.3-.8 2.5-1.3 3.6-1.5-.4 7.1-6 12.5-12.3 12.5-6.6 0-11.4-4.9-12-11.2Z"
        fill={claro ? "#105bd6" : "#ffffff"} opacity={claro ? 0.9 : 0.85} />
      <ellipse cx="18.5" cy="20" rx="2.6" ry="4.2" transform="rotate(25 18.5 20)" fill="#fff" opacity=".55" />
    </svg>
  );
}

export function Marca({ claro = false, tamano = 36 }: { claro?: boolean; tamano?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Logo tamano={tamano} claro={claro} />
      <span className={`text-2xl font-extrabold tracking-tight ${claro ? "text-white" : "text-oceano-950"}`}>
        Agua<span className={claro ? "text-cyan-300" : "text-cyan-600"}>Ya</span>
      </span>
    </span>
  );
}
