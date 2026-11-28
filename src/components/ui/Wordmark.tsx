export function Monogram({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path d="M4 29 L16 3 L28 29" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9.2 18 H22.8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12.4 29 V22.5 Q16 19.5 19.6 22.5 V29" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function Wordmark({ className = '', showMark = true }: { className?: string; showMark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {showMark && <Monogram className="text-champagne" />}
      <span className="font-serif text-[22px] font-medium leading-none tracking-[0.42em] text-ivory">AUREL</span>
    </span>
  );
}
