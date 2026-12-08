// Work for Good's own wordmark and shape accents. Original artwork: no Young Muslims
// logo or logomark is used anywhere in the app. Colors and type follow the YM 2027 kit.

// Two overlapping rounded shapes: two people meeting over a coffee.
export function Mark({ size = 34, light = false }) {
  return (
    <svg className="wfg-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M15.5 6.5c6.4-.6 11.2 4.6 10.8 11.3-.4 7-5.3 13.4-11.6 13.2C8.6 30.8 4.3 25.4 4.6 18.6 4.9 11.8 9.4 7 15.5 6.5Z" fill={light ? '#ffffff' : '#234080'} />
      <circle cx="26" cy="22.5" r="10" fill="#4A90D9" opacity="0.92" />
      <path d="M20.4 14.4a10 10 0 0 1 5.6 13.8" fill="none" stroke={light ? '#16294F' : '#ffffff'} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ light = false, size = 'md' }) {
  return (
    <span className={`brand-lockup ${size} ${light ? 'light' : ''}`}>
      <Mark size={size === 'lg' ? 50 : 34} light={light} />
      <span className="brand-text">
        <span className="brand-name">Work for Good</span>
        <span className="brand-by">by Young Muslims</span>
      </span>
    </span>
  );
}

// Organic, hand-drawn-feeling blobs, rings and arcs used as background accents.
const BLOBS = [
  'M62 8c22-6 44 8 47 30 3 21-9 44-31 49-23 5-49-6-55-28C17 37 38 14 62 8Z',
  'M48 12c20-9 49-2 56 20 7 21-4 41-21 52-18 11-47 9-57-11C16 54 26 22 48 12Z',
];

export function Backdrop() {
  return (
    <div className="shapes-backdrop" aria-hidden="true">
      <svg className="sb sb-1" viewBox="0 0 120 100"><path d={BLOBS[0]} /></svg>
      <svg className="sb sb-2" viewBox="0 0 120 100"><path d={BLOBS[1]} /></svg>
      <svg className="sb sb-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" /></svg>
      <svg className="sb sb-arc" viewBox="0 0 100 100"><path d="M8 70A44 44 0 0 1 92 70" /></svg>
      <svg className="sb sb-dot" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" /></svg>
    </div>
  );
}

// Accent cluster for dark cards and the hero.
export function ShapeCluster({ className = '' }) {
  return (
    <svg className={`shape-cluster ${className}`} viewBox="0 0 220 200" aria-hidden="true">
      <path className="sc-blob" d="M108 18c40-10 82 14 88 54 6 39-17 80-58 90-42 10-90-10-100-50C28 74 64 29 108 18Z" />
      <circle className="sc-ring" cx="70" cy="140" r="38" />
      <path className="sc-arc" d="M140 40a56 56 0 0 1 50 64" />
      <circle className="sc-dot" cx="182" cy="160" r="12" />
    </svg>
  );
}
