export default function BrandMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pmg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10A56F" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#pmg)" />
      <path d="M24 14v20M14 24h20" stroke="#ECFDF5" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 20c2.8 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5 2.2-5 5-5Z" fill="#A7F3D0" fillOpacity=".35" />
    </svg>
  );
}
