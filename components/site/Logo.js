// Brand mark from the design: a lightning bolt through an open ring. Drawn in SVG so it stays
// sharp at any size and takes its colour from the accent token.
export function LogoMark({ className = 'h-8 w-8', title }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="16" cy="16" r="13" fill="none" stroke="var(--volt)" strokeWidth="2.6" pathLength="100" strokeDasharray="27 11 39 11 12" strokeLinecap="round" />
      <path d="M19.6 3.2 9.4 17.6h6l-3.1 11.2L22.8 14h-6.1l2.9-10.8Z" fill="var(--volt)" />
    </svg>
  );
}

export default function Logo({ size = 'md' }) {
  const big = size === 'lg';
  return (
    <span className="flex items-center gap-2 min-[380px]:gap-2.5">
      <LogoMark className={big ? 'h-9 w-9' : 'h-7 w-7 min-[380px]:h-8 min-[380px]:w-8'} />
      <span className={`${big ? 'text-[22px]' : 'text-[17px] min-[380px]:text-[19px]'} whitespace-nowrap font-extrabold leading-none tracking-[-0.01em] text-white`}>
        VOLTFIX<span className="logo-2 text-volt"> ENERGY</span>
      </span>
    </span>
  );
}
