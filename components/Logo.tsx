/** Logo "Abrazo": el arco grande es el adulto que acompaña; el pequeño, su peque. */
export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="100" height="100" rx="28" fill="#0b2c4a" />
      <path d="M19 82V50a31 31 0 0 1 62 0v32" fill="none" stroke="#8fd3f4" strokeWidth="14" strokeLinecap="round" />
      <path d="M38 82V69a12 12 0 0 1 24 0v13" fill="none" stroke="#f2b93b" strokeWidth="13" strokeLinecap="round" />
      <circle cx="50" cy="42" r="9.5" fill="#ff7a5c" />
    </svg>
  );
}

export const Brand = ({ className = "text-xl", logo = "size-10" }: { className?: string; logo?: string }) => (
  <span className="flex items-center gap-2">
    <Logo className={logo} />
    <span className={`font-extrabold tracking-tight ${className}`}>PequeRutina</span>
  </span>
);
