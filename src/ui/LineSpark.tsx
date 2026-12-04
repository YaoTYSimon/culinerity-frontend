interface Props {
  values: number[];
  /** Optional x positions (same length); points are spread evenly when absent or all equal. */
  xs?: number[];
  label: string;
  width?: number;
  height?: number;
  className?: string;
}

/** A small line in plain SVG: no axes, no grid, one end dot. The label says what it shows in words. */
export function LineSpark({ values, xs, label, width = 120, height = 40, className = '' }: Props) {
  if (values.length < 2) return null;
  const pad = 5;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x0 = xs ? Math.min(...xs) : 0;
  const xSpan = xs ? Math.max(...xs) - x0 : 0;
  const px = (i: number) => pad + ((xSpan > 0 && xs ? (xs[i] - x0) / xSpan : i / (values.length - 1)) * (width - pad * 2));
  const py = (v: number) => (hi === lo ? height / 2 : height - pad - ((v - lo) / span) * (height - pad * 2));
  const pts = values.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`);
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={`block h-auto max-w-full text-ink ${className}`} width={width} height={height}>
      <polyline points={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={px(last)} cy={py(values[last])} r="3.5" fill="currentColor" />
    </svg>
  );
}
