const glyphs = { hotel: 'building', transport: 'bus-front', golf: 'flag' };

export default function ServiceIcon({ type }) {
  if (type !== 'ferry') return <i aria-hidden="true" className={'bi bi-' + glyphs[type]} />;

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="1.3em" height="1.3em"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5V2.5h6V5M5 11.5V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v5.5" />
      <path d="M8.5 8h2m3 0h2M6 18l-3-5.5 9-3 9 3-3 5.5M12 10v7" />
      <path d="M2 20.5q2.5 1.8 5-1 2.5 2.8 5 0 2.5 2.8 5 0 2.5 2.8 5 1" />
    </svg>
  );
}
